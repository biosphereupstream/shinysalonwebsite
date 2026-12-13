use crate::auth::require_admin;
use crate::holidays::{get_holiday_name, is_slot_closed};
use crate::models::{ApiError, BookedSlotRow, BookingRow};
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
pub struct SlotsQuery {
    pub month: String, // YYYY-MM
}

#[derive(Deserialize)]
pub struct CheckSlotQuery {
    pub date: String,
    pub time: String,
}

#[derive(Deserialize)]
pub struct CreateBookingPayload {
    pub service: String,
    pub date: String,
    pub time: String,
    pub name: String,
    pub email: String,
    pub phone: String,
    pub stylist: Option<String>,
    pub user_id: Option<String>,
    pub attachment_url: Option<String>,
    pub attachment_key: Option<String>,
}

#[derive(Deserialize)]
pub struct AdminBookingsQuery {
    pub status: Option<String>,
}

#[derive(Deserialize)]
pub struct UpdateBookingPayload {
    pub status: Option<String>,
    pub date: Option<String>,
    pub time: Option<String>,
    pub service_id: Option<String>,
    pub stylist: Option<String>,
    pub name: Option<String>,
    pub phone: Option<String>,
    pub email: Option<String>,
}

#[derive(Deserialize)]
pub struct BulkDeletePayload {
    pub ids: Vec<Uuid>,
}

fn attach_signed_urls(state: &AppState, rows: &mut [BookingRow]) {
    if let Some(s3) = &state.s3 {
        for row in rows.iter_mut() {
            if let Some(key) = &row.attachment_key {
                if !key.is_empty() {
                    row.attachment_url = Some(s3.presign_get("booking-attachments", key, 3600));
                }
            }
        }
    }
}

pub async fn get_booked_slots(
    State(state): State<AppState>,
    Query(q): Query<SlotsQuery>,
) -> Result<Json<Vec<BookedSlotRow>>, (StatusCode, Json<ApiError>)> {
    let start_date = format!("{}-01", q.month);
    let end_date = format!("{}-31", q.month);

    let rows = sqlx::query_as::<_, BookedSlotRow>(
        "SELECT date, time, service_id AS service
         FROM public.bookings
         WHERE date >= $1 AND date <= $2 AND status IN ('pending', 'confirmed')",
    )
    .bind(&start_date)
    .bind(&end_date)
    .fetch_all(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(rows))
}

pub async fn check_slot_available(
    State(state): State<AppState>,
    Query(q): Query<CheckSlotQuery>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    let closed = is_slot_closed(&q.date, &q.time)
        .map_err(|m| (StatusCode::BAD_REQUEST, Json(ApiError::new(m))))?;

    if closed {
        let holiday = get_holiday_name(&q.date);
        let reason = match holiday {
            Some(h) => format!("Salon libur pada tanggal merah ({h})."),
            None => "Salon libur atau tutup pada jadwal tersebut (Kamis, Sabtu, Tanggal Merah libur; Minggu buka 13:00–19:00).".to_string(),
        };
        return Ok(Json(json!({ "available": false, "reason": reason })));
    }

    let existing: Option<(Uuid,)> = sqlx::query_as(
        "SELECT id FROM public.bookings WHERE date = $1 AND time = $2 AND status IN ('pending', 'confirmed') LIMIT 1",
    )
    .bind(&q.date)
    .bind(&q.time)
    .fetch_optional(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "available": existing.is_none() })))
}

pub async fn create_booking(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<CreateBookingPayload>,
) -> Result<(StatusCode, Json<BookingRow>), (StatusCode, Json<ApiError>)> {
    if payload.service.trim().is_empty()
        || payload.name.trim().is_empty()
        || payload.email.trim().is_empty()
        || payload.phone.trim().is_empty()
    {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(ApiError::new("Data booking belum lengkap.")),
        ));
    }

    let closed = is_slot_closed(&payload.date, &payload.time)
        .map_err(|m| (StatusCode::BAD_REQUEST, Json(ApiError::new(m))))?;
    if closed {
        return Err((
            StatusCode::BAD_REQUEST,
            Json(ApiError::new(
                "Maaf, salon libur atau tutup pada jadwal yang Anda pilih (Kamis, Sabtu & Tanggal Merah Libur; Minggu buka 13:00–19:00).",
            )),
        ));
    }

    // Prefer authenticated user sub when Bearer token is present
    let authed_sub = state.auth.verify_bearer(&headers).await.ok().map(|u| u.sub);
    let final_user_id = authed_sub.or(payload.user_id);

    let insert_res = sqlx::query_as::<_, BookingRow>(
        "INSERT INTO public.bookings (service_id, date, time, name, email, phone, status, user_id, stylist, attachment_url, attachment_key)
         VALUES ($1, $2, $3, $4, $5, $6, 'pending', $7, $8, $9, $10)
         RETURNING id, service_id, date, time, name, email, phone, status, user_id, stylist, attachment_url, attachment_key, created_at",
    )
    .bind(payload.service.trim())
    .bind(payload.date.trim())
    .bind(payload.time.trim())
    .bind(payload.name.trim())
    .bind(payload.email.trim().to_lowercase())
    .bind(payload.phone.trim())
    .bind(&final_user_id)
    .bind(payload.stylist.unwrap_or_else(|| "Shiny Team".to_string()))
    .bind(&payload.attachment_url)
    .bind(&payload.attachment_key)
    .fetch_one(&state.db)
    .await;

    let booking = match insert_res {
        Ok(b) => b,
        Err(e) => {
            let msg = e.to_string();
            if msg.contains("idx_bookings_active_slot") || msg.contains("duplicate key") {
                return Err((
                    StatusCode::CONFLICT,
                    Json(ApiError::new(format!(
                        "Maaf! Slot {} pada {} baru saja dipesan oleh orang lain. Silakan pilih waktu lain.",
                        payload.time, payload.date
                    ))),
                ));
            }
            return Err((
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(ApiError::new(format!("Gagal menyimpan booking: {msg}"))),
            ));
        }
    };

    // Upsert customer profile cleanly for CRM tracking
    let profile_id = final_user_id.unwrap_or_else(|| Uuid::new_v4().to_string());
    let _ = sqlx::query(
        "INSERT INTO public.profiles (id, email, name, phone)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE SET
           name = COALESCE(EXCLUDED.name, public.profiles.name),
           phone = COALESCE(EXCLUDED.phone, public.profiles.phone)",
    )
    .bind(&profile_id)
    .bind(payload.email.trim().to_lowercase())
    .bind(payload.name.trim())
    .bind(payload.phone.trim())
    .execute(&state.db)
    .await;

    Ok((StatusCode::CREATED, Json(booking)))
}

