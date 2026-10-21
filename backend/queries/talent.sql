-- Query gacha bakat.
--
-- Aturan jatah dihitung di Go dari hasil BakatRiwayat — lihat handlers/bakat.go.
-- Query di sini sengaja bodoh: membaca riwayat, menyimpan undian, menukar satu
-- kartu, memutuskan pilihan, dan melepas bakat yang sudah dimiliki.
--
-- Satu undian = satu level = tiga kartu (`urutan` 1–3). Undian sebuah level
-- dianggap selesai begitu tidak ada lagi kartunya yang berstatus 'pending'.

-- name: BakatRiwayat :many
-- Seluruh undian bakat satu pengguna, terurut. Satu query ini melayani empat
-- kebutuhan sekaligus: menghitung jatah, mendaftar bakat yang dimiliki,
-- menampilkan kartu undian yang sedang berjalan, dan menyaring kandidat.
--
-- `sumber` ikut dibaca karena bakat pemberian admin berbagi tabel ini: barisnya
-- sah dimiliki, tetapi TIDAK memakai jatah undian, jadi perhitungan jatah harus
-- bisa membedakannya.
SELECT id, level, urutan, talent_id, rarity, aksi, sumber, tukar,
       COALESCE(sebelum, '')::text AS sebelum, created_at, decided_at
FROM arutha_talent_roll
WHERE user_id = sqlc.arg(user_id)
ORDER BY level, urutan;

-- name: BakatUndi :one
-- Menyimpan satu kartu undian sebagai 'pending'.
--
-- Bila (level, urutan) itu sudah pernah diundi, baris LAMA yang menang — jadi
-- menyegarkan halaman, atau dua tab yang menekan "Undi" bersamaan, tidak
-- pernah menghasilkan kartu berbeda. Sama seperti TarotDrawPasti: satu
-- perjalanan ke database, selalu mengembalikan satu baris.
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

-- name: BakatTukar :one
-- Menukar satu kartu undian yang masih menunggu keputusan.
--
-- Dua syarat penjaganya ada di WHERE, bukan di Go: `aksi = 'pending'` (kartu
-- yang sudah diputuskan tidak bisa ditukar) dan `tukar = 0` (tiap kartu cuma
-- boleh ditukar SEKALI). Karena keduanya ikut menentukan baris yang cocok,
-- permintaan kedua atas kartu yang sama tidak mengubah apa pun dan pemanggil
-- membaca nol baris sebagai 409.
--
-- `sebelum = talent_id` memakai nilai LAMA kolom itu: seluruh ungkapan di sisi
-- kanan SET dibaca terhadap baris sebelum perubahan.
UPDATE arutha_talent_roll
SET talent_id = sqlc.arg(talent_id),
    rarity    = sqlc.arg(rarity),
    sebelum   = talent_id,
    tukar     = tukar + 1
WHERE user_id = sqlc.arg(user_id)
  AND level   = sqlc.arg(level)
  AND urutan  = sqlc.arg(urutan)
  AND sumber  = 'gacha'
  AND aksi    = 'pending'
  AND tukar   = 0
RETURNING id, level, urutan, talent_id, rarity, aksi, tukar,
          COALESCE(sebelum, '')::text AS sebelum;

