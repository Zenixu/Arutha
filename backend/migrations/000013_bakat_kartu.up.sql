-- Undian bakat: satu roll = tiga kartu sekaligus, tiap kartu boleh ditukar sekali.
--
-- Aturan lama: satu level memberi TIGA roll terpisah, tiap roll menampilkan satu
-- bakat, dan membuang kandidat berarti roll itu hangus. Aturan yang berlaku
-- sekarang: satu level memberi SATU roll, langsung tiga kartu, pemain memilih
-- satu di antaranya, dan tiap kartu boleh ditukar SEKALI sebelum dipilih —
-- jadi membuang kartu jelek tidak memakan jatah, hanya memakai kesempatan
-- tukarnya sendiri.
--
-- Arti kolom `urutan` ikut berubah, tanpa perlu memindahkan data: dulu ia nomor
-- roll di dalam satu level, sekarang ia nomor kartu di dalam satu undian. Baris
-- lama tetap terbaca benar karena keduanya bernilai 1–3 pada level yang sama:
-- undian sebuah level dianggap selesai begitu tidak ada lagi kartunya yang
-- berstatus 'pending' — persis seperti keadaan baris lama yang sudah diputuskan.

-- Berapa kali kartu ini sudah ditukar. Nilainya 0 atau 1; kendalanya dijaga
-- basis data, bukan pemeriksaan di Go, supaya dua permintaan yang datang
-- bersamaan tidak bisa menukar kartu yang sama dua kali.
ALTER TABLE arutha_talent_roll
    ADD COLUMN IF NOT EXISTS tukar INTEGER NOT NULL DEFAULT 0;

-- Bakat yang barusan ditukar keluar dari slot ini. Gunanya satu: menyaring
-- undian berikutnya supaya bakat yang sudah muncul di undian ini tidak muncul
-- lagi — menukar kartu lalu mendapat bakat yang sama persis terasa seperti
-- undiannya rusak, padahal cuma kebetulan.
ALTER TABLE arutha_talent_roll
    ADD COLUMN IF NOT EXISTS sebelum TEXT;

ALTER TABLE arutha_talent_roll
    DROP CONSTRAINT IF EXISTS arutha_talent_roll_tukar_check;

ALTER TABLE arutha_talent_roll
    ADD CONSTRAINT arutha_talent_roll_tukar_check CHECK (tukar BETWEEN 0 AND 1);
