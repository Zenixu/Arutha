-- Batal: konsol admin
--
-- Urutannya dibalik dari 000012_admin.up.sql. Kolom jejak dihapus lebih dulu,
-- lalu constraint undian dikembalikan ke bentuk semula. Bila ada bakat
-- pemberian admin (sumber = 'admin') di tabel undian, pengembalian indeks unik
-- akan gagal — hapus dulu baris tersebut sebelum menjalankan ini.

DROP TABLE IF EXISTS arutha_admin_action;

DROP INDEX IF EXISTS idx_talent_roll_user;

DROP INDEX IF EXISTS idx_talent_roll_unik;
CREATE UNIQUE INDEX IF NOT EXISTS idx_talent_roll_unik
    ON arutha_talent_roll (user_id, level, urutan);

ALTER TABLE arutha_talent_roll DROP CONSTRAINT IF EXISTS arutha_talent_roll_level_check;
ALTER TABLE arutha_talent_roll DROP CONSTRAINT IF EXISTS arutha_talent_roll_urutan_check;

ALTER TABLE arutha_talent_roll DROP COLUMN IF EXISTS sumber;

ALTER TABLE arutha_talent_roll
    ADD CONSTRAINT arutha_talent_roll_level_check CHECK (level >= 2),
    ADD CONSTRAINT arutha_talent_roll_urutan_check CHECK (urutan BETWEEN 1 AND 3);

DROP INDEX IF EXISTS idx_gqs_status;
DROP INDEX IF EXISTS idx_gqs_satu_menunggu;

ALTER TABLE arutha_global_quest_submissions
    DROP COLUMN IF EXISTS xp_awarded,
    DROP COLUMN IF EXISTS admin_note,
    DROP COLUMN IF EXISTS reviewed_by,
    DROP COLUMN IF EXISTS reviewed_at;

ALTER TABLE arutha_global_quests
    DROP COLUMN IF EXISTS created_by,
    DROP COLUMN IF EXISTS min_level,
    DROP COLUMN IF EXISTS dimension;
