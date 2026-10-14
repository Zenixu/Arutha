package handlers

import (
	"errors"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgtype"

	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// isUniqueViolation menandai galat pelanggaran keunikan dari Postgres (kode
// 23505), misalnya saat username sudah dipakai akun lain. Dipakai untuk
// membalas 409 dengan pesan yang jelas, bukan 500.
func isUniqueViolation(err error) bool {
	var pgErr *pgconn.PgError
	return errors.As(err, &pgErr) && pgErr.Code == "23505"
}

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

// ── Aturan level & XP ───────────────────────────────────────────────────────
//
// Level 1 mulai dari 0 XP. Naik dari level 1 ke level 2 butuh 1.000 XP, dan
// setiap kenaikan berikutnya bertambah 500 XP (1.000 → 1.500 → 2.000 → …).
// Tujuannya supaya kemajuan terasa berarti dan tidak terlalu cepat.
//
//	xpUntukLevel(1) = 0
//	xpUntukLevel(2) = 1.000
//	xpUntukLevel(3) = 2.500
//	xpUntukLevel(4) = 4.500
const (
	xpLevelPertama   int32 = 1000
	xpTambahPerLevel int32 = 500
)

// kebutuhanLevel: XP yang harus dikumpulkan untuk naik DARI level ini ke level
// berikutnya.
func kebutuhanLevel(level int32) int32 {
	if level < 1 {
		level = 1
	}
	return xpLevelPertama + xpTambahPerLevel*(level-1)
}

// xpUntukLevel: total XP yang dibutuhkan untuk MENCAPAI level tertentu.
func xpUntukLevel(level int32) int32 {
	if level <= 1 {
		return 0
	}
	n := level - 1 // berapa kali sudah naik level
	return xpLevelPertama*n + (xpTambahPerLevel*n*(n-1))/2
}

// levelForXP menghitung level dari total XP.
func levelForXP(xp int32) int32 {
	if xp < 0 {
		xp = 0
	}
	level := int32(1)
	for xpUntukLevel(level+1) <= xp {
		level++
	}
	return level
}

// progresLevel mengembalikan level, XP yang sudah terkumpul di level ini, dan
// XP yang dibutuhkan untuk naik ke level berikutnya.
func progresLevel(xp int32) (level, masuk, butuh int32) {
	level = levelForXP(xp)
	butuh = kebutuhanLevel(level)
	masuk = xp - xpUntukLevel(level)
	return level, masuk, butuh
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
