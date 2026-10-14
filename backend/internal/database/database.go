// Package database mengelola koneksi pool ke PostgreSQL.
package database

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// Connect membuka pool koneksi pgx dan memastikan database bisa dihubungi.
//
// Supabase (lewat connection pooler) kadang butuh beberapa detik pada
// sambungan pertama, jadi ping dicoba beberapa kali sebelum menyerah. Tanpa
// ini, server bisa menolak start hanya karena pooler sedang lambat sesaat.
func Connect(ctx context.Context, url string) (*pgxpool.Pool, error) {
	cfg, err := pgxpool.ParseConfig(url)
	if err != nil {
		return nil, err
	}
	cfg.MaxConns = 10
	cfg.MaxConnLifetime = time.Hour
	cfg.ConnConfig.ConnectTimeout = 20 * time.Second

	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, err
	}

	var pingErr error
	for percobaan := 1; percobaan <= 3; percobaan++ {
		pingCtx, cancel := context.WithTimeout(ctx, 20*time.Second)
		pingErr = pool.Ping(pingCtx)
		cancel()
		if pingErr == nil {
			return pool, nil
		}
		if ctx.Err() != nil {
			break
		}
		time.Sleep(time.Duration(percobaan) * time.Second)
	}

	pool.Close()
	return nil, fmt.Errorf("ping database gagal setelah 3 percobaan: %w", pingErr)
}
