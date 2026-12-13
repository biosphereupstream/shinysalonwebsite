use crate::auth::require_admin;
use crate::models::{
    AdminUserRow, ApiError, BookingRow, ContactSubmissionRow, CustomerProfileRow,
};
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
pub struct AddAdminPayload {
    pub email: String,
}

#[derive(Deserialize)]
pub struct UpdateCustomerPayload {
    pub name: Option<String>,
    pub phone: Option<String>,
    pub notes: Option<String>,
}

#[derive(Deserialize)]
pub struct BulkDeleteStringIds {
    pub ids: Vec<String>,
}

pub async fn admin_me(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    let user = require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    Ok(Json(json!({
        "is_admin": true,
        "id": user.sub,
        "email": user.email,
        "name": user.name
    })))
}

pub async fn admin_dashboard(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let bookings = sqlx::query_as::<_, BookingRow>(
        "SELECT id, service_id, date, time, name, email, phone, status, user_id, stylist, attachment_url, attachment_key, created_at
         FROM public.bookings ORDER BY created_at DESC",
    )
    .fetch_all(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    let contacts = sqlx::query_as::<_, ContactSubmissionRow>(
        "SELECT id, name, email, message, created_at FROM public.contact_submissions ORDER BY created_at DESC",
    )
    .fetch_all(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    let services: Vec<(Uuid, bool)> =
        sqlx::query_as("SELECT id, is_active FROM public.services")
            .fetch_all(&state.db)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    let services_json: Vec<Value> = services
        .into_iter()
        .map(|(id, is_active)| json!({ "id": id, "is_active": is_active }))
        .collect();

    Ok(Json(json!({
        "success": true,
        "bookings": bookings,
        "contacts": contacts,
        "services": services_json
    })))
}

pub async fn admin_list_admins(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<AdminUserRow>>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let rows = sqlx::query_as::<_, AdminUserRow>(
        "SELECT id, email, created_at FROM public.admin_users ORDER BY created_at ASC",
    )
    .fetch_all(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(rows))
}

pub async fn admin_add_admin(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<AddAdminPayload>,
) -> Result<(StatusCode, Json<AdminUserRow>), (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let row = sqlx::query_as::<_, AdminUserRow>(
        "INSERT INTO public.admin_users (email) VALUES ($1) RETURNING id, email, created_at",
    )
    .bind(payload.email.trim().to_lowercase())
    .fetch_one(&state.db)
    .await
    .map_err(|e| (StatusCode::BAD_REQUEST, Json(ApiError::new(e.to_string()))))?;

    Ok((StatusCode::CREATED, Json(row)))
}

pub async fn admin_remove_admin(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    sqlx::query("DELETE FROM public.admin_users WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "success": true })))
}

pub async fn admin_list_customers(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<CustomerProfileRow>>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    // Sync any newly signed-up Neon Auth users into public.profiles automatically
    let _ = sqlx::query(
        "INSERT INTO public.profiles (id, email, name, created_at)
         SELECT id::text, lower(email), name, COALESCE(\"createdAt\", now())
         FROM neon_auth.\"user\"
         ON CONFLICT (email) DO NOTHING",
    )
    .execute(&state.db)
    .await;

    let rows = sqlx::query_as::<_, CustomerProfileRow>(
        "SELECT id, email, name, phone, notes, created_at FROM public.profiles ORDER BY created_at DESC",
    )
    .fetch_all(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(rows))
}

pub async fn admin_update_customer(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
    Json(payload): Json<UpdateCustomerPayload>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    sqlx::query(
        "UPDATE public.profiles
         SET name = COALESCE($1, name), phone = COALESCE($2, phone), notes = COALESCE($3, notes)
         WHERE id = $4",
    )
    .bind(&payload.name)
    .bind(&payload.phone)
    .bind(&payload.notes)
    .bind(&id)
    .execute(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "success": true })))
}

pub async fn admin_delete_customer(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<String>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    sqlx::query("DELETE FROM public.profiles WHERE id = $1")
        .bind(&id)
        .execute(&state.db)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "success": true })))
}

pub async fn admin_bulk_delete_customers(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<BulkDeleteStringIds>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    if !payload.ids.is_empty() {
        sqlx::query("DELETE FROM public.profiles WHERE id = ANY($1)")
            .bind(&payload.ids)
            .execute(&state.db)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;
    }

    Ok(Json(json!({ "success": true })))
}
