// Package config memuat konfigurasi dari environment.
package config

import (
	"fmt"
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
	// GoogleClientID adalah OAuth Client ID dari Google Cloud Console.
	// Nilainya publik (memang tampil di browser) — bukan rahasia.
	GoogleClientID string
	// UploadDir adalah folder penyimpanan gambar bukti misi.
	UploadDir string
	// FirebaseServiceAccountFile adalah path key Admin SDK di luar repo.
	// Jika tidak diisi, pengiriman push notification FCM dilewati.
	FirebaseServiceAccountFile string
	// Konfigurasi SMTP untuk pengiriman email transaksional
	SMTPHost string
	SMTPPort string
	SMTPUser string
	SMTPPass string
	SMTPFrom string
	AppURL   string
	AI       AIConfig
}

// AIConfig mengatur mesin AI multi-penyedia (PRD §4).
//
// Setiap penyedia boleh punya beberapa kunci API — kunci diputar bergiliran
// (round-robin) supaya batas laju tiap akun tidak cepat habis.
type AIConfig struct {
	GeminiKeys       []string
	GeminiModels     []string
	OpenRouterKeys   []string
	OpenRouterModels []string
	GrokBaseURL      string
	GrokKeys         []string
	GrokModels       []string
	RaceTimeout      time.Duration
	// TotalTimeout adalah pagar waktu untuk SATU permintaan secara utuh.
	//
	// RaceTimeout hanya membatasi tahap balapan. Tanpa pagar menyeluruh, tahap
	// cadangan berurutan bisa menembus beberapa penyedia yang masing-masing
	// menggantung sampai batas waktunya sendiri — pengguna lalu menunggu
	// menit demi menit hanya untuk menerima jawaban cadangan.
	TotalTimeout time.Duration
	CacheTTL     time.Duration
	RaceWidth    int
}

// ProviderRingkas mengembalikan nama penyedia yang siap dipakai.
func (a AIConfig) ProviderRingkas() []string {
	out := make([]string, 0, 3)
	if len(a.GeminiKeys) > 0 && len(a.GeminiModels) > 0 {
		out = append(out, "gemini")
	}
	if len(a.OpenRouterKeys) > 0 && len(a.OpenRouterModels) > 0 {
		out = append(out, "openrouter")
	}
	if len(a.GrokKeys) > 0 && len(a.GrokModels) > 0 {
		out = append(out, "grok")
	}
	return out
}

// Aktif menandai ada minimal satu penyedia AI yang siap dipakai.
func (a AIConfig) Aktif() bool { return len(a.ProviderRingkas()) > 0 }

// Load membaca environment dan mengisi nilai default yang aman untuk dev.
func Load() Config {
	return Config{
		Port:                       getenv("PORT", "8080"),
		Env:                        getenv("APP_ENV", "development"),
		DatabaseURL:                getenv("DATABASE_URL", "postgres://arutha:arutha@localhost:5432/arutha?sslmode=disable"),
		JWTSecret:                  getenv("JWT_SECRET", "dev-secret-change-me"),
		AccessTTL:                  getdur("JWT_ACCESS_TTL", 15*time.Minute),
		RefreshTTL:                 getdur("JWT_REFRESH_TTL", 720*time.Hour),
		CORSOrigins:                splitCSV(getenv("CORS_ORIGINS", "http://localhost:3000")),
		GoogleClientID:             getenv("GOOGLE_CLIENT_ID", ""),
		UploadDir:                  getenv("UPLOAD_DIR", "./uploads"),
		FirebaseServiceAccountFile: getenv("FIREBASE_SERVICE_ACCOUNT_FILE", ""),
		SMTPHost:                   getenv("SMTP_HOST", ""),
		SMTPPort:                   getenv("SMTP_PORT", "587"),
		SMTPUser:                   getenv("SMTP_USER", ""),
		SMTPPass:                   getenv("SMTP_PASS", ""),
		SMTPFrom:                   getenv("SMTP_FROM", "Arutha <noreply@arutha.app>"),
		AppURL:                     getenv("APP_URL", "http://localhost:3000"),
		AI: AIConfig{
			GeminiKeys:       splitCSV(os.Getenv("GEMINI_API_KEY")),
			GeminiModels:     splitCSV(getenv("GEMINI_MODELS", "gemini-3.6-flash,gemini-3.7-flash")),
			OpenRouterKeys:   splitCSV(os.Getenv("OPENROUTER_API_KEY")),
			OpenRouterModels: splitCSV(getenv("OPENROUTER_MODELS", "google/gemma-4-31b-it:free,nvidia/nemotron-3-ultra-550b-a55b:free,nvidia/nemotron-3-super-120b-a12b:free,dots-studio/dots-3-note-preview:free")),
			GrokBaseURL:      getenv("GROK_BASE_URL", "https://api.x.ai/v1"),
			GrokKeys:         splitCSV(os.Getenv("GROK_API_KEY")),
			GrokModels:       splitCSV(getenv("GROK_MODELS", "grok-3-mini,grok-3")),
			RaceTimeout:      getdur("AI_RACE_TIMEOUT", 25*time.Second),
			TotalTimeout:     getdur("AI_TOTAL_TIMEOUT", 35*time.Second),
			CacheTTL:         getdur("AI_CACHE_TTL", 24*time.Hour),
			RaceWidth:        2,
		},
	}
}

// Validate memeriksa pengaturan yang berbahaya di lingkungan produksi.
//
// Dipanggil di main() setelah Load(). Di mode "development" tidak ada
// pengecekan supaya pengembang lokal tidak terganggu.
func (c Config) Validate() error {
	if c.Env != "production" {
		return nil
	}
	if c.JWTSecret == "dev-secret-change-me" || c.JWTSecret == "" {
		return fmt.Errorf("FATAL: JWT_SECRET masih memakai nilai default atau kosong di mode production — " +
			"siapa pun bisa menandatangani token admin palsu. Setel variabel lingkungan JWT_SECRET")
	}
	return nil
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
