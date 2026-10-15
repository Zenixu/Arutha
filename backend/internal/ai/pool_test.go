package ai

import (
	"context"
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"sync/atomic"
	"testing"
	"time"
)

// fakeProvider adalah penyedia tiruan untuk menguji mesin AI tanpa jaringan.
type fakeProvider struct {
	name  string
	delay time.Duration
	text  string
	err   error
	calls atomic.Int64
}

func (f *fakeProvider) Name() string    { return f.name }
func (f *fakeProvider) Available() bool { return true }

func (f *fakeProvider) Generate(ctx context.Context, _ Request) (Response, error) {
	f.calls.Add(1)
	if f.delay > 0 {
		select {
		case <-time.After(f.delay):
		case <-ctx.Done():
			return Response{}, ctx.Err()
		}
	}
	if f.err != nil {
		return Response{}, f.err
	}
	return Response{Text: f.text, Provider: f.name, Model: "uji"}, nil
}

func newTestPool(t *testing.T, raceN int, providers ...Provider) *Pool {
	t.Helper()
	return NewPool(providers, NewCache(time.Minute, nil), raceN, 3*time.Second, 5*time.Second, nil)
}

func TestPoolMemakaiPenyediaTercepat(t *testing.T) {
	lambat := &fakeProvider{name: "lambat", delay: 300 * time.Millisecond, text: "lambat"}
	cepat := &fakeProvider{name: "cepat", delay: 10 * time.Millisecond, text: "cepat"}
	p := newTestPool(t, 2, lambat, cepat)

	resp, err := p.Generate(context.Background(), Request{
		Messages: []Message{{Role: RoleUser, Content: "hai"}},
	})
	if err != nil {
		t.Fatalf("tidak mengharapkan galat: %v", err)
	}
	if resp.Text != "cepat" {
		t.Fatalf("ingin jawaban dari penyedia tercepat, dapat %q (%s)", resp.Text, resp.Provider)
	}
	if resp.Provider != "cepat" {
		t.Fatalf("ingin penyedia %q, dapat %q", "cepat", resp.Provider)
	}
}

func TestPoolSelaluMemberiJawaban(t *testing.T) {
	a := &fakeProvider{name: "a", err: errors.New("mati")}
	b := &fakeProvider{name: "b", err: errors.New("mati juga")}
	p := newTestPool(t, 2, a, b)

	resp, err := p.Generate(context.Background(), Request{
		Messages: []Message{{Role: RoleUser, Content: "hai"}},
		Fallback: "jawaban cadangan",
	})
	if err != nil {
		t.Fatalf("mesin AI tidak boleh mengembalikan galat: %v", err)
	}
	if resp.Text != "jawaban cadangan" {
		t.Fatalf("ingin jawaban cadangan, dapat %q", resp.Text)
	}
	if !resp.Fallback {
		t.Fatal("jawaban cadangan harus ditandai fallback")
	}
}

func TestPoolTanpaPenyediaTetapMenjawab(t *testing.T) {
	p := NewPool(nil, NewCache(time.Minute, nil), 2, time.Second, 2*time.Second, nil)
	resp, err := p.Generate(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "hai"}}})
	if err != nil {
		t.Fatalf("tidak mengharapkan galat: %v", err)
	}
	if resp.Text == "" {
		t.Fatal("jawaban bawaan tidak boleh kosong")
	}
}

func TestPoolMemutarUrutanPenyedia(t *testing.T) {
	a := &fakeProvider{name: "a", text: "a"}
	b := &fakeProvider{name: "b", text: "b"}
	c := &fakeProvider{name: "c", text: "c"}
	p := newTestPool(t, 1, a, b, c)

	terpakai := map[string]bool{}
	for i := 0; i < 3; i++ {
		resp, err := p.Generate(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "hai"}}})
		if err != nil {
			t.Fatalf("tidak mengharapkan galat: %v", err)
		}
		terpakai[resp.Provider] = true
	}
	if len(terpakai) != 3 {
		t.Fatalf("round-robin harus memakai ketiga penyedia, hanya terpakai: %v", terpakai)
	}
}

