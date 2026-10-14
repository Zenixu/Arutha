-- name: TarotDrawPasti :one
-- Mengambil kartu tarot hari ini; bila belum ada, nomor undian yang dikirim
-- yang dipakai. Bila barisnya SUDAH ada (mis. dua permintaan hampir
-- bersamaan), baris lama yang menang — jadi kartu tidak pernah berubah dalam
-- satu hari. Satu perjalanan ke database, selalu mengembalikan satu baris.
INSERT INTO arutha_tarot_draw (user_id, tanggal, nomor)
VALUES (sqlc.arg(user_id), sqlc.arg(tanggal), sqlc.arg(nomor))
ON CONFLICT (user_id, tanggal) DO UPDATE SET nomor = arutha_tarot_draw.nomor
RETURNING nomor;

-- name: TarotDrawHariIni :one
-- Membaca kartu tarot hari ini TANPA mengundi. Tidak menemukan baris berarti
-- pengguna belum membuka kartunya hari ini.
SELECT nomor FROM arutha_tarot_draw
WHERE user_id = sqlc.arg(user_id) AND tanggal = sqlc.arg(tanggal);
