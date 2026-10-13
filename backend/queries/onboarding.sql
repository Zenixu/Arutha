-- Jawaban onboarding (10 pertanyaan) — dipakai untuk analisis AI dan bisa
-- ditampilkan ulang di halaman profil.

-- name: CreateOnboardingAnswer :one
INSERT INTO onboarding_answer (user_id, question_id, answer)
VALUES ($1, $2, $3)
RETURNING *;

-- name: ListOnboardingAnswers :many
SELECT * FROM onboarding_answer
WHERE user_id = $1
ORDER BY created_at;

-- name: DeleteOnboardingAnswers :exec
DELETE FROM onboarding_answer WHERE user_id = $1;
