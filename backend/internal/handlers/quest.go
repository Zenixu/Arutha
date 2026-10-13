package handlers

import (
	"strings"

	"github.com/gofiber/fiber/v2"

	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// ListQuests — daftar misi pengguna (bisa difilter ?type=daily|weekly|monthly|special).
func (h *Handler) ListQuests(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	qt := strings.ToLower(strings.TrimSpace(c.Query("type")))

	var quests []dbgen.AruthaQuestLog
	if qt == "" {
		quests, err = h.Q.ListQuestsByUser(c.Context(), id)
	} else {
		quests, err = h.Q.ListQuestsByUserAndType(c.Context(), dbgen.ListQuestsByUserAndTypeParams{UserID: id, Type: qt})
	}
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengambil misi")
	}
	return c.JSON(fiber.Map{"quests": quests})
}

// CompleteQuest — tandai misi selesai (menunggu klaim).
func (h *Handler) CompleteQuest(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	questID, err := parseUUID(c.Params("id"))
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "id misi tidak valid")
	}
	q, err := h.Q.CompleteQuest(c.Context(), dbgen.CompleteQuestParams{ID: questID, UserID: id})
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "misi tidak ditemukan atau sudah selesai")
	}
	return c.JSON(q)
}

// ClaimQuest — klaim hadiah XP misi yang sudah selesai (update XP + stat + riwayat).
func (h *Handler) ClaimQuest(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	questID, err := parseUUID(c.Params("id"))
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "id misi tidak valid")
	}
	q, err := h.Q.ClaimQuest(c.Context(), dbgen.ClaimQuestParams{ID: questID, UserID: id})
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "misi belum selesai atau sudah diklaim")
	}

	// Tambah XP & hitung ulang level.
	user, err := h.Q.AddXP(c.Context(), dbgen.AddXPParams{ID: id, Xp: q.XpReward})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menambah XP")
	}
	if lv := levelForXP(user.Xp); lv != user.Level {
		if updated, err := h.Q.SetLevel(c.Context(), dbgen.SetLevelParams{ID: id, Level: lv}); err == nil {
			user = updated
		}
	}

	// Naikkan dimensi terkait + catat riwayat.
	if q.Dimension.Valid {
		if profile, err := h.Q.GetCharacterProfile(c.Context(), id); err == nil {
			params := dbgen.UpdateCharacterStatsParams{
				UserID: id,
				Jiwa:   profile.Jiwa,
				Raga:   profile.Raga,
				Harta:  profile.Harta,
				Ilmu:   profile.Ilmu,
				Karma:  profile.Karma,
			}
			applyDimension(&params, q.Dimension.String, 1)
			if updated, err := h.Q.UpdateCharacterStats(c.Context(), params); err == nil {
				_, _ = h.Q.CreateStatHistory(c.Context(), dbgen.CreateStatHistoryParams{
					UserID:    id,
					Dimension: q.Dimension.String,
					Value:     dimensionValue(updated, q.Dimension.String),
				})
			}
		}
	}

	return c.JSON(fiber.Map{
		"quest": q,
		"user":  fiber.Map{"xp": user.Xp, "level": user.Level},
	})
}
