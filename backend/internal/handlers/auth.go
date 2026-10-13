package handlers

import (
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/auth"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
	"github.com/aruthtale/arutha/backend/internal/models"
)

// Register — daftar akun baru.
func (h *Handler) Register(c *fiber.Ctx) error {
	var req models.RegisterRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	req.Username = strings.TrimSpace(req.Username)
	if len(req.Username) < 3 || !strings.Contains(req.Email, "@") || len(req.Password) < 6 {
		return fiber.NewError(fiber.StatusBadRequest, "username (min 3), email valid, dan password (min 6) wajib diisi")
	}

	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memproses password")
	}

	user, err := h.Q.CreateUser(c.Context(), dbgen.CreateUserParams{
		Username:     req.Username,
		Email:        req.Email,
		PasswordHash: hash,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusConflict, "email sudah terdaftar")
	}

	// Buat profil karakter default (5 dimensi = 50).
	if _, err := h.Q.CreateCharacterProfile(c.Context(), user.ID); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membuat profil karakter")
	}

	// Misi bawaan agar pengguna baru langsung punya langkah pertama.
	h.seedStarterQuests(c.Context(), user.ID)

	return h.issueTokens(c, fiber.StatusCreated, user)
}

// Login — masuk dengan email & password.
func (h *Handler) Login(c *fiber.Ctx) error {
	var req models.LoginRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	email := strings.ToLower(strings.TrimSpace(req.Email))

	user, err := h.Q.GetUserByEmail(c.Context(), email)
	if err != nil || !auth.CheckPassword(user.PasswordHash, req.Password) {
		return fiber.NewError(fiber.StatusUnauthorized, "email atau password salah")
	}
	return h.issueTokens(c, fiber.StatusOK, user)
}

// Refresh — tukar refresh token dengan pasangan token baru (rotasi).
func (h *Handler) Refresh(c *fiber.Ctx) error {
	var req models.RefreshRequest
	if err := c.BodyParser(&req); err != nil || req.RefreshToken == "" {
		return fiber.NewError(fiber.StatusBadRequest, "refresh token wajib diisi")
	}
	hash := auth.HashSHA256(req.RefreshToken)
	stored, err := h.Q.GetRefreshToken(c.Context(), hash)
	if err != nil {
		return fiber.NewError(fiber.StatusUnauthorized, "refresh token tidak valid")
	}
	if stored.ExpiresAt.Valid && stored.ExpiresAt.Time.Before(time.Now()) {
		_ = h.Q.DeleteRefreshToken(c.Context(), hash)
		return fiber.NewError(fiber.StatusUnauthorized, "refresh token kedaluwarsa")
	}
	user, err := h.Q.GetUserByID(c.Context(), stored.UserID)
	if err != nil {
		return fiber.NewError(fiber.StatusUnauthorized, "pengguna tidak ditemukan")
	}
	_ = h.Q.DeleteRefreshToken(c.Context(), hash) // rotasi
	return h.issueTokens(c, fiber.StatusOK, user)
}

// Logout — cabut refresh token.
func (h *Handler) Logout(c *fiber.Ctx) error {
	var req models.RefreshRequest
	_ = c.BodyParser(&req)
	if req.RefreshToken != "" {
		_ = h.Q.DeleteRefreshToken(c.Context(), auth.HashSHA256(req.RefreshToken))
	}
	return c.JSON(fiber.Map{"message": "berhasil keluar"})
}

// issueTokens menerbitkan access + refresh token dan mengembalikan data pengguna.
func (h *Handler) issueTokens(c *fiber.Ctx, status int, user dbgen.AruthaUser) error {
	access, err := auth.GenerateAccessToken(h.Cfg.JWTSecret, uuidString(user.ID), user.Role, h.Cfg.AccessTTL)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membuat token")
	}
	raw, hash := auth.GenerateRefreshToken()
	if _, err := h.Q.CreateRefreshToken(c.Context(), dbgen.CreateRefreshTokenParams{
		UserID:    user.ID,
		TokenHash: hash,
		ExpiresAt: pgtype.Timestamptz{Time: time.Now().Add(h.Cfg.RefreshTTL), Valid: true},
	}); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan token")
	}
	return c.Status(status).JSON(fiber.Map{
		"access_token":  access,
		"refresh_token": raw,
		"user": fiber.Map{
			"id":       uuidString(user.ID),
			"username": user.Username,
			"email":    user.Email,
			"role":     user.Role,
			"level":    user.Level,
			"xp":       user.Xp,
			"streak":   user.Streak,
		},
	})
}
