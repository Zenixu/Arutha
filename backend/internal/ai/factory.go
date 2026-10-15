package ai

import (
	"log/slog"
	"time"

	"github.com/aruthtale/arutha/backend/internal/config"
)

// appReferer dikirim ke OpenRouter sebagai identitas aplikasi (sopan santun API).
const appReferer = "https://arutha.app"

// NewFromConfig merakit mesin AI dari konfigurasi aplikasi.
//
// Penyedia yang tidak punya kunci otomatis dilewati, jadi aplikasi tetap
// berjalan (memakai jawaban bawaan) walau belum ada kunci AI sama sekali.
func NewFromConfig(cfg config.AIConfig, store Store, log *slog.Logger) *Pool {
	timeout := cfg.RaceTimeout
	if timeout <= 0 {
		timeout = 25 * time.Second
	}

	providers := make([]Provider, 0, 3)
	if len(cfg.GeminiKeys) > 0 && len(cfg.GeminiModels) > 0 {
		providers = append(providers, NewGemini(cfg.GeminiKeys, cfg.GeminiModels, timeout))
	}
	if len(cfg.OpenRouterKeys) > 0 && len(cfg.OpenRouterModels) > 0 {
		providers = append(providers, NewOpenAICompat(
			"openrouter",
			"https://openrouter.ai/api/v1",
			cfg.OpenRouterKeys,
			cfg.OpenRouterModels,
			map[string]string{"HTTP-Referer": appReferer, "X-Title": "Arutha"},
			timeout,
		))
	}
	if len(cfg.GrokKeys) > 0 && len(cfg.GrokModels) > 0 && cfg.GrokBaseURL != "" {
		providers = append(providers, NewOpenAICompat(
			"grok",
			cfg.GrokBaseURL,
			cfg.GrokKeys,
			cfg.GrokModels,
			nil,
			timeout,
		).DenganGambar()) // Grok juga bisa "melihat" gambar
	}

	return NewPool(providers, NewCache(cfg.CacheTTL, store), cfg.RaceWidth, timeout, cfg.TotalTimeout, log)
}
