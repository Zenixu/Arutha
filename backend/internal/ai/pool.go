package ai

import (
	"context"
	"log/slog"
	"sync"
	"sync/atomic"
	"time"
)

const (
	// breakerThreshold adalah jumlah kegagalan beruntun sebelum penyedia diistirahatkan.
	breakerThreshold = 3
	// breakerCooldown adalah lama istirahat penyedia yang sedang bermasalah.
	breakerCooldown = 45 * time.Second
)

// breaker memutus sementara penyedia yang gagal berulang kali (circuit breaker),
// supaya permintaan berikutnya tidak menunggu penyedia yang sedang bermasalah.
type breaker struct {
	mu       sync.Mutex
	fails    int
	openTill time.Time
}

func (b *breaker) healthy() bool {
	b.mu.Lock()
	defer b.mu.Unlock()
	return time.Now().After(b.openTill)
}

func (b *breaker) ok() {
	b.mu.Lock()
	b.fails = 0
	b.openTill = time.Time{}
	b.mu.Unlock()
}

func (b *breaker) fail() {
	b.mu.Lock()
	b.fails++
	if b.fails >= breakerThreshold {
		b.openTill = time.Now().Add(breakerCooldown)
	}
	b.mu.Unlock()
}

func (b *breaker) state() (fails int, healthy bool) {
	b.mu.Lock()
	defer b.mu.Unlock()
	return b.fails, time.Now().After(b.openTill)
}

// Pool adalah mesin AI Arutha: round-robin + race + rantai cadangan.
//
// Untuk setiap permintaan: putar urutan penyedia (round-robin), tembak
// beberapa penyedia teratas sekaligus (race), pakai jawaban tercepat; bila
// semuanya gagal, coba sisanya berurutan; terakhir pakai cache atau jawaban
// bawaan. Aplikasi tidak pernah gagal total karena AI.
type Pool struct {
	providers []Provider
	breakers  []*breaker
	cache     *Cache
	log       *slog.Logger
	raceN     int
	timeout   time.Duration
	total     time.Duration
	rr        atomic.Uint64
}

// NewPool membuat mesin AI dari daftar penyedia.
//
// raceN membatasi berapa penyedia yang ditembak serentak, timeout membatasi
// tahap balapan, dan total membatasi satu permintaan secara utuh (termasuk
// tahap cadangan berurutan). Bila total <= 0, pagar menyeluruh dihitung dari
// timeout supaya pemanggil lama tetap mendapat batas yang masuk akal.
func NewPool(providers []Provider, cache *Cache, raceN int, timeout, total time.Duration, log *slog.Logger) *Pool {
	if raceN < 1 {
		raceN = 2
	}
	if timeout <= 0 {
		timeout = 25 * time.Second
	}
	if total <= 0 {
		total = timeout + timeout/2
	}
	if log == nil {
		log = slog.Default()
	}
	p := &Pool{
		providers: providers,
		breakers:  make([]*breaker, len(providers)),
		cache:     cache,
		log:       log,
		raceN:     raceN,
		timeout:   timeout,
		total:     total,
	}
	for i := range p.breakers {
		p.breakers[i] = &breaker{}
	}
	return p
}

// Cache mengembalikan cache yang dipakai mesin AI.
func (p *Pool) Cache() *Cache { return p.cache }

// Providers mengembalikan daftar penyedia (untuk laporan status).
func (p *Pool) Providers() []Provider { return p.providers }

type raceResult struct {
	resp Response
	idx  int
	err  error
}

