-- Arutha — konsol admin
--
-- Tiga aturan yang ditegakkan di sini, semuanya di tingkat basis data supaya
-- tidak bisa ditembus dua permintaan yang datang bersamaan:
--
--   * Misi spesial DIBUAT admin dan DIVERIFIKASI admin. Tidak ada jalur AI yang
--     bisa menyetujui pengajuan; keputusan hanya lahir dari endpoint admin.
--     Karena itu tabel misi mendapat dimensi, tingkat minimum, dan siapa
--     pembuatnya, sementara tabel pengajuan mendapat kolom keputusan
--     (reviewed_at, reviewed_by, admin_note, xp_awarded).
--
--   * Satu pengguna hanya boleh punya SATU pengajuan menunggu per misi. Tanpa
--     itu, menekan tombol kirim dua kali akan menumpuk pengajuan kembar di meja
--     admin.
--
--   * Bakat yang diberikan admin TIDAK memakan jatah undian gacha. Karena itu
--     tabel undian mendapat kolom `sumber`, dan indeks unik (level, urutan)
--     dipersempit ke baris 'gacha' saja. Tanpa itu, satu bakat hadiah admin di
--     level yang sama akan membuat roll gacha pengguna dianggap sudah terpakai.
--
-- Ditambah satu tabel jejak: arutha_admin_action. Tindakan admin menyentuh data
-- orang lain dan tidak bisa dibatalkan, jadi setiap tindakan dicatat beserta
-- siapa pelakunya.

-- ── Misi spesial: jadi milik admin ────────────────────────
ALTER TABLE arutha_global_quests
    ADD COLUMN dimension  TEXT CHECK (dimension IN ('jiwa', 'raga', 'harta', 'ilmu', 'karma')),
    ADD COLUMN min_level  INTEGER NOT NULL DEFAULT 1 CHECK (min_level BETWEEN 1 AND 99),
    ADD COLUMN created_by UUID REFERENCES arutha_user (id) ON DELETE SET NULL;

-- ── Pengajuan: keputusan hanya boleh datang dari admin ────
ALTER TABLE arutha_global_quest_submissions
    ADD COLUMN reviewed_at TIMESTAMPTZ,
    ADD COLUMN reviewed_by UUID REFERENCES arutha_user (id) ON DELETE SET NULL,
    ADD COLUMN admin_note  TEXT,
    ADD COLUMN xp_awarded  INTEGER NOT NULL DEFAULT 0;

-- Satu pengajuan menunggu per (misi, pengguna). Pengajuan yang sudah diputus
-- tidak dihitung, jadi pengguna boleh mengajukan ulang setelah ditolak.
CREATE UNIQUE INDEX IF NOT EXISTS idx_gqs_satu_menunggu
    ON arutha_global_quest_submissions (quest_id, user_id)
    WHERE status = 'pending';

CREATE INDEX IF NOT EXISTS idx_gqs_status ON arutha_global_quest_submissions (status, created_at DESC);

-- ── Undian bakat: bedakan asal bakat ──────────────────────
-- Nama constraint dibuat Postgres sendiri karena dulu ditulis tanpa nama.
ALTER TABLE arutha_talent_roll DROP CONSTRAINT IF EXISTS arutha_talent_roll_level_check;
ALTER TABLE arutha_talent_roll DROP CONSTRAINT IF EXISTS arutha_talent_roll_urutan_check;

ALTER TABLE arutha_talent_roll
    ADD COLUMN sumber TEXT NOT NULL DEFAULT 'gacha' CHECK (sumber IN ('gacha', 'admin')),
    ADD CONSTRAINT arutha_talent_roll_level_check CHECK (level >= 2 OR sumber = 'admin'),
    ADD CONSTRAINT arutha_talent_roll_urutan_check CHECK (urutan BETWEEN 1 AND 3 OR sumber = 'admin');

-- Indeks "satu (level, urutan) sekali undi" kini hanya berlaku untuk gacha.
DROP INDEX IF EXISTS idx_talent_roll_unik;
CREATE UNIQUE INDEX IF NOT EXISTS idx_talent_roll_unik
    ON arutha_talent_roll (user_id, level, urutan) WHERE sumber = 'gacha';

-- Indeks di atas kini bersifat parsial, jadi tidak lagi bisa melayani
-- pembacaan riwayat undian per pengguna. Tambahkan indeks biasa untuk itu.
CREATE INDEX IF NOT EXISTS idx_talent_roll_user ON arutha_talent_roll (user_id);

-- ── Jejak tindakan admin ──────────────────────────────────
CREATE TABLE arutha_admin_action (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id   UUID REFERENCES arutha_user (id) ON DELETE SET NULL,
    target_id  UUID,
    aksi       TEXT NOT NULL,
    detail     JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_admin_action_created ON arutha_admin_action (created_at DESC);
CREATE INDEX idx_admin_action_target ON arutha_admin_action (target_id);
