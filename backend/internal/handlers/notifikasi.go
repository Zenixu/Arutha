package handlers

import (
	"bufio"
	"encoding/json"
	"fmt"
	"sync"
	"testing"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"
)

type notifikasi struct {
	Jenis string `json:"jenis"`
	XP    int32  `json:"xp,omitempty"`
	Level int32  `json:"level,omitempty"`
}

type pendengar struct {
	id string
	ch chan notifikasi
}

type hubNotifikasi struct {
	mu        sync.Mutex
	pendengar map[string]map[*pendengar]struct{}
}

func newHubNotifikasi() *hubNotifikasi {
	return &hubNotifikasi{pendengar: make(map[string]map[*pendengar]struct{})}
}

func (h *hubNotifikasi) daftar(id string) (*pendengar, func()) {
	p := &pendengar{id: id, ch: make(chan notifikasi, 8)}
	h.mu.Lock()
	if h.pendengar[id] == nil {
		h.pendengar[id] = make(map[*pendengar]struct{})
	}
	h.pendengar[id][p] = struct{}{}
	h.mu.Unlock()
	return p, func() {
		h.mu.Lock()
		delete(h.pendengar[id], p)
		if len(h.pendengar[id]) == 0 {
			delete(h.pendengar, id)
		}
		h.mu.Unlock()
	}
}

func (h *hubNotifikasi) kirim(id string, event notifikasi) {
	h.mu.Lock()
	defer h.mu.Unlock()
	h.kirimKe(h.pendengar[id], event)
}

func (h *hubNotifikasi) kirimSemua(event notifikasi) {
	h.mu.Lock()
	defer h.mu.Unlock()
	for _, pelanggan := range h.pendengar {
		h.kirimKe(pelanggan, event)
	}
}

func (h *hubNotifikasi) kirimKe(pelanggan map[*pendengar]struct{}, event notifikasi) {
	for p := range pelanggan {
		select {
		case p.ch <- event:
		default:
			// Lewati event lama; cache UI tetap diperbarui oleh event berikutnya.
		}
	}
}

func TestHubNotifikasiPerAkun(t *testing.T) {
	hub := newHubNotifikasi()
	a, stopA := hub.daftar("akun-a")
	defer stopA()
	b, stopB := hub.daftar("akun-b")
	defer stopB()

	hub.kirim("akun-a", notifikasi{Jenis: "xp", XP: 500})
	select {
	case event := <-a.ch:
		if event.Jenis != "xp" || event.XP != 500 {
			t.Fatalf("event akun A salah: %+v", event)
		}
	default:
		t.Fatal("akun A tidak menerima event langsung")
	}
	select {
	case event := <-b.ch:
		t.Fatalf("event bocor ke akun B: %+v", event)
	default:
	}
}

func (h *Handler) kabariSemua(jenis string) {
	if h.notifikasi != nil {
		h.notifikasi.kirimSemua(notifikasi{Jenis: jenis})
	}
}

func (h *Handler) kabari(sasaran pgtype.UUID, event notifikasi) {
	if h.notifikasi != nil {
		h.notifikasi.kirim(uuidString(sasaran), event)
	}
}

// AlirNotifikasi mengirim peristiwa akun langsung lewat SSE.
func (h *Handler) AlirNotifikasi(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	uid := uuidString(id)
	p, berhenti := h.notifikasi.daftar(uid)

	c.Set("Content-Type", "text/event-stream")
	c.Set("Cache-Control", "no-cache, no-transform")
	c.Set("Connection", "keep-alive")
	c.Set("X-Accel-Buffering", "no")
	c.Context().SetBodyStreamWriter(func(w *bufio.Writer) {
		defer berhenti()
		ticker := time.NewTicker(20 * time.Second)
		defer ticker.Stop()
		fmt.Fprint(w, ": tersambung\n\n")
		_ = w.Flush()
		for {
			select {
			case event := <-p.ch:
				data, _ := json.Marshal(event)
				fmt.Fprintf(w, "event: perubahan\ndata: %s\n\n", data)
			case <-ticker.C:
				fmt.Fprint(w, ": hidup\n\n")
			}
			if err := w.Flush(); err != nil {
				return
			}
		}
	})
	return nil
}
