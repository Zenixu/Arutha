package handlers

import (
	"github.com/gofiber/fiber/v2"

	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// GetStats — ambil 5 dimensi pengguna.
func (h *Handler) GetStats(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	p, err := h.Q.GetCharacterProfile(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "profil tidak ditemukan")
	}
	return c.JSON(fiber.Map{
		"jiwa":  p.Jiwa,
		"raga":  p.Raga,
		"harta": p.Harta,
		"ilmu":  p.Ilmu,
		"karma": p.Karma,
	})
}

// GetStatsHistory — riwayat perubahan stat (default 20, maks 100).
func (h *Handler) GetStatsHistory(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	limit := int32(c.QueryInt("limit", 20))
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	rows, err := h.Q.ListStatHistory(c.Context(), dbgen.ListStatHistoryParams{UserID: id, Limit: limit})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengambil riwayat")
	}
	return c.JSON(fiber.Map{"history": rows})
}
