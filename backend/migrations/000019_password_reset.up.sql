-- ── Token reset kata sandi ───────────────────────────────────────
-- Disimpan dalam bentuk hash (SHA-256) dengan batas waktu kedaluwarsa
-- (biasanya 15-30 menit) dan otomatis terhapus saat sudah digunakan.
CREATE TABLE password_reset_tokens (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_password_reset_user ON password_reset_tokens (user_id);
