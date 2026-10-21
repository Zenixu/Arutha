-- name: SimpanToken :exec
-- Menyimpan token FCM satu perangkat. `ON CONFLICT` menimpa user_id lama:
-- token yang berpindah akun tidak pernah tertinggal sebagai milik akun sebelumnya.
INSERT INTO arutha_device_token (token, user_id)
VALUES (sqlc.arg(token), sqlc.arg(user_id))
ON CONFLICT (token) DO UPDATE
  SET user_id = EXCLUDED.user_id, updated_at = now();

-- name: HapusToken :exec
-- Dipanggil saat keluar: token yang sudah tidak dipakai ditutup dari luar,
-- jadi perangkat lama berhenti menerima surat untuk akun yang sudah pindah.
DELETE FROM arutha_device_token
WHERE token = sqlc.arg(token);

-- name: TokenPengguna :many
-- Token satu akun — bisa lebih dari satu bila pengguna punya beberapa perangkat.
SELECT token FROM arutha_device_token
WHERE user_id = sqlc.arg(user_id);

-- name: SemuaToken :many
-- Dipakai pengumuman menyeluruh (misal surat ke seluruh pengguna).
SELECT token FROM arutha_device_token;
