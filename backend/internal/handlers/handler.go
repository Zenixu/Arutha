// Package handlers berisi handler HTTP untuk endpoint Arutha.
package handlers

import (
	"github.com/aruthtale/arutha/backend/internal/ai"
	"github.com/aruthtale/arutha/backend/internal/config"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// Handler memegang dependensi bersama seluruh endpoint.
type Handler struct {
	Q          *dbgen.Queries
	Cfg        config.Config
	AI         *ai.Pool
	notifikasi *hubNotifikasi
}

// New membuat Handler baru.
func New(q *dbgen.Queries, cfg config.Config, pool *ai.Pool) *Handler {
	return &Handler{Q: q, Cfg: cfg, AI: pool, notifikasi: newHubNotifikasi()}
}
