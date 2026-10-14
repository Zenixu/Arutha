-- Kueri untuk dasbor admin (khusus role 'admin').
--
-- Semua angka diambil dalam SATU perjalanan ke database memakai sub-query
-- skalar, supaya dasbor tidak membuka belasan koneksi hanya untuk menghitung.

-- name: RingkasanAdmin :one
SELECT
    (SELECT COUNT(*) FROM arutha_user)::int                                          AS total_pengguna,
    (SELECT COUNT(*) FROM arutha_user WHERE last_active >= CURRENT_DATE - 7)::int     AS aktif_7_hari,
    (SELECT COUNT(*) FROM arutha_user
      WHERE created_at >= now() - interval '7 days')::int                            AS baru_7_hari,
    (SELECT COUNT(*) FROM arutha_user WHERE role = 'admin')::int                     AS jumlah_admin,
    (SELECT COUNT(*) FROM arutha_user WHERE onboarded_at IS NOT NULL)::int           AS sudah_perkenalan,
    (SELECT COUNT(*) FROM arutha_quest_log)::int                                     AS total_misi,
    (SELECT COUNT(*) FROM arutha_quest_log WHERE status = 'active')::int             AS misi_berjalan,
    (SELECT COUNT(*) FROM arutha_quest_log WHERE status = 'completed')::int          AS misi_selesai,
    (SELECT COUNT(*) FROM arutha_quest_log WHERE status = 'claimed')::int            AS misi_diklaim,
    (SELECT COUNT(*) FROM arutha_quest_log WHERE status = 'expired')::int            AS misi_terlewat,
    (SELECT COUNT(*) FROM arutha_quest_report)::int                                  AS total_laporan,
    (SELECT COUNT(*) FROM arutha_mail WHERE NOT is_read)::int                        AS surat_belum_dibaca,
    (SELECT COUNT(*) FROM arutha_tarot_draw)::int                                    AS tarot_dibuka,
    (SELECT COUNT(*) FROM arutha_name_change)::int                                   AS ganti_nama,
    (SELECT COALESCE(ROUND(AVG(level)), 0)::int FROM arutha_user)                    AS rata_level;

-- name: DaftarPenggunaAdmin :many
-- Daftar pengguna terbaru beserta nilai lima dimensinya, untuk tabel di dasbor.
SELECT
    u.id,
    u.username,
    COALESCE(u.name, '')::text              AS nama,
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
ORDER BY u.created_at DESC
LIMIT sqlc.arg(batas);
