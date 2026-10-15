-- Kueri tindakan admin.
--
-- Aturan yang dipegang berkas ini:
--
--   * Semua operasi yang menyentuh data orang lain ditulis sebagai SATU
--     pernyataan. Kueri multi-pernyataan tidak dijalankan di dalam transaksi
--     oleh driver, jadi menghapus riwayat lalu memperbarui pengguna sebagai dua
--     kueri terpisah bisa berhenti di tengah dan meninggalkan akun separuh
--     bersih. Versi CTE di bawah atomik tanpa perlu mengurus transaksi.
--
--   * Keputusan pengajuan hanya sah bila statusnya masih 'pending'. Ini ditulis
--     di klausa WHERE, bukan diperiksa lebih dulu di Go: dengan begitu dua
--     admin yang menekan "Setujui" bersamaan tidak bisa memberi hadiah dua
--     kali — yang kedua tidak menemukan baris.
--
--   * Level selalu dihitung di Go (rumusnya satu sumber kebenaran di
--     handlers/helpers.go) lalu dikirim sebagai nilai, sama seperti alur misi.
--
--   * Setiap tabel diberi alias dan setiap kolom hasil ditulis dengan
--     aliasnya. Ini bukan gaya penulisan semata: tabel-tabel di sini saling
--     merujuk lewat foreign key ke arutha_user (id), dan tanpa alias nama
--     `id` menjadi ambigu saat generator kode membaca hasil kueri.

-- ── Pencarian & detail pengguna ───────────────────────────

-- name: CariPenggunaAdmin :many
-- Pencarian bebas untuk kotak cari di dasbor admin. Kata kosong berarti
-- "tampilkan semua", jadi satu kueri melayani kedua keadaan.
SELECT
    u.id,
    u.username,
    COALESCE(u.name, '')::text              AS nama,
    u.email,
    u.role,
    u.level,
    u.xp,
    u.streak,
    COALESCE(u.last_active::text, '')::text AS terakhir_aktif,
    u.created_at,
    (u.onboarded_at IS NOT NULL)::bool      AS sudah_perkenalan,
    COALESCE(c.jiwa, 0)::int                AS jiwa,
    COALESCE(c.raga, 0)::int                AS raga,
    COALESCE(c.harta, 0)::int               AS harta,
    COALESCE(c.ilmu, 0)::int                AS ilmu,
    COALESCE(c.karma, 0)::int               AS karma
FROM arutha_user u
LEFT JOIN character_profile c ON c.user_id = u.id
WHERE sqlc.arg(cari)::text = ''
   OR u.username ILIKE '%' || sqlc.arg(cari)::text || '%'
   OR COALESCE(u.name, '') ILIKE '%' || sqlc.arg(cari)::text || '%'
   OR u.email ILIKE '%' || sqlc.arg(cari)::text || '%'
ORDER BY u.created_at DESC
LIMIT sqlc.arg(batas);

-- name: DetailPenggunaAdmin :one
-- Satu akun lengkap: dipakai untuk membuka panel kelola dan untuk menampilkan
-- keadaan "sebelum" pada catatan tindakan admin.
SELECT
    u.id,
    u.username,
    COALESCE(u.name, '')::text              AS nama,
    u.email,
    u.role,
    u.level,
    u.xp,
    u.streak,
    COALESCE(u.last_active::text, '')::text AS terakhir_aktif,
    u.created_at,
    (u.onboarded_at IS NOT NULL)::bool      AS sudah_perkenalan,
    (SELECT COUNT(*) FROM arutha_talent_roll t
      WHERE t.user_id = u.id AND t.aksi = 'picked')::int     AS jumlah_bakat,
    (SELECT COUNT(*) FROM arutha_quest_log q WHERE q.user_id = u.id)::int AS jumlah_misi,
    (SELECT COUNT(*) FROM arutha_mail m WHERE m.user_id = u.id)::int      AS jumlah_surat
FROM arutha_user u
WHERE u.id = sqlc.arg(pengguna_id);

-- ── Tindakan pada akun ────────────────────────────────────

-- name: SetXPAdmin :one
-- Menulis XP dan level sekaligus. Keduanya dihitung di Go lebih dulu: XP lama
-- dibaca dari basis data, ditambah (atau dikurangi) nilai yang diminta, lalu
-- levelnya diturunkan dari hasil itu. Ditulis sebagai nilai mutlak, bukan
-- `xp + tambah`, supaya XP dan level yang tersimpan tidak pernah berselisih —
-- level di sini bukan kolom turunan yang dihitung basis data, jadi keduanya
-- harus berangkat dari angka yang sama.
UPDATE arutha_user u
SET xp         = sqlc.arg(xp)::int,
    level      = sqlc.arg(level)::int,
    updated_at = now()
