-- Arutha — gacha bakat
--
-- Sebelum ini bakat hanya bisa DIBACA (lewat /codex); tidak ada cara
-- memilikinya. Mulai sekarang setiap naik level memberi jatah undian:
-- 3 roll, tiap roll menampilkan 1 kandidat.
--
-- Aturan mainnya, dan bagaimana tabel ini menegakkannya:
--
--   * "Naik level" memberi 3 roll. Jatahnya TIDAK disimpan sebagai angka yang
--     bisa meleset — ia selalu dihitung dari (level - 1) × 3. Jadi jatah tidak
--     bisa hilang karena satu permintaan yang gagal di tengah jalan, dan tidak
--     ada dua sumber kebenaran yang bisa berselisih.
--
--   * Satu roll = satu baris. Kolom `level` + `urutan` menandai roll ke berapa
--     dari jatah level mana. Indeks unik di bawahnya membuat roll yang sama
--     tidak bisa diundi dua kali — inilah yang menutup celah "segarkan halaman
--     untuk mengundi ulang".
--
--   * Kandidat yang belum diputuskan disimpan lebih dulu dengan aksi
--     'pending'. Tanpa itu, menutup dan membuka kembali halaman akan
--     menghasilkan kandidat baru sampai dapat yang diinginkan.
--
--   * "Buang" berarti aksi 'discarded'. Bakat yang sudah dibuang tidak muncul
--     lagi pada roll berikutnya DI LEVEL YANG SAMA — sesuai keputusan bahwa
--     buang hanya berlaku untuk sesi gacha yang sedang berjalan, bukan
--     selamanya.
--
--   * Satu bakat hanya bisa dimiliki sekali. Ditegakkan indeks unik parsial
--     (hanya untuk baris 'picked'), bukan oleh pemeriksaan di Go — supaya dua
--     permintaan yang datang bersamaan tidak bisa menembusnya.

CREATE TABLE IF NOT EXISTS arutha_talent_roll (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    level      INTEGER NOT NULL CHECK (level >= 2),
    urutan     INTEGER NOT NULL CHECK (urutan BETWEEN 1 AND 3),
    talent_id  TEXT NOT NULL,
    rarity     TEXT NOT NULL,
    aksi       TEXT NOT NULL DEFAULT 'pending'
               CHECK (aksi IN ('pending', 'picked', 'discarded')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    decided_at TIMESTAMPTZ
);

-- Satu (level, urutan) hanya boleh diundi sekali.
CREATE UNIQUE INDEX IF NOT EXISTS idx_talent_roll_unik
    ON arutha_talent_roll (user_id, level, urutan);

-- Satu bakat hanya boleh dimiliki sekali per pengguna.
CREATE UNIQUE INDEX IF NOT EXISTS idx_talent_roll_dimiliki
    ON arutha_talent_roll (user_id, talent_id) WHERE aksi = 'picked';

-- Riwayat undian dibaca utuh setiap halaman bakat dibuka; indeks unik di atas
-- sudah melayani pencarian per pengguna, jadi tidak perlu indeks tambahan.
