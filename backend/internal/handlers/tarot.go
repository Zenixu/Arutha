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

// TarotHariIni — bacaan tarot pengguna hari ini (tiga kartu: masa lalu, kini,
// masa depan).
//
// Sebelum dibuka, hanya keterangan "belum terbuka" yang dikirim — kartunya
// TIDAK ikut dikirim, jadi tidak ada cara melihat bacaan tanpa membukanya
// (keputusan #51). Setelah dibuka, bacaan yang sama dipakai terus sampai besok
// karena nomor undiannya tersimpan di database.
func (h *Handler) TarotHariIni(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	tanggal := content.TanggalHariIni()

	undian, err := h.Q.TarotDrawHariIni(c.Context(), dbgen.TarotDrawHariIniParams{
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
	return c.JSON(balasanTarot(undian, tanggal))
}

// BukaTarot — membuka bacaan tarot hari ini (sekali saja per hari).
//
// Nomor undiannya diundi acak, lalu hasilnya dikunci di database: permintaan
// berikutnya pada hari yang sama mengembalikan bacaan yang sama. Bila dua
// permintaan datang hampir bersamaan, baris yang sudah tersimpan lebih dulu
// yang menang — jadi bacaannya tidak pernah berubah-ubah dalam satu hari.
func (h *Handler) BukaTarot(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	tanggal := content.TanggalHariIni()

	undian, err := h.Q.TarotDrawPasti(c.Context(), dbgen.TarotDrawPastiParams{
		UserID:  id,
		Tanggal: pgtype.Date{Time: tanggal, Valid: true},
		Nomor:   int32(content.TarotUndian()),
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengundi kartu tarot")
	}
	return c.JSON(balasanTarot(undian, tanggal))
}

// balasanTarot menyusun bacaan tiga kartu dari nomor undian yang tersimpan,
// supaya bentuk balasan GET /tarot/hari-ini dan POST /tarot/buka selalu sama.
func balasanTarot(undian int32, tanggal time.Time) fiber.Map {
	return fiber.Map{
		"tanggal": content.Hari(tanggal),
		"terbuka": true,
		"bacaan":  content.TarotTigaKartu(int(undian)),
	}
}
