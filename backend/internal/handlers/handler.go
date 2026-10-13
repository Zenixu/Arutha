// Package handlers berisi handler HTTP untuk endpoint Arutha.
package handlers

import (
	"github.com/aruthtale/arutha/backend/internal/config"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// Handler memegang dependensi bersama seluruh endpoint.
type Handler struct {
	Q   *dbgen.Queries
	Cfg config.Config
}

// New membuat Handler baru.
func New(q *dbgen.Queries, cfg config.Config) *Handler {
	return &Handler{Q: q, Cfg: cfg}
}
