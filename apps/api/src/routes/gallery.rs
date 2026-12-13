use crate::auth::require_admin;
use crate::models::{ApiError, GalleryItemRow};
use crate::state::AppState;
use axum::{
    extract::{Path, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use serde::Deserialize;
use serde_json::{json, Value};
use uuid::Uuid;

#[derive(Deserialize)]
pub struct CreateGalleryPayload {
    pub category: String,
    pub image_url: String,
    pub storage_path: Option<String>,
}

pub async fn list_gallery(
    State(state): State<AppState>,
) -> Result<Json<Vec<GalleryItemRow>>, (StatusCode, Json<ApiError>)> {
    let rows = sqlx::query_as::<_, GalleryItemRow>(
        "SELECT id, category, image_url, storage_path, created_at
         FROM public.gallery_items ORDER BY created_at DESC",
    )
    .fetch_all(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(rows))
}

pub async fn admin_create_gallery(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateGalleryPayload>,
) -> Result<(StatusCode, Json<GalleryItemRow>), (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let row = sqlx::query_as::<_, GalleryItemRow>(
        "INSERT INTO public.gallery_items (category, image_url, storage_path)
         VALUES ($1, $2, $3)
         RETURNING id, category, image_url, storage_path, created_at",
    )
    .bind(&payload.category)
    .bind(&payload.image_url)
    .bind(&payload.storage_path)
    .fetch_one(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok((StatusCode::CREATED, Json(row)))
}

pub async fn admin_delete_gallery(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let storage_path: Option<(Option<String>,)> =
        sqlx::query_as("SELECT storage_path FROM public.gallery_items WHERE id = $1")
            .bind(id)
            .fetch_optional(&state.db)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    if let (Some(s3), Some((Some(path),))) = (&state.s3, storage_path) {
        if !path.is_empty() {
            let _ = s3.delete_object("site-assets", &path).await;
        }
    }

    sqlx::query("DELETE FROM public.gallery_items WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "success": true })))
}
