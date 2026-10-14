package handlers

import (
	"github.com/gofiber/fiber/v2"

	"github.com/aruthtale/arutha/backend/internal/content"
)

// TarotHariIni — kartu tarot harian untuk pengguna yang sedang masuk.
//
// Kartunya ditentukan dari id pengguna + tanggal hari ini (waktu WIB), jadi
// kartu yang sama muncul sepanjang hari dan berganti esok hari. Perhitungannya
// dilakukan di memori dan tidak menyentuh basis data, sehingga endpoint ini
// tidak menambah beban perjalanan ke database.
func (h *Handler) TarotHariIni(c *fiber.Ctx) error {
	// Pastikan pengguna benar-benar sudah masuk.
	if _, err := currentUserID(c); err != nil {
		return err
	}
	raw, _ := c.Locals("userID").(string)

	tanggal := content.TanggalHariIni()
	kartu, nomor := content.TarotHariIni(raw, tanggal)

	return c.JSON(fiber.Map{
		"tanggal": tanggal.Format("2006-01-02"),
		"nomor":   nomor + 1, // nomor 1..22 untuk ditampilkan ke pengguna
		"kartu":   kartu,
	})
}
