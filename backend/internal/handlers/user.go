package handlers

import (
	"context"
	"errors"
	"fmt"
	"log"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/auth"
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

	// Satu perjalanan ke database untuk data pengguna, lima dimensi karakter,
	// dan pemakaian jatah ganti nama sekaligus. Sebelumnya tiga permintaan
	// terpisah, dan setiap perjalanan ke database memakan ratusan milidetik.
	row, err := h.Q.GetMe(c.Context(), id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return fiber.NewError(fiber.StatusNotFound, "pengguna tidak ditemukan")
		}
		log.Printf("me: gagal mengambil data pengguna %s: %v", id, err)
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengambil data pengguna")
	}

	// Aturan hari yang sama persis dengan ClaimStreak — perbandingan tanggalnya
	// memakai zona WIB yang sama dengan tarot dan laporan harian, sehingga
	// pergantian hari di seluruh aplikasi terjadi pada saat yang sama. Streak
	// yang dikirim adalah streak yang benar-benar berlaku sekarang: sehari tidak
	// aktif tidak menghanguskan rentetan (keputusan #49).
	sekarang := content.TanggalHariIni()
	streakClaimedToday := streakDiklaimHariIni(row.LastActive, sekarang)
	streakSekarang := streakBerlaku(row.Streak, row.LastActive, sekarang)

	// Rasi bintang & arketipe dikirim lengkap (ikon, unsur, buff, warna) supaya
	// klien tidak perlu menyalin data dunia.
	var zodiac any
	if row.Zodiac.Valid {
		if z, ok := content.ZodiacByID(row.Zodiac.String); ok {
			zodiac = z
		}
	}
	var arketipe any
	if row.Archetype.Valid {
		if a, ok := content.ArchetypeByID(row.Archetype.String); ok {
			arketipe = a
		}
	}

	birthDate := ""
	if row.BirthDate.Valid {
		birthDate = row.BirthDate.Time.Format("2006-01-02")
	}

	return c.JSON(fiber.Map{
		"id":                   uuidString(row.ID),
		"username":             row.Username,
		"email":                row.Email,
		"name":                 row.Name.String,
		"bio":                  row.Bio.String,
		"avatar_url":           row.AvatarUrl.String,
		"birth_date":           birthDate,
		"role":                 row.Role,
		"level":                row.Level,
		"xp":                   row.Xp,
		"streak":               streakSekarang,
		"streak_claimed_today": streakClaimedToday,
		"onboarded":            row.OnboardedAt.Valid,
		"tutorial_done":        row.TutorialAt.Valid,
		// Tutorial per halaman (keputusan #74): setiap halaman punya penandanya
		// sendiri, dan halaman yang belum ada di daftar ini berarti belum
		// pernah memperkenalkan diri — itulah saat tutorialnya ditampilkan.
		"tutorial": petaTutorial(row.TutorialSelesai),
		// Jatah "Buat misi dengan AI" dipisah per jenis: harian, mingguan,
		// dan bulanan masing-masing punya jatahnya sendiri (keputusan #88).
		// Dikirim bersama profil supaya tombol dan panelnya tahu harus aktif
		// atau tidak tanpa permintaan tambahan ke server.
		"misi_ai": fiber.Map{
			"harian":   !row.MisiAiHarianTerpakai,
			"mingguan": !row.MisiAiMingguanTerpakai,
			"bulanan":  !row.MisiAiBulananTerpakai,
			"berikutnya": fiber.Map{
				"harian":   content.TengahMalamBerikutnya(time.Now()).Format(time.RFC3339),
				"mingguan": content.AwalMingguBerikutnya(time.Now()).Format(time.RFC3339),
				"bulanan":  content.AwalBulanBerikutnya(time.Now()).Format(time.RFC3339),
			},
		},
		"name_change":       kuotaGantiNamaDari(row.NameChangeTerpakai, pgtype.Timestamptz{}),
		"mail_belum_dibaca": row.MailBelumDibaca,
		"zodiac":            zodiac,
		"archetype":         arketipe,
		"character": fiber.Map{
			"jiwa":  row.Jiwa,
			"raga":  row.Raga,
			"harta": row.Harta,
			"ilmu":  row.Ilmu,
			"karma": row.Karma,
		},
	})
}

// HalamanTutorial adalah daftar halaman yang punya tutorial sendiri. Enam yang
// pertama mengikuti urutan menu supaya mudah dibandingkan dengan tampilan;
// `bakat` menyusul di belakang karena halamannya dibuka dari ajakan di Dasbor,
// bukan dari butir menu.
//
// Halaman di luar daftar ini diabaikan, jadi permintaan yang mengirim nama
// halaman sembarangan tidak bisa menambah baris di basis data.
var HalamanTutorial = []string{"dashboard", "misi", "peringkat", "codex", "pendamping", "karakter", "bakat"}

