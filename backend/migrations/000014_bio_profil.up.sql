-- Bio singkat di profil karakter.
--
-- Kolom ini menyimpan satu-dua baris kalimat yang ditulis pengguna sendiri
-- tentang dirinya, ditampilkan di kartu identitas halaman Karakter. Sengaja
-- dipisah dari `name` (nama panggilan) dan `username` (pegangan akun): nama
-- punya jatah ganti 3 kali per minggu, sedangkan bio boleh diubah kapan saja
-- dan tidak dipakai untuk mengenali akun.
--
-- Batas panjangnya ditegakkan di server (200 huruf), bukan di basis data,
-- supaya pesan galatnya bisa menjelaskan batas itu kepada pengguna.
ALTER TABLE arutha_user
    ADD COLUMN IF NOT EXISTS bio TEXT;
