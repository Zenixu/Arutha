-- name: ListQuestsByUser :many
SELECT * FROM arutha_quest_log
WHERE user_id = $1
ORDER BY created_at DESC;

-- name: ListQuestsByUserAndType :many
SELECT * FROM arutha_quest_log
WHERE user_id = $1 AND type = $2
ORDER BY created_at DESC;

-- name: GetQuestByID :one
SELECT * FROM arutha_quest_log WHERE id = $1 AND user_id = $2;

-- name: CekBuktiSerupa :one
-- Menandai catatan bukti yang SAMA PERSIS dengan catatan yang pernah dipakai
-- pengguna ini pada misi lain. Bukti tempelan seperti itu tidak dihitung
-- sebagai bukti pengerjaan — pemeriksaan ini pasti, tidak bisa dibohongi AI.
SELECT EXISTS (
    SELECT 1 FROM arutha_quest_log q
    WHERE q.user_id = sqlc.arg(user_id)
      AND q.id <> sqlc.arg(id)
      AND q.proof IS NOT NULL
      AND lower(btrim(q.proof)) = lower(btrim(sqlc.arg(proof)::text))
) AS ada;

-- name: CreateQuest :one
-- `sumber` menandai asal misi: 'ai' untuk tombol "Buat misi dengan AI",
-- 'penalti' untuk misi tambahan, 'starter' untuk misi bawaan.
-- `konsekuensi` dan `durasi_hari` hanya terisi untuk misi yang disusun lewat
-- panel AI (pengguna memilih jenis dan tenggatnya); misi lain memakai NULL.
INSERT INTO arutha_quest_log (user_id, title, description, type, dimension, xp_reward, sumber, konsekuensi, durasi_hari)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
RETURNING *;

