DROP INDEX IF EXISTS idx_name_change_user_time;
DROP TABLE IF EXISTS arutha_name_change;

ALTER TABLE arutha_quest_log
    DROP COLUMN IF EXISTS proof,
    DROP COLUMN IF EXISTS proof_image_url,
    DROP COLUMN IF EXISTS proof_verdict,
    DROP COLUMN IF EXISTS proof_feedback;
