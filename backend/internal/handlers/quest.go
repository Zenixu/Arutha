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

// Batas panjang catatan bukti misi.
const (
	// minBukti sengaja cukup panjang untuk satu kalimat nyata, tetapi terlalu
	// pendek untuk lolos dengan tulisan seperti "ok" atau "sudah".
	minBukti = 15
	maxBukti = 1000
)

// completeRequest adalah isi POST /quests/:id/complete.
//
// `Proof` (catatan pengerjaan) WAJIB — misi tidak bisa ditandai selesai tanpa
// bukti. `ProofImageURL` opsional dan diisi dari hasil POST /uploads.
type completeRequest struct {
	Proof         string `json:"proof"`
	ProofImageURL string `json:"proof_image_url"`
}

// verdictBukti adalah hasil pemeriksaan bukti oleh The Arbiter.
type verdictBukti struct {
	Approved bool   `json:"approved"`
	Feedback string `json:"feedback"`
	Provider string `json:"provider"`
	// Sumber menandai siapa yang menilai: "ai" atau "bawaan" (AI tidak terjangkau).
	Sumber string `json:"sumber"`
}

// CompleteQuest — tandai misi selesai setelah bukti pengerjaan dikirim.
//
// Catatan bukti bersifat WAJIB, dan The Arbiter membacanya lebih dulu:
//
//   - catatan masuk akal dan berhubungan dengan misi → misi selesai, XP penuh;
//   - catatan ngasal, karangan huruf, atau tidak berhubungan dengan misi →
//     misi TIDAK diselesaikan dan pengguna diminta menulis ulang. Inilah yang
//     membuat misi tidak bisa ditandai selesai tanpa benar-benar dikerjakan;
//   - mesin AI sedang tidak bisa dihubungi → misi tetap selesai dengan XP penuh,
//     karena gangguan layanan kami tidak boleh menghambat pengguna.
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
	gambar := strings.TrimSpace(in.ProofImageURL)

	if len([]rune(proof)) < minBukti {
		return fiber.NewError(fiber.StatusBadRequest,
			"tulis dulu bukti pengerjaanmu (minimal 15 huruf) — misi baru bisa diselesaikan setelah ada bukti")
	}
	if len([]rune(proof)) > maxBukti {
		return fiber.NewError(fiber.StatusBadRequest, "bukti terlalu panjang (maksimal 1000 huruf)")
	}
	// Gambar hanya boleh berasal dari endpoint unggah milik Arutha sendiri.
	if gambar != "" && !strings.HasPrefix(gambar, "/uploads/") {
		return fiber.NewError(fiber.StatusBadRequest, "alamat gambar tidak valid")
	}

	verdict := h.periksaBukti(c, quest, proof, gambar != "")
	if !verdict.Approved {
		// Pesannya diambil dari penilaian The Arbiter supaya pengguna tahu
		// bagian mana yang belum meyakinkan dan misi tetap berjalan.
		pesan := verdict.Feedback
		if pesan == "" {
			pesan = "Catatanmu belum menggambarkan misinya. Ceritakan apa yang benar-benar kamu lakukan."
		}
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"error":   pesan,
			"verdict": verdict,
		})
	}

	q, err := h.Q.CompleteQuest(c.Context(), dbgen.CompleteQuestParams{
		ID:            questID,
		UserID:        id,
		Proof:         pgtype.Text{String: proof, Valid: true},
		ProofImageUrl: pgtype.Text{String: gambar, Valid: gambar != ""},
		ProofVerdict:  pgtype.Text{String: "approved", Valid: true},
		ProofFeedback: pgtype.Text{String: verdict.Feedback, Valid: verdict.Feedback != ""},
	})
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "misi tidak ditemukan atau sudah selesai")
	}
	return c.JSON(fiber.Map{"quest": q, "verdict": verdict})
}

// periksaBukti meminta The Arbiter menilai catatan bukti penyelesaian misi.
//
// Penilaian ini menentukan boleh-tidaknya misi diselesaikan, jadi jawabannya
// sengaja dibuat tegas: hanya catatan yang benar-benar menggambarkan misi yang
// lolos. Bila seluruh penyedia AI gagal dihubungi, bukti dianggap sah supaya
// pengguna tidak tertahan oleh masalah di sisi kami.
func (h *Handler) periksaBukti(c *fiber.Ctx, quest dbgen.AruthaQuestLog, proof string, adaGambar bool) verdictBukti {
	out := verdictBukti{Approved: true, Provider: "bawaan", Sumber: "bawaan"}

	resp, _ := h.AI.Generate(c.Context(), ai.Request{
		System: ai.PromptVerify,
		Messages: []ai.Message{{
			Role:    ai.RoleUser,
			Content: ai.VerifyPrompt(quest.Title, quest.Description.String, proof, adaGambar),
		}},
		MaxTokens:   400,
		Temperature: 0.2,
		JSON:        true,
		Fallback:    `{"approved":true,"feedback":"Bukti diterima. Kerja bagus!"}`,
	})

	out.Provider = resp.Provider
	if resp.Fallback {
		// AI tidak tersedia → jangan menghalangi pengguna menyelesaikan misi.
		out.Sumber = "bawaan"
		out.Approved = true
		out.Feedback = "Bukti tersimpan. Mesin penilai sedang sibuk, jadi buktimu diterima apa adanya."
		return out
	}
	out.Sumber = "ai"

	parsed := struct {
		Approved bool   `json:"approved"`
		Feedback string `json:"feedback"`
	}{Approved: true}
	if raw := extractJSON(resp.Text); raw != "" {
		_ = json.Unmarshal([]byte(raw), &parsed)
	}
	out.Approved = parsed.Approved
	out.Feedback = truncateRunes(strings.TrimSpace(parsed.Feedback), 240)
	if out.Feedback == "" {
		if out.Approved {
			out.Feedback = "Bukti diterima. Kerja bagus!"
		} else {
			out.Feedback = "Catatanmu belum menggambarkan misinya. Ceritakan apa yang benar-benar kamu lakukan."
		}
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
