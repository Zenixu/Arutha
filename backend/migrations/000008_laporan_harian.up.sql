-- Laporan harian untuk misi mingguan dan bulanan.
--
-- Misi jangka panjang tidak boleh dituntaskan sekali duduk. Pengguna mengirim
-- satu laporan setiap hari, dan misi baru boleh diselesaikan setelah jumlah
-- laporannya cukup (lihat kolom min_laporan pada arutha_quest_log).
CREATE TABLE arutha_quest_report (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quest_id        UUID NOT NULL REFERENCES arutha_quest_log (id) ON DELETE CASCADE,
    user_id         UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    tanggal         DATE NOT NULL,
    proof           TEXT NOT NULL,
    proof_image_url TEXT,
    proof_verdict   TEXT,
    proof_feedback  TEXT,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Satu laporan per hari untuk setiap misi.
    CONSTRAINT arutha_quest_report_sehari_sekali UNIQUE (quest_id, tanggal)
);

CREATE INDEX idx_report_quest ON arutha_quest_report (quest_id, tanggal DESC);

-- Berapa hari laporan yang dibutuhkan sebelum misi boleh diselesaikan.
-- Dihitung otomatis dari jenis misi, jadi misi baru selalu mendapat angkanya
-- yang benar tanpa perlu diisi satu per satu:
--   mingguan = 3 hari, bulanan = 4 hari, harian/spesial = 0 (tanpa laporan).
ALTER TABLE arutha_quest_log
    ADD COLUMN min_laporan INTEGER
    GENERATED ALWAYS AS (
        CASE type
            WHEN 'weekly' THEN 3
            WHEN 'monthly' THEN 4
            ELSE 0
        END
    ) STORED NOT NULL;
