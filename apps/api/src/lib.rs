pub mod auth;
pub mod holidays;
pub mod models;
pub mod routes;
pub mod s3;
pub mod state;

use crate::auth::JwksVerifier;
use crate::s3::NeonS3;
use crate::state::AppState;
use axum::{
    http::{header, Method},
    routing::{delete, get, patch, post, put},
    Router,
};
use sqlx::postgres::PgPoolOptions;
use std::time::Duration;
use tower_http::cors::{Any, CorsLayer};

pub async fn build_router() -> Result<Router, Box<dyn std::error::Error + Send + Sync>> {
    let database_url = std::env::var("DATABASE_URL")
        .or_else(|_| std::env::var("DATABASE_URL_UNPOOLED"))
        .expect("DATABASE_URL must be set");

    let db = PgPoolOptions::new()
        .max_connections(5)
        .acquire_timeout(Duration::from_secs(10))
        .connect_lazy(&database_url)?;

    let jwks_url = std::env::var("NEON_AUTH_JWKS_URL").unwrap_or_else(|_| {
        std::env::var("NEON_AUTH_BASE_URL")
            .map(|base| format!("{}/.well-known/jwks.json", base.trim_end_matches('/')))
            .unwrap_or_default()
    });

    let state = AppState {
        db,
        auth: JwksVerifier::new(jwks_url),
        s3: NeonS3::from_env(),
    };

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::PATCH,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([header::AUTHORIZATION, header::CONTENT_TYPE, header::ACCEPT]);

    let app = Router::new()
        .route("/", get(routes::health::health_check))
        .route("/api/v1/health", get(routes::health::health_check))
        // Public
        .route("/api/v1/services", get(routes::services::list_public_services))
        .route("/api/v1/content", get(routes::content::list_content))
        .route("/api/v1/gallery", get(routes::gallery::list_gallery))
        .route("/api/v1/bookings/slots", get(routes::bookings::get_booked_slots))
        .route("/api/v1/bookings/check", get(routes::bookings::check_slot_available))
        .route("/api/v1/bookings", post(routes::bookings::create_booking))
        .route("/api/v1/bookings/my", get(routes::bookings::get_my_bookings))
        .route("/api/v1/contacts", post(routes::contacts::create_contact))
        // Admin
        .route("/api/v1/admin/me", get(routes::admin::admin_me))
        .route("/api/v1/admin/dashboard", get(routes::admin::admin_dashboard))
        .route("/api/v1/admin/bookings", get(routes::bookings::admin_list_bookings))
        .route("/api/v1/admin/bookings/bulk-delete", post(routes::bookings::admin_bulk_delete_bookings))
        .route(
            "/api/v1/admin/bookings/{id}",
            patch(routes::bookings::admin_update_booking).delete(routes::bookings::admin_delete_booking),
        )
        .route(
            "/api/v1/admin/services",
            get(routes::services::admin_list_services).post(routes::services::admin_upsert_service),
        )
        .route(
            "/api/v1/admin/services/{id}/toggle",
            patch(routes::services::admin_toggle_service),
        )
        .route(
            "/api/v1/admin/services/{id}",
            delete(routes::services::admin_delete_service),
        )
        .route(
            "/api/v1/admin/gallery",
            get(routes::gallery::list_gallery).post(routes::gallery::admin_create_gallery),
        )
        .route(
            "/api/v1/admin/gallery/{id}",
            delete(routes::gallery::admin_delete_gallery),
        )
        .route("/api/v1/admin/contacts", get(routes::contacts::admin_list_contacts))
        .route(
            "/api/v1/admin/contacts/{id}",
            patch(routes::contacts::admin_update_contact).delete(routes::contacts::admin_delete_contact),
        )
        .route("/api/v1/admin/content", put(routes::content::admin_upsert_content))
        .route("/api/v1/admin/customers", get(routes::admin::admin_list_customers))
        .route(
            "/api/v1/admin/customers/bulk-delete",
            post(routes::admin::admin_bulk_delete_customers),
        )
        .route(
            "/api/v1/admin/customers/{id}",
            patch(routes::admin::admin_update_customer).delete(routes::admin::admin_delete_customer),
        )
        .route(
            "/api/v1/admin/admins",
            get(routes::admin::admin_list_admins).post(routes::admin::admin_add_admin),
        )
        .route(
            "/api/v1/admin/admins/{id}",
            delete(routes::admin::admin_remove_admin),
        )
        .layer(cors)
        .with_state(state);

    Ok(app)
}
