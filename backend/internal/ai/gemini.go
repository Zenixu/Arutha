package ai

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"sync/atomic"
	"time"
)

const geminiBase = "https://generativelanguage.googleapis.com/v1beta/models/"

// Gemini adalah penyedia Google Gemini.
//
// Satu penyedia memegang beberapa kunci API dan beberapa model. Setiap
// permintaan mulai dari kunci yang berbeda (round-robin), dan bila sebuah
// model sedang padat (503) atau kena batas laju (429), permintaan otomatis
// dicoba ke model berikutnya — tanpa mengganggu pengguna.
type Gemini struct {
	baseURL  string
	keys     []string
	models   []string
	client   *http.Client
	timeout  time.Duration
	attempts int
	rr       atomic.Uint64
}

// NewGemini membuat penyedia Gemini dari daftar kunci dan model.
func NewGemini(keys, models []string, timeout time.Duration) *Gemini {
	return &Gemini{
		baseURL:  geminiBase,
		keys:     compact(keys),
		models:   compact(models),
		client:   &http.Client{Timeout: timeout},
		timeout:  timeout,
		attempts: 6,
	}
}

// Name mengembalikan nama penyedia.
func (g *Gemini) Name() string { return "gemini" }

// Available menandai penyedia siap dipakai (ada kunci dan model).
func (g *Gemini) Available() bool { return len(g.keys) > 0 && len(g.models) > 0 }

// Models mengembalikan daftar model yang dikonfigurasi.
func (g *Gemini) Models() []string { return append([]string(nil), g.models...) }

// Keys mengembalikan jumlah kunci yang terpasang.
func (g *Gemini) Keys() int { return len(g.keys) }

// BisaGambar menandai Gemini sebagai penyedia yang bisa "melihat" gambar.
// Keluarga model Gemini menerima gambar langsung di dalam permintaan, jadi
// The Arbiter dapat menilai foto bukti misi dengan mata kepala sendiri.
func (g *Gemini) BisaGambar() bool { return true }

type geminiPart struct {
	Text       string      `json:"text,omitempty"`
	InlineData *geminiBlob `json:"inline_data,omitempty"`
}

// geminiBlob adalah satu gambar yang dikirim langsung di dalam permintaan
// (bukan lewat tautan), dengan isinya dienkode base64.
type geminiBlob struct {
	MimeType string `json:"mime_type"`
	Data     string `json:"data"`
}

type geminiContent struct {
	Role  string       `json:"role,omitempty"`
	Parts []geminiPart `json:"parts"`
}

type geminiBody struct {
	SystemInstruction *geminiContent  `json:"systemInstruction,omitempty"`
	Contents          []geminiContent `json:"contents"`
	GenerationConfig  map[string]any  `json:"generationConfig,omitempty"`
}

type geminiResponse struct {
	Candidates []struct {
		Content struct {
			Parts []geminiPart `json:"parts"`
		} `json:"content"`
		FinishReason string `json:"finishReason"`
	} `json:"candidates"`
	PromptFeedback struct {
		BlockReason string `json:"blockReason"`
	} `json:"promptFeedback"`
	Error *struct {
		Code    int    `json:"code"`
		Message string `json:"message"`
		Status  string `json:"status"`
	} `json:"error"`
}

// Generate mengirim permintaan ke Gemini dengan rotasi kunci & model.
func (g *Gemini) Generate(ctx context.Context, req Request) (Response, error) {
	if !g.Available() {
		return Response{}, ErrNoProvider
	}
	n := len(g.keys)
	start := int(g.rr.Add(1)-1) % n

	var lastErr error
	tries := 0
	for _, model := range g.models {
		for k := 0; k < n && tries < g.attempts; k++ {
			key := g.keys[(start+k)%n]
			tries++

			began := time.Now()
			text, err := g.call(ctx, model, key, req)
			if err == nil && strings.TrimSpace(text) != "" {
				return Response{
					Text:     text,
					Provider: g.Name(),
					Model:    model,
					Latency:  time.Since(began),
				}, nil
			}
			if err == nil {
				err = fmt.Errorf("gemini: jawaban kosong dari %s", model)
			}
			lastErr = err
			if ctx.Err() != nil {
				return Response{}, ctx.Err()
			}
		}
	}
	return Response{}, lastErr
}

