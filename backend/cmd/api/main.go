// Command api menjalankan server HTTP Arutha.
package main

import (
	"context"
	"log"
	"log/slog"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/limiter"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
	"github.com/joho/godotenv"

	"github.com/aruthtale/arutha/backend/internal/ai"
	"github.com/aruthtale/arutha/backend/internal/config"
	"github.com/aruthtale/arutha/backend/internal/database"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
	"github.com/aruthtale/arutha/backend/internal/handlers"
	"github.com/aruthtale/arutha/backend/internal/middleware"
)

func main() {
	// .env opsional (pengembangan lokal). Dua lokasi didukung supaya perintah
	// bisa dijalankan dari akar repo maupun dari dalam folder backend/.
	_ = godotenv.Load()
	_ = godotenv.Load("../.env")

	cfg := config.Load()
	if err := cfg.Validate(); err != nil {
		log.Fatal(err)
	}

	ctx := context.Background()
	pool, err := database.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("gagal konek database: %v", err)
	}
	defer pool.Close()

	queries := dbgen.New(pool)
	aiPool := ai.NewFromConfig(cfg.AI, ai.NewDBStore(queries), slog.Default())
	h := handlers.New(queries, cfg, aiPool)

	app := fiber.New(fiber.Config{
		AppName:               "Arutha API",
		DisableStartupMessage: true,
		ErrorHandler:          errorHandler,
		// Cukup untuk satu gambar bukti (batas 5 MB di handler) beserta bagian
		// multipart-nya, tetapi tetap membatasi permintaan yang keterlaluan.
		BodyLimit: 6 << 20, // 6 MB
	})

	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins:     strings.Join(cfg.CORSOrigins, ","),
		AllowHeaders:     "Origin, Content-Type, Accept, Authorization",
		AllowMethods:     "GET,POST,PATCH,PUT,DELETE,OPTIONS",
		AllowCredentials: true,
	}))

	// ── Pembatas laju (rate limiter) ────────────────────────────
	// Melindungi endpoint sensitif dari brute force, pemborosan kuota AI,
	// dan penyerangan disk melalui unggahan berulang.
	authLimiter := limiter.New(limiter.Config{
		Max:        10,
		Expiration: 1 * time.Minute,
		LimitReached: func(c *fiber.Ctx) error {
			return fiber.NewError(fiber.StatusTooManyRequests, "terlalu banyak percobaan, coba lagi nanti")
		},
	})
	aiLimiter := limiter.New(limiter.Config{
		Max:        20,
		Expiration: 1 * time.Minute,
		LimitReached: func(c *fiber.Ctx) error {
			return fiber.NewError(fiber.StatusTooManyRequests, "batas percakapan AI tercapai, tunggu sebentar")
		},
	})
	uploadLimiter := limiter.New(limiter.Config{
		Max:        10,
		Expiration: 1 * time.Minute,
		LimitReached: func(c *fiber.Ctx) error {
			return fiber.NewError(fiber.StatusTooManyRequests, "terlalu banyak unggahan, coba lagi nanti")
		},
	})

	// Rute publik
	app.Get("/healthz", h.Health)
	app.Get("/codex", h.Codex)
	app.Post("/auth/register", authLimiter, h.Register)
	app.Post("/auth/login", authLimiter, h.Login)
	app.Post("/auth/google", authLimiter, h.GoogleLogin)
	app.Post("/auth/refresh", authLimiter, h.Refresh)
	app.Post("/auth/forgot-password", authLimiter, h.ForgotPassword)
	app.Post("/auth/reset-password", authLimiter, h.ResetPassword)

	// Rute perlu login
	api := app.Group("/", middleware.RequireAuth(cfg.JWTSecret))
	api.Get("/me", h.Me)
	api.Patch("/me", h.UpdateMe)
	api.Patch("/me/profil", h.UpdateProfil)
	api.Get("/notifikasi/stream", h.AlirNotifikasi)
	api.Post("/me/name", h.GantiNama)
	api.Post("/me/password", h.GantiKataSandi)
	api.Post("/me/tutorial", h.TutorialDone)
	api.Post("/uploads", uploadLimiter, h.UnggahGambar)
	api.Get("/uploads/:file", h.AmbilGambar)
	api.Post("/auth/logout", h.Logout)
	api.Post("/onboarding/questions", h.OnboardingQuestions)
	api.Post("/onboarding/follow-up", h.OnboardingFollowUp)
	api.Post("/onboarding/analyze", h.OnboardingAnalyze)
	api.Get("/quests", h.ListQuests)
	api.Post("/quests/:id/complete", h.CompleteQuest)
	api.Post("/quests/:id/claim", h.ClaimQuest)
	// Misi mingguan/bulanan dikerjakan bertahap lewat laporan harian.
	api.Get("/quests/:id/reports", h.LaporanQuest)
	api.Post("/quests/:id/report", h.LaporQuest)
	api.Post("/streak/claim", h.ClaimStreak)
	api.Get("/stats", h.GetStats)
	api.Get("/stats/history", h.GetStatsHistory)
	api.Get("/leaderboard", h.PapanPeringkat)
	api.Get("/tarot/hari-ini", h.TarotHariIni)
	api.Post("/tarot/buka", h.BukaTarot)
	api.Get("/mail", h.DaftarSurat)
	api.Post("/mail/read-all", h.BacaSemuaSurat)
	api.Post("/mail/:id/read", h.BacaSurat)
	// Rute "dibaca" didaftarkan SEBELUM "/mail/:id": Fiber mencocokkan berurutan,
	// jadi tanpa urutan ini "dibaca" akan dianggap id surat.
	api.Delete("/mail/dibaca", h.HapusSuratDibaca)
	api.Delete("/mail/:id", h.HapusSurat)
	// ── Konsol admin ───────────────────────────────────────────
	// Seluruh kelompok ini dijaga RequireAdmin di satu tempat, bukan diperiksa
	// ulang di dalam tiap handler — satu middleware yang tidak bisa terlupa.
	// Isinya menyentuh data orang lain dan tidak bisa dibatalkan, jadi setiap
	// tindakan meninggalkan jejak di arutha_admin_action.
	admin := api.Group("/admin", middleware.RequireAdmin())
	admin.Get("/ringkasan", h.RingkasanAdmin)
	admin.Get("/pengguna", h.CariPenggunaAdmin)
	admin.Get("/pengguna/:id", h.DetailPenggunaAdmin)
	admin.Post("/pengguna/:id/xp", h.BeriXP)
	admin.Post("/pengguna/:id/bakat", h.BeriBakat)
	admin.Post("/pengguna/:id/surat", h.KirimSuratPengguna)
	admin.Post("/pengguna/:id/reset", h.ResetProgresPengguna)
	admin.Delete("/pengguna/:id", h.HapusPenggunaAdmin)
	admin.Get("/misi-spesial", h.DaftarMisiSpesial)
	admin.Post("/misi-spesial", h.BuatMisiSpesial)
	admin.Post("/misi-spesial/:id", h.UbahMisiSpesial)
	admin.Delete("/misi-spesial/:id", h.HapusMisiSpesial)
	admin.Get("/pengajuan", h.DaftarPengajuanSpesial)
	admin.Post("/pengajuan/:id", h.PutuskanPengajuan)
	admin.Get("/riwayat", h.RiwayatTindakan)
	admin.Post("/broadcast", h.SiarkanSurat)

	// Sisi pengguna untuk misi spesial: melihat misi yang cocok dengan
	// tingkatnya, lalu mengirim pengajuan. Keputusannya tetap di tangan admin —
	// tidak ada jalur AI yang menyetujui di sini.
	api.Get("/misi-spesial", h.MisiSpesialSaya)
	api.Post("/misi-spesial/:id/ajukan", h.AjukanMisiSpesial)

	api.Post("/quests/refresh", aiLimiter, h.RefreshQuests)
	api.Post("/ai/chat", aiLimiter, h.Chat)
	api.Get("/ai/history", h.ChatHistory)
	api.Post("/ai/mental-check", aiLimiter, h.MentalCheck)
	api.Get("/ai/status", h.AIStatus)

	// Bakat (gacha). `GET /talents` mengirim keadaan lengkapnya; sisanya
	// mengubahnya. `roll` membuka undian level yang sedang berjalan (tiga kartu
	// sekaligus), `swap` menukar satu kartu, `reroll` mengganti ketiga kartu
	// sekaligus sekali seumur akun (hadiah setelah mendaftar), `select` mengambil satu kartu
	// sekaligus melepas bakat lama bila sudah penuh, `skip` menutup undian tanpa
	// mengambil apa pun, dan `release` melepas bakat yang dimiliki tanpa undian.
	api.Get("/talents", h.DaftarBakat)
	api.Post("/talents/roll", h.UndiBakat)
	api.Post("/talents/swap", h.TukarKartu)
	api.Post("/talents/reroll", h.RerollSemuaBakat)
	api.Post("/talents/select", h.PilihBakat)
	api.Post("/talents/skip", h.LewatiBakat)
	api.Post("/talents/release", h.LepasBakat)

	// Jalankan server
	go func() {
		if err := app.Listen(":" + cfg.Port); err != nil {
			log.Fatalf("server berhenti: %v", err)
		}
	}()
	if providers := cfg.AI.ProviderRingkas(); len(providers) > 0 {
		log.Printf("Mesin AI aktif dengan penyedia: %s", strings.Join(providers, ", "))
	} else {
		log.Println("Mesin AI berjalan dalam mode cadangan (belum ada kunci AI)")
	}
	log.Printf("Arutha API berjalan di :%s (env=%s)", cfg.Port, cfg.Env)

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit
	log.Println("mematikan server...")

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := app.ShutdownWithContext(shutdownCtx); err != nil {
		log.Printf("gagal shutdown rapi: %v", err)
	}
}

func errorHandler(c *fiber.Ctx, err error) error {
	code := fiber.StatusInternalServerError
	msg := "terjadi kesalahan pada server"
	if e, ok := err.(*fiber.Error); ok {
		code = e.Code
		msg = e.Message
	}
	return c.Status(code).JSON(fiber.Map{"error": msg})
}
