// Package ai berisi mesin AI multi-penyedia Arutha.
//
// Prinsipnya (lihat PRD §4):
//  1. Banyak penyedia — jangan bergantung pada satu layanan saja.
//  2. Yang tercepat menang — beberapa penyedia ditembak serentak (race).
//  3. Round-robin — urutan penyedia dan kunci API diputar agar beban merata.
//  4. Selalu ada cadangan — Grok, lalu cache, lalu jawaban bawaan.
//  5. Cache agresif — pertanyaan yang sama tidak dihitung dua kali.
package ai

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"fmt"
	"strings"
	"time"
)

// Role adalah peran sebuah pesan percakapan.
type Role string

const (
	RoleSystem    Role = "system"
	RoleUser      Role = "user"
	RoleAssistant Role = "assistant"
)

// Message adalah satu pesan dalam percakapan.
type Message struct {
	Role    Role   `json:"role"`
	Content string `json:"content"`
}

// ImagePart adalah satu gambar yang ikut dikirim bersama pesan terakhir.
//
// Dipakai The Arbiter saat menilai bukti misi: model yang bisa "melihat"
// gambar dapat memeriksa apakah foto yang dilampirkan benar-benar berkaitan
// dengan misi, bukan sekadar gambar lain yang tidak ada hubungannya.
type ImagePart struct {
	MIME string // mis. "image/jpeg"
	Data []byte // isi gambar apa adanya (dienkode saat dikirim)
}

// Request adalah satu permintaan ke mesin AI.
type Request struct {
	System      string      // system prompt; kebijakan prompt ada di server (PRD §5)
	Messages    []Message   // riwayat percakapan
	Images      []ImagePart // gambar untuk pesan terakhir (opsional, multimodal)
	MaxTokens   int         // batas panjang jawaban (0 = bawaan penyedia)
	Temperature float64     // 0 = bawaan penyedia
	JSON        bool        // minta jawaban JSON murni
	CacheKey    string      // bila diisi, jawaban disimpan & dipakai ulang
	Fallback    string      // jawaban bawaan bila seluruh penyedia gagal
}

// Response adalah jawaban dari mesin AI.
type Response struct {
	Text     string        `json:"text"`
	Provider string        `json:"provider"`
	Model    string        `json:"model"`
	Cached   bool          `json:"cached"`
	Fallback bool          `json:"fallback"` // memakai jawaban bawaan (tanpa AI)
	Latency  time.Duration `json:"-"`
}

// Provider adalah satu sumber AI (Gemini, OpenRouter, atau Grok).
type Provider interface {
	Name() string
	Available() bool
	Generate(ctx context.Context, req Request) (Response, error)
}

// PenyediaGambar adalah penyedia yang benar-benar bisa "melihat" gambar.
//
// Penilaian foto bukti hanya diberikan kepada penyedia seperti ini, supaya
// tidak ada model yang menjawab soal isi foto tanpa pernah melihat fotonya.
type PenyediaGambar interface {
	BisaGambar() bool
}

var (
	// ErrNoProvider muncul bila tidak ada satu pun penyedia yang dikonfigurasi.
	ErrNoProvider = errors.New("tidak ada penyedia AI yang tersedia")
	// ErrAllFailed muncul bila seluruh penyedia gagal menjawab.
	ErrAllFailed = errors.New("semua penyedia AI gagal menjawab")
)

// statusError membawa kode status HTTP dari sebuah penyedia.
type statusError struct {
	Provider string
	Status   int
	Body     string
}

func (e *statusError) Error() string {
	return fmt.Sprintf("%s: status %d — %s", e.Provider, e.Status, truncate(e.Body, 160))
}

// retryable menandai kegagalan yang layak dicoba ke kunci atau model lain.
// 429 = kena batas laju, 503 = penyedia sedang padat, 5xx = gangguan sementara.
func (e *statusError) retryable() bool {
	switch e.Status {
	case 408, 409, 425, 429, 500, 502, 503, 504:
		return true
	default:
		return false
	}
}

// fingerprint membuat kunci cache dari isi permintaan.
func fingerprint(req Request) string {
	h := sha256.New()
	h.Write([]byte(req.System))
	h.Write([]byte{0})
	for _, m := range req.Messages {
		h.Write([]byte(m.Role))
		h.Write([]byte{0})
		h.Write([]byte(m.Content))
		h.Write([]byte{0})
	}
	if req.JSON {
		h.Write([]byte("json"))
	}
	return hex.EncodeToString(h.Sum(nil))[:32]
}

// truncate memotong teks agar aman ditampilkan pada pesan galat.
func truncate(s string, n int) string {
	s = strings.TrimSpace(s)
	if len(s) <= n {
		return s
	}
	return s[:n] + "…"
}

// lastUser mengembalikan pesan pengguna terakhir (untuk jawaban cadangan).
func lastUser(req Request) string {
	for i := len(req.Messages) - 1; i >= 0; i-- {
		if req.Messages[i].Role == RoleUser {
			return req.Messages[i].Content
		}
	}
	return ""
}
