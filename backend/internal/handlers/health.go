package handlers

import "github.com/gofiber/fiber/v2"

// Health — cek status layanan.
func (h *Handler) Health(c *fiber.Ctx) error {
	return c.JSON(fiber.Map{"status": "ok", "service": "arutha-api", "env": h.Cfg.Env})
}
