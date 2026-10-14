-- Pembatalan 000010: buang penanda tutorial per halaman, lalu kembalikan
-- tabel misi ke bentuk sebelumnya.

DROP TABLE IF EXISTS arutha_tutorial;

DROP INDEX IF EXISTS idx_quest_log_penalti_aktif;
DROP INDEX IF EXISTS idx_quest_log_sumber_hari;

ALTER TABLE arutha_quest_log DROP CONSTRAINT IF EXISTS arutha_quest_log_sumber_check;
ALTER TABLE arutha_quest_log DROP COLUMN IF EXISTS sumber;
