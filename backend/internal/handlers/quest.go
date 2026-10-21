package handlers

import (
	"context"
	"encoding/json"
	"fmt"
	"log"
	"math"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/ai"
	"github.com/aruthtale/arutha/backend/internal/content"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// penaltiDimensi adalah besar penurunan satu dimensi untuk misi harian yang
// terlewat. Dibuat kecil dan dibatasi satu kali per dimensi per hari supaya
// statistik bergerak dua arah tanpa terasa menghukum (keputusan #50).
const penaltiDimensi = 2

// statusKedaluwarsa adalah status misi harian yang tidak dikerjakan sampai
// harinya lewat.
const statusKedaluwarsa = "expired"

// misiTerlewat menandai misi harian yang masih berjalan padahal harinya sudah
// lewat menurut zona waktu Arutha.
func misiTerlewat(q dbgen.AruthaQuestLog, sekarang time.Time) bool {
	if q.Type != "daily" || q.Status != "active" || q.PenaltyApplied {
		return false
	}
	if !q.CreatedAt.Valid {
		return false
	}
	return content.NomorHari(sekarang) > content.NomorHari(q.CreatedAt.Time)
}

// penaltiMingguan dan penaltiBulanan adalah besar penurunan dimensi untuk misi
// berkala yang lewat tenggat. Lebih besar dari misi harian (2) karena misi ini
// disetujui dengan peringatan yang menyebut poinnya, jadi hukumannya harus
// sepadan dengan yang dijanjikan.
const (
	penaltiMingguan = 5
	penaltiBulanan  = 10
)

// sanksiUntuk — besar penurunan dimensi per jenis misi. Dipakai saat menyapu
// misi kedaluwarsa dan saat menulis kalimat konsekuensi misi baru, supaya
// janji di kartu dan potongan yang benar-benar terjadi selalu sama.
func sanksiUntuk(jenis string) int {
	switch jenis {
	case "weekly":
		return penaltiMingguan
	case "monthly":
		return penaltiBulanan
	default:
		return penaltiDimensi
	}
}

// tenggatMisiBerkala — batas waktu misi mingguan/bulanan. durasi_hari dipilih
// pengguna saat membuat misi bulanan; kalau kosong (misi lama atau mingguan),
// dipakai bawaan 7 dan 30 hari.
func tenggatMisiBerkala(q dbgen.AruthaQuestLog) (time.Time, bool) {
	if q.Type != "weekly" && q.Type != "monthly" {
		return time.Time{}, false
	}
	if !q.CreatedAt.Valid {
		return time.Time{}, false
	}
	hari := 30
	if q.Type == "weekly" {
		hari = 7
	}
	if q.DurasiHari.Valid {
		hari = int(q.DurasiHari.Int32)
	}
	return q.CreatedAt.Time.AddDate(0, 0, hari), true
}

// misiBerkalaTerlewat menandai misi mingguan/bulanan yang masih berjalan
// padahal tenggatnya sudah lewat.
func misiBerkalaTerlewat(q dbgen.AruthaQuestLog, sekarang time.Time) bool {
	if q.Status != "active" || q.PenaltyApplied {
		return false
	}
	tenggat, ok := tenggatMisiBerkala(q)
	return ok && sekarang.After(tenggat)
}

func adaMisiBerkalaTerlewat(quests []dbgen.AruthaQuestLog, sekarang time.Time) bool {
	for _, q := range quests {
		if misiBerkalaTerlewat(q, sekarang) {
			return true
		}
	}
	return false
}

// jumlahMisiHarianHariIni menghitung misi harian yang dibuat HARI INI menurut
// zona waktu Arutha.
//
// Dipakai untuk memutuskan apakah misi harian hari ini perlu disusun. Dihitung
// dari daftar yang sudah diambil, jadi jalur biasa tidak menambah perjalanan ke
// database. Misi tambahan dari penalti ikut terhitung — tidak masalah, karena
// yang diperiksa cuma "sudah cukup banyak belum", bukan asal-usulnya.
func jumlahMisiHarianHariIni(quests []dbgen.AruthaQuestLog, sekarang time.Time) int {
	jumlah := 0
	for _, q := range quests {
		if q.Type != "daily" || !q.CreatedAt.Valid {
			continue
		}
		if content.NomorHari(q.CreatedAt.Time) == content.NomorHari(sekarang) {
			jumlah++
		}
	}
	return jumlah
}

// adaMisiTerlewat memeriksa seluruh daftar lebih dulu, supaya sapuan hanya
// dijalankan saat benar-benar dibutuhkan.
func adaMisiTerlewat(quests []dbgen.AruthaQuestLog, sekarang time.Time) bool {
	for _, q := range quests {
		if misiTerlewat(q, sekarang) {
			return true
		}
	}
	return false
}

// buatMisiHarian menyusun misi harian untuk satu hari lalu menyimpannya.
//
// Isinya ditentukan lima nilai dimensi pengguna: yang paling rendah mendapat
// paling banyak misi (lihat content.MisiHarianHariIni). Benihnya gabungan
// nomor hari dan id pengguna, jadi daftarnya tetap sama sepanjang hari walau
// halaman dibuka berkali-kali, tetap berbeda antar pengguna, dan berganti
// besok. Seluruh daftar ditulis dalam SATU perjalanan ke database.
func (h *Handler) buatMisiHarian(ctx context.Context, id pgtype.UUID, sekarang time.Time) error {
	profil, err := h.Q.GetCharacterProfile(ctx, id)
	if err != nil {
		return fmt.Errorf("baca profil karakter: %w", err)
	}

	nilai := map[string]int{
		"jiwa":  int(profil.Jiwa),
		"raga":  int(profil.Raga),
		"harta": int(profil.Harta),
		"ilmu":  int(profil.Ilmu),
		"karma": int(profil.Karma),
	}

	benih := uint64(content.NomorHari(sekarang))
	for _, b := range id.Bytes {
		benih = benih*31 + uint64(b)
	}

	misi := content.MisiHarianHariIni(nilai, benih)
	if len(misi) == 0 {
		return nil
	}

	payload, err := json.Marshal(misi)
	if err != nil {
		return fmt.Errorf("susun misi harian: %w", err)
	}
	// Kolom `sumber` terisi 'starter' karena itulah bawaannya: batas kolomnya
	// (`CHECK sumber IN ('starter','ai','penalti')`) belum punya nilai khusus
	// untuk misi harian yang disusun server. Secara perilaku tidak ada bedanya —
	// misi ini diperlakukan sebagai misi harian biasa: kena penalti kalau
	// terlewat, dan tidak pernah berantai seperti misi tambahan. Kalau nanti
	// labelnya ingin dibedakan, tambahkan nilai 'harian' lewat migrasi.
	return h.Q.CreateQuestsBulk(ctx, dbgen.CreateQuestsBulkParams{UserID: id, Misi: payload})
}

// questDTO adalah satu misi untuk daftar di layar, lengkap dengan ringkasan
// laporan hariannya (misi mingguan/bulanan dikerjakan bertahap).
type questDTO struct {
	dbgen.AruthaQuestLog
	JumlahLaporan   int    `json:"jumlah_laporan"`
	LaporHariIni    bool   `json:"lapor_hari_ini"`
	LaporanTerakhir string `json:"laporan_terakhir,omitempty"`
}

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

	// Misi harian yang terlewat ditandai kedaluwarsa, dimensinya diturunkan, dan
	// pengguna mendapat satu misi tambahan ringan (keputusan #50 dan #71).
	// Pemeriksaannya memakai data yang SUDAH diambil, jadi jalur biasa tidak
	// menambah perjalanan ke database sama sekali — sapuan hanya dijalankan
	// ketika memang ada misi harian yang terlewat.
	sekarang := content.TanggalHariIni()
	if adaMisiTerlewat(quests, sekarang) {
		hasil, err := h.Q.SapuMisiKedaluwarsa(c.Context(), dbgen.SapuMisiKedaluwarsaParams{
			UserID:   id,
			Penalti:  penaltiDimensi,
			Kandidat: []byte(content.KandidatMisiTambahan()),
			Hari:     content.Hari(sekarang),
		})
		if err != nil {
			log.Printf("sapu misi kedaluwarsa gagal: %v", err)
		} else {
			for i := range quests {
				if misiTerlewat(quests[i], sekarang) {
					quests[i].Status = statusKedaluwarsa
				}
			}
			// Misi tambahan baru saja dibuat dan belum ikut pada daftar yang
			// diambil tadi. Daftar diambil ulang SEKALI supaya misi itu
			// langsung terlihat pengguna, bukan baru muncul saat halaman
			// dibuka lagi. Ini hanya terjadi pada hari setelah misi terlewat.
			if hasil.MisiTambahan > 0 {
				log.Printf("misi tambahan diberikan kepada %s karena misi harian terlewat", id)
				if qt == "" {
					if lagi, e := h.Q.ListQuestsByUser(c.Context(), id); e == nil {
						quests = lagi
					}
				} else if lagi, e := h.Q.ListQuestsByUserAndType(c.Context(), dbgen.ListQuestsByUserAndTypeParams{UserID: id, Type: qt}); e == nil {
					quests = lagi
				}
			}
		}
	}

	// Misi mingguan/bulanan yang lewat tenggat ditandai gagal dan dimensinya
	// turun — sanksi yang dijanjikan di panel pembuat misi. Sama seperti sapuan
	// harian, pemeriksaannya memakai data yang sudah diambil, jadi jalur biasa
	// tidak menambah perjalanan ke database.
	if adaMisiBerkalaTerlewat(quests, sekarang) {
		hasil, err := h.Q.SapuMisiBerkala(c.Context(), dbgen.SapuMisiBerkalaParams{
			UserID:          id,
			PenaltiMingguan: penaltiMingguan,
			PenaltiBulanan:  penaltiBulanan,
		})
		if err != nil {
			log.Printf("sapu misi berkala gagal: %v", err)
		} else {
			log.Printf("%d misi berkala lewat tenggat, %d dimensi turun untuk %s",
				hasil.MisiKedaluwarsa, hasil.DimensiTerdampak, id)
			for i := range quests {
				if misiBerkalaTerlewat(quests[i], sekarang) {
					quests[i].Status = statusKedaluwarsa
				}
			}
		}
	}

	// Misi harian hari ini disusun server — lebih banyak untuk dimensi yang
	// paling rendah — lalu disimpan sekali untuk hari itu. Sebelumnya misi
	// harian hanya dibuat saat mendaftar, sehingga setelah harinya lewat
	// pengguna tidak punya satu pun misi harian yang bisa dikerjakan dan
	// semuanya cuma jadi riwayat.
	//
	// Pemeriksaannya memakai data yang SUDAH diambil, jadi jalur biasa tidak
	// menambah perjalanan ke database. Ambangnya `JumlahMisiHarian`: misi AI
	// (paling banyak tiga sehari) tidak cukup untuk melewatinya, jadi menekan
	// tombol AI lebih dulu tidak menghalangi misi harian hari itu ikut dibuat.
	if jumlahMisiHarianHariIni(quests, sekarang) < content.JumlahMisiHarian {
		if err := h.buatMisiHarian(c.Context(), id, sekarang); err != nil {
			log.Printf("gagal menyusun misi harian: %v", err)
		} else {
			// Daftar diambil ulang SEKALI supaya misi barunya langsung terlihat,
			// bukan baru muncul saat halaman dibuka lagi.
			log.Printf("misi harian hari ini disusun untuk %s", id)
			if qt == "" {
				if lagi, e := h.Q.ListQuestsByUser(c.Context(), id); e == nil {
					quests = lagi
				}
			} else if lagi, e := h.Q.ListQuestsByUserAndType(c.Context(), dbgen.ListQuestsByUserAndTypeParams{UserID: id, Type: qt}); e == nil {
				quests = lagi
			}
		}
	}

	// Ringkasan seluruh laporan pengguna diambil sekali, lalu ditempelkan ke
	// masing-masing misi — jadi daftar misi tetap hanya butuh satu perjalanan
	// tambahan ke database, bukan satu per misi.
	ringkas, err := h.Q.RingkasanLaporanPengguna(c.Context(), id)
	if err != nil {
		ringkas = nil
	}
	jumlahLaporan := make(map[string]int32, len(ringkas))
	terakhirLaporan := make(map[string]string, len(ringkas))
	for _, r := range ringkas {
		kunci := r.QuestID.String()
		jumlahLaporan[kunci] = r.Jumlah
		terakhirLaporan[kunci] = r.Terakhir
	}
	hariIni := content.TanggalHariIni().Format("2006-01-02")

	hasil := make([]questDTO, 0, len(quests))
	for _, q := range quests {
		kunci := q.ID.String()
		hasil = append(hasil, questDTO{
			AruthaQuestLog:  q,
			JumlahLaporan:   int(jumlahLaporan[kunci]),
			LaporHariIni:    terakhirLaporan[kunci] == hariIni,
			LaporanTerakhir: terakhirLaporan[kunci],
		})
	}
	return c.JSON(fiber.Map{"quests": hasil})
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
//   - ada foto yang tidak bisa diperiksa model penglihat → misi TIDAK
//     diselesaikan, karena foto yang tak terbaca tidak boleh lolos begitu saja
//     (foto memang opsional, jadi pengguna bisa mengirim ulang tanpa foto);
//   - misi mingguan/bulanan wajib punya laporan harian yang cukup lebih dulu;
//   - mesin AI sedang tidak bisa dihubungi pada jalur tanpa foto → misi tetap
//     selesai dengan XP penuh, karena gangguan layanan kami tidak boleh
//     menghambat pengguna.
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

	// Misi mingguan/bulanan dikerjakan bertahap: laporan harian harus cukup
	// dulu, jadi misi jangka panjang tidak bisa dituntaskan sekali duduk.
	if quest.MinLaporan > 0 {
		jumlah, err := h.Q.HitungLaporan(c.Context(), dbgen.HitungLaporanParams{
			QuestID: questID,
			UserID:  id,
		})
		if err == nil && jumlah < quest.MinLaporan {
			return fiber.NewError(fiber.StatusUnprocessableEntity, fmt.Sprintf(
				"Misi %s dikerjakan bertahap: kirim laporan harian dulu (%d dari %d hari). Setelah laporannya cukup, misi ini baru bisa diselesaikan.",
				labelJenis(quest.Type), jumlah, quest.MinLaporan))
		}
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

	// Penjaga pasti sebelum AI: catatan tempelan, tulisan asal-asalan, dan
	// bukti yang pernah dipakai di misi lain ditolak tanpa menunggu penilaian
	// model — aturannya pasti, jadi tidak bisa dibohongi.
	if ok, pesan := periksaBuktiWajar(proof, quest.Title, quest.Description.String); !ok {
		return tolakBukti(c, pesan)
	}
	if serupa, err := h.Q.CekBuktiSerupa(c.Context(), dbgen.CekBuktiSerupaParams{
		UserID: id,
		ID:     questID,
		Proof:  proof,
	}); err == nil && serupa {
		return tolakBukti(c, "Catatan ini sudah pernah kamu pakai untuk misi lain. Ceritakan pengerjaan misi ini dengan kalimatmu sendiri.")
	}

	verdict := h.periksaBukti(c, quest, proof, gambar)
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

// tolakBukti mengembalikan penolakan bukti yang seragam, lengkap dengan
// penilaiannya, supaya pesan di layar dan data di server selalu sama.
func tolakBukti(c *fiber.Ctx, pesan string) error {
	return c.Status(fiber.StatusUnprocessableEntity).JSON(fiber.Map{
		"error": pesan,
		"verdict": verdictBukti{
			Approved: false,
			Feedback: pesan,
			Provider: "aturan",
			Sumber:   "aturan",
		},
	})
}

// periksaBukti meminta The Arbiter menilai bukti penyelesaian misi.
//
// Penilaian berlapis:
//
//  1. Penjaga pasti (periksaBuktiWajar) sudah menolak catatan tempelan dan
//     tulisan asal-asalan sebelum sampai ke sini — tanpa AI sama sekali.
//  2. The Arbiter membaca catatannya. Bila pengguna melampirkan foto, fotonya
//     IKUT DIKIRIM ke penyedia yang bisa melihat gambar, sehingga model dapat
//     menolak foto yang tidak ada hubungannya dengan misi.
//  3. Bila seluruh penyedia AI gagal dihubungi, bukti dianggap sah supaya
//     pengguna tidak tertahan oleh masalah di sisi kami.
func (h *Handler) periksaBukti(c *fiber.Ctx, quest dbgen.AruthaQuestLog, proof, gambar string) verdictBukti {
	out := verdictBukti{Approved: true, Provider: "bawaan", Sumber: "bawaan"}

	req := ai.Request{
		System: ai.PromptVerify,
		Messages: []ai.Message{{
			Role:    ai.RoleUser,
			Content: ai.VerifyPrompt(quest.Type, quest.Title, quest.Description.String, proof, gambar != ""),
		}},
		MaxTokens:   400,
		Temperature: 0.2,
		JSON:        true,
		Fallback:    `{"approved":true,"image_match":true,"feedback":"Bukti diterima. Kerja bagus!"}`,
	}

	// Foto bukti dibaca dari folder unggahan lalu ikut dikirim ke model penglihat.
	if gambar != "" {
		if part, err := bacaGambarBukti(h.Cfg.UploadDir, gambar); err == nil {
			req.Images = []ai.ImagePart{part}
		} else {
			log.Printf("bukti: foto %s tidak bisa dibaca (%v) — dinilai dari catatan saja", gambar, err)
		}
	}

	resp, _ := h.AI.GenerateVision(c.Context(), req)
	if resp.Fallback && len(req.Images) > 0 {
		// Foto tidak bisa diperiksa mata model. Bukti berfoto TIDAK boleh lolos
		// tanpa diperiksa — di situlah celah "kirim foto yang tidak ada
		// hubungannya dengan misi" pernah terjadi. Foto memang opsional, jadi
		// pengguna diminta mengirim ulang tanpa foto atau mencoba lagi nanti.
		out.Sumber = "aturan"
		out.Provider = "aturan"
		out.Approved = false
		out.Feedback = "Fotonya belum bisa aku periksa sekarang, jadi bukti ini belum bisa aku terima. Coba kirim ulang tanpa foto, atau balik lagi beberapa saat lagi."
		return out
	}

	out.Provider = resp.Provider
	if resp.Fallback {
		// AI tidak tersedia → jangan menghalangi pengguna menyelesaikan misi.
		out.Sumber = "bawaan"
		out.Approved = true
		out.Feedback = "Bukti tersimpan. Penilai otomatisnya lagi nggak bisa dipanggil, jadi buktimu aku terima dulu."
		return out
	}
	out.Sumber = "ai"

	parsed := struct {
		Approved   bool   `json:"approved"`
		ImageMatch bool   `json:"image_match"`
		Feedback   string `json:"feedback"`
	}{Approved: true, ImageMatch: true}
	if raw := extractJSON(resp.Text); raw != "" {
		_ = json.Unmarshal([]byte(raw), &parsed)
	}

	// Foto yang jelas tidak berhubungan dengan misi membuat bukti ditolak,
	// walau catatannya terdengar meyakinkan.
	if len(req.Images) > 0 && !parsed.ImageMatch {
		out.Approved = false
		out.Feedback = "Fotonya kayaknya belum nyambung sama misi ini. Kirim foto yang benar-benar nunjukin kamu lagi ngerjain misinya."
		return out
	}

	out.Approved = parsed.Approved
	out.Feedback = truncateRunes(strings.TrimSpace(parsed.Feedback), 240)
	if out.Feedback == "" {
		if out.Approved {
			out.Feedback = "Bukti diterima. Lanjut, ya."
		} else {
			out.Feedback = "Catatanmu belum menggambarkan misinya. Ceritakan apa yang benar-benar kamu lakukan."
		}
	}
	return out
}

// ClaimQuest — klaim hadiah XP misi yang sudah selesai.
//
// Hanya dua perjalanan ke database: satu untuk menandai misi diklaim sekaligus
// membaca XP, level, rasi bintang, dan lima dimensi; satu lagi untuk menerapkan
// XP, level baru, kenaikan dimensi, dan riwayat statistiknya sekaligus.
func (h *Handler) ClaimQuest(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	questID, err := parseUUID(c.Params("id"))
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "id misi tidak valid")
	}

	k, err := h.Q.KlaimMisiLengkap(c.Context(), dbgen.KlaimMisiLengkapParams{
		ID:     questID,
		UserID: id,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "misi belum selesai atau sudah diklaim")
	}

	// Buff rasi bintang: misi yang sejalan dengan zodiakmu memberi XP tambahan.
	bonusXP, namaBuff := buffZodiak(k.Zodiac, k.Dimension.String, k.XpReward)

	// Rumus level tetap satu sumber di Go, jadi level barunya dihitung di sini
	// dari XP yang terbaca, lalu dikirim sebagai nilai akhir ke database.
	xpBaru := k.UserXp.Int32 + k.XpReward + bonusXP

	hadiah, err := h.Q.TerapkanHadiahMisi(c.Context(), dbgen.TerapkanHadiahMisiParams{
		ID:      id,
		Xp:      k.XpReward + bonusXP,
		Level:   levelForXP(xpBaru),
		Dimensi: k.Dimension.String,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menambah hadiah misi")
	}

	return c.JSON(fiber.Map{
		"quest": fiber.Map{
			"id":              uuidString(k.ID),
			"user_id":         uuidString(k.UserID),
			"title":           k.Title,
			"description":     k.Description.String,
			"type":            k.Type,
			"dimension":       k.Dimension.String,
			"xp_reward":       k.XpReward,
			"status":          k.Status,
			"completed_at":    k.CompletedAt,
			"created_at":      k.CreatedAt,
			"proof":           k.Proof.String,
			"proof_image_url": k.ProofImageUrl.String,
			"proof_verdict":   k.ProofVerdict.String,
			"proof_feedback":  k.ProofFeedback.String,
		},
		"user": fiber.Map{"xp": hadiah.Xp, "level": hadiah.Level},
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
func buffZodiak(zodiac pgtype.Text, dimension string, xpDasar int32) (int32, string) {
	if dimension == "" || xpDasar <= 0 || !zodiac.Valid {
		return 0, ""
	}
	z, ok := content.ZodiacByID(zodiac.String)
	if !ok || z.Dimension != dimension || z.XPBoost <= 0 {
		return 0, ""
	}
	bonus := int32(math.Round(float64(xpDasar) * z.XPBoost))
	if bonus < 1 {
		bonus = 1 // buff yang dijanjikan jangan sampai terlihat seperti tidak ada
	}
	return bonus, z.Buff
}
