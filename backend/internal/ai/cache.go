package ai

import (
	"context"
	"sync"
	"time"
)

// Store menyimpan cache AI ke penyimpanan tetap (tabel ai_cache) agar
// jawaban tetap tersedia setelah server dinyalakan ulang.
type Store interface {
	GetAI(ctx context.Context, key string) (string, bool)
	PutAI(ctx context.Context, key, value string, expiresAt time.Time)
}

type cacheEntry struct {
	value   string
	expires time.Time
}

// Cache adalah cache dua lapis: memori (paling cepat) dan penyimpanan tetap.
//
// Lapisan memori membuat permintaan berulang selesai tanpa jaringan sama
// sekali — penting saat aplikasi diuji beberapa penguji sekaligus (PRD §4.5).
type Cache struct {
	mu    sync.RWMutex
	items map[string]cacheEntry
	ttl   time.Duration
	store Store
	limit int
	hits  uint64
	miss  uint64
}

// NewCache membuat cache dengan masa berlaku tertentu.
func NewCache(ttl time.Duration, store Store) *Cache {
	if ttl <= 0 {
		ttl = 24 * time.Hour
	}
	return &Cache{
		items: make(map[string]cacheEntry),
		ttl:   ttl,
		store: store,
		limit: 512,
	}
}

// Get mengambil jawaban yang masih berlaku.
func (c *Cache) Get(ctx context.Context, key string) (string, bool) {
	if key == "" {
		return "", false
	}
	c.mu.RLock()
	e, ok := c.items[key]
	c.mu.RUnlock()
	if ok && time.Now().Before(e.expires) {
		c.bump(&c.hits)
		return e.value, true
	}
	if c.store != nil {
		if v, found := c.store.GetAI(ctx, key); found && v != "" {
			c.Put(ctx, key, v)
			c.bump(&c.hits)
			return v, true
		}
	}
	c.bump(&c.miss)
	return "", false
}

// Put menyimpan jawaban ke kedua lapisan cache.
func (c *Cache) Put(ctx context.Context, key, value string) {
	if key == "" || value == "" {
		return
	}
	expires := time.Now().Add(c.ttl)

	c.mu.Lock()
	if len(c.items) >= c.limit {
		c.evictLocked()
	}
	c.items[key] = cacheEntry{value: value, expires: expires}
	c.mu.Unlock()

	if c.store != nil {
		c.store.PutAI(ctx, key, value, expires)
	}
}

// Stats melaporkan jumlah entri dan rasio penggunaan cache.
func (c *Cache) Stats() (items int, hits, misses uint64) {
	c.mu.RLock()
	items = len(c.items)
	c.mu.RUnlock()
	return items, c.hits, c.miss
}

// evictLocked membuang entri kedaluwarsa; bila masih penuh, buang yang terlama.
func (c *Cache) evictLocked() {
	now := time.Now()
	for k, v := range c.items {
		if now.After(v.expires) {
			delete(c.items, k)
		}
	}
	if len(c.items) < c.limit {
		return
	}
	var oldestKey string
	var oldest time.Time
	for k, v := range c.items {
		if oldestKey == "" || v.expires.Before(oldest) {
			oldestKey, oldest = k, v.expires
		}
	}
	if oldestKey != "" {
		delete(c.items, oldestKey)
	}
}

func (c *Cache) bump(counter *uint64) {
	c.mu.Lock()
	*counter++
	c.mu.Unlock()
}
