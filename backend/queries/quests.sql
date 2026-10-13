-- name: ListQuestsByUser :many
SELECT * FROM arutha_quest_log
WHERE user_id = $1
ORDER BY created_at DESC;

-- name: ListQuestsByUserAndType :many
SELECT * FROM arutha_quest_log
WHERE user_id = $1 AND type = $2
ORDER BY created_at DESC;

-- name: GetQuestByID :one
SELECT * FROM arutha_quest_log WHERE id = $1 AND user_id = $2;

-- name: CreateQuest :one
INSERT INTO arutha_quest_log (user_id, title, description, type, dimension, xp_reward)
VALUES ($1, $2, $3, $4, $5, $6)
RETURNING *;

-- name: CompleteQuest :one
UPDATE arutha_quest_log
SET status = 'completed', completed_at = now()
WHERE id = $1 AND user_id = $2 AND status = 'active'
RETURNING *;

-- name: SetQuestXP :one
-- Dipakai saat AI menilai bukti misi kurang meyakinkan: misi tetap selesai,
-- tetapi hadiah XP dikurangi (bukan ditolak) agar pengguna tidak pernah terhambat.
UPDATE arutha_quest_log
SET xp_reward = $3
WHERE id = $1 AND user_id = $2 AND status = 'active'
RETURNING *;

-- name: ClaimQuest :one
UPDATE arutha_quest_log
SET status = 'claimed'
WHERE id = $1 AND user_id = $2 AND status = 'completed'
RETURNING *;
