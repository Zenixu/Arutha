-- name: SapuMisiKedaluwarsa :one
-- Menandai SEMUA misi harian yang terlewat milik satu pengguna, menurunkan
-- dimensi yang sesuai, mencatat riwayat statistiknya, dan memberi SATU misi
-- tambahan ringan — semuanya dalam SATU perjalanan ke database (keputusan #50
-- dan #71).
--
-- Dijalankan hanya ketika daftar misi benar-benar menemukan misi harian yang
-- terlewat, sehingga jalur biasa tidak menambah perjalanan apa pun.
--
-- `penalty_applied` memastikan satu misi hanya dihukum sekali; GREATEST(0, …)
-- menjaga nilainya tidak menembus batas bawah kolom dimensi.
--
-- Penurunan dibatasi `penalti` per dimensi untuk satu sapuan, jadi beberapa
-- misi harian yang terlewat pada hari yang sama tidak menumpuk menjadi
-- penurunan besar yang mengejutkan.
--
-- Misi tambahan (`tambahan`) dibuat hanya bila yang terlewat adalah misi biasa:
-- misi tambahan yang terlewat tidak menurunkan dimensi dan tidak melahirkan
-- misi tambahan baru, supaya hukumannya tidak berantai. Paling banyak satu yang
-- berjalan pada satu waktu, dan pilihannya diundi dari daftar di Go
-- (content.KandidatMisiTambahan) memakai tanggal sebagai pengundi — jadi
-- misinya berganti-ganti tanpa perlu tabel undian.
WITH lewat AS (
    UPDATE arutha_quest_log q
    SET status = 'expired', penalty_applied = true
    WHERE q.user_id = sqlc.arg(user_id)
      AND q.type = 'daily'
      AND q.status = 'active'
      AND q.penalty_applied = false
      AND (q.created_at AT TIME ZONE 'Asia/Jakarta')::date
          < (now() AT TIME ZONE 'Asia/Jakarta')::date
    RETURNING q.dimension, q.sumber
),
hitung AS (
    SELECT DISTINCT dimension
    FROM lewat
    WHERE dimension IS NOT NULL AND sumber <> 'penalti'
),
turun AS (
    UPDATE character_profile cp
    SET jiwa  = GREATEST(0, cp.jiwa  - CASE WHEN EXISTS (SELECT 1 FROM hitung WHERE dimension = 'jiwa')  THEN sqlc.arg(penalti)::int ELSE 0 END),
        raga  = GREATEST(0, cp.raga  - CASE WHEN EXISTS (SELECT 1 FROM hitung WHERE dimension = 'raga')  THEN sqlc.arg(penalti)::int ELSE 0 END),
        harta = GREATEST(0, cp.harta - CASE WHEN EXISTS (SELECT 1 FROM hitung WHERE dimension = 'harta') THEN sqlc.arg(penalti)::int ELSE 0 END),
        ilmu  = GREATEST(0, cp.ilmu  - CASE WHEN EXISTS (SELECT 1 FROM hitung WHERE dimension = 'ilmu')  THEN sqlc.arg(penalti)::int ELSE 0 END),
        karma = GREATEST(0, cp.karma - CASE WHEN EXISTS (SELECT 1 FROM hitung WHERE dimension = 'karma') THEN sqlc.arg(penalti)::int ELSE 0 END),
        updated_at = now()
    WHERE cp.user_id = sqlc.arg(user_id)
      AND EXISTS (SELECT 1 FROM hitung)
    RETURNING cp.jiwa, cp.raga, cp.harta, cp.ilmu, cp.karma
),
riwayat AS (
    INSERT INTO stat_history (user_id, dimension, value)
    SELECT sqlc.arg(user_id), h.dimension,
           CASE h.dimension
               WHEN 'jiwa'  THEN t.jiwa
               WHEN 'raga'  THEN t.raga
               WHEN 'harta' THEN t.harta
               WHEN 'ilmu'  THEN t.ilmu
               WHEN 'karma' THEN t.karma
           END
    FROM hitung h
    CROSS JOIN turun t
    RETURNING id
),
tambahan AS (
    INSERT INTO arutha_quest_log (user_id, title, description, type, dimension, xp_reward, sumber)
    SELECT sqlc.arg(user_id), k.judul, k.deskripsi, 'special',
           COALESCE((SELECT h.dimension FROM hitung h LIMIT 1), 'karma'),
           k.xp, 'penalti'
    FROM jsonb_to_recordset(sqlc.arg(kandidat)::jsonb) AS k(judul text, deskripsi text, xp int)
    WHERE EXISTS (SELECT 1 FROM hitung)
      AND NOT EXISTS (
          SELECT 1 FROM arutha_quest_log q2
          WHERE q2.user_id = sqlc.arg(user_id)
            AND q2.sumber = 'penalti'
            AND q2.status = 'active'
      )
    ORDER BY md5(k.judul || sqlc.arg(hari)::text)
    LIMIT 1
    RETURNING id
)
SELECT (SELECT count(*)::int FROM hitung)   AS dimensi_terdampak,
       (SELECT count(*)::int FROM riwayat)  AS riwayat_tercatat,
       (SELECT count(*)::int FROM tambahan) AS misi_tambahan;

-- name: SapuMisiBerkala :one
-- Menandai misi mingguan/bulanan yang lewat tenggat, lalu menurunkan dimensi
-- misinya dengan sanksi yang lebih besar daripada misi harian — misi berkala
-- dijanjikan dengan peringatan eksplisit saat dibuat, jadi bobot hukumannya
-- juga berbeda. Tenggatnya `durasi_hari` pilihan pengguna; kalau kosong,
-- mingguan 7 hari dan bulanan 30 hari.
--
-- Tidak ada misi tambahan di sini: hukumannya murni poin. Misi tambahan
-- ringan tetap hanya untuk misi harian yang terlewat.
WITH lewat AS (
    UPDATE arutha_quest_log q
    SET status = 'expired', penalty_applied = true
    WHERE q.user_id = sqlc.arg(user_id)
      AND q.type IN ('weekly', 'monthly')
      AND q.status = 'active'
      AND q.penalty_applied = false
      AND now() > q.created_at + make_interval(days => COALESCE(
              q.durasi_hari,
              CASE q.type WHEN 'weekly' THEN 7 ELSE 30 END))
    RETURNING q.dimension, q.type
),
hitung AS (
    SELECT dimension,
           SUM(CASE WHEN type = 'weekly'
                    THEN sqlc.arg(penalti_mingguan)::int
                    ELSE sqlc.arg(penalti_bulanan)::int END) AS turun
    FROM lewat
    WHERE dimension IS NOT NULL
    GROUP BY dimension
),
turun AS (
    UPDATE character_profile cp
    SET jiwa  = GREATEST(0, cp.jiwa  - COALESCE((SELECT turun FROM hitung WHERE dimension = 'jiwa'),  0)),
        raga  = GREATEST(0, cp.raga  - COALESCE((SELECT turun FROM hitung WHERE dimension = 'raga'),  0)),
        harta = GREATEST(0, cp.harta - COALESCE((SELECT turun FROM hitung WHERE dimension = 'harta'), 0)),
        ilmu  = GREATEST(0, cp.ilmu  - COALESCE((SELECT turun FROM hitung WHERE dimension = 'ilmu'),  0)),
        karma = GREATEST(0, cp.karma - COALESCE((SELECT turun FROM hitung WHERE dimension = 'karma'), 0)),
        updated_at = now()
    WHERE cp.user_id = sqlc.arg(user_id)
      AND EXISTS (SELECT 1 FROM hitung)
    RETURNING cp.jiwa, cp.raga, cp.harta, cp.ilmu, cp.karma
),
riwayat AS (
    INSERT INTO stat_history (user_id, dimension, value)
    SELECT sqlc.arg(user_id), h.dimension,
           CASE h.dimension
               WHEN 'jiwa'  THEN t.jiwa
               WHEN 'raga'  THEN t.raga
               WHEN 'harta' THEN t.harta
               WHEN 'ilmu'  THEN t.ilmu
               WHEN 'karma' THEN t.karma
           END
    FROM hitung h
    CROSS JOIN turun t
    RETURNING id
)
SELECT (SELECT count(*)::int FROM lewat)    AS misi_kedaluwarsa,
       (SELECT count(*)::int FROM hitung)   AS dimensi_terdampak,
       (SELECT count(*)::int FROM riwayat)  AS riwayat_tercatat;
