package handlers

import (
	"context"
	"encoding/json"
	"math"
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/ai"
	"github.com/aruthtale/arutha/backend/internal/content"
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

// completeRequest adalah isi opsional POST /quests/:id/complete.
type completeRequest struct {
	Proof string `json:"proof"`
}

// verdictBukti adalah hasil pemeriksaan bukti oleh AI.
type verdictBukti struct {
	Approved bool   `json:"approved"`
	Feedback string `json:"feedback"`
	Provider string `json:"provider"`
	// XPPenuh menandakan hadiah misi diberikan penuh (tidak dipotong).
	XPPenuh bool `json:"xp_penuh"`
}

// CompleteQuest — tandai misi selesai (menunggu klaim).
//
// Bila pengguna menyertakan bukti, AI memeriksa kelayakannya lebih dulu.
// Verifikasi ini **tidak pernah menghalangi**: bila bukti dinilai kurang
// meyakinkan, misi tetap selesai dan hanya hadiah XP-nya dikurangi, disertai
// penjelasan dari AI. Bila AI tidak dapat dihubungi, XP diberikan penuh
// (PRD §4.8 dan §5).
func (h *Handler) CompleteQuest(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	questID, err := parseUUID(c.Params("id"))
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "id misi tidak valid")
	}

	quest, err := h.Q.GetQuestByID(c.Context(), dbgen.GetQuestByIDParams{ID: questID, UserID: id})
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "misi tidak ditemukan")
	}
	if quest.Status != "active" {
		return fiber.NewError(fiber.StatusConflict, "misi ini sudah selesai atau sudah diklaim")
	}

	var in completeRequest
	_ = c.BodyParser(&in)
	proof := strings.TrimSpace(in.Proof)
	if len([]rune(proof)) > 1000 {
		return fiber.NewError(fiber.StatusBadRequest, "bukti terlalu panjang (maksimal 1000 huruf)")
	}

	verdict := verdictBukti{Approved: true, XPPenuh: true}
	if proof != "" {
		verdict = h.periksaBukti(c, quest, proof)
		if !verdict.Approved {
			// Kurangi hadiah XP (minimal 1), jangan batalkan misi.
			kurang := quest.XpReward / 2
			if kurang < 1 {
				kurang = 1
			}
			if diubah, err := h.Q.SetQuestXP(c.Context(), dbgen.SetQuestXPParams{
				ID:       questID,
				UserID:   id,
				XpReward: kurang,
			}); err == nil {
				quest = diubah
				verdict.XPPenuh = false
			}
		}
	}

	q, err := h.Q.CompleteQuest(c.Context(), dbgen.CompleteQuestParams{ID: questID, UserID: id})
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "misi tidak ditemukan atau sudah selesai")
	}
	return c.JSON(fiber.Map{"quest": q, "verdict": verdict})
}

// periksaBukti meminta AI menilai bukti penyelesaian misi.
func (h *Handler) periksaBukti(c *fiber.Ctx, quest dbgen.AruthaQuestLog, proof string) verdictBukti {
	out := verdictBukti{Approved: true, Provider: "bawaan", XPPenuh: true}

	resp, _ := h.AI.Generate(c.Context(), ai.Request{
		System: ai.PromptVerify,
		Messages: []ai.Message{{
			Role:    ai.RoleUser,
			Content: ai.VerifyPrompt(quest.Title, quest.Description.String, proof),
		}},
		MaxTokens:   400,
		Temperature: 0.3,
		JSON:        true,
		Fallback:    `{"approved":true,"feedback":"Bukti diterima. Kerja bagus!"}`,
	})

	out.Provider = resp.Provider
	parsed := struct {
		Approved bool   `json:"approved"`
		Feedback string `json:"feedback"`
	}{Approved: true}
	if raw := extractJSON(resp.Text); raw != "" {
		_ = json.Unmarshal([]byte(raw), &parsed)
	}
	out.Approved = parsed.Approved
	out.Feedback = truncateRunes(strings.TrimSpace(parsed.Feedback), 200)

	// AI tidak tersedia → jangan menghalangi pengguna menyelesaikan misi.
	if resp.Fallback {
		out.Approved = true
	}
	return out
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

	// Buff rasi bintang: misi yang sejalan dengan zodiakmu memberi XP tambahan.
	bonusXP, namaBuff := h.buffZodiak(c.Context(), id, q.Dimension.String, q.XpReward)

	// Tambah XP & hitung ulang level.
	user, err := h.Q.AddXP(c.Context(), dbgen.AddXPParams{ID: id, Xp: q.XpReward + bonusXP})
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
		"zodiac_bonus": fiber.Map{
			"xp":   bonusXP,
			"buff": namaBuff,
		},
	})
}

// buffZodiak menghitung XP tambahan dari rasi bintang pengguna.
//
// Buff berlaku hanya bila dimensi misi sama dengan dimensi rasi bintang
// (mis. Leo → KARMA, Cancer → JIWA). Tanpa rasi bintang, tidak ada tambahan.
func (h *Handler) buffZodiak(ctx context.Context, userID pgtype.UUID, dimension string, xpDasar int32) (int32, string) {
	if dimension == "" || xpDasar <= 0 {
		return 0, ""
	}
	profile, err := h.Q.GetCharacterProfile(ctx, userID)
	if err != nil || !profile.Zodiac.Valid {
		return 0, ""
	}
	z, ok := content.ZodiacByID(profile.Zodiac.String)
	if !ok || z.Dimension != dimension || z.XPBoost <= 0 {
		return 0, ""
	}
	bonus := int32(math.Round(float64(xpDasar) * z.XPBoost))
	if bonus < 1 {
		bonus = 1 // buff yang dijanjikan jangan sampai terlihat seperti tidak ada
	}
	return bonus, z.Buff
}
