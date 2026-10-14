-- Membatalkan migrasi 000009.

DROP INDEX IF EXISTS idx_quest_log_kedaluwarsa;

-- Kembalikan misi kedaluwarsa ke status yang dikenal batasan lama sebelum
-- batasannya dipasang ulang, supaya migrasi ini tidak pernah gagal di tengah.
UPDATE arutha_quest_log SET status = 'active' WHERE status = 'expired';

ALTER TABLE arutha_quest_log DROP COLUMN IF EXISTS penalty_applied;
ALTER TABLE arutha_quest_log DROP CONSTRAINT IF EXISTS arutha_quest_log_status_check;
ALTER TABLE arutha_quest_log ADD CONSTRAINT arutha_quest_log_status_check
    CHECK (status IN ('active', 'completed', 'claimed'));

DROP TABLE IF EXISTS arutha_tarot_draw;
