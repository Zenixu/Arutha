-- Tutorial dasar: menandai bahwa pengguna sudah menyelesaikan (atau melewati)
-- tur berpemandu pertama kali masuk dashboard. NULL = belum pernah.
ALTER TABLE arutha_user ADD COLUMN IF NOT EXISTS tutorial_at timestamptz;