pub async fn get_my_bookings(
    State(state): State<AppState>,
    headers: HeaderMap,
) -> Result<Json<Vec<BookingRow>>, (StatusCode, Json<ApiError>)> {
    let mut user = state
        .auth
        .verify_bearer(&headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    if user.email.is_none() {
        let neon_email: Option<(String,)> =
            sqlx::query_as("SELECT email FROM neon_auth.\"user\" WHERE id = $1 LIMIT 1")
                .bind(&user.sub)
                .fetch_optional(&state.db)
                .await
                .ok()
                .flatten();
        if let Some((em,)) = neon_email {
            user.email = Some(em);
        }
    }

    let email_lower = user.email.unwrap_or_default().to_lowercase();
    let mut rows = sqlx::query_as::<_, BookingRow>(
        "SELECT id, service_id, date, time, name, email, phone, status, user_id, stylist, attachment_url, attachment_key, created_at
         FROM public.bookings
         WHERE user_id = $1 OR ($2 <> '' AND lower(email) = $2)
         ORDER BY created_at DESC",
    )
    .bind(&user.sub)
    .bind(&email_lower)
    .fetch_all(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    attach_signed_urls(&state, &mut rows);
    Ok(Json(rows))
}

pub async fn admin_list_bookings(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(q): Query<AdminBookingsQuery>,
) -> Result<Json<Vec<BookingRow>>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let status = q.status.unwrap_or_else(|| "all".to_string());
    let mut rows = if status == "all" || status.is_empty() {
        sqlx::query_as::<_, BookingRow>(
            "SELECT id, service_id, date, time, name, email, phone, status, user_id, stylist, attachment_url, attachment_key, created_at
             FROM public.bookings ORDER BY created_at DESC",
        )
        .fetch_all(&state.db)
        .await
    } else {
        sqlx::query_as::<_, BookingRow>(
            "SELECT id, service_id, date, time, name, email, phone, status, user_id, stylist, attachment_url, attachment_key, created_at
             FROM public.bookings WHERE status = $1 ORDER BY created_at DESC",
        )
        .bind(&status)
        .fetch_all(&state.db)
        .await
    }
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    attach_signed_urls(&state, &mut rows);
    Ok(Json(rows))
}

pub async fn admin_update_booking(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpdateBookingPayload>,
) -> Result<Json<BookingRow>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    let row = sqlx::query_as::<_, BookingRow>(
        "UPDATE public.bookings
         SET status = COALESCE($1, status),
             date = COALESCE($2, date),
             time = COALESCE($3, time),
             service_id = COALESCE($4, service_id),
             stylist = COALESCE($5, stylist),
             name = COALESCE($6, name),
             phone = COALESCE($7, phone),
             email = COALESCE($8, email)
         WHERE id = $9
         RETURNING id, service_id, date, time, name, email, phone, status, user_id, stylist, attachment_url, attachment_key, created_at",
    )
    .bind(&payload.status)
    .bind(&payload.date)
    .bind(&payload.time)
    .bind(&payload.service_id)
    .bind(&payload.stylist)
    .bind(&payload.name)
    .bind(&payload.phone)
    .bind(&payload.email)
    .bind(id)
    .fetch_one(&state.db)
    .await
    .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(row))
}

pub async fn admin_delete_booking(
    State(state): State<AppState>,
    headers: HeaderMap,
    Path(id): Path<Uuid>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    sqlx::query("DELETE FROM public.bookings WHERE id = $1")
        .bind(id)
        .execute(&state.db)
        .await
        .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;

    Ok(Json(json!({ "success": true })))
}

pub async fn admin_bulk_delete_bookings(
    State(state): State<AppState>,
    headers: HeaderMap,
    Json(payload): Json<BulkDeletePayload>,
) -> Result<Json<Value>, (StatusCode, Json<ApiError>)> {
    require_admin(&state.auth, &state.db, &headers)
        .await
        .map_err(|(s, m)| (s, Json(ApiError::new(m))))?;

    if !payload.ids.is_empty() {
        sqlx::query("DELETE FROM public.bookings WHERE id = ANY($1)")
            .bind(&payload.ids)
            .execute(&state.db)
            .await
            .map_err(|e| (StatusCode::INTERNAL_SERVER_ERROR, Json(ApiError::new(e.to_string()))))?;
    }

    Ok(Json(json!({ "success": true })))
}
