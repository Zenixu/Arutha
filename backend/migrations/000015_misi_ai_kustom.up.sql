-- Misi buatan pengguna lewat panel "Buat misi dengan AI".
--
-- `konsekuensi` adalah kalimat sanksi yang ditulis AI saat misi dibuat, disimpan
-- apa adanya supaya pengguna bisa membacanya lagi kapan pun — bukan dihitung
-- ulang di tampilan, karena AI hanya sekali menulisnya.
--
-- `durasi_hari` adalah tenggat misi mingguan/bulanan yang dipilih pengguna.
-- Kosong berarti memakai bawaan: mingguan 7 hari, bulanan 30 hari. Kolom
-- `min_laporan` tidak disentuh: jumlah laporan yang diminta tetap dihitung dari
-- jenis misi, sedangkan durasi hanya menentukan kapan misi dianggap gagal.
ALTER TABLE arutha_quest_log
    ADD COLUMN konsekuensi TEXT,
    ADD COLUMN durasi_hari INTEGER;

-- Misi berkala yang lewat tenggat perlu ditemukan cepat saat daftar dibuka.
CREATE INDEX idx_quest_berkala_aktif
    ON arutha_quest_log (user_id, type, created_at)
    WHERE status = 'active' AND type IN ('weekly', 'monthly');