-- name: JatahMisiAi :one
-- Jatah "Buat misi dengan AI" dipisah per jenis: harian satu kali SEHARI,
-- mingguan satu kali SEMINGGU, bulanan satu kali SEBULAN. Menggunakan satu
-- jatah untuk semua jenis membuat satu misi mingguan langsung memakan jatah
-- harian — padahal ketiganya seharusnya saling berdiri sendiri.
--
-- Hitungannya mengikuti zona Arutha (WIB), sama seperti tarot, laporan harian,
-- dan kedaluwarsa misi — jadi pergantiannya terjadi bersamaan.
SELECT
    EXISTS (
        SELECT 1 FROM arutha_quest_log q
        WHERE q.user_id = sqlc.arg(user_id) AND q.sumber = 'ai' AND q.type = 'daily'
          AND (q.created_at AT TIME ZONE 'Asia/Jakarta')::date
              = (now() AT TIME ZONE 'Asia/Jakarta')::date
    ) AS harian_terpakai,
    EXISTS (
        SELECT 1 FROM arutha_quest_log q
        WHERE q.user_id = sqlc.arg(user_id) AND q.sumber = 'ai' AND q.type = 'weekly'
          AND (q.created_at AT TIME ZONE 'Asia/Jakarta')::date
              >= (date_trunc('week', now() AT TIME ZONE 'Asia/Jakarta'))::date
    ) AS mingguan_terpakai,
    EXISTS (
        SELECT 1 FROM arutha_quest_log q
        WHERE q.user_id = sqlc.arg(user_id) AND q.sumber = 'ai' AND q.type = 'monthly'
          AND (q.created_at AT TIME ZONE 'Asia/Jakarta')::date
              >= (date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta'))::date
    ) AS bulanan_terpakai;

-- name: BatasMisiBerkala :one
-- Apakah pengguna sudah membuat misi AI mingguan/bulanan pada periode berjalan.
-- Minggu dan bulan mengikuti zona Arutha, sama seperti jatah harian: batasnya
-- berganti pada Senin 00.00 dan tanggal 1 00.00 WIB, bukan tengah malam UTC.
SELECT
    EXISTS (
        SELECT 1 FROM arutha_quest_log q
        WHERE q.user_id = sqlc.arg(user_id) AND q.sumber = 'ai' AND q.type = 'weekly'
          AND (q.created_at AT TIME ZONE 'Asia/Jakarta')::date
              >= (date_trunc('week', now() AT TIME ZONE 'Asia/Jakarta'))::date
    ) AS mingguan_ada,
    EXISTS (
        SELECT 1 FROM arutha_quest_log q
        WHERE q.user_id = sqlc.arg(user_id) AND q.sumber = 'ai' AND q.type = 'monthly'
          AND (q.created_at AT TIME ZONE 'Asia/Jakarta')::date
              >= (date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta'))::date
    ) AS bulanan_ada;

-- name: CompleteQuest :one
-- Misi selesai hanya setelah bukti tersimpan. Bukti diperiksa The Arbiter
-- lebih dulu; bila catatannya tidak masuk akal, handler menolak permintaan
-- ini sehingga misi tetap aktif.
UPDATE arutha_quest_log
SET status          = 'completed',
    completed_at    = now(),
    proof           = $3,
    proof_image_url = $4,
    proof_verdict   = $5,
    proof_feedback  = $6
WHERE id = $1 AND user_id = $2 AND status = 'active'
RETURNING *;

-- name: CreateQuestsBulk :exec
-- Membuat banyak misi sekaligus dalam SATU perjalanan ke database.
-- Sepuluh misi bawaan untuk pengguna baru sebelumnya berarti sepuluh perjalanan
-- berurutan (sekitar 3 detik) di jalur pendaftaran; sekarang cukup satu.
INSERT INTO arutha_quest_log (user_id, title, description, type, dimension, xp_reward)
SELECT $1, t.judul, t.deskripsi, t.jenis, t.dimensi, t.xp
FROM jsonb_to_recordset(sqlc.arg(misi)::jsonb) AS t(judul text, deskripsi text, jenis text, dimensi text, xp int);

-- name: KlaimMisiLengkap :one
-- Mengambil misi yang siap diklaim SEKALIGUS data pengguna dan lima dimensinya,
-- supaya perhitungan hadiah (XP, level, buff rasi bintang) tidak perlu
-- perjalanan tambahan ke database.
WITH klaim AS (
    UPDATE arutha_quest_log q
    SET status = 'claimed'
    WHERE q.id = sqlc.arg(id) AND q.user_id = sqlc.arg(user_id) AND q.status = 'completed'
    RETURNING q.*
)
SELECT k.*,
       u.xp    AS user_xp,
       u.level AS user_level,
       p.zodiac, p.jiwa, p.raga, p.harta, p.ilmu, p.karma
FROM klaim k
LEFT JOIN arutha_user u       ON u.id = sqlc.arg(user_id)
LEFT JOIN character_profile p ON p.user_id = sqlc.arg(user_id);

-- name: TerapkanHadiahMisi :one
-- Menerapkan XP, level baru, kenaikan dimensi, dan riwayat statistik dalam SATU
-- perjalanan ke database (satu transaksi). Level dihitung di Go supaya rumusnya
-- tetap satu sumber kebenaran, lalu dikirim sebagai $3.
WITH tambah AS (
    UPDATE arutha_user u
    SET xp = u.xp + $2, level = $3, updated_at = now()
    WHERE u.id = $1
    RETURNING u.id, u.xp, u.level
),
dimensi AS (
    UPDATE character_profile cp
    SET jiwa  = LEAST(100, cp.jiwa  + CASE WHEN sqlc.arg(dimensi)::text = 'jiwa'  THEN 1 ELSE 0 END),
        raga  = LEAST(100, cp.raga  + CASE WHEN sqlc.arg(dimensi)::text = 'raga'  THEN 1 ELSE 0 END),
        harta = LEAST(100, cp.harta + CASE WHEN sqlc.arg(dimensi)::text = 'harta' THEN 1 ELSE 0 END),
        ilmu  = LEAST(100, cp.ilmu  + CASE WHEN sqlc.arg(dimensi)::text = 'ilmu'  THEN 1 ELSE 0 END),
        karma = LEAST(100, cp.karma + CASE WHEN sqlc.arg(dimensi)::text = 'karma' THEN 1 ELSE 0 END),
        updated_at = now()
    WHERE cp.user_id = $1
    RETURNING cp.jiwa, cp.raga, cp.harta, cp.ilmu, cp.karma
),
riwayat AS (
    INSERT INTO stat_history (user_id, dimension, value)
    SELECT $1, sqlc.arg(dimensi)::text,
           CASE sqlc.arg(dimensi)::text WHEN 'jiwa'  THEN d.jiwa
                         WHEN 'raga'  THEN d.raga
                         WHEN 'harta' THEN d.harta
                         WHEN 'ilmu'  THEN d.ilmu
                         WHEN 'karma' THEN d.karma END
    FROM dimensi d
    WHERE sqlc.arg(dimensi)::text <> ''
    RETURNING id
)
SELECT t.xp, t.level,
       d.jiwa, d.raga, d.harta, d.ilmu, d.karma,
       (SELECT count(*)::int FROM riwayat) AS riwayat_tercatat
FROM tambah t
LEFT JOIN dimensi d ON true;
