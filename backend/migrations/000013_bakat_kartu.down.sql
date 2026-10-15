ALTER TABLE arutha_talent_roll
    DROP CONSTRAINT IF EXISTS arutha_talent_roll_tukar_check;

ALTER TABLE arutha_talent_roll
    DROP COLUMN IF EXISTS sebelum;

ALTER TABLE arutha_talent_roll
    DROP COLUMN IF EXISTS tukar;
