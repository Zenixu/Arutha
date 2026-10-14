package handlers

import (
	"errors"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/content"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// TarotHariIni — keadaan kartu tarot pengguna hari ini.
//
// Sebelum dibuka, hanya keterangan "belum terbuka" yang dikirim — kartunya
// TIDAK ikut dikirim, jadi tidak ada cara melihat kartunya tanpa menekan
// tombol buka (keputusan #51). Setelah dibuka, kartu yang sama dipakai terus
// sampai besok karena hasil undiannya tersimpan di database.
func (h *Handler) TarotHariIni(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	tanggal := content.TanggalHariIni()

	nomor, err := h.Q.TarotDrawHariIni(c.Context(), dbgen.TarotDrawHariIniParams{
		UserID:  id,
		Tanggal: pgtype.Date{Time: tanggal, Valid: true},
	})
	if err != nil {
		if !errors.Is(err, pgx.ErrNoRows) {
			return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca kartu tarot")
		}
		return c.JSON(fiber.Map{
			"tanggal": content.Hari(tanggal),
			"terbuka": false,
		})
	}
	return c.JSON(balasanTarot(nomor, tanggal))
}

// BukaTarot — membuka kartu tarot hari ini (sekali saja per hari).
//
// Kartunya diundi acak, lalu hasilnya dikunci di database: permintaan berikutnya
// pada hari yang sama mengembalikan kartu yang sama. Bila dua permintaan datang
// hampir bersamaan, baris yang sudah tersimpan lebih dulu yang menang — jadi
// kartunya tidak pernah berubah-ubah dalam satu hari.
func (h *Handler) BukaTarot(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	tanggal := content.TanggalHariIni()

	_, nomorUndian := content.TarotAcak()
	nomor, err := h.Q.TarotDrawPasti(c.Context(), dbgen.TarotDrawPastiParams{
		UserID:  id,
		Tanggal: pgtype.Date{Time: tanggal, Valid: true},
		Nomor:   int32(nomorUndian),
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengundi kartu tarot")
	}
	return c.JSON(balasanTarot(nomor, tanggal))
}

// balasanTarot menyusun kartu tarot dari nomor 1..22 yang tersimpan, supaya
// bentuk balasan GET /tarot/hari-ini dan POST /tarot/buka selalu sama.
func balasanTarot(nomor int32, tanggal time.Time) fiber.Map {
	kartu := content.All().Tarot
	idx := int(nomor) - 1
	if idx < 0 || idx >= len(kartu) {
		idx = 0
	}
	return fiber.Map{
		"tanggal": content.Hari(tanggal),
		"terbuka": true,
		"nomor":   nomor,
		"kartu":   kartu[idx],
	}
}
