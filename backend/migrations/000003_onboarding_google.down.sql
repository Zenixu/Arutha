DROP TABLE IF EXISTS onboarding_answer;

ALTER TABLE arutha_user
    DROP COLUMN IF EXISTS onboarded_at,
    DROP COLUMN IF EXISTS avatar_url,
    DROP COLUMN IF EXISTS google_id,
    DROP COLUMN IF EXISTS birth_date,
    DROP COLUMN IF EXISTS name;

-- Kembalikan kata sandi sebagai kolom wajib (isi nilai kosong dulu supaya
-- baris milik pengguna Google tidak melanggar aturan NOT NULL).
UPDATE arutha_user SET password_hash = '' WHERE password_hash IS NULL;
ALTER TABLE arutha_user ALTER COLUMN password_hash SET NOT NULL;
