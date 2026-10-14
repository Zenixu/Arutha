-- Arutha — jatah misi AI harian, misi tambahan, dan tutorial per halaman
-- (keputusan #70–#73 di PRD)

-- ── Asal-usul misi ────────────────────────────────────────
-- 'starter' misi bawaan saat pertama masuk, 'ai' misi buatan AI (tombol
-- "Buat misi dengan AI"), 'penalti' misi tambahan ringan yang diberikan karena
-- misi harian terlewat. Kolom ini yang membuat dua aturan baru bisa ditegakkan
-- tanpa tabel tambahan: jatah misi AI sehari sekali, dan paling banyak satu
-- misi tambahan yang masih berjalan.
ALTER TABLE arutha_quest_log ADD COLUMN IF NOT EXISTS sumber TEXT NOT NULL DEFAULT 'starter';
ALTER TABLE arutha_quest_log DROP CONSTRAINT IF EXISTS arutha_quest_log_sumber_check;
ALTER TABLE arutha_quest_log ADD CONSTRAINT arutha_quest_log_sumber_check
    CHECK (sumber IN ('starter', 'ai', 'penalti'));

-- Mempercepat dua pemeriksaan yang berjalan di jalur yang sering dibuka:
-- "sudah pakai jatah misi AI hari ini?" dan "ada misi tambahan yang belum
-- selesai?". Indeks kedua sengaja parsial karena barisnya sedikit.
CREATE INDEX IF NOT EXISTS idx_quest_log_sumber_hari
    ON arutha_quest_log (user_id, sumber, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quest_log_penalti_aktif
    ON arutha_quest_log (user_id) WHERE sumber = 'penalti' AND status = 'active';

-- ── Tutorial per halaman ──────────────────────────────────
-- Satu baris per halaman yang tutorialnya sudah dilihat (dijalani atau
-- dilewati). Sebelumnya hanya dashboard yang punya penanda
-- (`arutha_user.tutorial_at`), sehingga halaman lain tidak pernah
-- memperkenalkan dirinya kepada pengguna baru.
CREATE TABLE IF NOT EXISTS arutha_tutorial (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    halaman      TEXT NOT NULL,
    selesai_pada TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, halaman)
);

-- Pengguna yang sudah melewati tutorial dashboard tidak perlu menontonnya lagi
-- setelah penandanya pindah ke tabel ini.
INSERT INTO arutha_tutorial (user_id, halaman, selesai_pada)
SELECT id, 'dashboard', tutorial_at FROM arutha_user WHERE tutorial_at IS NOT NULL
ON CONFLICT (user_id, halaman) DO NOTHING;
