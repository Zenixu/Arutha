-- Kotak surat: penanda jenis surat (dari sistem atau dari admin) dan satu
-- index untuk mengambil surat terbaru per pengguna.
--
-- Pengguna yang sudah menyelesaikan perkenalan sebelum kotak surat ini ada
-- tetap menerima surat sambutan yang sama, supaya kotak surat mereka tidak
-- kosong saat fitur ini pertama kali dibuka.
ALTER TABLE arutha_mail
    ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'sistem';

ALTER TABLE arutha_mail
    DROP CONSTRAINT IF EXISTS arutha_mail_kind_check;

ALTER TABLE arutha_mail
    ADD CONSTRAINT arutha_mail_kind_check CHECK (kind IN ('sistem', 'admin'));

CREATE INDEX IF NOT EXISTS idx_mail_user_time
    ON arutha_mail (user_id, created_at DESC);

INSERT INTO arutha_mail (user_id, title, body, kind)
SELECT
    u.id,
    'Selamat datang di Arutha',
    'Halo, ' || COALESCE(NULLIF(u.name, ''), 'sahabat') || E'!\n\n'
    || E'Perkenalanmu sudah selesai dan lima dimensi karaktermu sudah terbaca. Ini titik awal perjalananmu.\n\n'
    || E'Tiga hal yang bisa kamu mulai sekarang:\n'
    || E'1. Buka Dashboard — misi harianmu sudah menunggu. Selesaikan dengan catatan yang jujur; Arutha menilai proses, bukan sekadar centang.\n'
    || E'2. Sapa The Arbiter di Pendamping — dia bisa menyusun misi baru yang lebih sesuai keadaanmu hari ini.\n'
    || E'3. Lihat Papan Peringkat — bandingkan posisimu dengan peserta lain, lalu pilih satu dimensi yang mau kamu naikkan minggu ini.\n\n'
    || E'Satu hal yang perlu kamu tahu: bukti misi dibaca sungguhan. Catatan asal-asalan akan ditolak, dan itu bukan hukuman — itu cara Arutha menjaga agar angkamu berarti.\n\n'
    || E'Selamat bertumbuh.\n— Arutha',
    'sistem'
FROM arutha_user u
WHERE u.onboarded_at IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM arutha_mail m
      WHERE m.user_id = u.id AND m.kind = 'sistem'
  );