// petaTutorial mengubah daftar halaman yang sudah selesai menjadi peta
// halaman → sudah dilihat, lengkap untuk semua halaman yang dikenal.
func petaTutorial(selesai []string) map[string]bool {
	hasil := make(map[string]bool, len(HalamanTutorial))
	for _, h := range HalamanTutorial {
		hasil[h] = false
	}
	for _, h := range selesai {
		if _, dikenal := hasil[h]; dikenal {
			hasil[h] = true
		}
	}
	return hasil
}

// halamanTutorialDikenal memeriksa apakah nama halaman termasuk yang punya
// tutorial.
func halamanTutorialDikenal(h string) bool {
	for _, dikenal := range HalamanTutorial {
		if h == dikenal {
			return true
		}
	}
	return false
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

// batasBio adalah panjang maksimum bio profil karakter, dalam huruf.
const batasBio = 200

// UpdateProfil — ubah bio dan/atau foto profil karakter.
//
// Keduanya opsional: yang tidak dikirim dibiarkan apa adanya, sedangkan yang
// dikirim sebagai teks kosong berarti dikosongkan (begitulah cara menghapus
// foto). Nama panggilan tidak lewat sini karena jatah pergantiannya dibatasi
// (GantiNama), dan username juga punya jalurnya sendiri (UpdateMe).
//
// Alamat foto tidak dipercaya begitu saja: hanya jalur unggahan milik Arutha
// sendiri yang diterima, memakai pola nama berkas yang sama dengan yang dipakai
// saat menyajikan gambarnya. Tanpa pemeriksaan itu, kolom foto bisa dipakai
// menempelkan gambar dari situs lain ke halaman profil.
func (h *Handler) UpdateProfil(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	var req models.UpdateProfilRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}

	// Parameternya bertipe penunjuk: yang tetap nol berarti "jangan diubah".
	arg := dbgen.UpdateProfilKarakterParams{ID: id}

	if req.Bio != nil {
		bio := strings.TrimSpace(*req.Bio)
		if n := len([]rune(bio)); n > batasBio {
			return fiber.NewError(fiber.StatusBadRequest,
				fmt.Sprintf("bio maksimal %d huruf", batasBio))
		}
		arg.Bio = pgtype.Text{String: bio, Valid: true}
	}

	if req.AvatarUrl != nil {
		alamat := strings.TrimSpace(*req.AvatarUrl)
		if alamat != "" {
			nama := strings.TrimPrefix(alamat, "/uploads/")
			if nama == alamat || !polaNamaGambar.MatchString(nama) {
				return fiber.NewError(fiber.StatusBadRequest, "alamat foto tidak dikenal")
			}
		}
		arg.AvatarUrl = pgtype.Text{String: alamat, Valid: true}
	}

	user, err := h.Q.UpdateProfilKarakter(c.Context(), arg)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan profil")
	}
	return c.JSON(fiber.Map{
		"bio":        user.Bio.String,
		"avatar_url": user.AvatarUrl.String,
		"message":    "Profil diperbarui.",
	})
}

// batasGantiNama adalah jumlah maksimal pergantian nama panggilan dalam 7 hari.
const batasGantiNama = 3

// jendelaGantiNama adalah panjang jendela pembatasan ganti nama.
const jendelaGantiNama = 7 * 24 * time.Hour

// kuotaGantiNamaDari menyusun keterangan jatah ganti nama dari jumlah pemakaian
// pada 7 hari terakhir. Dipakai bersama oleh GET /me, PATCH nama, dan pesan
// penolakan, supaya bentuk datanya selalu sama di semua jalur.
func kuotaGantiNamaDari(terpakai int32, palingAwal pgtype.Timestamptz) fiber.Map {
	if terpakai > batasGantiNama {
		terpakai = batasGantiNama
	}
	hasil := fiber.Map{
		"maks":     batasGantiNama,
		"terpakai": terpakai,
		"sisa":     batasGantiNama - terpakai,
	}
	if terpakai >= batasGantiNama && palingAwal.Valid {
		hasil["bisa_ganti_lagi_pada"] = palingAwal.Time.
			Add(jendelaGantiNama).UTC().Format(time.RFC3339)
	}
	return hasil
}

// kuotaGantiNama membaca nama yang sedang dipakai sekaligus pemakaian jatah
// ganti nama dalam satu perjalanan ke database.
func (h *Handler) kuotaGantiNama(ctx context.Context, id pgtype.UUID) fiber.Map {
	status, err := h.Q.StatusGantiNama(ctx, id)
	if err != nil {
		return kuotaGantiNamaDari(0, pgtype.Timestamptz{})
	}
	return kuotaGantiNamaDari(status.Terpakai, status.PalingAwal)
}

