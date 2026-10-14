-- name: SapuMisiKedaluwarsa :one
-- Menandai SEMUA misi harian yang terlewat milik satu pengguna, menurunkan
-- dimensi yang sesuai, dan mencatat riwayat statistiknya — semuanya dalam SATU
-- perjalanan ke database (keputusan #50).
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
WITH lewat AS (
    UPDATE arutha_quest_log q
    SET status = 'expired', penalty_applied = true
    WHERE q.user_id = sqlc.arg(user_id)
      AND q.type = 'daily'
      AND q.status = 'active'
      AND q.penalty_applied = false
      AND (q.created_at AT TIME ZONE 'Asia/Jakarta')::date
          < (now() AT TIME ZONE 'Asia/Jakarta')::date
    RETURNING q.dimension
),
hitung AS (
    SELECT DISTINCT dimension
    FROM lewat
    WHERE dimension IS NOT NULL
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
)
SELECT (SELECT count(*)::int FROM hitung)  AS dimensi_terdampak,
       (SELECT count(*)::int FROM riwayat) AS riwayat_tercatat;
