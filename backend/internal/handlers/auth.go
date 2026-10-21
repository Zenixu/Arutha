package handlers

import (
	"errors"
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/auth"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
	"github.com/aruthtale/arutha/backend/internal/mailer"
	"github.com/aruthtale/arutha/backend/internal/models"
)

// Register — daftar akun baru lewat email & kata sandi.
//
// Nama panggilan dan tanggal lahir diminta sejak awal: rasi bintang langsung
// bisa dibaca, dan pengguna tinggal melewati 10 pertanyaan perkenalan tanpa
// mengulang dua langkah pertama.
func (h *Handler) Register(c *fiber.Ctx) error {
	var req models.RegisterRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	req.Email = strings.ToLower(strings.TrimSpace(req.Email))
	nama := strings.TrimSpace(req.Name)
	if len([]rune(nama)) < 2 || len([]rune(nama)) > 60 {
		return fiber.NewError(fiber.StatusBadRequest, "nama harus 2–60 huruf")
	}
	if !strings.Contains(req.Email, "@") || len(req.Password) < 6 {
		return fiber.NewError(fiber.StatusBadRequest, "email valid dan password (min 6) wajib diisi")
	}
	tgl, err := parseTanggalLahir(req.BirthDate)
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, err.Error())
	}

	hash, err := auth.HashPassword(req.Password)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memproses password")
	}

	user, err := h.Q.CreateUser(c.Context(), dbgen.CreateUserParams{
		Username:     usernameDariEmail(req.Email),
		Email:        req.Email,
		PasswordHash: pgtype.Text{String: hash, Valid: true},
		Name:         pgtype.Text{String: nama, Valid: true},
		BirthDate:    pgtype.Date{Time: tgl, Valid: true},
	})
	if err != nil {
		// 23505 = unique_violation. Galat lain (mis. pooler Supabase menolak
		// sambungan) BUKAN "email sudah terdaftar" — menyamakannya membuat
		// setiap gangguan database tampak seperti email kembar, dan pesannya
		// menyesatkan siapa pun yang sedang mendaftar.
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return fiber.NewError(fiber.StatusConflict, "email sudah terdaftar")
		}
		log.Printf("register: gagal membuat pengguna: %v", err)
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membuat akun, coba lagi")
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
	// Akun yang hanya punya jalur Google tidak memiliki kata sandi sama sekali,
	// jadi masuk dengan kata sandi harus ditolak untuk akun seperti itu.
	if err != nil || !user.PasswordHash.Valid || !auth.CheckPassword(user.PasswordHash.String, req.Password) {
		return fiber.NewError(fiber.StatusUnauthorized, "email atau password salah")
	}
	return h.issueTokens(c, fiber.StatusOK, user)
}

// GoogleLogin — masuk (atau daftar) memakai akun Google.
//
// Browser mengirim ID token dari Google Identity Services. Server memeriksa
// token itu ke Google, lalu:
//   - bila akun Google sudah pernah masuk  → langsung terbitkan token Arutha;
//   - bila emailnya sudah terdaftar        → sambungkan akun Google ke akun itu;
//   - bila benar-benar baru               → buat akun + profil + misi bawaan.
//
// Pengguna baru tetap melewati onboarding (nama → tanggal lahir → 10 pertanyaan).
func (h *Handler) GoogleLogin(c *fiber.Ctx) error {
	if h.Cfg.GoogleClientID == "" {
		return fiber.NewError(fiber.StatusServiceUnavailable, "masuk dengan Google belum diaktifkan")
	}
	var req models.GoogleLoginRequest
	if err := c.BodyParser(&req); err != nil || strings.TrimSpace(req.Credential) == "" {
		return fiber.NewError(fiber.StatusBadRequest, "kredensial Google wajib diisi")
	}

	claims, err := auth.VerifyGoogleIDToken(c.Context(), req.Credential, h.Cfg.GoogleClientID)
	if err != nil {
		return fiber.NewError(fiber.StatusUnauthorized, "kredensial Google tidak valid atau sudah kedaluwarsa")
	}
	email := strings.ToLower(strings.TrimSpace(claims.Email))
	avatar := pgtype.Text{String: claims.Picture, Valid: claims.Picture != ""}
	nama := pgtype.Text{String: strings.TrimSpace(claims.Name), Valid: strings.TrimSpace(claims.Name) != ""}

	// 1) Sudah pernah masuk dengan Google.
	if user, err := h.Q.GetUserByGoogleID(c.Context(), pgtype.Text{String: claims.Sub, Valid: true}); err == nil {
		return h.issueTokens(c, fiber.StatusOK, user)
	}

	// 2) Email sudah terdaftar lewat jalur biasa → sambungkan.
	if existing, err := h.Q.GetUserByEmail(c.Context(), email); err == nil {
		user, err := h.Q.LinkGoogleAccount(c.Context(), dbgen.LinkGoogleAccountParams{
			ID:        existing.ID,
			GoogleID:  pgtype.Text{String: claims.Sub, Valid: true},
			AvatarUrl: avatar,
			Name:      nama,
		})
		if err != nil {
			return fiber.NewError(fiber.StatusInternalServerError, "gagal menyambungkan akun Google")
		}
		return h.issueTokens(c, fiber.StatusOK, user)
	}

	// 3) Pengguna benar-benar baru.
	user, err := h.Q.CreateGoogleUser(c.Context(), dbgen.CreateGoogleUserParams{
		Username:  usernameDariEmail(email),
		Email:     email,
		GoogleID:  pgtype.Text{String: claims.Sub, Valid: true},
		AvatarUrl: avatar,
		Name:      nama,
	})
	if err != nil {
		// Bisa terjadi bila dua permintaan datang hampir bersamaan.
		if ulang, err2 := h.Q.GetUserByGoogleID(c.Context(), pgtype.Text{String: claims.Sub, Valid: true}); err2 == nil {
			return h.issueTokens(c, fiber.StatusOK, ulang)
		}
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membuat akun")
	}
	if _, err := h.Q.CreateCharacterProfile(c.Context(), user.ID); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membuat profil karakter")
	}
	h.seedStarterQuests(c.Context(), user.ID)

	return h.issueTokens(c, fiber.StatusCreated, user)
}

