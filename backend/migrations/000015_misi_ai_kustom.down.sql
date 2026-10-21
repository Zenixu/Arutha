DROP INDEX IF EXISTS idx_quest_berkala_aktif;
ALTER TABLE arutha_quest_log DROP COLUMN IF EXISTS durasi_hari, DROP COLUMN IF EXISTS konsekuensi;