func TestPoolMemakaiCacheUntukPermintaanSama(t *testing.T) {
	prov := &fakeProvider{name: "a", text: "jawaban"}
	p := newTestPool(t, 1, prov)

	req := Request{Messages: []Message{{Role: RoleUser, Content: "sama"}}, CacheKey: "kunci-1"}
	first, err := p.Generate(context.Background(), req)
	if err != nil {
		t.Fatalf("tidak mengharapkan galat: %v", err)
	}
	second, err := p.Generate(context.Background(), req)
	if err != nil {
		t.Fatalf("tidak mengharapkan galat: %v", err)
	}

	if !second.Cached || second.Provider != "cache" {
		t.Fatalf("permintaan kedua harus dilayani cache, dapat provider=%q cached=%v", second.Provider, second.Cached)
	}
	if first.Text != second.Text {
		t.Fatalf("isi cache harus sama: %q vs %q", first.Text, second.Text)
	}
	if got := prov.calls.Load(); got != 1 {
		t.Fatalf("penyedia hanya boleh dipanggil sekali, ternyata %d kali", got)
	}
}

func TestFingerprintBerbedaUntukPermintaanBerbeda(t *testing.T) {
	a := Request{Messages: []Message{{Role: RoleUser, Content: "satu"}}}
	b := Request{Messages: []Message{{Role: RoleUser, Content: "dua"}}}
	if fingerprint(a) == fingerprint(b) {
		t.Fatal("permintaan berbeda harus menghasilkan kunci cache berbeda")
	}
	if fingerprint(a) != fingerprint(a) {
		t.Fatal("kunci cache harus stabil untuk permintaan yang sama")
	}
}

func TestGeminiBerpindahModelSaatModelPadat(t *testing.T) {
	var dipanggil []string
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		model := r.URL.Path
		dipanggil = append(dipanggil, model)
		if len(dipanggil) == 1 {
			// Model pertama sedang padat (seperti kejadian nyata pada gemini-3.7-flash).
			w.WriteHeader(http.StatusServiceUnavailable)
			_, _ = w.Write([]byte(`{"error":{"code":503,"message":"high demand"}}`))
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{
			"candidates": []map[string]any{{
				"content":      map[string]any{"parts": []map[string]string{{"text": "siap"}}},
				"finishReason": "STOP",
			}},
		})
	}))
	defer srv.Close()

	g := NewGemini([]string{"kunci-1"}, []string{"gemini-3.7-flash", "gemini-3.6-flash"}, 5*time.Second)
	g.baseURL = srv.URL + "/"

	resp, err := g.Generate(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "hai"}}})
	if err != nil {
		t.Fatalf("tidak mengharapkan galat: %v", err)
	}
	if resp.Model != "gemini-3.6-flash" {
		t.Fatalf("harus berpindah ke model cadangan, dapat %q", resp.Model)
	}
	if resp.Text != "siap" {
		t.Fatalf("ingin jawaban %q, dapat %q", "siap", resp.Text)
	}
	if len(dipanggil) != 2 {
		t.Fatalf("harus mencoba dua model, ternyata %d", len(dipanggil))
	}
}

func TestGeminiMelaporkanGalatSaatSemuaGagal(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		w.WriteHeader(http.StatusTooManyRequests)
		_, _ = w.Write([]byte(`{"error":{"code":429,"message":"batas laju"}}`))
	}))
	defer srv.Close()

	g := NewGemini([]string{"k1", "k2"}, []string{"m1"}, 5*time.Second)
	g.baseURL = srv.URL + "/"

	if _, err := g.Generate(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "hai"}}}); err == nil {
		t.Fatal("harus mengembalikan galat bila semua kunci dan model gagal")
	}
}

