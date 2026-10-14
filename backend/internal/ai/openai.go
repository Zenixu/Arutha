package ai

import (
	"bytes"
	"context"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"sync/atomic"
	"time"
)

// OpenAICompat adalah penyedia apa pun yang memakai format OpenAI
// (`POST {base}/chat/completions`). Dipakai untuk OpenRouter dan Grok.
type OpenAICompat struct {
	name     string
	baseURL  string
	keys     []string
	models   []string
	headers  map[string]string
	client   *http.Client
	attempts int
	vision   bool
	rr       atomic.Uint64
}

// NewOpenAICompat membuat penyedia bergaya OpenAI.
//
//	name     — nama penyedia (mis. "openrouter" atau "grok")
//	baseURL  — alamat dasar API, mis. "https://openrouter.ai/api/v1"
//	keys     — daftar kunci API (diputar bergiliran)
//	models   — daftar model (dicoba berurutan bila yang pertama gagal)
//	headers  — header tambahan (mis. HTTP-Referer milik OpenRouter)
func NewOpenAICompat(name, baseURL string, keys, models []string, headers map[string]string, timeout time.Duration) *OpenAICompat {
	return &OpenAICompat{
		name:     name,
		baseURL:  strings.TrimRight(baseURL, "/"),
		keys:     compact(keys),
		models:   compact(models),
		headers:  headers,
		client:   &http.Client{Timeout: timeout},
		attempts: 4,
	}
}

// Name mengembalikan nama penyedia.
func (o *OpenAICompat) Name() string { return o.name }

// Available menandai penyedia siap dipakai.
func (o *OpenAICompat) Available() bool {
	return len(o.keys) > 0 && len(o.models) > 0 && o.baseURL != ""
}

// Models mengembalikan daftar model yang dikonfigurasi.
func (o *OpenAICompat) Models() []string { return append([]string(nil), o.models...) }

// Keys mengembalikan jumlah kunci yang terpasang.
func (o *OpenAICompat) Keys() int { return len(o.keys) }

// DenganGambar menandai penyedia ini mampu menerima gambar (multimodal),
// sehingga boleh ikut menilai foto bukti misi.
func (o *OpenAICompat) DenganGambar() *OpenAICompat {
	o.vision = true
	return o
}

// BisaGambar melaporkan apakah penyedia ini bisa "melihat" gambar.
func (o *OpenAICompat) BisaGambar() bool { return o.vision }

type oaMessage struct {
	Role string `json:"role"`
	// Content berupa teks biasa, atau daftar bagian (teks + gambar) bila
	// pengguna melampirkan foto bukti.
	Content any `json:"content"`
}

type oaBody struct {
	Model          string            `json:"model"`
	Messages       []oaMessage       `json:"messages"`
	MaxTokens      int               `json:"max_tokens,omitempty"`
	Temperature    float64           `json:"temperature,omitempty"`
	ResponseFormat map[string]string `json:"response_format,omitempty"`
}

type oaResponse struct {
	Model   string `json:"model"`
	Choices []struct {
		Message struct {
			Content   string `json:"content"`
			Reasoning string `json:"reasoning"`
		} `json:"message"`
		FinishReason string `json:"finish_reason"`
	} `json:"choices"`
	Error *struct {
		Message string `json:"message"`
		Code    any    `json:"code"`
	} `json:"error"`
}

// Generate mengirim permintaan dengan rotasi kunci & model.
func (o *OpenAICompat) Generate(ctx context.Context, req Request) (Response, error) {
	if !o.Available() {
		return Response{}, ErrNoProvider
	}
	n := len(o.keys)
	start := int(o.rr.Add(1)-1) % n

	var lastErr error
	tries := 0
	for _, model := range o.models {
		for k := 0; k < n && tries < o.attempts; k++ {
			key := o.keys[(start+k)%n]
			tries++

			began := time.Now()
			text, err := o.call(ctx, model, key, req)
			if err == nil && strings.TrimSpace(text) != "" {
				return Response{
					Text:     text,
					Provider: o.name,
					Model:    model,
					Latency:  time.Since(began),
				}, nil
			}
			if err == nil {
				err = fmt.Errorf("%s: jawaban kosong dari %s", o.name, model)
			}
			lastErr = err
			if ctx.Err() != nil {
				return Response{}, ctx.Err()
			}
		}
	}
	return Response{}, lastErr
}

func (o *OpenAICompat) call(ctx context.Context, model, key string, req Request) (string, error) {
	msgs := make([]oaMessage, 0, len(req.Messages)+1)
	if req.System != "" {
		msgs = append(msgs, oaMessage{Role: string(RoleSystem), Content: req.System})
	}
	for _, m := range req.Messages {
		msgs = append(msgs, oaMessage{Role: string(m.Role), Content: m.Content})
	}
	if len(msgs) == 0 {
		return "", fmt.Errorf("%s: tidak ada pesan untuk dikirim", o.name)
	}

	// Gambar (bila ada) ditempelkan ke pesan terakhir sebagai daftar bagian,
	// sehingga model yang bisa melihat dapat memeriksa foto bukti sekaligus
	// membaca catatannya.
	if len(req.Images) > 0 {
		terakhir := &msgs[len(msgs)-1]
		bagian := []any{map[string]any{"type": "text", "text": fmt.Sprint(terakhir.Content)}}
		for _, img := range req.Images {
			if len(img.Data) == 0 {
				continue
			}
			bagian = append(bagian, map[string]any{
				"type": "image_url",
				"image_url": map[string]any{
					"url": "data:" + img.MIME + ";base64," + base64.StdEncoding.EncodeToString(img.Data),
				},
			})
		}
		if len(bagian) > 1 {
			terakhir.Content = bagian
		}
	}

	body := oaBody{Model: model, Messages: msgs, MaxTokens: req.MaxTokens, Temperature: req.Temperature}
	if req.JSON {
		body.ResponseFormat = map[string]string{"type": "json_object"}
	}

	payload, err := json.Marshal(body)
	if err != nil {
		return "", fmt.Errorf("%s: gagal menyusun permintaan: %w", o.name, err)
	}

	httpReq, err := http.NewRequestWithContext(ctx, http.MethodPost, o.baseURL+"/chat/completions", bytes.NewReader(payload))
	if err != nil {
		return "", fmt.Errorf("%s: %w", o.name, err)
	}
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("Authorization", "Bearer "+key)
	for k, v := range o.headers {
		httpReq.Header.Set(k, v)
	}

	resp, err := o.client.Do(httpReq)
	if err != nil {
		return "", fmt.Errorf("%s: %w", o.name, err)
	}
	defer resp.Body.Close()

	raw, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return "", fmt.Errorf("%s: gagal membaca jawaban: %w", o.name, err)
	}
	if resp.StatusCode != http.StatusOK {
		return "", &statusError{Provider: o.name, Status: resp.StatusCode, Body: string(raw)}
	}

	var out oaResponse
	if err := json.Unmarshal(raw, &out); err != nil {
		return "", fmt.Errorf("%s: jawaban tidak dapat dibaca: %w", o.name, err)
	}
	if out.Error != nil {
		return "", &statusError{Provider: o.name, Status: http.StatusBadRequest, Body: out.Error.Message}
	}
	if len(out.Choices) == 0 {
		return "", fmt.Errorf("%s: jawaban kosong", o.name)
	}

	msg := out.Choices[0].Message
	text := strings.TrimSpace(msg.Content)
	if text == "" {
		// Sebagian model "reasoning" menaruh seluruh isi di kolom reasoning.
		text = strings.TrimSpace(msg.Reasoning)
	}
	return text, nil
}
