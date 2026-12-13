use crate::auth::require_admin;
use crate::models::{ApiError, ServiceRow};
use crate::state::AppState;
use axum::{
    extract::{Path, Query, State},
    http::{HeaderMap, StatusCode},
    Json,
};
use serde::Deserialize;
use serde_json::{json, Value};
use uuid::Uuid;

#[derive(Deserialize)]
pub struct ServiceQuery {
    pub active_only: Option<bool>,
}

#[derive(Deserialize)]
pub struct UpsertServicePayload {
    pub id: Option<Uuid>,
    pub category: String,
    pub name: String,
    pub price_from: i32,
    pub price_to: Option<i32>,
    pub description: Option<String>,
    pub duration_minutes: Option<i32>,
    pub duration_minutes_to: Option<i32>,
    pub is_active: Option<bool>,
}

#[derive(Deserialize)]
pub struct ToggleServicePayload {
    pub is_active: bool,
}

pub async fn list_public_services(
    State(state): State<AppState>,
    Query(q): Query<ServiceQuery>,
) -> Result<Json<Vec<ServiceRow>>, (StatusCode, Json<ApiError>)> {
    let active_only = q.active_only.unwrap_or(true);
    let rows = if active_only {
        sqlx::query_as::<_, ServiceRow>(
            "SELECT id, category, name, price_from, price_to, description, duration_minutes, duration_minutes_to, is_active, created_at
             FROM public.services WHERE is_active = true ORDER BY category ASC, price_from ASC",
        )
        .fetch_all(&state.db)
        .await
    } else {
        sqlx::query_as::<_, ServiceRow>(
            "SELECT id, category, name, price_from, price_to, description, duration_minutes, duration_minutes_to, is_active, created_at
             FROM public.services ORDER BY created_at DESC",
        )
        .fetch_all(&state.db)
        .await
    };

    rows.map(Json)
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))
}

pub async fn admin_list_services(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<ServiceRow>>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let rows = sqlx::query_as::<_, ServiceRow>(
        "SELECT id, category, name, price_from, price_to, description, duration_minutes, duration_minutes_to, is_active, created_at
         FROM public.services ORDER BY created_at DESC",
    )
    .fetch_all(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(rows))
}

pub async fn admin_upsert_service(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<UpsertServicePayload>,
) -> Result<Json<ServiceRow>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let row = if let Some(id) = payload.id {
        sqlx::query_as::<_, ServiceRow>(
            "UPDATE public.services
             SET category = $1, name = $2, price_from = $3, price_to = $4, description = $5,
                 duration_minutes = $6, duration_minutes_to = $7
             WHERE id = $8
             RETURNING id, category, name, price_from, price_to, description, duration_minutes, duration_minutes_to, is_active, created_at",
        )
        .bind(&payload.category)
        .bind(&payload.name)
        .bind(payload.price_from)
        .bind(payload.price_to)
        .bind(&payload.description)
        .bind(payload.duration_minutes)
        .bind(payload.duration_minutes_to)
        .bind(id)
        .fetch_one(&state.db)
        .await
    } else {
        sqlx::query_as::<_, ServiceRow>(
            "INSERT INTO public.services (category, name, price_from, price_to, description, duration_minutes, duration_minutes_to, is_active)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
             RETURNING id, category, name, price_from, price_to, description, duration_minutes, duration_minutes_to, is_active, created_at",
        )
        .bind(&payload.category)
        .bind(&payload.name)
        .bind(payload.price_from)
        .bind(payload.price_to)
        .bind(&payload.description)
        .bind(payload.duration_minutes.unwrap_or(60))
        .bind(payload.duration_minutes_to)
        .bind(payload.is_active.unwrap_or(true))
        .fetch_one(&state.db)
        .await
    }
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(row))
}

pub async fn admin_toggle_service(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
    Json(payload): Json<ToggleServicePayload>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    sqlx::query("UPDATE public.services SET is_active = $1 WHERE id = $2")
        .bind(payload.is_active)
        .bind(id)
        .execute(&state.db)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "success": true })))
}

pub async fn admin_delete_service(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    sqlx::query("DELETE FROM public.services WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "success": true })))
}
