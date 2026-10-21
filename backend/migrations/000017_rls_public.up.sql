-- Row Level Security untuk seluruh tabel di skema public.
--
-- Supabase menandai setiap tabel yang RLS-nya mati sebagai "RLS Disabled in
-- Public" (severitas KRITIS). Tandanya bukan hiasan: kunci `anon` proyek
-- Supabase bersifat publik, jadi siapa pun yang tahu nama proyek bisa membaca
-- dan MENULIS semua tabel lewat PostgREST (https://<ref>.supabase.co/rest/v1/…)
-- tanpa satu baris pun kebijakan. Selama ini tidak ada yang melakukannya hanya
-- karena tidak ada yang tahu — bukan karena tidak bisa.
--
-- Aplikasi Arutha tidak memakai PostgREST sama sekali: web hanya bicara ke
-- backend Go, dan backend menyentuh database lewat DATABASE_URL sebagai
-- `postgres`, yang mempunyai BYPASSRLS. Karena itu menyalakan RLS TANPA
-- kebijakan sama sekali:
--
--   * menutup seluruh permukaan `anon` / `authenticated` (tidak ada satu pun
--     baca-tulis yang lolos), dan
--   * tidak mengubah perilaku aplikasi sedikit pun.
--
-- Bila nanti Supabase Auth dipakai dari klien, tambahkan kebijakan spesifik
-- untuk tabel yang diperlukan — jangan pernah mematikan RLS lagi.
--
-- Perulangan di sini sengaja memakai pg_tables, bukan daftar tertulis: tabel
-- baru otomatis ikut terlindungi, dan migrasi ini tidak perlu diubah setiap
-- kali ada tabel baru.
DO $$
DECLARE
  t record;
BEGIN
  FOR t IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t.tablename);
  END LOOP;
END $$;
