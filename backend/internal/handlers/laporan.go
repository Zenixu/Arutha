package handlers

import (
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/content"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// laporanRequest adalah isi POST /quests/:id/report.
//
// `Proof` (cerita pengerjaan hari ini) WAJIB, sama seperti bukti misi biasa.
// `ProofImageURL` opsional dan diisi dari hasil POST /uploads.
type laporanRequest struct {
	Proof         string `json:"proof"`
	ProofImageURL string `json:"proof_image_url"`
}

// labelJenis mengubah jenis misi menjadi kata yang enak dibaca pengguna.
func labelJenis(jenis string) string {
	switch jenis {
	case "weekly":
		return "mingguan"
	case "monthly":
		return "bulanan"
	case "special":
		return "spesial"
	default:
		return "harian"
	}
}

// LaporQuest — kirim laporan harian untuk misi mingguan atau bulanan.
//
// Misi jangka panjang tidak boleh dituntaskan sekali duduk. Pengguna melapor
// setiap hari (satu laporan per hari, dijaga batasan unik di database), dan
// misi baru bisa diselesaikan setelah jumlah laporannya cukup. Setiap laporan
// diperiksa dengan aturan yang sama seperti bukti misi biasa — termasuk
// pemeriksaan foto oleh model yang benar-benar bisa melihat gambar.
func (h *Handler) LaporQuest(c *fiber.Ctx) error {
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
	if quest.MinLaporan <= 0 {
		return fiber.NewError(fiber.StatusBadRequest,
			"Misi harian dikerjakan langsung, tanpa laporan harian.")
	}

	var in laporanRequest
	_ = c.BodyParser(&in)
	proof := strings.TrimSpace(in.Proof)
	gambar := strings.TrimSpace(in.ProofImageURL)

	if len([]rune(proof)) < minBukti {
		return fiber.NewError(fiber.StatusBadRequest,
			"tulis dulu cerita pengerjaan hari ini (minimal 15 huruf)")
	}
	if len([]rune(proof)) > maxBukti {
		return fiber.NewError(fiber.StatusBadRequest, "laporan terlalu panjang (maksimal 1000 huruf)")
	}
	if gambar != "" && !strings.HasPrefix(gambar, "/uploads/") {
		return fiber.NewError(fiber.StatusBadRequest, "alamat gambar tidak valid")
	}

	hariIni := content.TanggalHariIni()
	tanggal := pgtype.Date{Time: hariIni, Valid: true}

	sudah, err := h.Q.LaporanHariIni(c.Context(), dbgen.LaporanHariIniParams{
		QuestID: questID,
		UserID:  id,
		Tanggal: tanggal,
	})
	if err == nil && sudah {
		return fiber.NewError(fiber.StatusConflict,
			"Kamu sudah mengirim laporan hari ini. Lanjutkan lagi besok — misi ini memang dikerjakan bertahap.")
	}

	// Penjaga pasti sebelum AI: catatan tempelan dan tulisan asal-asalan
	// ditolak tanpa menunggu penilaian model.
	if ok, pesan := periksaBuktiWajar(proof, quest.Title, quest.Description.String); !ok {
		return tolakBukti(c, pesan)
	}
	if serupa, err := h.Q.CekLaporanSerupa(c.Context(), dbgen.CekLaporanSerupaParams{
		UserID: id,
		Proof:  proof,
	}); err == nil && serupa {
		return tolakBukti(c, "Catatan ini sudah pernah kamu pakai di laporan lain. Ceritakan pengerjaan hari ini dengan kalimatmu sendiri.")
	}

	verdict := h.periksaBukti(c, quest, proof, gambar)
	if !verdict.Approved {
		pesan := verdict.Feedback
		if pesan == "" {
			pesan = "Laporanmu belum menggambarkan pengerjaan hari ini. Ceritakan apa yang benar-benar kamu lakukan."
		}
		return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
			"error":   pesan,
			"verdict": verdict,
		})
	}

	laporan, err := h.Q.SimpanLaporan(c.Context(), dbgen.SimpanLaporanParams{
		QuestID:       questID,
		UserID:        id,
		Tanggal:       tanggal,
		Proof:         proof,
		ProofImageUrl: pgtype.Text{String: gambar, Valid: gambar != ""},
		ProofVerdict:  pgtype.Text{String: "approved", Valid: true},
		ProofFeedback: pgtype.Text{String: verdict.Feedback, Valid: verdict.Feedback != ""},
	})
	if err != nil {
		// Batasan unik (quest_id, tanggal) bisa terlanggar bila dua permintaan
		// datang hampir bersamaan — perlakukan sama seperti laporan ganda.
		return fiber.NewError(fiber.StatusConflict,
			"Kamu sudah mengirim laporan hari ini. Lanjutkan lagi besok.")
	}

	jumlah, _ := h.Q.HitungLaporan(c.Context(), dbgen.HitungLaporanParams{
		QuestID: questID,
		UserID:  id,
	})

	return c.JSON(fiber.Map{
		"laporan": laporan,
		"jumlah":  jumlah,
		"minimal": quest.MinLaporan,
		"verdict": verdict,
	})
}

// LaporanQuest — daftar laporan harian satu misi (terbaru di atas).
func (h *Handler) LaporanQuest(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	questID, err := parseUUID(c.Params("id"))
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "id misi tidak valid")
	}

	// Pastikan misinya memang milik pengguna ini.
	if _, err := h.Q.GetQuestByID(c.Context(), dbgen.GetQuestByIDParams{ID: questID, UserID: id}); err != nil {
		return fiber.NewError(fiber.StatusNotFound, "misi tidak ditemukan")
	}

	laporan, err := h.Q.DaftarLaporanQuest(c.Context(), dbgen.DaftarLaporanQuestParams{
		QuestID: questID,
		UserID:  id,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengambil laporan")
	}
	jumlah, _ := h.Q.HitungLaporan(c.Context(), dbgen.HitungLaporanParams{
		QuestID: questID,
		UserID:  id,
	})
	return c.JSON(fiber.Map{"laporan": laporan, "jumlah": jumlah})
}
