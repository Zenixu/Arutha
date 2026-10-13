package handlers

import (
	"strings"

	"github.com/gofiber/fiber/v2"

	dbgen "github.com/aruthtale/arutha/backend/internal/db"
	"github.com/aruthtale/arutha/backend/internal/models"
)

// Me — ambil data pengguna + profil karakter (5 dimensi).
func (h *Handler) Me(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	user, err := h.Q.GetUserByID(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "pengguna tidak ditemukan")
	}
	profile, err := h.Q.GetCharacterProfile(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "profil karakter tidak ditemukan")
	}
	return c.JSON(fiber.Map{
		"id":       uuidString(user.ID),
		"username": user.Username,
		"email":    user.Email,
		"role":     user.Role,
		"level":    user.Level,
		"xp":       user.Xp,
		"streak":   user.Streak,
		"character": fiber.Map{
			"jiwa":  profile.Jiwa,
			"raga":  profile.Raga,
			"harta": profile.Harta,
			"ilmu":  profile.Ilmu,
			"karma": profile.Karma,
		},
	})
}

// UpdateMe — ubah username.
func (h *Handler) UpdateMe(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	var req models.UpdateMeRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	req.Username = strings.TrimSpace(req.Username)
	if len(req.Username) < 3 {
		return fiber.NewError(fiber.StatusBadRequest, "username minimal 3 karakter")
	}
	user, err := h.Q.UpdateUsername(c.Context(), dbgen.UpdateUsernameParams{ID: id, Username: req.Username})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memperbarui profil")
	}
	return c.JSON(fiber.Map{"id": uuidString(user.ID), "username": user.Username})
}
