-- Surat sambutan yang sudah terkirim dibiarkan di kotak surat: menghapusnya
-- berarti membuang isi kotak surat pengguna, dan baris itu tidak mengganggu
-- apa pun.
DROP INDEX IF EXISTS idx_mail_user_time;

ALTER TABLE arutha_mail DROP CONSTRAINT IF EXISTS arutha_mail_kind_check;

ALTER TABLE arutha_mail DROP COLUMN IF EXISTS kind;
