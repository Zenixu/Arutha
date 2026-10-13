-- name: CreateCharacterProfile :one
INSERT INTO character_profile (user_id)
VALUES ($1)
RETURNING *;

-- name: GetCharacterProfile :one
SELECT * FROM character_profile WHERE user_id = $1;

-- name: UpdateCharacterStats :one
UPDATE character_profile
SET jiwa = $2, raga = $3, harta = $4, ilmu = $5, karma = $6, updated_at = now()
WHERE user_id = $1
RETURNING *;

-- name: SetCharacterIdentity :one
-- Mengisi arketipe (hasil analisis onboarding) dan rasi bintang (dari tanggal lahir).
UPDATE character_profile
SET archetype = $2, zodiac = $3, updated_at = now()
WHERE user_id = $1
RETURNING *;