func TestOpenRouterMemakaiKolomReasoning(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, _ *http.Request) {
		_ = json.NewEncoder(w).Encode(map[string]any{
			"model": "contoh",
			"choices": []map[string]any{{
				"message": map[string]any{"content": nil, "reasoning": "jawaban dari kolom reasoning"},
			}},
		})
	}))
	defer srv.Close()

	o := NewOpenAICompat("openrouter", srv.URL, []string{"k"}, []string{"m"}, nil, 5*time.Second)
	resp, err := o.Generate(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "hai"}}})
	if err != nil {
		t.Fatalf("tidak mengharapkan galat: %v", err)
	}
	if resp.Text != "jawaban dari kolom reasoning" {
		t.Fatalf("harus memakai kolom reasoning, dapat %q", resp.Text)
	}
}

func TestOpenAICompatMengirimSystemPrompt(t *testing.T) {
	var diterima oaBody
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		_ = json.NewDecoder(r.Body).Decode(&diterima)
		_ = json.NewEncoder(w).Encode(map[string]any{
			"choices": []map[string]any{{"message": map[string]any{"content": "oke"}}},
		})
	}))
	defer srv.Close()

	o := NewOpenAICompat("grok", srv.URL, []string{"k"}, []string{"m"}, nil, 5*time.Second)
	if _, err := o.Generate(context.Background(), Request{
		System:   "kamu adalah Arbiter",
		Messages: []Message{{Role: RoleUser, Content: "hai"}},
	}); err != nil {
		t.Fatalf("tidak mengharapkan galat: %v", err)
	}

	if len(diterima.Messages) != 2 {
		t.Fatalf("ingin 2 pesan (system + user), dapat %d", len(diterima.Messages))
	}
	if diterima.Messages[0].Role != "system" || diterima.Messages[0].Content != "kamu adalah Arbiter" {
		t.Fatalf("system prompt tidak terkirim dengan benar: %+v", diterima.Messages[0])
	}
}

func TestStatusMelaporkanPenyedia(t *testing.T) {
	p := newTestPool(t, 1, &fakeProvider{name: "a", text: "x"})
	if _, err := p.Generate(context.Background(), Request{Messages: []Message{{Role: RoleUser, Content: "hai"}}}); err != nil {
		t.Fatalf("tidak mengharapkan galat: %v", err)
	}
	status := p.Status()
	if len(status) != 1 || status[0].Name != "a" || !status[0].Available || !status[0].Healthy {
		t.Fatalf("status penyedia tidak sesuai: %+v", status)
	}
}

// TestPoolPagarWaktuMenyeluruh memastikan satu permintaan tidak bisa berlarut
// melewati batas total, walau setiap penyedia menggantung lebih lama daripada
// batas itu. Tanpa pagar ini, tahap cadangan berurutan menunggu tiap penyedia
// sampai batas waktunya sendiri dan pengguna menunggu tanpa ujung.
func TestPoolPagarWaktuMenyeluruh(t *testing.T) {
	lambat := &fakeProvider{name: "lambat", delay: 30 * time.Second, text: "tak akan sampai"}
	p := NewPool(
		[]Provider{lambat, lambat, lambat, lambat},
		NewCache(time.Minute, nil),
		1,                     // hanya satu penyedia ikut balapan
		500*time.Millisecond,  // batas tahap balapan
		1200*time.Millisecond, // batas satu permintaan secara utuh
		nil,
	)

	mulai := time.Now()
	resp, err := p.Generate(context.Background(), Request{System: "x", Fallback: "cadangan"})
	lewat := time.Since(mulai)

	if err != nil {
		t.Fatalf("Generate mengembalikan galat: %v", err)
	}
	if resp.Text != "cadangan" {
		t.Errorf("ingin jawaban cadangan, dapat %q", resp.Text)
	}
	if lewat > 3*time.Second {
		t.Errorf("permintaan berlarut %v, seharusnya berhenti di sekitar 1,2 detik", lewat)
	}
}
