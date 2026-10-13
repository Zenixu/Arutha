-- Data awal: misi dunia (Spesial/Weekly/Monthly) + pesan global.
INSERT INTO arutha_global_quests (title, description, type, xp_reward) VALUES
  ('Ajak 1 teman mencoba Arutha', 'Bagikan Arutha ke satu teman dan ajak mereka menyelesaikan misi pertama.', 'special', 150),
  ('Refleksi 7 hari',            'Tulis jurnal mood 7 hari berturut-turut minggu ini.',                    'weekly',  100),
  ('Baca 1 buku bulan ini',      'Selesaikan satu buku dan catat 3 hal yang kamu pelajari.',                'monthly', 200);

INSERT INTO arutha_mail (user_id, title, body) VALUES
  (NULL, 'Selamat datang di Arutha',
   'Perjalananmu dimulai. Selesaikan misi harian untuk menaikkan dimensimu. Semoga langkahmu diberkati.');
