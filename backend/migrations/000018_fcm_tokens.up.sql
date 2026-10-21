-- Token perangkat FCM.
--
-- Satu baris = satu token. Token bisa berpindah tangan saat aplikasi dipasang
-- ulang di perangkat yang sama, jadi kunci utamanya token (bukan user_id) dan
-- user_id-nya ditimpa lewat ON CONFLICT — tidak pernah ada dua akun memegang
-- satu token, dan token lama milik akun sebelumnya otomatis lepas.
CREATE TABLE arutha_device_token (
    token      text PRIMARY KEY,
    user_id    uuid NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    platform   text NOT NULL DEFAULT 'android',
    updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX arutha_device_token_user_idx ON arutha_device_token (user_id);

-- Migrasi 000017 menyalakan RLS untuk semua tabel public, tetapi perulangannya
-- berjalan sekali saat migrasi itu diterapkan. Tabel yang lahir setelahnya
-- (seperti ini) tidak ikut, jadi ulangi untuk seluruh tabel — aman dijalankan
-- berkali-kali dan tidak mengubah perilaku tabel yang sudah terlindungi.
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
