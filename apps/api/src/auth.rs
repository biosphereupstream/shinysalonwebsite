use axum::http::{HeaderMap, StatusCode};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine as _};
use chrono::Utc;
use ed25519_dalek::{Signature, Verifier, VerifyingKey};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;
use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AuthUser {
    pub sub: String,
    pub email: Option<String>,
    pub name: Option<String>,
}

#[derive(Debug, Deserialize)]
struct JwtHeader {
    alg: Option<String>,
    kid: Option<String>,
}

#[derive(Debug, Deserialize)]
struct JwtClaims {
    sub: String,
    email: Option<String>,
    name: Option<String>,
    exp: Option<i64>,
}

#[derive(Debug, Deserialize)]
struct JwkSet {
    keys: Vec<JwkKey>,
}

#[derive(Debug, Deserialize)]
struct JwkKey {
    kid: Option<String>,
    kty: String,
    crv: Option<String>,
    x: Option<String>,
}

#[derive(Clone)]
pub struct JwksVerifier {
    jwks_url: String,
    http: reqwest::Client,
    cache: Arc<RwLock<(i64, HashMap<String, [u8; 32]>)>>,
}

impl JwksVerifier {
    pub fn new(jwks_url: String) -> Self {
        Self {
            jwks_url,
            http: reqwest::Client::new(),
            cache: Arc::new(RwLock::new((0, HashMap::new()))),
        }
    }

    async fn fetch_keys(&self, force_refresh: bool) -> Result<HashMap<String, [u8; 32]>, String> {
        let now = Utc::now().timestamp();
        if !force_refresh {
            let guard = self.cache.read().await;
            if now - guard.0 < 300 && !guard.1.is_empty() {
                return Ok(guard.1.clone());
            }
        }

        if self.jwks_url.is_empty() {
            return Err("NEON_AUTH_JWKS_URL is not configured".into());
        }

        let resp = self
            .http
            .get(&self.jwks_url)
            .send()
            .await
            .map_err(|e| format!("Failed to fetch JWKS: {e}"))?;

        let jwks: JwkSet = resp
            .json()
            .await
            .map_err(|e| format!("Failed to parse JWKS: {e}"))?;

        let mut map = HashMap::new();
        for key in jwks.keys {
            if key.kty == "OKP" && key.crv.as_deref() == Some("Ed25519") {
                if let Some(x_b64) = key.x {
                    if let Ok(bytes) = URL_SAFE_NO_PAD.decode(&x_b64) {
                        if bytes.len() == 32 {
                            let mut arr = [0u8; 32];
                            arr.copy_from_slice(&bytes);
                            let kid = key.kid.unwrap_or_else(|| "default".to_string());
                            map.insert(kid, arr);
                        }
                    }
                }
            }
        }

        let mut guard = self.cache.write().await;
        *guard = (now, map.clone());
        Ok(map)
    }

    pub async fn verify_bearer(&self, headers: &HeaderMap) -> Result<AuthUser, (StatusCode, String)> {
        let auth_header = headers
            .get(axum::http::header::AUTHORIZATION)
            .and_then(|v| v.to_str().ok())
            .ok_or((StatusCode::UNAUTHORIZED, "Missing Authorization header".to_string()))?;

        let token = auth_header
            .strip_prefix("Bearer ")
            .ok_or((StatusCode::UNAUTHORIZED, "Invalid Authorization scheme".to_string()))?
            .trim();

        self.verify_jwt(token).await
    }

