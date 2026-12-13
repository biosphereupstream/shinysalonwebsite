# Shiny Salon v2 — 3D Full-Animatic Monorepo (Next.js 16 + Rust Axum + Neon + Vercel)

Monorepo arsitektur modern berkecepatan tinggi untuk **Shiny Salon** ([shinysalon.my.id](https://shinysalon.my.id)).

## Arsitektur Monorepo (`Turborepo` + `pnpm` + `Cargo`)

- **`apps/web`** — **Next.js 16 + React 19 + Turbopack + Tailwind CSS v4**
  - **3D Full-Animatic Scrollytelling (`/`)**: React Three Fiber v9, Three.js, GLSL Silk Hair Shaders, GSAP ScrollTrigger, Lenis Smooth Scroll, 100% Procedural Sculpted 3D `"S"` Emblem (`OptionalGLBModel` ready), Magnetic Buttons, 3D Tilt Cards, & Luminous White/Bright Pink/Gold Metallic Studio Lighting.
  - **Secondary Pages (`/services`, `/appointment`, `/booking`, `/gallery`, `/about`, `/contact`, `/my-bookings`)**: Lightweight 3D ambient header accents, smooth route transitions, multi-choice service booking, real-time schedule availability, & WhatsApp automation.
  - **Admin Panel (`/admin`)**: 8-tab dashboard (Dashboard, Appointment with customer WhatsApp notification, Services with duration range, Gallery, Pelanggan, Pesan Kontak, Web Content CMS, Settings).
- **`apps/api`** — **Rust (`Axum 0.8` + `SQLx` + `vercel_runtime v2` Fluid Compute)**
  - Native Rust REST API terhubung ke **Neon Lakebase Postgres** (`aws-ap-southeast-1` Singapore).
  - Verifikasi **EdDSA (Ed25519) JWKS JWT** dari **Neon Auth** secara native di Rust.
  - Penegakan aturan jadwal tutup (**Kamis, Sabtu, Tanggal Merah 2026, Minggu pagi**) & proteksi *double-booking* atomik di level database.
  - Pure-Rust AWS S3 SigV4 presigning & object cleanup untuk **Neon Object Storage**.
- **`packages/shared`** — `@shiny/shared` (TypeScript types, Indonesian 2026 holidays, WhatsApp link builders).
- **`neon.ts`** — Declarative Neon Infrastructure-as-Code (Lakebase Postgres, Neon Auth, Neon Object Storage buckets `site-assets` & `booking-attachments`).

## Development Commands

```bash
# Install JS/TS monorepo dependencies
pnpm install

# Provision Neon services & run schema migration + seed
neon deploy -y
pnpm db:migrate

# Run Rust Axum API locally (http://127.0.0.1:8080)
cargo run --manifest-path apps/api/Cargo.toml --bin server

# Run Next.js 16 3D Frontend locally (http://localhost:3000)
pnpm --filter @shiny/web dev
```