func (g *Gemini) call(ctx context.Context, model, key string, req Request) (string, error) {
	contents := make([]geminiContent, 0, len(req.Messages))
	for _, m := range req.Messages {
		if m.Role == RoleSystem {
			continue // system prompt dikirim lewat systemInstruction
		}
		role := "user"
		if m.Role == RoleAssistant {
			role = "model"
		}
		contents = append(contents, geminiContent{Role: role, Parts: []geminiPart{{Text: m.Content}}})
	}
	if len(contents) == 0 {
		return "", fmt.Errorf("gemini: tidak ada pesan untuk dikirim")
	}

	// Gambar (bila ada) ditempelkan ke pesan terakhir, sehingga model dapat
	// memeriksa foto bukti sekaligus membaca catatannya.
	if len(req.Images) > 0 {
		terakhir := &contents[len(contents)-1]
		for _, img := range req.Images {
			if len(img.Data) == 0 {
				continue
			}
			terakhir.Parts = append(terakhir.Parts, geminiPart{
				InlineData: &geminiBlob{
					MimeType: img.MIME,
					Data:     base64.StdEncoding.EncodeToString(img.Data),
				},
			})
		}
	}

	body := geminiBody{Contents: contents}
	if req.System != "" {
		body.SystemInstruction = &geminiContent{Parts: []geminiPart{{Text: req.System}}}
	}
	gen := map[string]any{}
	if req.MaxTokens > 0 {
		gen["maxOutputTokens"] = req.MaxTokens
	}
	if req.Temperature > 0 {
		gen["temperature"] = req.Temperature
	}
	if req.JSON {
		gen["responseMimeType"] = "application/json"
	}
	// Matikan proses "berpikir" internal model. Terukur di lapangan: jawaban
	// tetap bermutu tetapi jauh lebih cepat (3-8 detik, bukan 60+ detik),
	// sehingga pengguna tidak menunggu lama.
	gen["thinkingConfig"] = map[string]any{"thinkingBudget": 0}
	if len(gen) > 0 {
		body.GenerationConfig = gen
	}

	payload, err := json.Marshal(body)
	if err != nil {
		return "", fmt.Errorf("gemini: gagal menyusun permintaan: %w", err)
	}

	endpoint := g.baseURL + url.PathEscape(model) + ":generateContent?key=" + url.QueryEscape(key)
	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, endpoint, bytes.NewReader(payload))
	if err != nil {
		return "", fmt.Errorf("gemini: %w", err)
	}
	httpReq.Header.Set("Content-Type", "application/json")

	resp, err := g.client.Do(httpReq)
	if err != nil {
		return "", fmt.Errorf("gemini: %w", err)
	}
	defer resp.Body.Close()

	raw, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return "", fmt.Errorf("gemini: gagal membaca jawaban: %w", err)
	}
	if resp.StatusCode != http.StatusOK {
		return "", &statusError{Provider: "gemini", Status: resp.StatusCode, Body: string(raw)}
	}

	var out geminiResponse
	if err := json.Unmarshal(raw, &out); err != nil {
		return "", fmt.Errorf("gemini: jawaban tidak dapat dibaca: %w", err)
	}
	if out.Error != nil {
		return "", &statusError{Provider: "gemini", Status: out.Error.Code, Body: out.Error.Message}
	}
	if len(out.Candidates) == 0 {
		if out.PromptFeedback.BlockReason != "" {
			return "", fmt.Errorf("gemini: permintaan ditolak (%s)", out.PromptFeedback.BlockReason)
		}
		return "", fmt.Errorf("gemini: jawaban kosong")
	}

	var b strings.Builder
	for _, p := range out.Candidates[0].Content.Parts {
		b.WriteString(p.Text)
	}
	return strings.TrimSpace(b.String()), nil
}

// compact membuang nilai kosong dari sebuah daftar.
func compact(in []string) []string {
	out := make([]string, 0, len(in))
	for _, v := range in {
		if v = strings.TrimSpace(v); v != "" {
			out = append(out, v)
		}
	}
	return out
}
