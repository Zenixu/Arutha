DELETE FROM arutha_mail
WHERE user_id IS NULL AND title = 'Selamat datang di Arutha';

DELETE FROM arutha_global_quests
WHERE title IN ('Ajak 1 teman mencoba Arutha', 'Refleksi 7 hari', 'Baca 1 buku bulan ini');