// Generate menjalankan satu permintaan lewat seluruh strategi di atas.
func (p *Pool) Generate(ctx context.Context, req Request) (Response, error) {
	if len(p.providers) == 0 {
		return p.fallback(req), nil
	}

	// Pagar waktu menyeluruh untuk satu permintaan.
	//
	// Tanpa ini, tahap cadangan berurutan bisa menembus beberapa penyedia yang
	// masing-masing menggantung sampai batas waktunya sendiri. Pengguna sedang
	// menunggu balasan di layar: lebih baik menerima jawaban cadangan setelah
	// setengah menit daripada balasan asli setelah dua menit.
	ctx, cancel := context.WithTimeout(ctx, p.total)
	defer cancel()

	// Tahap 0 — cache: jawaban yang sama tidak perlu dihitung dua kali.
	if req.CacheKey != "" && p.cache != nil {
		if v, ok := p.cache.Get(ctx, req.CacheKey); ok {
			return Response{Text: v, Provider: "cache", Model: "cache", Cached: true}, nil
		}
	}

	order := p.rotatedOrder()
	group := p.raceGroup(order)

	// Tahap 1 — balapan penyedia teratas; yang tercepat menang.
	if len(group) > 0 {
		raceCtx, cancel := context.WithTimeout(ctx, p.timeout)
		resp, ok := p.race(raceCtx, req, group)
		cancel()
		if ok {
			p.save(ctx, req, resp)
			return resp, nil
		}
	}

	// Tahap 2 — sisanya dicoba berurutan.
	for _, idx := range p.restOrder(order, group) {
		if ctx.Err() != nil {
			break
		}
		resp, err := p.providers[idx].Generate(ctx, req)
		if err == nil && resp.Text != "" {
			p.breakers[idx].ok()
			p.save(ctx, req, resp)
			return resp, nil
		}
		p.breakers[idx].fail()
		if err != nil {
			p.log.Warn("penyedia AI gagal", "penyedia", p.providers[idx].Name(), "galat", err)
		}
	}

	// Tahap 3 — jawaban bawaan supaya aplikasi tetap berjalan.
	return p.fallback(req), nil
}

// waktuMaksPenglihatan adalah pagar waktu untuk pemeriksaan foto bukti.
// Melihat gambar lebih lambat daripada menjawab teks, jadi pagarnya lebih
// longgar — tetapi tetap ada batas supaya pengguna tidak menunggu tanpa ujung.
const waktuMaksPenglihatan = 40 * time.Second

// GenerateVision mengirim permintaan yang menyertakan gambar.
//
// Hanya penyedia yang benar-benar bisa "melihat" gambar yang dipakai. Ini
// penting untuk penilaian bukti misi: bila model yang menjawab tidak melihat
// fotonya, ia bisa meloloskan foto yang tidak ada hubungannya dengan misi.
// Bila tidak ada penyedia penglihat yang tersedia, jawaban bawaan dikembalikan
// — pemanggil dapat memutuskan untuk menilai ulang tanpa gambar.
func (p *Pool) GenerateVision(ctx context.Context, req Request) (Response, error) {
	// Foto bukti diperkecil lebih dulu: pemeriksaan jadi jauh lebih cepat dan
	// lebih jarang gagal karena gambar kiriman yang terlalu besar.
	gambar := make([]ImagePart, len(req.Images))
	copy(gambar, req.Images)
	for i := range gambar {
		gambar[i].Data, gambar[i].MIME = kecilkanGambar(gambar[i].Data, gambar[i].MIME)
	}
	req.Images = gambar

	// Hanya penyedia yang benar-benar bisa "melihat" gambar yang boleh menilai.
	penglihat := make([]int, 0, len(p.providers))
	for i, pr := range p.providers {
		pg, bisa := pr.(PenyediaGambar)
		if !bisa || !pg.BisaGambar() || !pr.Available() || !p.breakers[i].healthy() {
			continue
		}
		penglihat = append(penglihat, i)
	}
	if len(penglihat) == 0 {
		return p.fallback(req), nil
	}

	// Seluruh pemeriksaan dibatasi waktunya supaya pengguna tidak menunggu
	// terlalu lama bila penyedia penglihat sedang bermasalah. Pemeriksaan foto
	// memang lebih lambat daripada obrolan biasa — model harus benar-benar
	// melihat gambarnya — jadi pagarnya lebih longgar daripada pagar teks.
	ctx, cancel := context.WithTimeout(ctx, waktuMaksPenglihatan)
	defer cancel()

	// Para penyedia penglihat ditembak serentak: yang tercepat menang, jadi
	// foto tetap dinilai walau salah satu penyedia sedang padat atau kehabisan
	// kuota.
	if resp, ok := p.race(ctx, req, penglihat); ok {
		return resp, nil
	}
	return p.fallback(req), nil
}

