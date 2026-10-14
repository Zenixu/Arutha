package handlers

import (
	"context"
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
		"name_change":          h.kuotaGantiNama(c.Context(), id),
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

// UpdateMe — ubah pegangan (username) akun.
//
// Hanya username yang bisa diubah di sini. Nama panggilan punya jalur sendiri
// (GantiNama) karena jumlah pergantiannya dibatasi 3 kali per 7 hari.
func (h *Handler) UpdateMe(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	var req models.UpdateMeRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	req.Username = strings.ToLower(strings.TrimSpace(req.Username))
	if len(req.Username) < 3 || len(req.Username) > 30 {
		return fiber.NewError(fiber.StatusBadRequest, "username harus 3–30 huruf")
	}
	user, err := h.Q.UpdateProfile(c.Context(), dbgen.UpdateProfileParams{
		ID:       id,
		Username: req.Username,
	})
	if err != nil {
		if isUniqueViolation(err) {
			return fiber.NewError(fiber.StatusConflict, "username sudah dipakai")
		}
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memperbarui profil")
	}
	return c.JSON(fiber.Map{
		"id":       uuidString(user.ID),
		"name":     user.Name.String,
		"username": user.Username,
	})
}

// batasGantiNama adalah jumlah maksimal pergantian nama panggilan dalam 7 hari.
const batasGantiNama = 3

// jendelaGantiNama adalah panjang jendela pembatasan ganti nama.
const jendelaGantiNama = 7 * 24 * time.Hour

// kuotaGantiNama menghitung sisa jatah ganti nama panggilan pengguna.
//
// Jatah dihitung dari riwayat pergantian pada 7 hari terakhir (jendela
// berjalan), bukan dari penghitung yang direset tengah malam. Dengan begitu
// jatah kembali satu per satu, tepat 7 hari setelah tiap pemakaian.
func (h *Handler) kuotaGantiNama(ctx context.Context, id pgtype.UUID) fiber.Map {
	riwayat, err := h.Q.ListNameChangesSince(ctx, dbgen.ListNameChangesSinceParams{
		UserID:    id,
		ChangedAt: pgtype.Timestamptz{Time: time.Now().Add(-jendelaGantiNama), Valid: true},
	})
	if err != nil {
		riwayat = nil
	}

	terpakai := len(riwayat)
	if terpakai > batasGantiNama {
		terpakai = batasGantiNama
	}
	hasil := fiber.Map{
		"maks":     batasGantiNama,
		"terpakai": terpakai,
		"sisa":     batasGantiNama - terpakai,
	}
	if terpakai >= batasGantiNama && len(riwayat) > 0 {
		hasil["bisa_ganti_lagi_pada"] = riwayat[0].Time.
			Add(jendelaGantiNama).UTC().Format(time.RFC3339)
	}
	return hasil
}

// GantiNama — ubah nama panggilan, dibatasi 3 kali per 7 hari.
//
// Batas ini ditegakkan di server dengan membaca riwayat pergantian, bukan
// sekadar disembunyikan di tampilan, sehingga tidak bisa dilewati dari luar
// aplikasi. Setiap pergantian dicatat sebagai satu baris riwayat.
func (h *Handler) GantiNama(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	var req models.GantiNamaRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}

	nama := strings.TrimSpace(req.Name)
	if n := len([]rune(nama)); n < 2 || n > 60 {
		return fiber.NewError(fiber.StatusBadRequest, "nama panggilan harus 2–60 huruf")
	}

	user, err := h.Q.GetUserByID(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "pengguna tidak ditemukan")
	}
	if user.Name.Valid && user.Name.String == nama {
		return c.JSON(fiber.Map{
			"name":        nama,
			"name_change": h.kuotaGantiNama(c.Context(), id),
			"message":     "Nama tidak berubah karena sama dengan yang sekarang.",
		})
	}

	riwayat, err := h.Q.ListNameChangesSince(c.Context(), dbgen.ListNameChangesSinceParams{
		UserID:    id,
		ChangedAt: pgtype.Timestamptz{Time: time.Now().Add(-jendelaGantiNama), Valid: true},
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memeriksa kuota ganti nama")
	}
	if len(riwayat) >= batasGantiNama {
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
			"error": "jatah ganti nama mingguan sudah habis (3 kali per minggu). " +
				"Jatah kembali satu per satu mulai 7 hari setelah pergantian pertama.",
			"name_change": fiber.Map{
				"maks":                 batasGantiNama,
				"terpakai":             batasGantiNama,
				"sisa":                 0,
				"bisa_ganti_lagi_pada": riwayat[0].Time.Add(jendelaGantiNama).UTC().Format(time.RFC3339),
			},
		})
	}

	diperbarui, err := h.Q.SetUserName(c.Context(), dbgen.SetUserNameParams{
		ID:   id,
		Name: pgtype.Text{String: nama, Valid: true},
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengganti nama")
	}
	if _, err := h.Q.CreateNameChange(c.Context(), dbgen.CreateNameChangeParams{
		UserID:  id,
		OldName: user.Name,
		NewName: nama,
	}); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mencatat pergantian nama")
	}

	return c.JSON(fiber.Map{
		"name":        diperbarui.Name.String,
		"name_change": h.kuotaGantiNama(c.Context(), id),
		"message":     "Nama panggilan diperbarui.",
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
