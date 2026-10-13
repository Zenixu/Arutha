package handlers

import (
	"time"

	"github.com/gofiber/fiber/v2"

	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// ClaimStreak — klaim streak harian (naik bila hari ini belum aktif).
func (h *Handler) ClaimStreak(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	user, err := h.Q.GetUserByID(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "pengguna tidak ditemukan")
	}

	today := time.Now().UTC().Format("2006-01-02")
	if user.LastActive.Valid && user.LastActive.Time.UTC().Format("2006-01-02") == today {
		return fiber.NewError(fiber.StatusConflict, "streak hari ini sudah diklaim")
	}

	updated, err := h.Q.SetStreak(c.Context(), dbgen.SetStreakParams{ID: id, Streak: user.Streak + 1})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memperbarui streak")
	}
	return c.JSON(fiber.Map{"streak": updated.Streak, "last_active": today})
}
