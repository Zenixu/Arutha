-- name: CreateCharacterProfile :one
INSERT INTO character_profile (user_id)
VALUES ($1)
RETURNING *;

-- name: GetCharacterProfile :one
SELECT * FROM character_profile WHERE user_id = $1;
