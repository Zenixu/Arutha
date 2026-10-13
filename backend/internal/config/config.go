// Package config memuat konfigurasi dari environment.
package config

import (
	"os"
	"strings"
	"time"
)

// Config menampung seluruh pengaturan runtime.
type Config struct {
	Port        string
	Env         string
	DatabaseURL string
	JWTSecret   string
	AccessTTL   time.Duration
	RefreshTTL  time.Duration
	CORSOrigins []string
}

// Load membaca environment dan mengisi nilai default yang aman untuk dev.
func Load() Config {
	return Config{
		Port:        getenv("PORT", "8080"),
		Env:         getenv("APP_ENV", "development"),
		DatabaseURL: getenv("DATABASE_URL", "postgres://arutha:arutha@localhost:5432/arutha?sslmode=disable"),
		JWTSecret:   getenv("JWT_SECRET", "dev-secret-change-me"),
		AccessTTL:   getdur("JWT_ACCESS_TTL", 15*time.Minute),
		RefreshTTL:  getdur("JWT_REFRESH_TTL", 720*time.Hour),
		CORSOrigins: splitCSV(getenv("CORS_ORIGINS", "http://localhost:3000")),
	}
}

func getenv(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

func getdur(key string, def time.Duration) time.Duration {
	if v := os.Getenv(key); v != "" {
		if d, err := time.ParseDuration(v); err == nil {
			return d
		}
	}
	return def
}

func splitCSV(s string) []string {
	parts := strings.Split(s, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if p = strings.TrimSpace(p); p != "" {
			out = append(out, p)
		}
	}
	return out
}
