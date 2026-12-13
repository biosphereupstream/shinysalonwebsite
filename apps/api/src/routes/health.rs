use crate::state::AppState;
use axum::{extract::State, http::StatusCode, Json};
use serde_json::{json, Value};
use std::time::Instant;

pub async fn health_check(State(state): State<AppState>) -> (StatusCode, Json<Value>) {
    let start = Instant::now();
    match sqlx::query_scalar::<_, i32>("SELECT 1")
        .fetch_one(&state.db)
        .await
    {
        Ok(_) => (
            StatusCode::OK,
            Json(json!({
                "status": "ok",
                "engine": "rust-axum-vercel-fluid",
                "database": "neon-lakebase-postgres",
                "db_latency_ms": start.elapsed().as_millis(),
                "storage_configured": state.s3.is_some()
            })),
        ),
        Err(e) => (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(json!({
                "status": "degraded",
                "engine": "rust-axum-vercel-fluid",
                "error": e.to_string()
            })),
        ),
    }
}
