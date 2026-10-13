-- name: CreateStatHistory :one
INSERT INTO stat_history (user_id, dimension, value)
VALUES ($1, $2, $3)
RETURNING *;

-- name: ListStatHistory :many
SELECT * FROM stat_history
WHERE user_id = $1
ORDER BY created_at DESC
LIMIT $2;
