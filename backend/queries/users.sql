-- name: CreateUser :one
INSERT INTO arutha_user (username, email, password_hash, name, birth_date)
VALUES ($1, $2, $3, $4, $5)
RETURNING *;

-- name: GetUserByEmail :one
SELECT * FROM arutha_user WHERE email = $1;

-- name: GetUserByID :one
SELECT * FROM arutha_user WHERE id = $1;

-- name: UpdateProfile :one
-- Hanya username yang diubah di sini. Nama panggilan punya jalur sendiri
-- (GantiNamaBersyarat) karena jumlah pergantiannya dibatasi 3 kali per 7 hari.
UPDATE arutha_user
SET username = $2, updated_at = now()
WHERE id = $1
RETURNING *;

-- name: UpdateProfilKarakter :one
-- Mengubah bio dan/atau foto profil karakter. Keduanya opsional: parameter NULL
-- berarti "jangan diubah", sedangkan teks kosong berarti "kosongkan" (dipakai
-- untuk menghapus foto). COALESCE menjaga kolom apa adanya saat parameternya
-- NULL, dan tetap bisa menyimpan teks kosong karena '' bukanlah NULL.
UPDATE arutha_user
SET bio        = COALESCE(sqlc.narg('bio'), bio),
    avatar_url = COALESCE(sqlc.narg('avatar_url'), avatar_url),
    updated_at = now()
WHERE id = $1
RETURNING *;

-- name: SetStreak :one
UPDATE arutha_user
SET streak = $2, last_active = now()::date, updated_at = now()
WHERE id = $1 AND (last_active IS NULL OR last_active < now()::date)
RETURNING *;

-- name: CountUsers :one
SELECT count(*) FROM arutha_user;

-- name: CreateGoogleUser :one
-- Pengguna yang masuk lewat Google tidak punya kata sandi (password_hash NULL).
INSERT INTO arutha_user (username, email, google_id, avatar_url, name)
VALUES ($1, $2, $3, $4, $5)
RETURNING *;

-- name: GetUserByGoogleID :one
SELECT * FROM arutha_user WHERE google_id = $1;

-- name: LinkGoogleAccount :one
-- Menyambungkan akun Google ke akun yang sudah ada (email sama).
UPDATE arutha_user
SET google_id  = $2,
    avatar_url = COALESCE($3, avatar_url),
    name       = COALESCE(name, $4),
    updated_at = now()
WHERE id = $1
RETURNING *;

-- name: MarkTutorialDone :one
-- Menandai tutorial dasar sudah dilihat. Dipanggil saat pengguna menekan
-- "Selesai" maupun "Lewati tutorial" di dashboard pertama kalinya.
--
-- Penanda per halaman ada di `arutha_tutorial` (keputusan #74); kolom ini
-- disimpan supaya jawaban `GET /me` yang lama (`tutorial_done`) tetap benar.
UPDATE arutha_user
SET tutorial_at = now(), updated_at = now()
WHERE id = $1
RETURNING *;

-- name: TandaiTutorial :exec
-- Menandai tutorial SATU halaman sudah dilihat. Aman dipanggil berkali-kali:
-- barisnya hanya dibuat sekali (keputusan #74).
INSERT INTO arutha_tutorial (user_id, halaman)
VALUES ($1, $2)
ON CONFLICT (user_id, halaman) DO NOTHING;

-- name: TutorialSelesai :many
-- Daftar halaman yang tutorialnya sudah dilihat pengguna ini.
SELECT halaman FROM arutha_tutorial WHERE user_id = $1;

-- name: GetMe :one
-- Seluruh isi halaman profil & dasbor dalam SATU perjalanan ke database:
-- data pengguna, lima dimensi, rasi bintang & arketipe, jumlah ganti nama pada
-- 7 hari terakhir, serta jumlah surat yang belum dibaca (dipakai penanda di
-- kepala halaman).
--
-- Sebelumnya ini tiga query terpisah (pengguna, profil karakter, riwayat ganti
-- nama). Database Arutha berada di region Sydney, jadi tiap perjalanan
-- bolak-balik memakan sekitar 290 ms — tiga perjalanan berarti pengguna
-- menunggu hampir satu detik setiap kali halaman dibuka.
SELECT
    u.id, u.username, u.email, u.name, u.bio, u.avatar_url, u.birth_date, u.role,
    u.level, u.xp, u.streak, u.last_active, u.onboarded_at, u.tutorial_at,
    p.jiwa, p.raga, p.harta, p.ilmu, p.karma, p.zodiac, p.archetype,
    (SELECT count(*)::int FROM arutha_name_change nc
      WHERE nc.user_id = u.id AND nc.changed_at >= now() - interval '7 days')
      AS name_change_terpakai,
    (SELECT count(*)::int FROM arutha_mail m
      WHERE m.user_id = u.id AND m.is_read = false)
      AS mail_belum_dibaca,
    -- Halaman yang tutorialnya sudah dilihat (keputusan #74). Dikirim sebagai
    -- satu larik supaya klien tahu halaman mana yang belum mengenalkan diri.
    (SELECT COALESCE(array_agg(t.halaman ORDER BY t.halaman), '{}')::text[]
       FROM arutha_tutorial t
      WHERE t.user_id = u.id)
      AS tutorial_selesai,
    -- Jatah "Buat misi dengan AI" dipisah per jenis (harian/mingguan/
    -- bulanan), jadi tombolnya bisa tahu keadaannya tanpa permintaan tambahan
    -- dan memakai jatah mingguan tidak memakan jatah harian.
    EXISTS (
        SELECT 1 FROM arutha_quest_log q
        WHERE q.user_id = u.id AND q.sumber = 'ai' AND q.type = 'daily'
          AND (q.created_at AT TIME ZONE 'Asia/Jakarta')::date
              = (now() AT TIME ZONE 'Asia/Jakarta')::date
    ) AS misi_ai_harian_terpakai,
    EXISTS (
        SELECT 1 FROM arutha_quest_log q
        WHERE q.user_id = u.id AND q.sumber = 'ai' AND q.type = 'weekly'
          AND (q.created_at AT TIME ZONE 'Asia/Jakarta')::date
              >= (date_trunc('week', now() AT TIME ZONE 'Asia/Jakarta'))::date
    ) AS misi_ai_mingguan_terpakai,
    EXISTS (
        SELECT 1 FROM arutha_quest_log q
        WHERE q.user_id = u.id AND q.sumber = 'ai' AND q.type = 'monthly'
          AND (q.created_at AT TIME ZONE 'Asia/Jakarta')::date
              >= (date_trunc('month', now() AT TIME ZONE 'Asia/Jakarta'))::date
    ) AS misi_ai_bulanan_terpakai
FROM arutha_user u
LEFT JOIN character_profile p ON p.user_id = u.id
WHERE u.id = $1;

-- name: UpdatePassword :one
-- Mengubah kata sandi pengguna terautentikasi.
UPDATE arutha_user
SET password_hash = $2, updated_at = now()
WHERE id = $1
RETURNING *;
