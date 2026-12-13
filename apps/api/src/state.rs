use crate::auth::JwksVerifier;
use crate::s3::NeonS3;
use sqlx::PgPool;

#[derive(Clone)]
pub struct AppState {
    pub db: PgPool,
    pub auth: JwksVerifier,
    pub s3: Option<NeonS3>,
}
