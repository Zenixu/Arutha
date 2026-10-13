-- Query untuk mesin AI Arutha: cache jawaban, riwayat obrolan, dan jurnal suasana hati.

-- name: GetAICache :one
SELECT response FROM ai_cache
WHERE cache_key = $1 AND (expires_at IS NULL OR expires_at > now());

-- name: UpsertAICache :exec
INSERT INTO ai_cache (cache_key, response, expires_at)
VALUES ($1, $2, $3)
ON CONFLICT (cache_key) DO UPDATE
SET response = EXCLUDED.response, expires_at = EXCLUDED.expires_at;

-- name: DeleteExpiredAICache :exec
DELETE FROM ai_cache
WHERE expires_at IS NOT NULL AND expires_at <= now();

-- name: CreateChatLog :one
INSERT INTO chat_logs (user_id, mode, message, response)
VALUES ($1, $2, $3, $4)
RETURNING *;

-- name: ListChatLogs :many
SELECT * FROM chat_logs
WHERE user_id = $1
ORDER BY created_at DESC
LIMIT $2;

-- name: CreateMoodEntry :one
INSERT INTO arutha_mood_journal (user_id, mood, note)
VALUES ($1, $2, $3)
RETURNING *;

-- name: ListMoodEntries :many
SELECT * FROM arutha_mood_journal
WHERE user_id = $1
ORDER BY created_at DESC
LIMIT $2;

-- name: CountActiveQuests :one
SELECT count(*) FROM arutha_quest_log
WHERE user_id = $1 AND status = 'active';
