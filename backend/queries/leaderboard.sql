-- name: PapanPeringkat :many
-- Papan peringkat untuk satu kategori, dalam SATU perjalanan ke database.
--
-- Kategori "level" mengurutkan total XP (level mengikuti XP, jadi urutannya
-- sama dengan level lalu XP); kategori dimensi (jiwa, raga, harta, ilmu,
-- karma) mengurutkan nilai dimensi itu, dengan level dan XP sebagai pemecah
-- seri. Kolom `id` di ujung urutan membuat hasilnya selalu sama untuk nilai
-- yang seri, sehingga peringkat tidak berubah-ubah sendiri.
--
-- Angka pengurut yang sama dipakai untuk kolom `skor_dimensi` yang dikirim ke
-- antarmuka, jadi peserta melihat angka yang benar-benar dipakai mengurutkan.
--
-- Peringkat TIDAK dihitung di dalam SQL (fungsi jendela belum dikenali sqlc
-- saat dipakai lewat CTE). Karena barisnya sudah tersusun dari yang tertinggi,
-- nomor urut cukup dihitung sekali saat membentuk balasan — tetap satu
-- perjalanan ke database, tanpa query kedua.
--
-- `total_peserta` ikut diambil sebagai sub-query skalar supaya jumlah peserta
-- tidak perlu perjalanan tambahan.
WITH nilai AS (
    SELECT
        u.id, u.name, u.username, u.avatar_url, u.level, u.xp, u.streak,
        u.last_active,
        COALESCE(p.jiwa, 0)  AS jiwa,
        COALESCE(p.raga, 0)  AS raga,
        COALESCE(p.harta, 0) AS harta,
        COALESCE(p.ilmu, 0)  AS ilmu,
        COALESCE(p.karma, 0) AS karma
    FROM arutha_user u
    LEFT JOIN character_profile p ON p.user_id = u.id
    WHERE u.onboarded_at IS NOT NULL
)
SELECT
    n.id, n.name, n.username, n.avatar_url, n.level, n.xp, n.streak, n.last_active,
    n.jiwa, n.raga, n.harta, n.ilmu, n.karma,
    (CASE sqlc.arg(kategori)::text
        WHEN 'jiwa'  THEN n.jiwa
        WHEN 'raga'  THEN n.raga
        WHEN 'harta' THEN n.harta
        WHEN 'ilmu'  THEN n.ilmu
        WHEN 'karma' THEN n.karma
        ELSE n.xp
    END)::int AS skor_dimensi,
    (SELECT count(*)::int FROM nilai) AS total_peserta
FROM nilai n
ORDER BY
    CASE sqlc.arg(kategori)::text
        WHEN 'jiwa'  THEN n.jiwa
        WHEN 'raga'  THEN n.raga
        WHEN 'harta' THEN n.harta
        WHEN 'ilmu'  THEN n.ilmu
        WHEN 'karma' THEN n.karma
        ELSE n.xp
    END DESC,
    n.level DESC, n.xp DESC, n.id
LIMIT sqlc.arg(batas);
