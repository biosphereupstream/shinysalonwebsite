-- Shiny Salon v2 — Neon Postgres Schema & Seed Data
-- Idempotent migration safe to run multiple times

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Services Catalog
CREATE TABLE IF NOT EXISTS public.services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  price_from INTEGER NOT NULL,
  price_to INTEGER,
  description TEXT,
  duration_minutes INTEGER DEFAULT 60,
  duration_minutes_to INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_services_active_category ON public.services (is_active, category);

-- 2. Bookings
CREATE TABLE IF NOT EXISTS public.bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id TEXT NOT NULL,
  date TEXT NOT NULL,
  time TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  user_id TEXT,
  stylist TEXT,
  attachment_url TEXT,
  attachment_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_bookings_date_time ON public.bookings (date, time);
CREATE INDEX IF NOT EXISTS idx_bookings_user_id ON public.bookings (user_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings (status);

-- Prevent double-booking active slots atomically at DB level
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_active_slot
  ON public.bookings (date, time)
  WHERE status IN ('pending', 'confirmed');

-- 3. CMS Site Content
CREATE TABLE IF NOT EXISTS public.site_content (
  id TEXT PRIMARY KEY,
  section TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'text',
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_site_content_section ON public.site_content (section);

-- 4. Gallery Items
CREATE TABLE IF NOT EXISTS public.gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL,
  image_url TEXT NOT NULL,
  storage_path TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_gallery_items_created ON public.gallery_items (created_at DESC);

-- 5. Contact Submissions
CREATE TABLE IF NOT EXISTS public.contact_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Admin Users
CREATE TABLE IF NOT EXISTS public.admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Customer Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  phone TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- =========================================================================
-- SEED INITIAL DATA (idempotent — only inserts if empty / ON CONFLICT DO NOTHING)
-- =========================================================================

-- Initial Admins
INSERT INTO public.admin_users (email) VALUES
  ('anisa.ardiansari@gmail.com'),
  ('biosphere.upstream@gmail.com')
ON CONFLICT (email) DO NOTHING;

-- Seed Services only when table is empty
INSERT INTO public.services (category, name, price_from, price_to, description, duration_minutes, duration_minutes_to, is_active)
SELECT * FROM (VALUES
  -- Hair Treatment (fixed prices)
  ('Hair Treatment', 'Cuci + Blow + Tonic+Vit', 35000, 35000, 'Perawatan dasar cuci rambut, blow, tonic, dan vitamin.', 45, NULL::integer, true),
  ('Hair Treatment', 'Cut + Cuci + Blow + Tonic & Vit', 50000, 50000, 'Paket lengkap potong rambut dengan perawatan cuci, blow, tonic, dan vitamin.', 60, NULL::integer, true),
  ('Hair Treatment', 'Cuci + Catok Lurus', 50000, 50000, 'Cuci rambut dan styling catok lurus halus berkilau.', 45, NULL::integer, true),
  ('Hair Treatment', 'Cuci + Catok Curly', 65000, 65000, 'Cuci rambut dan styling catok curly elegan tahan lama.', 60, NULL::integer, true),
  ('Hair Treatment', 'Creambath', 70000, 70000, 'Creambath relaksasi untuk menyegarkan rambut dan kulit kepala.', 60, NULL::integer, true),
  ('Hair Treatment', 'Hair Mask', 80000, 80000, 'Masker rambut intensif untuk nutrisi mendalam.', 60, NULL::integer, true),
  ('Hair Treatment', 'Hair Mask Keratin', 90000, 90000, 'Masker rambut diperkaya keratin untuk rambut lebih halus dan sehat.', 75, NULL::integer, true),
  ('Hair Treatment', 'Hair Spa Keratin', 100000, 100000, 'Spa rambut eksklusif dengan keratin untuk hasil lembut maksimal.', 90, NULL::integer, true),
  -- Hair Coloring (price & duration ranges)
  ('Hair Coloring', 'Seluruh Rambut', 150000, 250000, 'Pewarnaan seluruh rambut dengan cat premium. Harga aktual disesuaikan panjang rambut.', 90, 150, true),
  ('Hair Coloring', 'Peekaboo / Highlight', 250000, 350000, 'Teknik pewarnaan peekaboo atau highlight stylish. Harga aktual disesuaikan panjang rambut.', 120, 180, true),
  ('Hair Coloring', 'Ombre', 280000, 480000, 'Pewarnaan ombre bergradasi indah dan dimensi mewah. Harga aktual disesuaikan panjang rambut.', 120, 180, true),
  ('Hair Coloring', 'Bleaching', 150000, 300000, 'Proses bleaching seluruh rambut secara aman sesuai panjang rambut.', 90, 150, true),
  -- Keratin Treat (price & duration ranges)
  ('Keratin Treat', 'Smoothing Keratin', 300000, 600000, 'Perawatan keratin smoothing untuk rambut lurus, halus, dan berkilau seperti sutra. Harga sesuai panjang & kondisi rambut.', 150, 210, true),
  ('Keratin Treat', 'Filler Keratin', 350000, 650000, 'Filler keratin untuk memulihkan kekuatan, kelembutan, dan struktur rambut rusak. Harga sesuai panjang & kondisi rambut.', 90, 150, true)
) AS v(category, name, price_from, price_to, description, duration_minutes, duration_minutes_to, is_active)
WHERE NOT EXISTS (SELECT 1 FROM public.services LIMIT 1);

-- Seed Default CMS Content
INSERT INTO public.site_content (id, section, type, value) VALUES
  ('hero_title', 'Hero', 'text', 'Welcome to Shiny Salon'),
  ('hero_subtitle', 'Hero', 'text', 'Luminous Elegance.'),
  ('hero_button_primary', 'Hero', 'text', 'Book an Appointment'),
  ('home_services_title', 'Home_Services', 'text', 'Our Signature Services'),
  ('home_services_subtitle', 'Home_Services', 'text', 'Perawatan rambut mewah dengan sentuhan profesional untuk kilau alami terbaik Anda.'),
  ('home_service_1_title', 'Home_Services', 'text', 'Cut & Blow · Hair Treatment'),
  ('home_service_1_desc', 'Home_Services', 'text', 'Cut, Cuci, Blow, Catok, Creambath, Hair Mask & Hair Spa Keratin.'),
  ('home_service_2_title', 'Home_Services', 'text', 'Keratin Treat'),
  ('home_service_2_desc', 'Home_Services', 'text', 'Perawatan Keratin Smoothing dan Filler untuk rambut lurus sehat berkilau seperti sutra.'),
  ('home_service_3_title', 'Home_Services', 'text', 'Hair Coloring'),
  ('home_service_3_desc', 'Home_Services', 'text', 'Seluruh Rambut, Bleaching, Peekaboo, Highlight, dan Ombre dengan hasil memukau.'),
  ('about_title', 'About', 'text', 'Our Story'),
  ('about_description_1', 'About', 'text', 'Destinasi kecantikan modern dan perawatan rambut eksklusif di Citeureup, Bogor.'),
  ('about_description_2', 'About', 'text', 'Kami memadukan teknik salon profesional, produk keratin & pewarnaan premium, serta suasana hangat untuk hasil rambut sehat berkilau.'),
  ('services_title', 'Services', 'text', 'Layanan Kami'),
  ('services_subtitle', 'Services', 'text', 'Perawatan rambut terbaik dengan harga terjangkau dan hasil berkilau di Shiny Salon.'),
  ('appointment_badge', 'Appointment', 'text', 'Jadwal Real-Time'),
  ('appointment_title', 'Appointment', 'text', 'Ketersediaan Jadwal'),
  ('appointment_subtitle', 'Appointment', 'text', 'Pantau slot yang tersedia minggu ini. Kamis, Sabtu & Tanggal Merah Libur; Minggu buka 13:00–19:00.'),
  ('contact_title', 'Contact', 'text', 'Get in Touch'),
  ('contact_subtitle', 'Contact', 'text', 'Hubungi kami untuk konsultasi perawatan rambut atau reservasi jadwal Anda.'),
  ('contact_address', 'Contact', 'text', 'Puspanegara, Citeureup, Kabupaten Bogor, Jawa Barat 16810'),
  ('contact_hours', 'Contact', 'text', 'Senin, Selasa, Rabu, Jumat: 09:00 - 18:00' || E'\n' || 'Minggu: 13:00 - 19:00' || E'\n' || 'Kamis, Sabtu & Tanggal Merah: Libur'),
  ('contact_whatsapp', 'Contact', 'text', '085811467467'),
  ('contact_email', 'Contact', 'text', 'hello@shinysalon.my.id'),
  ('contact_instagram', 'Contact', 'text', 'https://www.instagram.com/shiny.salonciteureup?igsh=ZmlnMGcwY3d2NXk3')
ON CONFLICT (id) DO NOTHING;

-- Seed Curated Initial Gallery Items if empty
INSERT INTO public.gallery_items (category, image_url, storage_path)
SELECT * FROM (VALUES
  ('hair cuts', 'https://images.unsplash.com/photo-1560066984-138dadb4c035?q=80&w=1000&auto=format&fit=crop', NULL::text),
  ('hair treatment', 'https://images.unsplash.com/photo-1522337660859-02fbefca4702?q=80&w=1000&auto=format&fit=crop', NULL::text),
  ('coloring', 'https://images.unsplash.com/photo-1595476108010-b4d1f10d5e43?q=80&w=1000&auto=format&fit=crop', NULL::text),
  ('smoothing', 'https://images.unsplash.com/photo-1519699047748-de8e457a634e?q=80&w=1000&auto=format&fit=crop', NULL::text),
  ('coloring', 'https://images.unsplash.com/photo-1527799820374-dcf8d9d4a388?q=80&w=1000&auto=format&fit=crop', NULL::text),
  ('hair treatment', 'https://images.unsplash.com/photo-1580618672591-eb180b1a973f?q=80&w=1000&auto=format&fit=crop', NULL::text)
) AS g(category, image_url, storage_path)
WHERE NOT EXISTS (SELECT 1 FROM public.gallery_items LIMIT 1);
