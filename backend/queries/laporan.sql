-- name: SimpanLaporan :one
-- Satu laporan per hari untuk setiap misi (dijaga batasan unik di database).
INSERT INTO arutha_quest_report (
    quest_id, user_id, tanggal, proof, proof_image_url, proof_verdict, proof_feedback
)
VALUES ($1, $2, $3, $4, $5, $6, $7)
RETURNING *;

-- name: HitungLaporan :one
SELECT count(*)::int AS jumlah
FROM arutha_quest_report
WHERE quest_id = $1 AND user_id = $2;

-- name: LaporanHariIni :one
SELECT EXISTS (
    SELECT 1 FROM arutha_quest_report
    WHERE quest_id = sqlc.arg(quest_id) AND user_id = sqlc.arg(user_id) AND tanggal = sqlc.arg(tanggal)
) AS ada;

-- name: RingkasanLaporanPengguna :many
-- Jumlah dan tanggal laporan terakhir untuk seluruh misi pengguna sekaligus,
-- supaya daftar misi cukup satu perjalanan tambahan ke database.
SELECT quest_id, count(*)::int AS jumlah, (max(tanggal))::text AS terakhir
FROM arutha_quest_report
WHERE user_id = $1
GROUP BY quest_id;

-- name: DaftarLaporanQuest :many
SELECT * FROM arutha_quest_report
WHERE quest_id = $1 AND user_id = $2
ORDER BY tanggal DESC;

-- name: CekLaporanSerupa :one
-- Laporan yang isinya sama persis dengan laporan pengguna ini pada misi lain
-- ditolak — mencegah pengguna menempelkan catatan yang sama berkali-kali.
SELECT EXISTS (
    SELECT 1 FROM arutha_quest_report r
    WHERE r.user_id = sqlc.arg(user_id)
      AND lower(btrim(r.proof)) = lower(btrim(sqlc.arg(proof)::text))
) AS ada;
