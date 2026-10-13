-- Arutha v2 — skema awal (Fase 1)
-- Konvensi: UUID asli, TIMESTAMPTZ, CHECK untuk nilai terbatas.

-- ── Pengguna ──────────────────────────────────────────────
CREATE TABLE arutha_user (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username      TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    level         INTEGER NOT NULL DEFAULT 1,
    xp            INTEGER NOT NULL DEFAULT 0,
    streak        INTEGER NOT NULL DEFAULT 0,
    last_active   DATE,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_arutha_user_email ON arutha_user (email);

-- ── Profil karakter (5 dimensi) ───────────────────────────
CREATE TABLE character_profile (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL UNIQUE REFERENCES arutha_user (id) ON DELETE CASCADE,
    jiwa       INTEGER NOT NULL DEFAULT 50 CHECK (jiwa BETWEEN 0 AND 100),
    raga       INTEGER NOT NULL DEFAULT 50 CHECK (raga BETWEEN 0 AND 100),
    harta      INTEGER NOT NULL DEFAULT 50 CHECK (harta BETWEEN 0 AND 100),
    ilmu       INTEGER NOT NULL DEFAULT 50 CHECK (ilmu BETWEEN 0 AND 100),
    karma      INTEGER NOT NULL DEFAULT 50 CHECK (karma BETWEEN 0 AND 100),
    archetype  TEXT,
    zodiac     TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Log misi (Daily / Weekly / Monthly / Spesial) ─────────
CREATE TABLE arutha_quest_log (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    title        TEXT NOT NULL,
    description  TEXT,
    type         TEXT NOT NULL DEFAULT 'daily' CHECK (type IN ('daily', 'weekly', 'monthly', 'special')),
    dimension    TEXT CHECK (dimension IN ('jiwa', 'raga', 'harta', 'ilmu', 'karma')),
    xp_reward    INTEGER NOT NULL DEFAULT 0,
    status       TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'claimed')),
    completed_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_quest_log_user ON arutha_quest_log (user_id);
CREATE INDEX idx_quest_log_user_type ON arutha_quest_log (user_id, type);

-- ── Misi dunia / Spesial (global) ─────────────────────────
CREATE TABLE arutha_global_quests (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title       TEXT NOT NULL,
    description TEXT,
    type        TEXT NOT NULL DEFAULT 'special' CHECK (type IN ('weekly', 'monthly', 'special')),
    xp_reward   INTEGER NOT NULL DEFAULT 0,
    is_active   BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE arutha_global_quest_submissions (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quest_id   UUID NOT NULL REFERENCES arutha_global_quests (id) ON DELETE CASCADE,
    user_id    UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    proof      TEXT,
    status     TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_gqs_user ON arutha_global_quest_submissions (user_id);

-- ── Jurnal mood ───────────────────────────────────────────
CREATE TABLE arutha_mood_journal (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    mood       TEXT NOT NULL,
    note       TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_mood_user ON arutha_mood_journal (user_id);

-- ── Kotak surat (user_id NULL = pesan global) ─────────────
CREATE TABLE arutha_mail (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID REFERENCES arutha_user (id) ON DELETE CASCADE,
    title      TEXT NOT NULL,
    body       TEXT NOT NULL,
    is_read    BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_mail_user ON arutha_mail (user_id);

-- ── Riwayat chat AI ───────────────────────────────────────
CREATE TABLE chat_logs (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    mode       TEXT NOT NULL DEFAULT 'arbiter' CHECK (mode IN ('arbiter', 'soulguard')),
    message    TEXT NOT NULL,
    response   TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_chat_user ON chat_logs (user_id);

-- ── Riwayat statistik ─────────────────────────────────────
CREATE TABLE stat_history (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    dimension  TEXT NOT NULL CHECK (dimension IN ('jiwa', 'raga', 'harta', 'ilmu', 'karma')),
    value      INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_stat_history_user ON stat_history (user_id);

-- ── Refleksi dimensi ──────────────────────────────────────
CREATE TABLE dimension_reflections (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    dimension  TEXT NOT NULL CHECK (dimension IN ('jiwa', 'raga', 'harta', 'ilmu', 'karma')),
    reflection TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reflections_user ON dimension_reflections (user_id);

-- ── Cache jawaban AI ──────────────────────────────────────
CREATE TABLE ai_cache (
    cache_key  TEXT PRIMARY KEY,
    response   TEXT NOT NULL,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Refresh token (auth dikelola Go) ──────────────────────
CREATE TABLE refresh_tokens (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID NOT NULL REFERENCES arutha_user (id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_refresh_user ON refresh_tokens (user_id);