// race menembak beberapa penyedia sekaligus dan memakai jawaban tercepat.
func (p *Pool) race(ctx context.Context, req Request, group []int) (Response, bool) {
	ctx, cancel := context.WithCancel(ctx)
	defer cancel()

	ch := make(chan raceResult, len(group))
	for _, idx := range group {
		go func(i int) {
			resp, err := p.providers[i].Generate(ctx, req)
			ch <- raceResult{resp: resp, idx: i, err: err}
		}(idx)
	}

	for range group {
		select {
		case <-ctx.Done():
			return Response{}, false
		case res := <-ch:
			if res.err == nil && res.resp.Text != "" {
				p.breakers[res.idx].ok()
				return res.resp, true
			}
			p.breakers[res.idx].fail()
			if res.err != nil {
				p.log.Warn("penyedia AI gagal", "penyedia", p.providers[res.idx].Name(), "galat", res.err)
			}
		}
	}
	return Response{}, false
}

// rotatedOrder memutar urutan penyedia (round-robin) agar beban merata.
func (p *Pool) rotatedOrder() []int {
	n := len(p.providers)
	start := int(p.rr.Add(1)-1) % n
	out := make([]int, 0, n)
	for i := 0; i < n; i++ {
		out = append(out, (start+i)%n)
	}
	return out
}

// raceGroup memilih penyedia yang ikut balapan: yang tersedia dan sedang sehat.
func (p *Pool) raceGroup(order []int) []int {
	healthy := make([]int, 0, len(order))
	for _, idx := range order {
		if p.providers[idx].Available() && p.breakers[idx].healthy() {
			healthy = append(healthy, idx)
		}
	}
	// Semua penyedia sedang diistirahatkan → tetap coba yang teratas.
	if len(healthy) == 0 {
		for _, idx := range order {
			if p.providers[idx].Available() {
				healthy = append(healthy, idx)
				break
			}
		}
	}
	if len(healthy) > p.raceN {
		healthy = healthy[:p.raceN]
	}
	return healthy
}

// restOrder mengembalikan penyedia yang belum ikut balapan.
func (p *Pool) restOrder(order, group []int) []int {
	inGroup := make(map[int]bool, len(group))
	for _, idx := range group {
		inGroup[idx] = true
	}
	rest := make([]int, 0, len(order))
	for _, idx := range order {
		if !inGroup[idx] && p.providers[idx].Available() {
			rest = append(rest, idx)
		}
	}
	return rest
}

// save menyimpan jawaban ke cache bila permintaan memintanya.
func (p *Pool) save(ctx context.Context, req Request, resp Response) {
	if req.CacheKey == "" || p.cache == nil || resp.Text == "" {
		return
	}
	p.cache.Put(ctx, req.CacheKey, resp.Text)
}

// ProviderStatus merangkum keadaan satu penyedia AI.
type ProviderStatus struct {
	Name      string   `json:"name"`
	Available bool     `json:"available"`
	Healthy   bool     `json:"healthy"`
	Keys      int      `json:"keys"`
	Models    []string `json:"models"`
	Fails     int      `json:"fails"`
}

// Status melaporkan keadaan seluruh penyedia (dipakai endpoint /ai/status).
func (p *Pool) Status() []ProviderStatus {
	out := make([]ProviderStatus, 0, len(p.providers))
	for i, prov := range p.providers {
		fails, healthy := p.breakers[i].state()
		models := []string{}
		keys := 0
		if m, ok := prov.(interface{ Models() []string }); ok {
			models = m.Models()
		}
		if k, ok := prov.(interface{ Keys() int }); ok {
			keys = k.Keys()
		}
		out = append(out, ProviderStatus{
			Name:      prov.Name(),
			Available: prov.Available(),
			Healthy:   healthy,
			Keys:      keys,
			Models:    models,
			Fails:     fails,
		})
	}
	return out
}
