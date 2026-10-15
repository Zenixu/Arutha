-- Membatalkan migrasi gacha bakat. Riwayat undian ikut hilang, jadi bakat yang
-- sudah dimiliki pengguna juga tidak bisa dipulihkan dari tabel ini.
DROP TABLE IF EXISTS arutha_talent_roll;
