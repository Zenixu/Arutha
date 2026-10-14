-- Indeks untuk membuat setiap halaman cukup SATU perjalanan ke database.
--
-- Database Arutha berada di region Sydney, jadi satu perjalanan bolak-balik
-- memakan sekitar 290 ms. Setiap indeks di bawah ini menggantikan beberapa
-- perjalanan berurutan dengan satu perintah saja.

-- Satu pengguna hanya boleh punya satu jawaban untuk satu pertanyaan.
-- Selain menjaga data tetap bersih, indeks unik ini memungkinkan penyimpanan
-- seluruh jawaban perkenalan dengan satu perintah INSERT ... ON CONFLICT,
-- menggantikan satu DELETE + sepuluh INSERT.
CREATE UNIQUE INDEX IF NOT EXISTS uq_onboarding_answer_user_question
    ON onboarding_answer (user_id, question_id);

-- Daftar riwayat statistik selalu diambil "milik satu pengguna, terbaru dulu".
CREATE INDEX IF NOT EXISTS idx_stat_history_user_time
    ON stat_history (user_id, created_at DESC);