WHERE u.id = sqlc.arg(pengguna_id)
RETURNING u.xp, u.level;

-- name: BeriBakatAdmin :one
-- Memberi satu bakat tanpa memakai jatah undian. `sumber = 'admin'` membuat
-- baris ini berada di luar indeks unik (level, urutan) milik gacha, jadi hadiah
-- ini tidak memakan roll pengguna. Bila bakat itu sudah dimiliki, indeks unik
-- parsial (user_id, talent_id) WHERE aksi = 'picked' menolak barisnya dan kueri
-- ini mengembalikan nol baris — pemanggil membacanya sebagai "sudah dimiliki".
INSERT INTO arutha_talent_roll AS t
    (user_id, level, urutan, talent_id, rarity, aksi, sumber, decided_at)
VALUES
    (sqlc.arg(pengguna_id), sqlc.arg(level)::int, 1, sqlc.arg(talent_id),
     sqlc.arg(rarity), 'picked', 'admin', now())
ON CONFLICT DO NOTHING
RETURNING t.talent_id;

-- name: KirimSuratAdmin :one
-- Surat pribadi dari admin ke satu akun.
--
-- `kind` ditulis eksplisit sebagai 'admin'. Sebelumnya kolom ini dibiarkan
-- memakai nilai bawaan ('sistem'), sehingga surat yang ditulis admin sendiri
-- tercatat sebagai pesan sistem — padahal pengguna melihat bedanya.
INSERT INTO arutha_mail AS m (user_id, title, body, kind)
VALUES (sqlc.arg(pengguna_id), sqlc.arg(judul), sqlc.arg(isi), 'admin')
RETURNING m.created_at;

-- name: KirimNotifikasiAdmin :exec
-- Pemberitahuan otomatis bahwa data pengguna baru diubah admin.
--
-- Dibuat terpisah dari KirimSuratAdmin karena asalnya berbeda: surat ditulis
-- admin, sedangkan baris ini ditulis sistem ATAS NAMA tindakan admin. Isinya
-- karena itu menyebut angka yang berubah — pengguna tidak perlu menebak kenapa
-- XP-nya mendadak berbeda, dan tidak perlu menyegarkan halaman untuk tahu.
INSERT INTO arutha_mail (user_id, title, body, kind)
VALUES (sqlc.arg(pengguna_id), sqlc.arg(judul), sqlc.arg(isi), 'admin');

-- name: HapusPenggunaAdmin :exec
-- Menghapus akun. Seluruh baris miliknya ikut terhapus lewat ON DELETE CASCADE
-- pada tabel-tabel terkait, jadi tidak perlu menghapus satu per satu.
DELETE FROM arutha_user u WHERE u.id = sqlc.arg(pengguna_id);

