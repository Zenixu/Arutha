// Command api menjalankan server HTTP Arutha.
package main

import (
	"context"
	"log"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/logger"
	"github.com/gofiber/fiber/v2/middleware/recover"
	"github.com/joho/godotenv"

	"github.com/aruthtale/arutha/backend/internal/config"
	"github.com/aruthtale/arutha/backend/internal/database"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
	"github.com/aruthtale/arutha/backend/internal/handlers"
	"github.com/aruthtale/arutha/backend/internal/middleware"
)

func main() {
	_ = godotenv.Load() // .env opsional (untuk pengembangan lokal)

	cfg := config.Load()

	ctx := context.Background()
	pool, err := database.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		log.Fatalf("gagal konek database: %v", err)
	}
	defer pool.Close()

	queries := dbgen.New(pool)
	h := handlers.New(queries, cfg)

	app := fiber.New(fiber.Config{
		AppName:               "Arutha API",
		DisableStartupMessage: true,
		ErrorHandler:          errorHandler,
	})

	app.Use(recover.New())
	app.Use(logger.New())
	app.Use(cors.New(cors.Config{
		AllowOrigins:     strings.Join(cfg.CORSOrigins, ","),
		AllowHeaders:     "Origin, Content-Type, Accept, Authorization",
		AllowMethods:     "GET,POST,PATCH,PUT,DELETE,OPTIONS",
		AllowCredentials: true,
	}))

	// Rute publik
	app.Get("/healthz", h.Health)
	app.Post("/auth/register", h.Register)
	app.Post("/auth/login", h.Login)
	app.Post("/auth/refresh", h.Refresh)

	// Rute perlu login
	api := app.Group("/", middleware.RequireAuth(cfg.JWTSecret))
	api.Get("/me", h.Me)
	api.Patch("/me", h.UpdateMe)
	api.Post("/auth/logout", h.Logout)
	api.Get("/quests", h.ListQuests)
	api.Post("/quests/:id/complete", h.CompleteQuest)
	api.Post("/quests/:id/claim", h.ClaimQuest)
	api.Post("/streak/claim", h.ClaimStreak)
	api.Get("/stats", h.GetStats)
	api.Get("/stats/history", h.GetStatsHistory)

	// Jalankan server
	go func() {
		if err := app.Listen(":" + cfg.Port); err != nil {
			log.Fatalf("server berhenti: %v", err)
		}
	}()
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
