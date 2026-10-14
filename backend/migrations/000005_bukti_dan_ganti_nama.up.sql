-- ── Bukti misi: catatan WAJIB, gambar opsional ────────────────────────
-- Catatan bukti tidak lagi sekadar pelengkap. Misi hanya boleh ditandai
-- selesai setelah pengguna menuliskan bukti pengerjaannya, dan The Arbiter
-- memeriksa apakah catatan itu benar-benar menggambarkan misi.
ALTER TABLE arutha_quest_log
    ADD COLUMN proof           TEXT,
    ADD COLUMN proof_image_url TEXT,
    ADD COLUMN proof_verdict   TEXT,
    ADD COLUMN proof_feedback  TEXT;

-- ── Batas ganti nama panggilan: 3 kali per 7 hari ────────────────────
-- Riwayat disimpan per baris supaya batasnya bisa dihitung dari jendela
-- waktu berjalan, bukan dari penghitung yang bisa meleset.
CREATE TABLE arutha_name_change (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    old_name   TEXT,
    new_name   TEXT NOT NULL,
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_name_change_user_time ON arutha_name_change (user_id, changed_at DESC);
