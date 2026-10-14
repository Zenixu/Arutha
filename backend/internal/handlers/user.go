package handlers

import (
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/content"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
	"github.com/aruthtale/arutha/backend/internal/models"
)

// Me — ambil data pengguna + profil karakter (5 dimensi, arketipe, rasi bintang).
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

	// Aturan hari yang sama persis dengan ClaimStreak (dihitung dalam UTC),
	// supaya klien tahu tombol klaim streak masih tersedia atau tidak.
	today := time.Now().UTC().Format("2006-01-02")
	streakClaimedToday := user.LastActive.Valid &&
		user.LastActive.Time.UTC().Format("2006-01-02") == today

	// Rasi bintang & arketipe dikirim lengkap (ikon, unsur, buff, warna) supaya
	// klien tidak perlu menyalin data dunia.
	var zodiac any
	if profile.Zodiac.Valid {
		if z, ok := content.ZodiacByID(profile.Zodiac.String); ok {
			zodiac = z
		}
	}
	var arketipe any
	if profile.Archetype.Valid {
		if a, ok := content.ArchetypeByID(profile.Archetype.String); ok {
			arketipe = a
		}
	}

	birthDate := ""
	if user.BirthDate.Valid {
		birthDate = user.BirthDate.Time.Format("2006-01-02")
	}

	return c.JSON(fiber.Map{
		"id":                   uuidString(user.ID),
		"username":             user.Username,
		"email":                user.Email,
		"name":                 user.Name.String,
		"avatar_url":           user.AvatarUrl.String,
		"birth_date":           birthDate,
		"role":                 user.Role,
		"level":                user.Level,
		"xp":                   user.Xp,
		"streak":               user.Streak,
		"streak_claimed_today": streakClaimedToday,
		"onboarded":            user.OnboardedAt.Valid,
		"tutorial_done":        user.TutorialAt.Valid,
		"zodiac":               zodiac,
		"archetype":            arketipe,
		"character": fiber.Map{
			"jiwa":  profile.Jiwa,
			"raga":  profile.Raga,
			"harta": profile.Harta,
			"ilmu":  profile.Ilmu,
			"karma": profile.Karma,
		},
	})
}

// UpdateMe — ubah nama panggilan dan username.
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
	req.Name = strings.TrimSpace(req.Name)
	if len(req.Username) < 3 {
		return fiber.NewError(fiber.StatusBadRequest, "username minimal 3 karakter")
	}
	if len([]rune(req.Name)) < 2 || len([]rune(req.Name)) > 60 {
		return fiber.NewError(fiber.StatusBadRequest, "nama harus 2–60 huruf")
	}
	user, err := h.Q.UpdateProfile(c.Context(), dbgen.UpdateProfileParams{
		ID:       id,
		Username: req.Username,
		Name:     pgtype.Text{String: req.Name, Valid: true},
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memperbarui profil")
	}
	return c.JSON(fiber.Map{
		"id":       uuidString(user.ID),
		"name":     user.Name.String,
		"username": user.Username,
	})
}

// TutorialDone — tandai tutorial dasar sudah dilihat (dijalani atau dilewati).
// Dipanggil sekali saat pengguna pertama kali membuka dashboard.
func (h *Handler) TutorialDone(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	user, err := h.Q.MarkTutorialDone(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan status tutorial")
	}
	return c.JSON(fiber.Map{
		"tutorial_done": user.TutorialAt.Valid,
	})
}
