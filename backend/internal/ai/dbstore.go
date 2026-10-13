package ai

import (
	"context"
	"time"

	"github.com/jackc/pgx/v5/pgtype"

	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// DBStore menyimpan cache AI ke tabel `ai_cache` supaya jawaban tetap ada
// setelah server dinyalakan ulang atau dijalankan di beberapa instance.
type DBStore struct {
	Q *dbgen.Queries
}

// NewDBStore membuat penyimpanan cache berbasis database.
func NewDBStore(q *dbgen.Queries) *DBStore { return &DBStore{Q: q} }

// GetAI mengambil jawaban yang masih berlaku dari database.
func (s *DBStore) GetAI(ctx context.Context, key string) (string, bool) {
	if s == nil || s.Q == nil || key == "" {
		return "", false
	}
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 3*time.Second)
	defer cancel()

	v, err := s.Q.GetAICache(ctx, key)
	if err != nil || v == "" {
		return "", false
	}
	return v, true
}

// PutAI menyimpan jawaban ke database.
func (s *DBStore) PutAI(ctx context.Context, key, value string, expiresAt time.Time) {
	if s == nil || s.Q == nil || key == "" || value == "" {
		return
	}
	ctx, cancel := context.WithTimeout(context.WithoutCancel(ctx), 3*time.Second)
	defer cancel()

	_ = s.Q.UpsertAICache(ctx, dbgen.UpsertAICacheParams{
		CacheKey:  key,
		Response:  value,
		ExpiresAt: pgtype.Timestamptz{Time: expiresAt, Valid: true},
	})
}
