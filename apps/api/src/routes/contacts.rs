use crate::auth::require_admin;
use crate::models::{ApiError, ContactSubmissionRow};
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
pub struct CreateContactPayload {
    pub name: String,
    pub email: String,
    pub message: String,
}

#[derive(Deserialize)]
pub struct UpdateContactPayload {
    pub name: Option<String>,
    pub email: Option<String>,
    pub message: Option<String>,
}

pub async fn create_contact(
    State(state): State<AppState>,
    Json(payload): Json<CreateContactPayload>,
) -> Result<(StatusCode, Json<ContactSubmissionRow>), (StatusCode, Json<ApiError>)> {
    if payload.name.trim().len() < 2 || payload.message.trim().len() < 5 {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(ApiError::new("Nama atau pesan tidak valid.")),
        ));
    }

    let row = sqlx::query_as::<_, ContactSubmissionRow>(
        "INSERT INTO public.contact_submissions (name, email, message)
         VALUES ($1, $2, $3)
         RETURNING id, name, email, message, created_at",
    )
    .bind(payload.name.trim())
    .bind(payload.email.trim())
    .bind(payload.message.trim())
    .fetch_one(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok((StatusCode::CREATED, Json(row)))
}

pub async fn admin_list_contacts(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<ContactSubmissionRow>>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let rows = sqlx::query_as::<_, ContactSubmissionRow>(
        "SELECT id, name, email, message, created_at FROM public.contact_submissions ORDER BY created_at DESC",
    )
    .fetch_all(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(rows))
}

pub async fn admin_update_contact(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpdateContactPayload>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    sqlx::query(
        "UPDATE public.contact_submissions
         SET name = COALESCE($1, name), email = COALESCE($2, email), message = COALESCE($3, message)
         WHERE id = $4",
    )
    .bind(&payload.name)
    .bind(&payload.email)
    .bind(&payload.message)
    .bind(id)
    .execute(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "success": true })))
}

pub async fn admin_delete_contact(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    sqlx::query("DELETE FROM public.contact_submissions WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "success": true })))
}
