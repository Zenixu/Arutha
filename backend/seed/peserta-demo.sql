-- Peserta contoh untuk papan peringkat.
--
-- Ini DATA DEMO, bukan pengguna sungguhan: seluruh alamat surelnya memakai
-- domain contoh `@arutha.example` supaya langsung kelihatan bahwa akun ini
-- disiapkan untuk memperagakan papan peringkat. Akun contoh tidak punya kata
-- sandi (`password_hash` NULL), jadi tidak ada yang bisa masuk dengannya.
--
-- Angka level & XP sengaja dibuat konsisten dengan kurva aplikasi
-- (level 2 = 1.000 XP, lalu bertambah 500 setiap kenaikan), dan tiap dimensi
-- punya juara yang berbeda supaya tiap kategori papan peringkat terisi.
--
-- Menjalankan ulang berkas ini aman (ON CONFLICT DO NOTHING).
-- Menghapus seluruh peserta contoh:
--   delete from arutha_user where email like '%@arutha.example';

WITH data(nama, pegangan, lahir, rasi, arketipe, level, xp, streak,
          jiwa, raga, harta, ilmu, karma) AS (
    VALUES
        ('Raka Wijaya',    'raka.wijaya',    DATE '1999-03-24', 'Aries',       'Penjelajah', 6, 12400, 21, 88, 62, 55, 70, 66),
        ('Sinta Maharani', 'sinta.maharani', DATE '2000-09-15', 'Virgo',       'Cendekia',   5,  9800, 17, 71, 58, 60, 91, 64),
        ('Bagas Pratama',  'bagas.pratama',  DATE '1998-07-02', 'Cancer',      'Pendekar',   5,  7600, 12, 60, 86, 58, 55, 62),
        ('Nadia Kusuma',   'nadia.kusuma',   DATE '2001-01-30', 'Aquarius',    'Saudagar',   4,  6100,  9, 64, 57, 84, 66, 60),
        ('Fajar Ramadhan', 'fajar.ramadhan', DATE '1997-11-08', 'Scorpio',     'Pelindung',  4,  4800, 14, 66, 70, 52, 61, 89),
        ('Intan Permata',  'intan.permata',  DATE '2002-05-19', 'Taurus',      'Perawat',    3,  3200,  6, 80, 55, 63, 72, 68),
        ('Yoga Saputra',   'yoga.saputra',   DATE '2000-02-11', 'Aquarius',    'Petualang',  2,  1500,  4, 58, 75, 61, 57, 64),
        ('Dewi Lestari',   'dewi.lestari',   DATE '1999-12-05', 'Sagittarius', 'Penulis',    2,  1100,  3, 69, 56, 59, 78, 71)
),
baru AS (
    INSERT INTO arutha_user
        (username, email, name, birth_date, level, xp, streak, role,
         onboarded_at, tutorial_at, last_active)
    SELECT
        pegangan,
        pegangan || '@arutha.example',
        nama,
        lahir,
        level,
        xp,
        streak,
        'user',
        now() - interval '30 days',
        now() - interval '30 days',
        current_date
    FROM data
    ON CONFLICT (email) DO NOTHING
    RETURNING id, username
)
INSERT INTO character_profile
    (user_id, archetype, zodiac, jiwa, raga, harta, ilmu, karma)
SELECT b.id, d.arketipe, d.rasi, d.jiwa, d.raga, d.harta, d.ilmu, d.karma
FROM baru b
JOIN data d ON d.pegangan = b.username
ON CONFLICT (user_id) DO NOTHING;
