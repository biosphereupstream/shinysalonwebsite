use chrono::Utc;
use hmac::{Hmac, Mac};
use sha2::{Digest, Sha256};

type HmacSha256 = Hmac<Sha256>;

/// Ultra-lightweight pure-Rust AWS SigV4 client for Neon Object Storage (path-style S3)
#[derive(Clone)]
pub struct NeonS3 {
    pub access_key: String,
    pub secret_key: String,
    pub endpoint: String,
    pub region: String,
    http: reqwest::Client,
}

impl NeonS3 {
    pub fn from_env() -> Option<Self> {
        let access_key = std::env::var("AWS_ACCESS_KEY_ID").ok()?;
        let secret_key = std::env::var("AWS_SECRET_ACCESS_KEY").ok()?;
        let endpoint = std::env::var("AWS_ENDPOINT_URL_S3").ok()?;
        let region = std::env::var("AWS_REGION").unwrap_or_else(|_| "ap-southeast-1".into());
        if access_key.is_empty() || secret_key.is_empty() || endpoint.is_empty() {
            return None;
        }
        Some(Self {
            access_key,
            secret_key,
            endpoint: endpoint.trim_end_matches('/').to_string(),
            region,
            http: reqwest::Client::new(),
        })
    }

    fn host(&self) -> String {
        self.endpoint
            .trim_start_matches("https://")
            .trim_start_matches("http://")
            .split('/')
            .next()
            .unwrap_or("")
            .to_string()
    }

    fn signing_key(&self, date_stamp: &str) -> Vec<u8> {
        let k_date = hmac_sha256(format!("AWS4{}", self.secret_key).as_bytes(), date_stamp.as_bytes());
        let k_region = hmac_sha256(&k_date, self.region.as_bytes());
        let k_service = hmac_sha256(&k_region, b"s3");
        hmac_sha256(&k_service, b"aws4_request")
    }

    pub fn presign_get(&self, bucket: &str, key: &str, expires_secs: u64) -> String {
        let now = Utc::now();
        let amz_date = now.format("%Y%m%dT%H%M%SZ").to_string();
        let date_stamp = now.format("%Y%m%d").to_string();
        let host = self.host();
        let encoded_key = encode_s3_path(key);
        let canonical_uri = format!("/{}/{}", bucket, encoded_key);
        let credential_scope = format!("{}/{}/s3/aws4_request", date_stamp, self.region);
        let credential = format!("{}/{}", self.access_key, credential_scope);

        let canonical_query = format!(
            "X-Amz-Algorithm=AWS4-HMAC-SHA256&X-Amz-Credential={}&X-Amz-Date={}&X-Amz-Expires={}&X-Amz-SignedHeaders=host",
            urlencoding::encode(&credential),
            amz_date,
            expires_secs
        );

        let canonical_headers = format!("host:{}\n", host);
        let canonical_request = format!(
            "GET\n{}\n{}\n{}\nhost\nUNSIGNED-PAYLOAD",
            canonical_uri, canonical_query, canonical_headers
        );

        let string_to_sign = format!(
            "AWS4-HMAC-SHA256\n{}\n{}\n{}",
            amz_date,
            credential_scope,
            sha256_hex(canonical_request.as_bytes())
        );

        let sig = hex::encode(hmac_sha256(&self.signing_key(&date_stamp), string_to_sign.as_bytes()));
        format!("{}{}?{}&X-Amz-Signature={}", self.endpoint, canonical_uri, canonical_query, sig)
    }

    pub async fn delete_object(&self, bucket: &str, key: &str) -> Result<(), String> {
        let now = Utc::now();
        let amz_date = now.format("%Y%m%dT%H%M%SZ").to_string();
        let date_stamp = now.format("%Y%m%d").to_string();
        let host = self.host();
        let encoded_key = encode_s3_path(key);
        let canonical_uri = format!("/{}/{}", bucket, encoded_key);
        let payload_hash = sha256_hex(b"");

        let canonical_headers = format!(
            "host:{}\nx-amz-content-sha256:{}\nx-amz-date:{}\n",
            host, payload_hash, amz_date
        );
        let signed_headers = "host;x-amz-content-sha256;x-amz-date";
        let canonical_request = format!(
            "DELETE\n{}\n\n{}\n{}\n{}",
            canonical_uri, canonical_headers, signed_headers, payload_hash
        );

        let credential_scope = format!("{}/{}/s3/aws4_request", date_stamp, self.region);
        let string_to_sign = format!(
            "AWS4-HMAC-SHA256\n{}\n{}\n{}",
            amz_date,
            credential_scope,
            sha256_hex(canonical_request.as_bytes())
        );
        let sig = hex::encode(hmac_sha256(&self.signing_key(&date_stamp), string_to_sign.as_bytes()));
        let auth_header = format!(
            "AWS4-HMAC-SHA256 Credential={}/{}, SignedHeaders={}, Signature={}",
            self.access_key, credential_scope, signed_headers, sig
        );

        let url = format!("{}{}", self.endpoint, canonical_uri);
        let resp = self
            .http
            .delete(&url)
            .header("x-amz-date", &amz_date)
            .header("x-amz-content-sha256", &payload_hash)
            .header("Authorization", auth_header)
            .send()
            .await
            .map_err(|e| format!("S3 delete failed: {e}"))?;

        if resp.status().is_success() || resp.status().as_u16() == 404 {
            Ok(())
        } else {
            Err(format!("S3 delete returned {}", resp.status()))
        }
    }
}

fn hmac_sha256(key: &[u8], data: &[u8]) -> Vec<u8> {
    let mut mac = HmacSha256::new_from_slice(key).expect("HMAC can take key of any size");
    mac.update(data);
    mac.finalize().into_bytes().to_vec()
}

fn sha256_hex(data: &[u8]) -> String {
    let mut hasher = Sha256::new();
    hasher.update(data);
    hex::encode(hasher.finalize())
}

fn encode_s3_path(key: &str) -> String {
    key.trim_start_matches('/')
        .split('/')
        .map(|seg| urlencoding::encode(seg).into_owned())
        .collect::<Vec<_>>()
        .join("/")
}
