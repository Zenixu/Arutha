-- Arutha — jalur masuk Google & onboarding
--
-- Menambah: nama tampilan, tanggal lahir, penanda onboarding selesai, identitas
-- Google, dan riwayat jawaban onboarding. Kolom `archetype` serta `zodiac` pada
-- character_profile sudah ada sejak skema awal dan baru sekarang benar-benar diisi.

-- Kata sandi tidak lagi wajib: pengguna yang masuk lewat Google tidak punya
-- kata sandi sama sekali (tidak ada nilai tiruan yang disimpan).
ALTER TABLE arutha_user ALTER COLUMN password_hash DROP NOT NULL;

ALTER TABLE arutha_user
    ADD COLUMN name         TEXT,
    ADD COLUMN birth_date   DATE,
    ADD COLUMN google_id    TEXT UNIQUE,
    ADD COLUMN avatar_url   TEXT,
    ADD COLUMN onboarded_at TIMESTAMPTZ;

-- Jawaban onboarding disimpan supaya hasil analisis AI bisa ditelusuri,
-- ditampilkan ulang, dan tidak perlu ditanyakan dua kali.
CREATE TABLE onboarding_answer (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    question_id TEXT NOT NULL,
    answer      TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_onboarding_answer_user ON onboarding_answer (user_id);