-- name: ResetProgresAdmin :exec
-- Mengembalikan akun ke keadaan "baru mulai" TANPA menghapus akunnya: riwayat
-- misi, laporan, pengajuan, jurnal, obrolan, statistik, refleksi, undian bakat,
-- surat pribadi, tarot, catatan ganti nama, dan penanda tutorial dibuang; lima
-- dimensi kembali ke 50; XP, level, dan rentetan kembali ke nol.
--
-- Yang TIDAK disentuh: email, kata sandi, nama, tanggal lahir, jawaban
-- perkenalan, arketipe, dan zodiak. Itu identitas akun, bukan kemajuan.
WITH
    hapus_misi AS (DELETE FROM arutha_quest_log q WHERE q.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_laporan AS (DELETE FROM arutha_quest_report r WHERE r.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_pengajuan AS (DELETE FROM arutha_global_quest_submissions s WHERE s.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_jurnal AS (DELETE FROM arutha_mood_journal j WHERE j.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_obrolan AS (DELETE FROM chat_logs cl WHERE cl.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_statistik AS (DELETE FROM stat_history sh WHERE sh.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_refleksi AS (DELETE FROM dimension_reflections dr WHERE dr.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_bakat AS (DELETE FROM arutha_talent_roll t WHERE t.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_surat AS (DELETE FROM arutha_mail m WHERE m.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_tarot AS (DELETE FROM arutha_tarot_draw td WHERE td.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_ganti_nama AS (DELETE FROM arutha_name_change nc WHERE nc.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    hapus_tutorial AS (DELETE FROM arutha_tutorial tu WHERE tu.user_id = sqlc.arg(pengguna_id) RETURNING 1),
    setel_dimensi AS (UPDATE character_profile cp
          SET jiwa = 50, raga = 50, harta = 50, ilmu = 50, karma = 50, updated_at = now()
          WHERE cp.user_id = sqlc.arg(pengguna_id) RETURNING 1)
UPDATE arutha_user u
SET xp = 0, level = 1, streak = 0, updated_at = now()
WHERE u.id = sqlc.arg(pengguna_id);

-- ── Misi spesial ──────────────────────────────────────────

-- name: BuatMisiSpesial :one
INSERT INTO arutha_global_quests AS g
    (title, description, type, dimension, xp_reward, min_level, is_active, created_by)
VALUES
    (sqlc.arg(judul), sqlc.arg(deskripsi), 'special', sqlc.arg(dimension),
     sqlc.arg(xp_reward)::int, sqlc.arg(min_level)::int, sqlc.arg(aktif)::bool,
     sqlc.arg(dibuat_oleh))
RETURNING g.id, g.created_at;

-- name: UbahMisiSpesial :one
-- Menyunting misi sekaligus tombol aktif/nonaktif. Misi yang dinonaktifkan
-- hilang dari daftar pengguna tetapi pengajuan lamanya tetap ada.
UPDATE arutha_global_quests g
SET title       = sqlc.arg(judul),
    description = sqlc.arg(deskripsi),
    dimension   = sqlc.arg(dimension),
    xp_reward   = sqlc.arg(xp_reward)::int,
    min_level   = sqlc.arg(min_level)::int,
    is_active   = sqlc.arg(aktif)::bool
WHERE g.id = sqlc.arg(misi_id)
RETURNING g.id, g.is_active;

-- name: HapusMisiSpesial :exec
DELETE FROM arutha_global_quests g WHERE g.id = sqlc.arg(misi_id);

-- name: DaftarMisiSpesial :many
-- Daftar misi untuk meja admin, lengkap dengan berapa pengajuan yang menunggu.
SELECT
    g.id,
    g.title,
    COALESCE(g.description, '')::text AS deskripsi,
    COALESCE(g.dimension, '')::text   AS dimension,
    g.xp_reward,
    g.min_level,
    g.is_active,
    g.created_at,
    (SELECT COUNT(*) FROM arutha_global_quest_submissions s
      WHERE s.quest_id = g.id AND s.status = 'pending')::int  AS menunggu,
    (SELECT COUNT(*) FROM arutha_global_quest_submissions s
      WHERE s.quest_id = g.id AND s.status = 'approved')::int AS disetujui
FROM arutha_global_quests g
WHERE g.type = 'special'
ORDER BY g.is_active DESC, g.created_at DESC;

-- ── Pengajuan misi spesial (ACC manual oleh admin) ────────

-- name: JumlahMenungguTinjauan :one
SELECT COUNT(*)::int AS menunggu
FROM arutha_global_quest_submissions s
WHERE s.status = 'pending';

-- name: DaftarPengajuanSpesial :many
-- Antrean tinjauan. `saring` kosong = semua status; selain itu salah satu dari
-- 'pending', 'approved', 'rejected'.
SELECT
    s.id,
    s.status,
    COALESCE(s.proof, '')::text      AS bukti,
    s.created_at,
    s.reviewed_at,
    COALESCE(s.admin_note, '')::text AS catatan_admin,
    s.xp_awarded,
    s.user_id,
    u.username,
    COALESCE(u.name, '')::text       AS nama,
    u.level                          AS level_pengguna,
    s.quest_id,
    g.title                          AS judul_misi,
    g.xp_reward                      AS hadiah_misi
FROM arutha_global_quest_submissions s
JOIN arutha_user u          ON u.id = s.user_id
JOIN arutha_global_quests g ON g.id = s.quest_id
WHERE sqlc.arg(saring)::text = '' OR s.status = sqlc.arg(saring)::text
ORDER BY (s.status = 'pending') DESC, s.created_at DESC
LIMIT sqlc.arg(batas);

-- name: PutuskanPengajuan :one
-- Satu-satunya jalan sebuah pengajuan berubah status. Bila barisnya sudah
-- diputus admin lain, WHERE tidak menemukan apa pun dan kueri mengembalikan
-- nol baris — pemanggil membacanya sebagai "sudah diputus".
UPDATE arutha_global_quest_submissions s
SET status      = sqlc.arg(status),
    admin_note  = sqlc.arg(catatan),
    xp_awarded  = sqlc.arg(xp_awarded)::int,
    reviewed_at = now(),
    reviewed_by = sqlc.arg(reviewed_by)
WHERE s.id = sqlc.arg(pengajuan_id) AND s.status = 'pending'
RETURNING s.id, s.user_id, s.xp_awarded, s.quest_id;

-- ── Sisi pengguna: misi spesial & mengajukan bukti ────────

-- name: MisiSpesialUntukPengguna :many
-- Misi yang sedang dibuka, beserta keadaan pengajuan pengguna ini (bila ada).
-- Misi yang sudah diajukan atau sudah disetujui tetap tampil supaya pengguna
-- tahu hasilnya, tetapi misi di bawah tingkatnya disembunyikan.
SELECT
    g.id,
    g.title,
    COALESCE(g.description, '')::text AS deskripsi,
    COALESCE(g.dimension, '')::text   AS dimension,
    g.xp_reward,
    g.min_level,
    COALESCE(s.status, '')::text      AS status_pengajuan,
    COALESCE(s.admin_note, '')::text  AS catatan_admin,
    s.created_at                      AS diajukan_pada
FROM arutha_global_quests g
LEFT JOIN arutha_global_quest_submissions s
       ON s.quest_id = g.id AND s.user_id = sqlc.arg(pengguna_id)
WHERE g.type = 'special'
  AND g.is_active
  AND g.min_level <= sqlc.arg(level)::int
ORDER BY (COALESCE(s.status, '') = '') DESC, g.created_at DESC;

-- name: AjukanMisiSpesial :one
-- Mengajukan bukti. Indeks unik parsial (quest_id, user_id) WHERE status =
-- 'pending' menolak pengajuan kembar, jadi menekan tombol dua kali tidak
-- menumpuk antrean di meja admin.
INSERT INTO arutha_global_quest_submissions AS s (quest_id, user_id, proof)
VALUES (sqlc.arg(quest_id), sqlc.arg(pengguna_id), sqlc.arg(bukti))
ON CONFLICT DO NOTHING
RETURNING s.id, s.created_at;

-- ── Jejak tindakan ────────────────────────────────────────

-- name: CatatTindakanAdmin :exec
INSERT INTO arutha_admin_action (actor_id, target_id, aksi, detail)
VALUES (sqlc.arg(actor_id), sqlc.arg(target_id), sqlc.arg(aksi), sqlc.arg(detail));

-- name: RiwayatTindakanAdmin :many
-- Jejak terakhir, untuk bagian "Riwayat" di dasbor admin.
SELECT
    a.id,
    a.aksi,
    a.detail,
    a.created_at,
    a.target_id,
    COALESCE(pelaku.username, '(akun dihapus)')::text  AS pelaku,
    COALESCE(sasaran.username, '(akun dihapus)')::text AS sasaran
FROM arutha_admin_action a
LEFT JOIN arutha_user pelaku  ON pelaku.id = a.actor_id
LEFT JOIN arutha_user sasaran ON sasaran.id = a.target_id
ORDER BY a.created_at DESC
LIMIT sqlc.arg(batas);

-- name: HadiahPengajuan :one
-- Keperluan memutus satu pengajuan: hadiah dan dimensinya diambil dari MISI,
-- bukan dari badan permintaan. Admin yang menyetujui tidak bisa menaikkan
-- hadiahnya sendiri lewat permintaan yang disunting.
SELECT
    s.user_id,
    s.status,
    g.xp_reward,
    COALESCE(g.dimension, '')::text AS dimension,
    g.title                         AS judul_misi
FROM arutha_global_quest_submissions s
JOIN arutha_global_quests g ON g.id = s.quest_id
WHERE s.id = sqlc.arg(pengajuan_id);

-- name: TerapkanHadiahSpesial :exec
-- Menaikkan satu dimensi sebesar 1 dan mencatat nilainya ke stat_history, sama
-- seperti jalur hadiah misi harian. Bila misinya tidak menunjuk dimensi, tidak
-- ada yang berubah.
WITH d AS (
    UPDATE character_profile cp
    SET jiwa  = LEAST(100, cp.jiwa  + CASE WHEN sqlc.arg(dimension)::text = 'jiwa'  THEN 1 ELSE 0 END),
        raga  = LEAST(100, cp.raga  + CASE WHEN sqlc.arg(dimension)::text = 'raga'  THEN 1 ELSE 0 END),
        harta = LEAST(100, cp.harta + CASE WHEN sqlc.arg(dimension)::text = 'harta' THEN 1 ELSE 0 END),
        ilmu  = LEAST(100, cp.ilmu  + CASE WHEN sqlc.arg(dimension)::text = 'ilmu'  THEN 1 ELSE 0 END),
        karma = LEAST(100, cp.karma + CASE WHEN sqlc.arg(dimension)::text = 'karma' THEN 1 ELSE 0 END),
        updated_at = now()
    WHERE cp.user_id = sqlc.arg(pengguna_id)
      AND sqlc.arg(dimension)::text <> ''
    RETURNING cp.jiwa, cp.raga, cp.harta, cp.ilmu, cp.karma
)
INSERT INTO stat_history (user_id, dimension, value)
SELECT sqlc.arg(pengguna_id), sqlc.arg(dimension)::text,
       CASE sqlc.arg(dimension)::text
            WHEN 'jiwa'  THEN d.jiwa
            WHEN 'raga'  THEN d.raga
            WHEN 'harta' THEN d.harta
            WHEN 'ilmu'  THEN d.ilmu
            WHEN 'karma' THEN d.karma
       END
FROM d;
