-- Satu reroll gratis untuk setiap akun, sebagai hadiah setelah mendaftar.
--
-- Disimpan sebagai ANGKA, bukan bendera, karena hadiah ini bisa saja ditambah
-- lagi nanti (mis. bonus ulang tahun) tanpa mengubah skema. Nilai bawaannya 1
-- supaya akun baru langsung mendapatkannya tanpa jalur pendaftaran perlu
-- menyentuh kolom ini — jalur daftar email dan daftar Google sama-sama aman.
--
-- Arti satu angka di sini: satu kali MENGGANTI KETIGA KARTU undian sekaligus
-- (bukan satu kartu — tukar per kartu sudah punya jatahnya sendiri, lihat
-- bakatTukarPerKartu di handlers/bakat.go). Bisa disimpan dan dipakai kapan
-- saja selama ada undian yang terbuka.
ALTER TABLE arutha_user ADD COLUMN reroll_bakat INTEGER NOT NULL DEFAULT 1;

-- Reroll tidak boleh membuat saldo negatif; penjaganya di kueri
-- (BakatRerollPakai memakai `WHERE reroll_bakat > 0`), dan kolom ini ikut
-- dijaga di sini supaya data lama/rusak tidak bisa turun di bawah nol.
ALTER TABLE arutha_user ADD CONSTRAINT arutha_user_reroll_bakat_positif
    CHECK (reroll_bakat >= 0);
