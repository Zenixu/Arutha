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

-- name: PeringkatSaya :one
-- Posisi SATU pengguna pada satu kategori, lengkap dengan nomor peringkatnya
-- dan jumlah peserta (keputusan #72).
--
-- Dipakai hanya ketika baris pengguna tidak ikut terambil pada daftar teratas
-- — misalnya ia di peringkat 42 sementara yang diambil 10 besar. Jadi jalur
-- biasa (pengguna ada di 10 besar) tetap satu perjalanan ke database, dan
-- halaman peringkat tidak perlu mengambil 100 baris hanya untuk mencari satu.
--
-- Urutannya persis sama dengan PapanPeringkat: skor, lalu level, lalu xp, lalu
-- id sebagai pemecah seri yang tetap. Nomor peringkat = 1 + jumlah peserta yang
-- urutannya berada di atas pengguna, jadi angkanya tidak mungkin berbeda dari
-- daftar yang dilihat pengguna.
WITH nilai AS (
    SELECT
        u.id AS user_id, u.name, u.username, u.avatar_url, u.level, u.xp, u.streak,
        u.last_active,
        (CASE sqlc.arg(kategori)::text
            WHEN 'jiwa'  THEN COALESCE(p.jiwa, 0)
            WHEN 'raga'  THEN COALESCE(p.raga, 0)
            WHEN 'harta' THEN COALESCE(p.harta, 0)
            WHEN 'ilmu'  THEN COALESCE(p.ilmu, 0)
            WHEN 'karma' THEN COALESCE(p.karma, 0)
            ELSE u.xp
        END)::int AS skor
    FROM arutha_user u
    LEFT JOIN character_profile p ON p.user_id = u.id
    WHERE u.onboarded_at IS NOT NULL
),
saya AS (
    SELECT * FROM nilai WHERE user_id = sqlc.arg(user_id)
),
di_atas AS (
    -- Berapa peserta yang urutannya berada di atas pengguna. Dihitung sebagai
    -- satu baris tersendiri supaya kueri ini tidak perlu merujuk baris luar.
    SELECT count(*)::int AS jumlah
    FROM nilai n, saya t
    WHERE (n.skor, n.level, n.xp) > (t.skor, t.level, t.xp)
       OR ((n.skor, n.level, n.xp) = (t.skor, t.level, t.xp) AND n.user_id < t.user_id)
)
SELECT
    s.user_id AS id,
    s.name, s.username, s.avatar_url, s.level, s.xp, s.streak, s.last_active,
    s.skor AS skor_dimensi,
    (1 + (SELECT jumlah FROM di_atas))::int AS peringkat,
    (SELECT count(*)::int FROM nilai) AS total_peserta
FROM saya s;
