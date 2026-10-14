-- name: SetUserName :one
-- Mengubah nama panggilan. Batas 3 kali per 7 hari ditegakkan di handler,
-- bukan di sini, supaya pesan ke pengguna bisa menjelaskan sisa kuotanya.
UPDATE arutha_user
SET name = $2, updated_at = now()
WHERE id = $1
RETURNING *;

-- name: ListNameChangesSince :many
-- Riwayat ganti nama dalam jendela waktu tertentu, dari yang paling lama.
-- Dipakai untuk menghitung sisa kuota mingguan dan kapan kuota kembali penuh.
SELECT changed_at FROM arutha_name_change
WHERE user_id = $1 AND changed_at >= $2
ORDER BY changed_at ASC;

-- name: CreateNameChange :one
INSERT INTO arutha_name_change (user_id, old_name, new_name)
VALUES ($1, $2, $3)
RETURNING *;