// GantiNama — ubah nama panggilan, dibatasi 3 kali per 7 hari.
//
// Batas ini ditegakkan di server, bukan sekadar disembunyikan di tampilan,
// sehingga tidak bisa dilewati dari luar aplikasi. Syarat jatah ikut ditulis di
// dalam perintah perubahan namanya, jadi tidak ada celah antara "memeriksa" dan
// "menulis" yang bisa dipakai dua permintaan hampir bersamaan untuk memakai
// jatah yang sama. Setiap pergantian dicatat sebagai satu baris riwayat.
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

	// Satu perjalanan: ganti nama hanya bila jatah mingguan masih ada.
	diperbarui, err := h.Q.GantiNamaBersyarat(c.Context(), dbgen.GantiNamaBersyaratParams{
		ID:    id,
		Nama:  pgtype.Text{String: nama, Valid: true},
		Batas: batasGantiNama,
	})
	if err == nil {
		// Nama berubah — catat riwayatnya supaya jatah mingguan ikut terhitung.
		if _, err := h.Q.CreateNameChange(c.Context(), dbgen.CreateNameChangeParams{
			UserID:  id,
			OldName: diperbarui.NamaLama,
			NewName: nama,
		}); err != nil {
			return fiber.NewError(fiber.StatusInternalServerError, "gagal mencatat pergantian nama")
		}
		return c.JSON(fiber.Map{
			"name":        diperbarui.NamaBaru.String,
			"name_change": h.kuotaGantiNama(c.Context(), id),
			"message":     "Nama panggilan diperbarui.",
		})
	}
	if !errors.Is(err, pgx.ErrNoRows) {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengganti nama")
	}

	// Tidak ada baris yang kembali: namanya sama seperti sekarang, atau jatahnya
	// sudah habis. Keduanya dibedakan lewat satu pembacaan status.
	status, err := h.Q.StatusGantiNama(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memeriksa kuota ganti nama")
	}
	kuota := kuotaGantiNamaDari(status.Terpakai, status.PalingAwal)

	if status.NamaSekarang.Valid && status.NamaSekarang.String == nama {
		return c.JSON(fiber.Map{
			"name":        nama,
			"name_change": kuota,
			"message":     "Nama tidak berubah karena sama dengan yang sekarang.",
		})
	}

	return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
		"error": "jatah ganti nama mingguan sudah habis (3 kali per minggu). " +
			"Jatah kembali satu per satu mulai 7 hari setelah pergantian pertama.",
		"name_change": kuota,
	})
}

// TutorialDone — tandai tutorial SATU halaman sudah dilihat (dijalani atau
// dilewati). Dipanggil saat pengguna pertama kali membuka halaman itu
// (keputusan #74).
//
// Nama halaman datang dari isi permintaan; halaman yang tidak dikenal
// diabaikan dan dianggap dashboard, sehingga penanda tidak bisa dipakai untuk
// menulis halaman sembarangan. Permintaannya aman diulang: barisnya hanya
// dibuat sekali.
func (h *Handler) TutorialDone(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}

	var in struct {
		Halaman string `json:"halaman"`
	}
	_ = c.BodyParser(&in)
	halaman := strings.ToLower(strings.TrimSpace(in.Halaman))
	if !halamanTutorialDikenal(halaman) {
		halaman = "dashboard"
	}

	if err := h.Q.TandaiTutorial(c.Context(), dbgen.TandaiTutorialParams{
		UserID:  id,
		Halaman: halaman,
	}); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan status tutorial")
	}

	// Kolom `tutorial_at` yang lama tetap diisi ketika dashboard selesai,
	// supaya jawaban `tutorial_done` pada GET /me tidak pernah bertentangan.
	if halaman == "dashboard" {
		if user, err := h.Q.MarkTutorialDone(c.Context(), id); err == nil {
			return c.JSON(fiber.Map{
				"halaman":       halaman,
				"tutorial_done": user.TutorialAt.Valid,
			})
		}
	}

	return c.JSON(fiber.Map{
		"halaman":       halaman,
		"tutorial_done": true,
	})
}

// GantiKataSandi — ubah kata sandi akun pengguna terautentikasi.
func (h *Handler) GantiKataSandi(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}

	var req models.GantiKataSandiRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "format data tidak valid")
	}

	if len(req.NewPassword) < 6 {
		return fiber.NewError(fiber.StatusBadRequest, "kata sandi baru minimal 6 karakter")
	}

	user, err := h.Q.GetUserByID(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "pengguna tidak ditemukan")
	}

	// Jika akun sudah memiliki kata sandi, verifikasi kata sandi lama.
	if user.PasswordHash.Valid && user.PasswordHash.String != "" {
		if req.OldPassword == "" {
			return fiber.NewError(fiber.StatusBadRequest, "kata sandi lama wajib diisi")
		}
		if !auth.CheckPassword(user.PasswordHash.String, req.OldPassword) {
			return fiber.NewError(fiber.StatusBadRequest, "kata sandi lama salah")
		}
	}

	hash, err := auth.HashPassword(req.NewPassword)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memproses kata sandi baru")
	}

	if _, err := h.Q.UpdatePassword(c.Context(), dbgen.UpdatePasswordParams{
		ID:           id,
		PasswordHash: pgtype.Text{String: hash, Valid: true},
	}); err != nil {
		log.Printf("ganti-sandi: gagal memperbarui sandi %s: %v", id, err)
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan kata sandi baru")
	}

	return c.JSON(fiber.Map{
		"message": "kata sandi berhasil diperbarui",
	})
}
