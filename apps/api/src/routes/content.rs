use crate::auth::require_admin;
use crate::models::{ApiError, SiteContentRow};
use crate::state::AppState;
use axum::{
    extract::{Query, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use serde::Deserialize;
use serde_json::{json, Value};

#[derive(Deserialize)]
pub struct ContentQuery {
    pub section: Option<String>,
    pub sections: Option<String>,
}

#[derive(Deserialize)]
pub struct UpsertContentPayload {
    pub id: String,
    pub section: Option<String>,
    #[serde(rename = "type")]
    pub content_type: Option<String>,
    pub value: String,
}

pub async fn list_content(
    State(state): State<AppState>,
    Query(q): Query<ContentQuery>,
) -> Result<Json<Vec<SiteContentRow>>, (StatusCode, Json<ApiError>)> {
    let rows = if let Some(section) = q.section {
        sqlx::query_as::<_, SiteContentRow>(
            "SELECT id, section, type AS content_type, value, updated_at FROM public.site_content WHERE section = $1",
        )
        .bind(&section)
        .fetch_all(&state.db)
        .await
    } else if let Some(sections) = q.sections {
        let list: Vec<String> = sections
            .split(',')
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect();
        sqlx::query_as::<_, SiteContentRow>(
            "SELECT id, section, type AS content_type, value, updated_at FROM public.site_content WHERE section = ANY($1)",
        )
        .bind(&list)
        .fetch_all(&state.db)
        .await
    } else {
        sqlx::query_as::<_, SiteContentRow>(
            "SELECT id, section, type AS content_type, value, updated_at FROM public.site_content ORDER BY section, id",
        )
        .fetch_all(&state.db)
        .await
    }
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(rows))
}

pub async fn admin_upsert_content(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<UpsertContentPayload>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let section = payload.section.unwrap_or_else(|| "General".to_string());
    let ctype = payload.content_type.unwrap_or_else(|| "text".to_string());

    sqlx::query(
        "INSERT INTO public.site_content (id, section, type, value, updated_at)
         VALUES ($1, $2, $3, $4, now())
         ON CONFLICT (id) DO UPDATE SET value = EXCLUDED.value, updated_at = now()",
    )
    .bind(&payload.id)
    .bind(&section)
    .bind(&ctype)
    .bind(&payload.value)
    .execute(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "success": true })))
}
