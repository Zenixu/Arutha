-- name: CreateNameChange :one
INSERT INTO arutha_name_change (user_id, old_name, new_name)
VALUES ($1, $2, $3)
RETURNING *;

-- name: GantiNamaBersyarat :one
-- Mengganti nama panggilan HANYA bila jatah mingguan masih ada, dalam satu
-- perjalanan ke database.
--
-- Syarat jatah ikut ditulis di dalam WHERE, jadi tidak ada jeda antara
-- "memeriksa" dan "menulis" yang bisa dipakai dua permintaan hampir bersamaan
-- untuk memakai jatah yang sama. Bila tidak ada baris yang kembali, artinya
-- nama tidak berubah atau jatahnya sudah habis (dibedakan lewat StatusGantiNama).
UPDATE arutha_user u
SET name = sqlc.arg(nama), updated_at = now()
FROM arutha_user lama
WHERE u.id = sqlc.arg(id) AND lama.id = sqlc.arg(id)
  AND u.name IS DISTINCT FROM sqlc.arg(nama)
  AND (SELECT count(*) FROM arutha_name_change nc
        WHERE nc.user_id = u.id AND nc.changed_at >= now() - interval '7 days') < sqlc.arg(batas)::int
RETURNING u.id, u.name AS nama_baru, lama.name AS nama_lama;

-- name: StatusGantiNama :one
-- Nama yang sedang dipakai, pemakaian jatah dalam 7 hari terakhir, dan kapan
-- jatah paling awal kembali. Satu baris hasil, satu perjalanan ke database.
SELECT u.name AS nama_sekarang,
       (SELECT count(*)::int FROM arutha_name_change nc
         WHERE nc.user_id = u.id AND nc.changed_at >= now() - interval '7 days') AS terpakai,
       (SELECT min(nc.changed_at)::timestamptz FROM arutha_name_change nc
         WHERE nc.user_id = u.id AND nc.changed_at >= now() - interval '7 days') AS paling_awal
FROM arutha_user u
WHERE u.id = $1;
