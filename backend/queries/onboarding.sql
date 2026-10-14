-- Jawaban onboarding (10 pertanyaan) — dipakai untuk analisis AI dan bisa
-- ditampilkan ulang di halaman profil.

-- name: ListOnboardingAnswers :many
SELECT * FROM onboarding_answer
WHERE user_id = $1
ORDER BY created_at;

-- name: SimpanHasilOnboarding :one
-- Menyimpan hasil analisis perkenalan dalam SATU perjalanan ke database: data
-- pengguna (nama, tanggal lahir, selesai perkenalan), identitas dan lima
-- dimensi karakter, sekaligus surat sambutan di kotak surat. Sebelumnya tiga
-- perjalanan terpisah (sekitar 900 ms).
--
-- Surat sambutan hanya dibuat sekali (dijaga NOT EXISTS), jadi mengulang
-- perkenalan tidak menumpuk surat yang sama.
WITH pengguna AS (
    UPDATE arutha_user u
    SET name = $2, birth_date = $3, onboarded_at = now(), updated_at = now()
    WHERE u.id = $1
    RETURNING u.*
),
profil AS (
    UPDATE character_profile cp
    SET archetype = $4, zodiac = $5,
        jiwa = $6, raga = $7, harta = $8, ilmu = $9, karma = $10,
        updated_at = now()
    WHERE cp.user_id = $1
    RETURNING cp.id
),
surat AS (
    INSERT INTO arutha_mail (user_id, title, body, kind)
    SELECT $1, $11, $12, 'sistem'
    WHERE NOT EXISTS (
        SELECT 1 FROM arutha_mail m
        WHERE m.user_id = $1 AND m.kind = 'sistem'
    )
    RETURNING id
)
SELECT p.*,
       (SELECT count(*)::int FROM profil) AS profil_diperbarui,
       (SELECT count(*)::int FROM surat) AS surat_terkirim
FROM pengguna p;

-- name: SimpanJawabanOnboarding :exec
-- Menyimpan seluruh jawaban perkenalan dalam SATU perjalanan: jawaban yang
-- tidak lagi dipakai dihapus, jawaban baru ditulis sekaligus. Sebelumnya satu
-- DELETE ditambah sepuluh INSERT = sebelas perjalanan ke database.
--
-- Kolom pertanyaan/jawaban dibaca dari tiap unsur JSON, jadi namanya jelas
-- dipakai di kedua perintah di bawah.
WITH baru AS (
    SELECT j->>'pertanyaan' AS pertanyaan, j->>'jawaban' AS jawaban
    FROM jsonb_array_elements(sqlc.arg(jawaban)::jsonb) AS j
),
hapus AS (
    DELETE FROM onboarding_answer
    WHERE user_id = sqlc.arg(user_id)
      AND question_id NOT IN (SELECT pertanyaan FROM baru)
)
INSERT INTO onboarding_answer (user_id, question_id, answer)
SELECT sqlc.arg(user_id), pertanyaan, jawaban FROM baru
ON CONFLICT (user_id, question_id) DO UPDATE
    SET answer = EXCLUDED.answer, created_at = now();
