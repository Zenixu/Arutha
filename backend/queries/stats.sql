-- name: ListStatHistory :many
SELECT * FROM stat_history
WHERE user_id = $1
ORDER BY created_at DESC
LIMIT $2;