    pub async fn verify_jwt(&self, token: &str) -> Result<AuthUser, (StatusCode, String)> {
        let parts: Vec<&str> = token.split('.').collect();
        if parts.len() != 3 {
            return Err((StatusCode::UNAUTHORIZED, "Malformed JWT".into()));
        }

        let header_bytes = URL_SAFE_NO_PAD
            .decode(parts[0])
            .map_err(|_| (StatusCode::UNAUTHORIZED, "Invalid JWT header".into()))?;
        let header: JwtHeader = serde_json::from_slice(&header_bytes)
            .map_err(|_| (StatusCode::UNAUTHORIZED, "Invalid JWT header JSON".into()))?;

        if header.alg.as_deref() != Some("EdDSA") {
            return Err((StatusCode::UNAUTHORIZED, "Unsupported JWT algorithm".into()));
        }

        let sig_bytes = URL_SAFE_NO_PAD
            .decode(parts[2])
            .map_err(|_| (StatusCode::UNAUTHORIZED, "Invalid JWT signature encoding".into()))?;
        let sig_arr: [u8; 64] = sig_bytes
            .try_into()
            .map_err(|_| (StatusCode::UNAUTHORIZED, "Invalid Ed25519 signature length".into()))?;
        let signature = Signature::from_bytes(&sig_arr);

        let signing_input = format!("{}.{}", parts[0], parts[1]);

        let mut keys = self
            .fetch_keys(false)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;

        let find_key = |kmap: &HashMap<String, [u8; 32]>| -> Option<[u8; 32]> {
            if let Some(kid) = &header.kid {
                kmap.get(kid).copied()
            } else {
                kmap.values().next().copied()
            }
        };

        let key_bytes = match find_key(&keys) {
            Some(k) => k,
            None => {
                keys = self
                    .fetch_keys(true)
                    .await
                    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e))?;
                find_key(&keys).ok_or((StatusCode::UNAUTHORIZED, "Unknown signing key".into()))?
            }
        };

        let verifying_key = VerifyingKey::from_bytes(&key_bytes)
            .map_err(|_| (StatusCode::UNAUTHORIZED, "Invalid public key".into()))?;

        verifying_key
            .verify(signing_input.as_bytes(), &signature)
            .map_err(|_| (StatusCode::UNAUTHORIZED, "Invalid JWT signature".into()))?;

        let payload_bytes = URL_SAFE_NO_PAD
            .decode(parts[1])
            .map_err(|_| (StatusCode::UNAUTHORIZED, "Invalid JWT payload".into()))?;
        let claims: JwtClaims = serde_json::from_slice(&payload_bytes)
            .map_err(|_| (StatusCode::UNAUTHORIZED, "Invalid JWT claims".into()))?;

        if let Some(exp) = claims.exp {
            if Utc::now().timestamp() > exp {
                return Err((StatusCode::UNAUTHORIZED, "Token expired".into()));
            }
        }

        Ok(AuthUser {
            sub: claims.sub,
            email: claims.email,
            name: claims.name,
        })
    }
}

pub async fn require_admin(
    verifier: &JwksVerifier,
    pool: &PgPool,
    headers: &HeaderMap,
) -> Result<AuthUser, (StatusCode, String)> {
    let mut user = verifier.verify_bearer(headers).await?;

    // If email wasn't embedded in JWT claims, look up from neon_auth.user or public.profiles
    if user.email.is_none() {
        let neon_email: Option<(String, Option<String>)> = sqlx::query_as(
            "SELECT email, name FROM neon_auth.\"user\" WHERE id = $1 LIMIT 1",
        )
        .bind(&user.sub)
        .fetch_optional(pool)
        .await
        .ok()
        .flatten();

        if let Some((em, nm)) = neon_email {
            user.email = Some(em);
            if user.name.is_none() {
                user.name = nm;
            }
        }
    }

    let email = user
        .email
        .as_deref()
        .map(|s| s.trim().to_lowercase())
        .ok_or((StatusCode::FORBIDDEN, "Forbidden: missing user email".to_string()))?;

    let env_admins = std::env::var("ADMIN_EMAILS")
        .unwrap_or_else(|_| "anisa.ardiansari@gmail.com,biosphere.upstream@gmail.com".to_string());
    let is_env_admin = env_admins
        .split(',')
        .any(|e| e.trim().eq_ignore_ascii_case(&email));

    if is_env_admin {
        return Ok(user);
    }

    let db_admin: Option<(String,)> =
        sqlx::query_as("SELECT email FROM public.admin_users WHERE lower(email) = $1 LIMIT 1")
            .bind(&email)
            .fetch_optional(pool)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, e.to_string()))?;

    if db_admin.is_some() {
        Ok(user)
    } else {
        Err((StatusCode::FORBIDDEN, "Forbidden: admin access required".into()))
    }
}
