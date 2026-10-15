-- Query gacha bakat (migrasi 000011).
--
-- Seluruh aturan jatah dihitung di Go dari hasil BakatRiwayat — lihat
-- handlers/bakat.go. Query di sini sengaja bodoh: hanya membaca riwayat,
-- menyimpan satu undian, dan menetapkan keputusan.

-- name: BakatRiwayat :many
-- Seluruh undian bakat satu pengguna, terurut. Satu query ini melayani tiga
-- kebutuhan sekaligus: menghitung sisa jatah, mendaftar bakat yang sudah
-- dimiliki, dan mendaftar bakat yang sudah dibuang pada sesi yang berjalan.
SELECT id, level, urutan, talent_id, rarity, aksi, created_at, decided_at
FROM arutha_talent_roll
WHERE user_id = sqlc.arg(user_id)
ORDER BY level, urutan;

-- name: BakatUndi :one
-- Menyimpan hasil undian sebagai 'pending'.
--
-- Bila (level, urutan) itu sudah pernah diundi, baris LAMA yang menang — jadi
-- menyegarkan halaman tidak pernah menghasilkan bakat baru. Sama seperti
-- TarotDrawPasti: satu perjalanan ke database, selalu mengembalikan satu baris.
--
-- Predikat `WHERE sumber = 'gacha'` WAJIB ada. Indeks idx_talent_roll_unik
-- bersifat parsial (hanya baris 'gacha', karena bakat pemberian admin tidak
-- boleh memakan jatah undian), dan Postgres hanya mau memakai indeks parsial
-- sebagai arbiter ON CONFLICT kalau predikatnya ditulis ulang di sini. Tanpa
-- predikat itu, Postgres menolak dengan "there is no unique or exclusion
-- constraint matching the ON CONFLICT specification" — bukan error saat
-- membangun, tapi error 500 setiap kali pengguna menekan "Undi sekarang".
-- `sumber` sendiri tidak ikut ditulis karena nilai bawaannya sudah 'gacha'.
INSERT INTO arutha_talent_roll (user_id, level, urutan, talent_id, rarity)
VALUES (sqlc.arg(user_id), sqlc.arg(level), sqlc.arg(urutan),
        sqlc.arg(talent_id), sqlc.arg(rarity))
ON CONFLICT (user_id, level, urutan) WHERE sumber = 'gacha'
    DO UPDATE SET talent_id = arutha_talent_roll.talent_id
RETURNING id, level, urutan, talent_id, rarity, aksi;

-- name: BakatPutuskan :one
-- Menetapkan keputusan pengguna pada satu undian.
--
-- Syarat `aksi = 'pending'` membuat keputusan hanya bisa diambil sekali:
-- menekan "pilih" dua kali, atau memilih setelah membuang, tidak mengubah apa
-- pun. Bila tidak ada baris yang cocok, handler mengembalikan 409.
UPDATE arutha_talent_roll
SET aksi = sqlc.arg(aksi), decided_at = now()
WHERE user_id = sqlc.arg(user_id)
  AND level = sqlc.arg(level)
  AND urutan = sqlc.arg(urutan)
  AND aksi = 'pending'
RETURNING id, level, urutan, talent_id, rarity, aksi;
