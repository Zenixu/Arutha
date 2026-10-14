-- name: CreateUser :one
INSERT INTO arutha_user (username, email, password_hash, name, birth_date)
VALUES ($1, $2, $3, $4, $5)
RETURNING *;

-- name: GetUserByEmail :one
SELECT * FROM arutha_user WHERE email = $1;

-- name: GetUserByID :one
SELECT * FROM arutha_user WHERE id = $1;

-- name: UpdateProfile :one
-- Hanya username yang diubah di sini. Nama panggilan punya jalur sendiri
-- (SetUserName) karena jumlah pergantiannya dibatasi 3 kali per 7 hari.
UPDATE arutha_user
SET username = $2, updated_at = now()
WHERE id = $1
RETURNING *;

-- name: AddXP :one
UPDATE arutha_user
SET xp = xp + $2, updated_at = now()
WHERE id = $1
RETURNING *;

-- name: SetLevel :one
UPDATE arutha_user
SET level = $2, updated_at = now()
WHERE id = $1
RETURNING *;

-- name: SetStreak :one
UPDATE arutha_user
SET streak = $2, last_active = now()::date, updated_at = now()
WHERE id = $1
RETURNING *;

-- name: CountUsers :one
SELECT count(*) FROM arutha_user;

-- name: CreateGoogleUser :one
-- Pengguna yang masuk lewat Google tidak punya kata sandi (password_hash NULL).
INSERT INTO arutha_user (username, email, google_id, avatar_url, name)
VALUES ($1, $2, $3, $4, $5)
RETURNING *;

-- name: GetUserByGoogleID :one
SELECT * FROM arutha_user WHERE google_id = $1;

-- name: LinkGoogleAccount :one
-- Menyambungkan akun Google ke akun yang sudah ada (email sama).
UPDATE arutha_user
SET google_id  = $2,
    avatar_url = COALESCE($3, avatar_url),
    name       = COALESCE(name, $4),
    updated_at = now()
WHERE id = $1
RETURNING *;

-- name: CompleteOnboarding :one
UPDATE arutha_user
SET name         = $2,
    birth_date   = $3,
    onboarded_at = now(),
    updated_at   = now()
WHERE id = $1
RETURNING *;

-- name: MarkTutorialDone :one
-- Menandai tutorial dasar sudah dilihat. Dipanggil saat pengguna menekan
-- "Selesai" maupun "Lewati tutorial" di dashboard pertama kalinya.
UPDATE arutha_user
SET tutorial_at = now(), updated_at = now()
WHERE id = $1
RETURNING *;
