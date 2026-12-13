use shiny_salon_api::build_router;
use std::net::SocketAddr;

#[tokio::main]
async fn main() {
    let app = build_router().await.expect("failed to build router");
    let port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|p| p.parse().ok())
        .unwrap_or(8080);
    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    println!("Shiny Salon Rust Axum API listening on http://{addr}");
    let listener = tokio::net::TcpListener::bind(addr).await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