-- name: BakatPilih :one
-- Mengambil satu kartu sebagai milik, sekaligus melepas bakat lama yang
-- ditunjuk pengguna dan menolak kartu lain di undian itu.
--
-- Ketiganya dikerjakan dalam SATU pernyataan, bukan tiga permintaan berurutan,
-- karena urutannya penting dan tidak boleh putus di tengah: kalau bakat lama
-- sudah dilepas tetapi kartu barunya gagal tersimpan, pengguna kehilangan
-- bakat tanpa mendapat gantinya. Satu pernyataan berarti satu transaksi.
--
-- Ketiga CTE bekerja pada baris yang berbeda — `lepas` hanya menyentuh baris
-- 'picked', `pilih` dan `tolak` hanya menyentuh baris 'pending' — sehingga
-- urutan pelaksanaannya tidak memengaruhi hasil.
WITH lepas AS (
    UPDATE arutha_talent_roll AS t
    SET aksi = 'discarded', decided_at = now()
    WHERE t.user_id = sqlc.arg(user_id)
      AND t.aksi = 'picked'
      AND t.talent_id = ANY(sqlc.arg(lepas)::text[])
    RETURNING t.id
),
pilih AS (
    UPDATE arutha_talent_roll AS t
    SET aksi = 'picked', decided_at = now()
    WHERE t.user_id = sqlc.arg(user_id)
      AND t.level = sqlc.arg(level)
      AND t.urutan = sqlc.arg(urutan)
      AND t.sumber = 'gacha'
      AND t.aksi = 'pending'
    RETURNING t.id
),
tolak AS (
    UPDATE arutha_talent_roll AS t
    SET aksi = 'discarded', decided_at = now()
    WHERE t.user_id = sqlc.arg(user_id)
      AND t.level = sqlc.arg(level)
      AND t.sumber = 'gacha'
      AND t.aksi = 'pending'
      AND t.urutan <> sqlc.arg(urutan)
    RETURNING t.id
)
SELECT (SELECT count(*) FROM pilih)::int AS dipilih,
       (SELECT count(*) FROM lepas)::int AS dilepas,
       (SELECT count(*) FROM tolak)::int AS ditolak;

-- name: BakatLewati :exec
-- Melewati satu undian tanpa mengambil apa pun: seluruh kartunya ditolak.
--
-- Jatahnya tetap terpakai — melewati adalah keputusan, bukan pembatalan.
-- Undian yang dilewati langsung dianggap selesai karena tidak ada lagi kartu
-- yang menunggu.
UPDATE arutha_talent_roll
SET aksi = 'discarded', decided_at = now()
WHERE user_id = sqlc.arg(user_id)
  AND level = sqlc.arg(level)
  AND sumber = 'gacha'
  AND aksi = 'pending';

-- name: BakatLepas :one
-- Melepas satu bakat yang sudah dimiliki, tanpa undian.
--
-- Dipakai saat bakat yang dimiliki melebihi batas (sisa aturan lama yang belum
-- membatasi jumlahnya): pengguna sendiri yang menunjuk mana yang dilepas.
UPDATE arutha_talent_roll
SET aksi = 'discarded', decided_at = now()
WHERE user_id = sqlc.arg(user_id)
  AND talent_id = sqlc.arg(talent_id)
  AND aksi = 'picked'
RETURNING id, talent_id;

-- name: BakatRerollPakai :one
-- Memakai satu jatah reroll gratis (hadiah setelah mendaftar).
--
-- Penjaga `reroll_bakat > 0` ada di WHERE, bukan di Go: dua tab yang menekan
-- "reroll" bersamaan membuat hanya SATU yang mengubah baris, dan yang kalah
-- membaca nol baris lalu dijawab 409 oleh pemanggil.
UPDATE arutha_user
SET reroll_bakat = reroll_bakat - 1
WHERE id = sqlc.arg(id)
  AND reroll_bakat > 0
RETURNING reroll_bakat;

-- name: BakatRerollKartu :execrows
-- Mengganti satu kartu undian yang masih menunggu dengan hasil undian baru.
--
-- Berbeda dari BakatTukar: syarat `tukar = 0` sengaja TIDAK ada (reroll
-- mengganti seluruh tangan, termasuk kartu yang sudah pernah ditukar), dan
-- hitungan tukarnya direset ke 0 supaya kartu barunya tetap boleh ditukar
-- sekali seperti kartu biasa.
UPDATE arutha_talent_roll
SET talent_id = sqlc.arg(talent_id),
    rarity    = sqlc.arg(rarity),
    sebelum   = talent_id,
    tukar     = 0
WHERE user_id = sqlc.arg(user_id)
  AND level   = sqlc.arg(level)
  AND urutan  = sqlc.arg(urutan)
  AND sumber  = 'gacha'
  AND aksi    = 'pending';
