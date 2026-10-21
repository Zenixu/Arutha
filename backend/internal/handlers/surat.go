package handlers

import (
	"errors"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5"

	dbgen "github.com/aruthtale/arutha/backend/internal/db"
	"github.com/aruthtale/arutha/backend/internal/models"
)

// batasSurat — jumlah surat yang diambil sekali buka. Kotak surat Arutha hanya
// memuat surat sistem dan pengumuman admin, jadi jumlahnya kecil.
const batasSurat = 100

// DaftarSurat — kotak surat pengguna (surat terbaru di atas).
//
// Jumlah surat belum dibaca dihitung di dalam kueri yang sama, jadi membuka
// kotak surat tetap satu perjalanan ke database.
func (h *Handler) DaftarSurat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}

	baris, err := h.Q.DaftarSurat(c.Context(), dbgen.DaftarSuratParams{
		UserID: id,
		Batas:  batasSurat,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengambil kotak surat")
	}

	// Sub-query belum_dibaca menghitung seluruh surat belum dibaca milik
	// pengguna (tidak dibatasi `batas`), jadi nilainya sama di setiap baris.
	var belumDibaca int32
	if len(baris) > 0 {
		belumDibaca = baris[0].BelumDibaca
	}

	surat := make([]fiber.Map, 0, len(baris))
	for _, s := range baris {
		surat = append(surat, fiber.Map{
			"id":     uuidString(s.ID),
			"judul":  s.Title,
			"isi":    s.Body,
			"jenis":  s.Kind,
			"dibaca": s.IsRead,
			"dibuat": s.CreatedAt.Time.UTC().Format(time.RFC3339),
		})
	}

	return c.JSON(fiber.Map{
		"belum_dibaca": belumDibaca,
		"jumlah":       len(surat),
		"surat":        surat,
	})
}

// BacaSurat — tandai satu surat sudah dibaca.
//
// Pemilik surat ikut diperiksa di dalam perintah UPDATE, jadi surat milik
// pengguna lain tidak bisa dibuka hanya dengan menebak id-nya.
func (h *Handler) BacaSurat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	suratID, err := parseUUID(c.Params("id"))
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "id surat tidak valid")
	}

	surat, err := h.Q.BacaSurat(c.Context(), dbgen.BacaSuratParams{
		ID:     suratID,
		UserID: id,
	})
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return fiber.NewError(fiber.StatusNotFound, "surat tidak ditemukan")
		}
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membuka surat")
	}

	return c.JSON(fiber.Map{
		"id":     uuidString(surat.ID),
		"dibaca": surat.IsRead,
	})
}

// BacaSemuaSurat — tandai seluruh surat pengguna sudah dibaca.
func (h *Handler) BacaSemuaSurat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	if err := h.Q.BacaSemuaSurat(c.Context(), id); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menandai surat sudah dibaca")
	}
	return c.JSON(fiber.Map{"belum_dibaca": 0})
}

// HapusSurat — hapus satu surat milik pengguna.
//
// `is_read = true` ikut masuk ke WHERE: surat yang belum sempat dibuka tidak
// bisa hilang tanpa jejak. Tombol hapus di antarmuka memang baru muncul
// setelah suratnya dibuka, jadi aturan ini tidak pernah terasa di layar.
func (h *Handler) HapusSurat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	suratID, err := parseUUID(c.Params("id"))
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "id surat tidak valid")
	}

	dihapus, err := h.Q.HapusSurat(c.Context(), dbgen.HapusSuratParams{
		ID:     suratID,
		UserID: id,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menghapus surat")
	}
	if dihapus == 0 {
		return fiber.NewError(fiber.StatusNotFound, "surat tidak ditemukan atau belum dibaca")
	}

	return c.JSON(fiber.Map{"dihapus": dihapus})
}

// HapusSuratDibaca — bersihkan seluruh surat yang sudah dibaca.
//
// Surat yang belum dibaca tidak ikut terhapus, jadi pengguna tidak bisa
// kehilangan pengumuman admin yang belum sempat ia lihat.
func (h *Handler) HapusSuratDibaca(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}

	dihapus, err := h.Q.HapusSuratDibaca(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menghapus surat")
	}

	return c.JSON(fiber.Map{"dihapus": dihapus})
}

// SiarkanSurat — kirim satu surat dari admin ke seluruh pengguna.
//
// Hanya role admin yang boleh (dijaga middleware.RequireAdmin di rute), dan
// penulisannya satu perintah untuk semua pengguna.
func (h *Handler) SiarkanSurat(c *fiber.Ctx) error {
	var req models.SiarkanSuratRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}

	req.Judul = strings.TrimSpace(req.Judul)
	req.Isi = strings.TrimSpace(req.Isi)
	if j := len([]rune(req.Judul)); j < 3 || j > 120 {
		return fiber.NewError(fiber.StatusBadRequest, "judul surat harus 3–120 huruf")
	}
	if i := len([]rune(req.Isi)); i < 10 || i > 4000 {
		return fiber.NewError(fiber.StatusBadRequest, "isi surat harus 10–4000 huruf")
	}

	terkirim, err := h.Q.KirimSuratKeSemua(c.Context(), dbgen.KirimSuratKeSemuaParams{
		Judul: req.Judul,
		Isi:   req.Isi,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengirim surat")
	}

	h.kabariSemua("mail")
	return c.JSON(fiber.Map{"terkirim": terkirim})
}