// usernameDariEmail menyusun nama pengguna awal dari bagian depan email,
// misalnya "budi.santoso@gmail.com" → "budi.santoso".
func usernameDariEmail(email string) string {
	base := email
	if i := strings.Index(email, "@"); i > 0 {
		base = email[:i]
	}
	var b strings.Builder
	for _, r := range strings.ToLower(base) {
		switch {
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9', r == '.', r == '_', r == '-':
			b.WriteRune(r)
		}
	}
	hasil := b.String()
	if len(hasil) < 3 {
		hasil = "penjelajah" + hasil
	}
	if len(hasil) > 30 {
		hasil = hasil[:30]
	}
	return hasil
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
		"user":          userJSON(user),
	})
}

// userJSON menyusun data pengguna yang dikirim ke klien setelah masuk.
// `onboarded` dipakai klien untuk memutuskan: langsung ke dashboard, atau
// masuk dulu ke alur perkenalan (nama → tanggal lahir → 10 pertanyaan).
// `name` dan `birth_date` ikut dikirim supaya langkah yang datanya sudah ada
// tidak ditanyakan dua kali.
func userJSON(user dbgen.AruthaUser) fiber.Map {
	tgl := ""
	if user.BirthDate.Valid {
		tgl = user.BirthDate.Time.Format("2006-01-02")
	}
	return fiber.Map{
		"id":            uuidString(user.ID),
		"username":      user.Username,
		"email":         user.Email,
		"role":          user.Role,
		"level":         user.Level,
		"xp":            user.Xp,
		"streak":        user.Streak,
		"name":          user.Name.String,
		"birth_date":    tgl,
		"avatar_url":    user.AvatarUrl.String,
		"onboarded":     user.OnboardedAt.Valid,
		"tutorial_done": user.TutorialAt.Valid,
	}
}

// ForgotPassword — minta tautan reset kata sandi melalui email.
func (h *Handler) ForgotPassword(c *fiber.Ctx) error {
	var req models.ForgotPasswordRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "format data tidak valid")
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	pesanSukses := fiber.Map{
		"message": "Jika email Anda terdaftar di Arutha, instruksi pemulihan kata sandi telah dikirim.",
	}

	if email == "" || !strings.Contains(email, "@") {
		return c.JSON(pesanSukses)
	}

	user, err := h.Q.GetUserByEmail(c.Context(), email)
	if err != nil {
		// Perlindungan User Enumeration: respon tetap sama bila email tidak ditemukan
		return c.JSON(pesanSukses)
	}

	rawToken, tokenHash := auth.GenerateRefreshToken()
	_ = h.Q.DeleteUserPasswordResetTokens(c.Context(), user.ID)

	expiresAt := time.Now().Add(30 * time.Minute)
	if _, err := h.Q.CreatePasswordResetToken(c.Context(), dbgen.CreatePasswordResetTokenParams{
		UserID:    user.ID,
		TokenHash: tokenHash,
		ExpiresAt: pgtype.Timestamptz{Time: expiresAt, Valid: true},
	}); err != nil {
		log.Printf("forgot-password: gagal membuat reset token: %v", err)
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memproses permintaan reset kata sandi")
	}

	resetURL := fmt.Sprintf("%s/reset-password?token=%s", strings.TrimRight(h.Cfg.AppURL, "/"), rawToken)
	if err := mailer.KirimEmailReset(&h.Cfg, user.Email, resetURL); err != nil {
		log.Printf("forgot-password: gagal kirim email ke %s: %v", user.Email, err)
	}

	return c.JSON(pesanSukses)
}

// ResetPassword — perbarui kata sandi dengan token pemulihan yang valid.
func (h *Handler) ResetPassword(c *fiber.Ctx) error {
	var req models.ResetPasswordRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "format data tidak valid")
	}

	token := strings.TrimSpace(req.Token)
	if token == "" {
		return fiber.NewError(fiber.StatusBadRequest, "token pemulihan wajib diisi")
	}
	if len(req.NewPassword) < 6 {
		return fiber.NewError(fiber.StatusBadRequest, "kata sandi baru minimal 6 karakter")
	}

	tokenHash := auth.HashSHA256(token)
	resetRow, err := h.Q.GetPasswordResetToken(c.Context(), tokenHash)
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "tautan pemulihan kata sandi tidak valid atau sudah kedaluwarsa")
	}

	newHash, err := auth.HashPassword(req.NewPassword)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memproses kata sandi baru")
	}

	if _, err := h.Q.UpdatePassword(c.Context(), dbgen.UpdatePasswordParams{
		ID:           resetRow.UserID,
		PasswordHash: pgtype.Text{String: newHash, Valid: true},
	}); err != nil {
		log.Printf("reset-password: gagal update sandi %v: %v", resetRow.UserID, err)
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memperbarui kata sandi")
	}

	// Hapus token yang baru saja dipakai dan cabut sesi refresh aktif
	_ = h.Q.DeletePasswordResetToken(c.Context(), tokenHash)
	_ = h.Q.DeleteUserRefreshTokens(c.Context(), resetRow.UserID)

	return c.JSON(fiber.Map{
		"message": "kata sandi berhasil diperbarui, silakan masuk dengan kata sandi baru",
	})
}
