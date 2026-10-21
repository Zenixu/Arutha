// Package database mengelola koneksi pool ke PostgreSQL.
package database

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5"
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

	// Supabase kita dihubungi lewat pooler mode transaksi (port 6543). Di mode
	// itu satu koneksi klien tidak selalu mendarat di sambungan server yang
	// sama, sehingga prepared statement bernama milik pgx bisa bertabrakan:
	// "prepared statement stmtcache_… already exists (SQLSTATE 42P05)".
	// Akibatnya permintaan gagal acak-acakan setelah server berjalan beberapa
	// saat — persis yang membuat pendaftaran dan dasbor kadang menolak.
	// Mode `cache_describe`: pgx tetap tahu tipe parameter (jsonb, uuid, dst.)
	// lewat deskripsi yang di-cache, tetapi tidak pernah membuat prepared
	// statement bernama di server — jadi aman untuk pooler mode transaksi.
	// (Mode `exec` juga aman untuk pooler, tapi ia tidak tahu tipe parameter:
	// nilai `[]byte` dari json.Marshal lalu terkirim sebagai bytea dan ditolak
	// jsonb dengan "invalid input syntax for type json".)
	cfg.ConnConfig.DefaultQueryExecMode = pgx.QueryExecModeCacheDescribe

	// Ping pemeriksaan koneksi hanya dilakukan setelah menganggur lama.
	//
	// Bawaannya pgxpool memeriksa setiap koneksi yang sudah menganggur lebih
	// dari satu detik dengan mengirim ping ke database. Ping itu satu
	// perjalanan penuh ke pooler Supabase di Sydney, jadi permintaan pertama
	// setelah pengguna sempat berhenti selalu memakan dua kali perjalanan
	// (terukur 690 ms, padahal 350 ms cukup). Uji koneksi tunggal menunjukkan
	// koneksi tetap hidup setelah menganggur 5 menit tanpa satu pun kegagalan,
	// sehingga pemeriksaan baru perlu dilakukan setelah jeda sepanjang itu —
	// jarang terjadi, tetapi tetap menutup kemungkinan koneksi sudah mati.
	cfg.ShouldPing = func(_ context.Context, p pgxpool.ShouldPingParams) bool {
		return p.IdleDuration > 3*time.Minute
	}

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
