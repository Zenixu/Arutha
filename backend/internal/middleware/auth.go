// Package middleware berisi middleware HTTP untuk Fiber.
package middleware

import (
	"strings"

	"github.com/gofiber/fiber/v2"

	"github.com/aruthtale/arutha/backend/internal/auth"
)

// RequireAuth memvalidasi header Authorization: Bearer <token>.
func RequireAuth(secret string) fiber.Handler {
	return func(c *fiber.Ctx) error {
		header := c.Get("Authorization")
		if !strings.HasPrefix(header, "Bearer ") {
			return fiber.NewError(fiber.StatusUnauthorized, "token tidak ditemukan")
		}
		claims, err := auth.ParseToken(secret, strings.TrimPrefix(header, "Bearer "))
		if err != nil {
			return fiber.NewError(fiber.StatusUnauthorized, "token tidak valid atau kedaluwarsa")
		}
		c.Locals("userID", claims.UserID)
		c.Locals("role", claims.Role)
		return c.Next()
	}
}

// RequireAdmin hanya meloloskan role admin (dicek di server).
func RequireAdmin() fiber.Handler {
	return func(c *fiber.Ctx) error {
		if role, _ := c.Locals("role").(string); role != "admin" {
			return fiber.NewError(fiber.StatusForbidden, "akses khusus admin")
		}
		return c.Next()
	}
}
