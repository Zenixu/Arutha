-- name: DaftarSurat :many
-- Seluruh surat satu pengguna, terbaru di atas. Jumlah surat belum dibaca ikut
-- dihitung di sini sebagai sub-query (tanpa batas `batas`), jadi kotak surat
-- cukup satu perjalanan ke database.
SELECT
    m.id, m.title, m.body, m.kind, m.is_read, m.created_at,
    (SELECT count(*)::int FROM arutha_mail x
      WHERE x.user_id = m.user_id AND x.is_read = false) AS belum_dibaca
FROM arutha_mail m
WHERE m.user_id = sqlc.arg(user_id)
ORDER BY m.created_at DESC
LIMIT sqlc.arg(batas)::int;

-- name: BacaSurat :one
-- Menandai satu surat sudah dibaca. user_id ikut di WHERE supaya surat milik
-- pengguna lain tidak bisa dibuka hanya dengan menebak id-nya.
UPDATE arutha_mail
SET is_read = true
WHERE id = sqlc.arg(id) AND user_id = sqlc.arg(user_id)
RETURNING *;

-- name: BacaSemuaSurat :exec
UPDATE arutha_mail
SET is_read = true
WHERE user_id = sqlc.arg(user_id) AND is_read = false;

-- name: KirimSuratKeSemua :one
-- Aksi admin: satu surat untuk seluruh pengguna dalam SATU perintah, bukan
-- satu perintah per pengguna.
WITH penerima AS (
    INSERT INTO arutha_mail (user_id, title, body, kind)
    SELECT u.id, sqlc.arg(judul), sqlc.arg(isi), 'admin'
    FROM arutha_user u
    RETURNING id
)
SELECT count(*)::int AS terkirim FROM penerima;

-- name: HapusSurat :execrows
-- Menghapus satu surat milik pengguna. `is_read = true` ikut di WHERE supaya
-- surat yang belum sempat dibaca tidak bisa hilang tanpa jejak — tombol hapus
-- memang baru muncul setelah suratnya dibuka.
DELETE FROM arutha_mail
WHERE id = sqlc.arg(id) AND user_id = sqlc.arg(user_id) AND is_read = true;

-- name: HapusSuratDibaca :execrows
-- Membersihkan seluruh surat yang sudah dibaca. Ini yang dipakai tombol
-- "Hapus yang sudah dibaca" — surat belum dibaca tidak ikut terhapus.
DELETE FROM arutha_mail
WHERE user_id = sqlc.arg(user_id) AND is_read = true;
