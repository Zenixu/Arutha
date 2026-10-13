package handlers

import (
	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"

	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// currentUserID mengambil id pengguna dari konteks (diisi middleware auth).
func currentUserID(c *fiber.Ctx) (pgtype.UUID, error) {
	raw, ok := c.Locals("userID").(string)
	if !ok || raw == "" {
		return pgtype.UUID{}, fiber.NewError(fiber.StatusUnauthorized, "belum masuk")
	}
	var id pgtype.UUID
	if err := id.Scan(raw); err != nil {
		return pgtype.UUID{}, fiber.NewError(fiber.StatusUnauthorized, "id pengguna tidak valid")
	}
	return id, nil
}

// parseUUID mengubah string menjadi pgtype.UUID.
func parseUUID(s string) (pgtype.UUID, error) {
	var u pgtype.UUID
	err := u.Scan(s)
	return u, err
}

// uuidString mengubah pgtype.UUID menjadi string (untuk JSON/JWT).
func uuidString(u pgtype.UUID) string {
	if !u.Valid {
		return ""
	}
	if v, err := u.Value(); err == nil {
		if s, ok := v.(string); ok {
			return s
		}
	}
	return ""
}

// levelForXP: naik satu level tiap 100 XP.
func levelForXP(xp int32) int32 {
	if xp < 0 {
		xp = 0
	}
	return 1 + xp/100
}

func clampStat(v int32) int32 {
	switch {
	case v < 0:
		return 0
	case v > 100:
		return 100
	default:
		return v
	}
}

func applyDimension(p *dbgen.UpdateCharacterStatsParams, dim string, delta int32) {
	switch dim {
	case "jiwa":
		p.Jiwa = clampStat(p.Jiwa + delta)
	case "raga":
		p.Raga = clampStat(p.Raga + delta)
	case "harta":
		p.Harta = clampStat(p.Harta + delta)
	case "ilmu":
		p.Ilmu = clampStat(p.Ilmu + delta)
	case "karma":
		p.Karma = clampStat(p.Karma + delta)
	}
}

func dimensionValue(p dbgen.CharacterProfile, dim string) int32 {
	switch dim {
	case "jiwa":
		return p.Jiwa
	case "raga":
		return p.Raga
	case "harta":
		return p.Harta
	case "ilmu":
		return p.Ilmu
	case "karma":
		return p.Karma
	default:
		return 0
	}
}
