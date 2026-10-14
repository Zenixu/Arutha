-- Arutha — undian tarot harian + misi harian yang kedaluwarsa
-- (Fase 5 lanjutan: keputusan #50 dan #51 di PRD)

-- ── Undian tarot harian ───────────────────────────────────
-- Satu baris per pengguna per hari. Kartunya diundi acak lalu DISIMPAN, jadi
-- kartu yang sama tampil lagi sepanjang hari (walau halaman dimuat berkali-kali)
-- dan berganti esok hari. UNIQUE (user_id, tanggal) yang menjaganya.
CREATE TABLE arutha_tarot_draw (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    tanggal    DATE NOT NULL,
    nomor      INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, tanggal)
);

-- ── Misi harian yang terlewat ─────────────────────────────
-- Misi harian yang tidak dikerjakan sampai harinya lewat ditandai 'expired'
-- (bukan dibiarkan 'active' selamanya), dan dimensinya diturunkan sekali saja.
-- Kolom `penalty_applied` memastikan penalti tidak pernah dihitung dua kali.
ALTER TABLE arutha_quest_log DROP CONSTRAINT IF EXISTS arutha_quest_log_status_check;
ALTER TABLE arutha_quest_log ADD CONSTRAINT arutha_quest_log_status_check
    CHECK (status IN ('active', 'completed', 'claimed', 'expired'));
ALTER TABLE arutha_quest_log ADD COLUMN penalty_applied BOOLEAN NOT NULL DEFAULT false;

-- Mempercepat pencarian misi harian yang belum ditandai kedaluwarsa.
CREATE INDEX idx_quest_log_kedaluwarsa
    ON arutha_quest_log (user_id, type, status)
    WHERE penalty_applied = false;
