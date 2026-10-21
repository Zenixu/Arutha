package handlers

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log"
	"sort"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/ai"
	"github.com/aruthtale/arutha/backend/internal/content"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
	"github.com/aruthtale/arutha/backend/internal/models"
)

// ── 10 pertanyaan onboarding ────────────────────────────────────────────────
//
// Semua pertanyaan memakai pola yang sama supaya seragam dan cepat dijawab:
// TIGA pilihan siap pakai (1, 2, 3) plus SATU pilihan menulis jawaban sendiri.
// Delapan pertanyaan pertama memetakan kecenderungan pribadi (empat pasangan
// sifat), lalu satu pertanyaan tentang dimensi hidup, dan satu pertanyaan
// tentang tujuan 90 hari ke depan.

type pilihanJawaban struct {
	Value string `json:"value"`
	Label string `json:"label"`
}

type pertanyaan struct {
	ID        string           `json:"id"`
	Text      string           `json:"text"`
	Hint      string           `json:"hint,omitempty"`
	Dimension string           `json:"dimension,omitempty"`
	Bebas     bool             `json:"bebas"`
	Optional  bool             `json:"optional,omitempty"`
	Options   []pilihanJawaban `json:"options"`
}

// pertanyaanOnboarding adalah daftar baku 10 pertanyaan.
//
// Pada pertanyaan sifat (q1–q8), dua pilihan condong ke satu kutub dan satu
// pilihan ke kutub pasangannya; pasangan pertanyaan ganjil–genap dibalik supaya
// kedua kutub mendapat jumlah pilihan yang seimbang.
var pertanyaanOnboarding = []pertanyaan{
	{
		ID:    "q1",
		Text:  "Akhir pekan yang benar-benar mengisi ulang energimu adalah…",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "e", Label: "Berkumpul dan mengobrol dengan banyak orang"},
			{Value: "e", Label: "Ikut acara atau kegiatan bersama teman"},
			{Value: "i", Label: "Menikmati waktu tenang untuk diri sendiri"},
		},
	},
	{
		ID:    "q2",
		Text:  "Saat ada masalah besar, hal pertama yang kamu lakukan…",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "e", Label: "Menceritakannya kepada orang yang kamu percaya"},
			{Value: "i", Label: "Merenung dulu dan menyusun jalan keluarnya sendiri"},
			{Value: "i", Label: "Menuliskannya untuk merapikan pikiran sendiri"},
		},
	},
	{
		ID:    "q3",
		Text:  "Kamu lebih mudah percaya pada…",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "s", Label: "Fakta, angka, dan pengalaman nyata"},
			{Value: "s", Label: "Bukti yang bisa kamu lihat dan uji sendiri"},
			{Value: "n", Label: "Intuisi dan kemungkinan yang belum terjadi"},
		},
	},
	{
		ID:    "q4",
		Text:  "Cara belajarmu paling cepat lewat…",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "s", Label: "Langkah praktis yang jelas dan berurutan"},
			{Value: "n", Label: "Gambaran besar dulu, detailnya menyusul"},
			{Value: "n", Label: "Membandingkan banyak contoh lalu menyimpulkan polanya"},
		},
	},
	{
		ID:    "q5",
		Text:  "Temanmu curhat soal masalahnya. Reaksimu…",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "t", Label: "Membantu mencari jalan keluar yang paling masuk akal"},
			{Value: "t", Label: "Membedah masalahnya sampai akar penyebabnya jelas"},
			{Value: "f", Label: "Menemani perasaannya dulu, solusi belakangan"},
		},
	},
	{
		ID:    "q6",
		Text:  "Keputusan penting bagimu lebih sering ditentukan oleh…",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "t", Label: "Logika dan bukti yang bisa diukur"},
			{Value: "f", Label: "Nilai pribadi dan dampaknya bagi orang lain"},
			{Value: "f", Label: "Perasaan hati setelah membayangkan akibatnya bagi semua orang"},
		},
	},
	{
		ID:    "q7",
		Text:  "Rencana harianmu biasanya…",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "j", Label: "Sudah tersusun rapi sebelum hari dimulai"},
			{Value: "j", Label: "Ada daftar prioritas yang kamu pegang sepanjang hari"},
			{Value: "p", Label: "Mengalir mengikuti situasi yang ada"},
		},
	},
	{
		ID:    "q8",
		Text:  "Menjelang tenggat waktu, kamu…",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "j", Label: "Sudah selesai jauh sebelum waktunya"},
			{Value: "p", Label: "Justru paling fokus saat waktu hampir habis"},
			{Value: "p", Label: "Mengerjakan bagian yang paling menarik dulu, sisanya menyesuaikan"},
		},
	},
	{
		ID:        "q9",
		Text:      "Bagian hidup mana yang paling ingin kamu rapikan tahun ini?",
		Hint:      "Pilih satu yang paling terasa mendesak, atau tulis sendiri.",
		Dimension: "pilih-dimensi",
		Bebas:     true,
		Options: []pilihanJawaban{
			{Value: "jiwa", Label: "Ketenangan batin & kejernihan pikiran"},
			{Value: "raga", Label: "Kesehatan & kebugaran tubuh"},
			{Value: "harta", Label: "Keuangan & kemandirian"},
		},
	},
	{
		ID:        "q10",
		Text:      "Dalam 90 hari ke depan, satu hal apa yang paling ingin kamu capai?",
		Hint:      "Pilih salah satu, atau tulis dengan kata-katamu sendiri.",
		Dimension: "tujuan",
		Bebas:     true,
		Optional:  true,
		Options: []pilihanJawaban{
			{Value: "ilmu", Label: "Menguasai keterampilan baru yang berguna"},
			{Value: "harta", Label: "Keuangan lebih tertata dan aman"},
			{Value: "karma", Label: "Hubungan dengan orang sekitar lebih hangat"},
		},
	},
}

// OnboardingQuestions — kirim 10 pertanyaan onboarding, disesuaikan dengan
// rasi bintang pengguna.
func (h *Handler) OnboardingQuestions(c *fiber.Ctx) error {
	if _, err := currentUserID(c); err != nil {
		return err
	}
	var req models.OnboardingQuestionsRequest
	_ = c.BodyParser(&req)

	tgl, err := parseTanggalLahir(req.BirthDate)
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, err.Error())
	}
	zodiac, _ := content.ZodiacForDate(tgl)

	// Penyesuaian nyata dari rasi bintang: pilihan yang paling sejalan dengan
	// zodiakmu diletakkan lebih dulu supaya lebih cepat dikenali.
	daftar := susunPertanyaan(zodiac)

	return c.JSON(fiber.Map{
		"zodiac":    zodiac,
		"questions": daftar,
	})
}

// susunPertanyaan menyalin daftar baku lalu mengurutkan ulang pilihan q9/q10
// agar dimensi rasi bintang muncul lebih dulu.
func susunPertanyaan(zodiac content.Zodiac) []pertanyaan {
	out := make([]pertanyaan, len(pertanyaanOnboarding))
	copy(out, pertanyaanOnboarding)
	for i := range out {
		if out[i].Dimension != "pilih-dimensi" && out[i].Dimension != "tujuan" {
			continue
		}
		opts := make([]pilihanJawaban, len(out[i].Options))
		copy(opts, out[i].Options)
		sort.SliceStable(opts, func(a, b int) bool {
			return opts[a].Value == zodiac.Dimension && opts[b].Value != zodiac.Dimension
		})
		out[i].Options = opts
	}
	return out
}

// ── 5 pertanyaan lanjutan (dibuat AI, ada cadangan tetap) ───────────────────
//
// Sepuluh pertanyaan baku memetakan kecenderungan; lima pertanyaan lanjutan
// menggali lebih dalam dari apa yang benar-benar dijawab pengguna. Isinya
// dibuat AI saat itu juga, jadi tidak ada dua pengguna yang menerima daftar
// yang sama.
//
// Bila AI tidak tersedia — atau jawabannya tidak bisa dipercaya — daftar di
// bawah ini yang dipakai: satu pertanyaan untuk tiap dimensi, supaya
// perkenalan tetap lengkap dan tidak pernah gagal di tengah jalan.

var pertanyaanLanjutanBawaan = []pertanyaan{
	{
		ID:    "f1",
		Text:  "Kalau pikiranmu sedang penuh, apa yang paling membantu menenangkannya?",
		Hint:  "Pilih yang paling sering benar-benar kamu lakukan.",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "Menepi sebentar dan mengatur napas", Label: "Menepi sebentar dan mengatur napas"},
			{Value: "Menuliskannya sampai rapi", Label: "Menuliskannya sampai rapi"},
			{Value: "Bercerita ke orang yang dipercaya", Label: "Bercerita ke orang yang dipercaya"},
		},
	},
	{
		ID:    "f2",
		Text:  "Soal menjaga tubuh, mana yang paling ingin kamu perbaiki dulu?",
		Hint:  "Bukan yang paling berat — yang paling mungkin kamu mulai.",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "Jam tidur yang lebih teratur", Label: "Jam tidur yang lebih teratur"},
			{Value: "Bergerak rutin, walau sebentar", Label: "Bergerak rutin, walau sebentar"},
			{Value: "Makan yang lebih dijaga", Label: "Makan yang lebih dijaga"},
		},
	},
	{
		ID:    "f3",
		Text:  "Kalau soal uang, hal mana yang paling membuatmu gelisah?",
		Hint:  "Jawab yang paling dekat dengan keadaanmu sekarang.",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "Belum punya tabungan cadangan", Label: "Belum punya tabungan cadangan"},
			{Value: "Pengeluaran lebih besar dari pemasukan", Label: "Pengeluaran lebih besar dari pemasukan"},
			{Value: "Belum tahu ke mana uangnya pergi", Label: "Belum tahu ke mana uangnya pergi"},
		},
	},
	{
		ID:    "f4",
		Text:  "Satu hal baru apa yang paling ingin kamu kuasai tahun ini?",
		Hint:  "Yang kalau bisa, kamu akan bangga pada dirimu sendiri.",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "Keterampilan yang berguna untuk kerja", Label: "Keterampilan yang berguna untuk kerja"},
			{Value: "Bahasa asing", Label: "Bahasa asing"},
			{Value: "Keterampilan tangan atau seni", Label: "Keterampilan tangan atau seni"},
		},
	},
	{
		ID:    "f5",
		Text:  "Kepada siapa kamu paling ingin lebih hadir belakangan ini?",
		Hint:  "Tidak harus yang paling sering — yang paling terasa kurang.",
		Bebas: true,
		Options: []pilihanJawaban{
			{Value: "Keluarga di rumah", Label: "Keluarga di rumah"},
			{Value: "Sahabat lama yang sudah lama tak disapa", Label: "Sahabat lama yang sudah lama tak disapa"},
			{Value: "Orang di sekitar yang butuh bantuan", Label: "Orang di sekitar yang butuh bantuan"},
		},
	},
}

// batasLanjutanOnboarding adalah pagar waktu pembuatan 5 pertanyaan lanjutan.
//
// Lebih pendek dari pagar analisis (90 detik) karena pengguna menunggu di
// tengah alur mengisi, bukan di akhir: 25 detik sudah cukup, dan lewat itu
// daftar cadangan yang dipakai supaya perkenalan tidak terasa menggantung.
const batasLanjutanOnboarding = 25 * time.Second

// OnboardingFollowUp — susun 5 pertanyaan lanjutan dari jawaban pengguna.
//
// Urutannya: cache → AI → daftar cadangan. Apa pun yang terjadi, balasannya
// selalu berisi 5 pertanyaan yang layak ditampilkan.
func (h *Handler) OnboardingFollowUp(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	user, err := h.Q.GetUserByID(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca data pengguna")
	}
	if user.OnboardedAt.Valid {
		return fiber.NewError(fiber.StatusConflict, "kamu sudah menyelesaikan perkenalan")
	}
	var req models.OnboardingFollowUpRequest
	_ = c.BodyParser(&req)

	tgl, err := parseTanggalLahir(req.BirthDate)
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, err.Error())
	}
	zodiac, _ := content.ZodiacForDate(tgl)

	nama := strings.TrimSpace(req.Name)
	if nama == "" {
		nama = "pengguna"
	}
	jawaban := rapikanJawaban(req.Answers, 300)

	// Pagar waktu: pembuatan pertanyaan tidak boleh menahan perkenalan.
	ctx, batal := context.WithTimeout(c.Context(), batasLanjutanOnboarding)
	defer batal()

	kunci := "lanjutan:" + kunciJawaban(nama, zodiac.ID, jawaban)
	cache := h.AI.Cache()
	if cache != nil {
		if teks, ok := cache.Get(ctx, kunci); ok {
			if lima, ok := bacaPertanyaanLanjutan(teks); ok {
				return c.JSON(fiber.Map{
					"questions": lima,
					"provider":  "cache",
					"fallback":  false,
				})
			}
		}
	}

	resp, _ := h.AI.Generate(ctx, ai.Request{
		System: ai.PromptLanjutanOnboarding,
		Messages: []ai.Message{{
			Role:    ai.RoleUser,
			Content: ai.LanjutanOnboardingPrompt(nama, zodiac, daftarJawaban(jawaban)),
		}},
		MaxTokens:   1200,
		Temperature: 0.6,
		JSON:        true,
		Fallback:    "{}",
	})

	// Bila AI tidak tersedia atau hasilnya tidak lolos pemeriksaan, daftar
	// cadangan yang dipakai — dan itu bukan kegagalan, hanya jalur lain.
	if !resp.Fallback {
		if lima, ok := bacaPertanyaanLanjutan(resp.Text); ok {
			if cache != nil {
				cache.Put(ctx, kunci, resp.Text)
			}
			return c.JSON(fiber.Map{
				"questions": lima,
				"provider":  resp.Provider,
				"fallback":  false,
			})
		}
	}

	return c.JSON(fiber.Map{
		"questions": pertanyaanLanjutanBawaan,
		"provider":  "bawaan",
		"fallback":  true,
	})
}

// bacaPertanyaanLanjutan membaca keluaran AI menjadi tepat 5 pertanyaan yang
// layak ditampilkan. Mengembalikan false bila hasilnya tidak bisa dipercaya —
// pemanggil memakai daftar cadangan.
//
// Pemeriksaannya sengaja ketat. Pertanyaan yang cacat (tanpa pilihan, pilihan
// kembar, teks nyaris kosong) lebih baik diganti cadangan daripada muncul di
// tengah perkenalan pengguna baru.
func bacaPertanyaanLanjutan(teks string) ([]pertanyaan, bool) {
	mentah := cariJSONTerakhir(teks)
	if mentah == "" {
		mentah = extractJSON(teks)
	}
	if mentah == "" {
		return nil, false
	}

	parsed := struct {
		Questions []struct {
			Text    string `json:"text"`
			Hint    string `json:"hint"`
			Options []struct {
				Value string `json:"value"`
				Label string `json:"label"`
			} `json:"options"`
		} `json:"questions"`
	}{}
	if err := json.Unmarshal([]byte(mentah), &parsed); err != nil {
		return nil, false
	}
	if len(parsed.Questions) != len(pertanyaanLanjutanBawaan) {
		return nil, false
	}

	out := make([]pertanyaan, 0, len(parsed.Questions))
	for i, q := range parsed.Questions {
		text := truncateRunes(strings.TrimSpace(q.Text), 160)
		if len([]rune(text)) < 12 {
			return nil, false
		}
		if len(q.Options) != 3 {
			return nil, false
		}

		opsi := make([]pilihanJawaban, 0, 3)
		terpakai := map[string]bool{}
		for _, o := range q.Options {
			label := truncateRunes(strings.TrimSpace(o.Label), 90)
			if len([]rune(label)) < 3 || terpakai[label] {
				return nil, false
			}
			terpakai[label] = true
			// Nilai jawaban = labelnya sendiri. Jawaban soal lanjutan tidak
			// dipetakan ke kode sifat seperti 10 soal baku, jadi menyimpan
			// teksnya membuat jawaban itu terbaca manusia dan bisa langsung
			// dipakai sebagai bahan analisis.
			opsi = append(opsi, pilihanJawaban{Value: label, Label: label})
		}

		out = append(out, pertanyaan{
			// Id selalu ditata ulang di sini (f1..f5) supaya klien tidak
			// bergantung pada id buatan model.
			ID:      fmt.Sprintf("f%d", i+1),
			Text:    text,
			Hint:    truncateRunes(strings.TrimSpace(q.Hint), 120),
			Bebas:   true,
			Options: opsi,
		})
	}
	return out, true
}

// rapikanJawaban membersihkan jawaban yang datang dari klien: kunci dan nilai
// dirapikan, nilai dipotong pada batas `maks` huruf, dan jawaban kosong
// dibuang. Dipakai jalur pertanyaan lanjutan maupun analisis supaya keduanya
// memperlakukan masukan dengan cara yang sama.
func rapikanJawaban(daftar []models.OnboardingAnswer, maks int) map[string]string {
	out := make(map[string]string, len(daftar))
	for _, a := range daftar {
		kunci := strings.TrimSpace(a.QuestionID)
		nilai := strings.TrimSpace(a.Answer)
		if kunci == "" || nilai == "" {
			continue
		}
		if len([]rune(nilai)) > maks {
			nilai = string([]rune(nilai)[:maks])
		}
		out[kunci] = nilai
	}
	return out
}

// parseTanggalLahir memeriksa format dan kewajaran tanggal lahir.
func parseTanggalLahir(s string) (time.Time, error) {
	s = strings.TrimSpace(s)
	if s == "" {
		return time.Time{}, fmt.Errorf("tanggal lahir wajib diisi")
	}
	t, err := time.Parse("2006-01-02", s)
	if err != nil {
		return time.Time{}, fmt.Errorf("format tanggal lahir harus YYYY-MM-DD")
	}
	umur := time.Now().Year() - t.Year()
	if time.Now().YearDay() < t.YearDay() {
		umur--
	}
	if umur < 5 || umur > 120 {
		return time.Time{}, fmt.Errorf("tanggal lahir tidak wajar")
	}
	return t, nil
}

// ── Analisis onboarding ─────────────────────────────────────────────────────

// hasilOnboarding adalah jawaban akhir yang dikirim ke klien.
type hasilOnboarding struct {
	Zodiac    content.Zodiac    `json:"zodiac"`
	Archetype content.Archetype `json:"archetype"`
	Character map[string]int32  `json:"character"`
	Summary   string            `json:"summary"`
	Provider  string            `json:"provider"`
	Fallback  bool              `json:"fallback"`
}

// OnboardingAnalyze — selesaikan onboarding: simpan nama & tanggal lahir,
// tentukan arketipe + dimensi awal lewat AI (dengan cadangan yang pasti jalan),
// lalu kembalikan hasilnya.
func (h *Handler) OnboardingAnalyze(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	user, err := h.Q.GetUserByID(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca data pengguna")
	}
	if user.OnboardedAt.Valid {
		return fiber.NewError(fiber.StatusConflict, "kamu sudah menyelesaikan perkenalan")
	}
	var req models.OnboardingAnalyzeRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}

	// 1) Nama.
	nama := strings.TrimSpace(req.Name)
	if len([]rune(nama)) < 2 || len([]rune(nama)) > 60 {
		return fiber.NewError(fiber.StatusBadRequest, "nama harus 2–60 huruf")
	}

	// 2) Tanggal lahir → rasi bintang.
	tgl, err := parseTanggalLahir(req.BirthDate)
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, err.Error())
	}
	zodiac, _ := content.ZodiacForDate(tgl)

	// 3) Jawaban 10 pertanyaan baku + 5 pertanyaan lanjutan (bila ada).
	jawaban := rapikanJawaban(req.Answers, 300)
	for _, q := range pertanyaanOnboarding {
		if q.Optional {
			continue // pertanyaan terbuka, boleh dikosongkan
		}
		if jawaban[q.ID] == "" {
			return fiber.NewError(fiber.StatusBadRequest, "masih ada pertanyaan yang belum dijawab")
		}
	}

	// 4) Cadangan pasti jalan (dipakai bila AI tidak tersedia).
	arketipeCadangan, dimensiCadangan := skorOnboarding(zodiac, jawaban)

	// 5) AI menganalisis (tidak pernah menghalangi: bila gagal, pakai cadangan).
	hasil := h.analisisOnboarding(c, nama, zodiac, jawaban, arketipeCadangan, dimensiCadangan)

	// 6) Simpan semuanya — hanya dua perjalanan ke database.
	//
	// Satu perintah menyimpan nama, tanggal lahir, arketipe, rasi bintang, dan
	// lima dimensi sekaligus; satu perintah lagi menulis seluruh jawaban.
	// Sebelumnya jalur ini memakai 14 permintaan berurutan (3 penyimpanan,
	// 1 penghapusan, 10 penulisan jawaban).
	hasilSimpan, err := h.Q.SimpanHasilOnboarding(c.Context(), dbgen.SimpanHasilOnboardingParams{
		ID:        id,
		Name:      pgtype.Text{String: nama, Valid: true},
		BirthDate: pgtype.Date{Time: tgl, Valid: true},
		Archetype: pgtype.Text{String: hasil.Archetype.ID, Valid: true},
		Zodiac:    pgtype.Text{String: zodiac.ID, Valid: true},
		Jiwa:      hasil.Character["jiwa"],
		Raga:      hasil.Character["raga"],
		Harta:     hasil.Character["harta"],
		Ilmu:      hasil.Character["ilmu"],
		Karma:     hasil.Character["karma"],
		// Surat sambutan ikut ditulis di perintah yang sama, jadi kotak surat
		// pengguna baru tidak pernah kosong. Isinya hanya dibuat sekali
		// (dijaga NOT EXISTS di dalam kueri).
		Title: content.JudulSuratSambutan,
		Body:  content.IsiSuratSambutan(nama),
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan data dirimu")
	}

	// Jawaban lama yang tidak lagi ada dihapus, jawaban baru ditulis, semuanya
	// dalam satu perintah. Kegagalannya tidak menghalangi pengguna lanjut,
	// tetapi tetap dicatat supaya tidak lewat begitu saja.
	if daftar, err := json.Marshal(jawabanOnboarding(pertanyaanOnboarding, jawaban)); err != nil {
		log.Printf("gagal menyusun jawaban perkenalan: %v", err)
	} else if err := h.Q.SimpanJawabanOnboarding(c.Context(), dbgen.SimpanJawabanOnboardingParams{
		UserID:  id,
		Jawaban: daftar,
	}); err != nil {
		log.Printf("gagal menyimpan jawaban perkenalan: %v", err)
	}

	return c.JSON(fiber.Map{
		"user":      userJSON(penggunaDariHasilOnboarding(hasilSimpan)),
		"zodiac":    hasil.Zodiac,
		"archetype": hasil.Archetype,
		"character": hasil.Character,
		"summary":   hasil.Summary,
		"provider":  hasil.Provider,
		"fallback":  hasil.Fallback,
	})
}

// jawabanOnboarding menyusun jawaban yang benar-benar terisi menjadi daftar
// berpasangan, siap dikirim ke database sebagai satu nilai JSON.
func jawabanOnboarding(pertanyaan []pertanyaan, jawaban map[string]string) []map[string]string {
	daftar := make([]map[string]string, 0, len(pertanyaan))
	for _, q := range pertanyaan {
		if nilai := jawaban[q.ID]; nilai != "" {
			daftar = append(daftar, map[string]string{"pertanyaan": q.ID, "jawaban": nilai})
		}
	}
	// Jawaban soal lanjutan ikut disimpan supaya hasil perkenalan bisa
	// ditampilkan ulang utuh — bukan hanya 10 jawaban bakunya.
	for _, id := range jawabanTambahan(jawaban) {
		daftar = append(daftar, map[string]string{"pertanyaan": id, "jawaban": jawaban[id]})
	}
	return daftar
}

// penggunaDariHasilOnboarding menyusun baris pengguna dari hasil penyimpanan
// onboarding. Bentuk balasan ke klien memakai dbgen.AruthaUser, sedangkan
// hasil query membawa satu kolom penanda tambahan, jadi barisnya disusun ulang
// di sini agar bentuk balasan tetap sama di semua jalur.
func penggunaDariHasilOnboarding(r dbgen.SimpanHasilOnboardingRow) dbgen.AruthaUser {
	return dbgen.AruthaUser{
		ID:           r.ID,
		Username:     r.Username,
		Email:        r.Email,
		PasswordHash: r.PasswordHash,
		Role:         r.Role,
		Level:        r.Level,
		Xp:           r.Xp,
		Streak:       r.Streak,
		LastActive:   r.LastActive,
		CreatedAt:    r.CreatedAt,
		UpdatedAt:    r.UpdatedAt,
		Name:         r.Name,
		BirthDate:    r.BirthDate,
		GoogleID:     r.GoogleID,
		AvatarUrl:    r.AvatarUrl,
		OnboardedAt:  r.OnboardedAt,
		TutorialAt:   r.TutorialAt,
	}
}

// batasAnalisisOnboarding adalah pagar waktu untuk SELURUH proses analisis.
// Seburuk apa pun keadaan penyedia AI, pengguna tetap menerima hasil paling
// lambat 90 detik — setelah itu perhitungan bawaan yang dipakai.
const batasAnalisisOnboarding = 90 * time.Second

// analisisOnboarding meminta AI menimbang jawaban pengguna, lalu memeriksa
// hasilnya dengan ketat. Nilai yang tidak masuk akal diganti cadangan.
//
// Alurnya: cache → percobaan pertama → percobaan kedua yang lebih tegas →
// cadangan yang dihitung sendiri. Jadi pengguna SELALU mendapat hasil, bahkan
// ketika seluruh penyedia AI sedang bermasalah, dan tidak pernah menunggu
// lebih dari batasAnalisisOnboarding.
func (h *Handler) analisisOnboarding(
	c *fiber.Ctx,
	nama string,
	zodiac content.Zodiac,
	jawaban map[string]string,
	arketipeCadangan string,
	dimensiCadangan map[string]int32,
) hasilOnboarding {
	hasil := hasilOnboarding{
		Zodiac:    zodiac,
		Archetype: pilihArketipe(arketipeCadangan),
		Character: dimensiCadangan,
		Summary:   ringkasanBawaan(nama, zodiac, arketipeCadangan),
		Provider:  "bawaan",
		Fallback:  true,
	}
	kunci := "onboarding:" + kunciJawaban(nama, zodiac.ID, jawaban)
	pertanyaan := daftarJawaban(jawaban)

	// Pagar waktu: seluruh percobaan AI berbagi satu tenggat yang sama.
	ctx, batal := context.WithTimeout(c.Context(), batasAnalisisOnboarding)
	defer batal()

	// Cache hanya menyimpan jawaban yang bentuknya sudah terbukti benar,
	// supaya penalaran mentah dari model tidak pernah tersaji ulang.
	cache := h.AI.Cache()
	if cache != nil {
		if teks, ok := cache.Get(ctx, kunci); ok {
			if terapkanAnalisis(teks, &hasil) {
				hasil.Provider = "cache"
				return hasil
			}
		}
	}

	pesan := []ai.Message{{Role: ai.RoleUser, Content: ai.OnboardingPrompt(nama, zodiac, pertanyaan)}}
	sistem := ai.PromptOnboarding

	for percobaan := 1; percobaan <= 2; percobaan++ {
		if ctx.Err() != nil {
			// Tenggat habis di tengah jalan: jangan menahan pengguna lebih lama.
			hasil.Provider = "bawaan"
			hasil.Fallback = true
			return hasil
		}

		resp, _ := h.AI.Generate(ctx, ai.Request{
			System:      sistem,
			Messages:    pesan,
			MaxTokens:   1200,
			Temperature: 0.3,
			JSON:        true,
			Fallback:    "{}",
		})
		hasil.Provider = resp.Provider
		if resp.Fallback {
			return hasil // AI tidak tersedia → cadangan tetap dipakai
		}
		if terapkanAnalisis(resp.Text, &hasil) {
			hasil.Fallback = false
			if cache != nil {
				cache.Put(ctx, kunci, resp.Text)
			}
			return hasil
		}

		// Percobaan kedua: perintah dipersingkat dan jawaban yang melenceng
		// ikut disertakan supaya model berhenti menulis penalaran.
		sistem = ai.PromptOnboardingRingkas
		pesan = []ai.Message{
			{Role: ai.RoleUser, Content: ai.OnboardingPromptRingkas(nama, zodiac, pertanyaan)},
			{Role: ai.RoleAssistant, Content: truncateRunes(resp.Text, 800)},
			{Role: ai.RoleUser, Content: "Terlalu panjang. Balas sekarang dengan satu objek JSON saja."},
		}
	}
	return hasil
}

// terapkanAnalisis membaca keluaran AI dan mengisi `hasil` bila bentuknya benar.
// Mengembalikan false bila tidak ada JSON yang bisa diurai atau isinya kosong.
func terapkanAnalisis(teks string, hasil *hasilOnboarding) bool {
	mentah := cariJSONTerakhir(teks)
	if mentah == "" {
		mentah = extractJSON(teks)
	}
	if mentah == "" {
		return false
	}

	parsed := struct {
		Archetype  string         `json:"archetype"`
		Dimensions map[string]int `json:"dimensions"`
		Summary    string         `json:"summary"`
	}{}
	if err := json.Unmarshal([]byte(mentah), &parsed); err != nil {
		return false
	}

	adaIsi := false
	// Arketipe harus salah satu dari 16 tipe yang ada.
	if a, ok := content.ArchetypeByID(strings.ToUpper(strings.TrimSpace(parsed.Archetype))); ok {
		hasil.Archetype = a
		adaIsi = true
	}
	// Dimensi: angka AI dipakai bila wajar, lalu tetap dibatasi 5–50 karena ini
	// statistik AWAL (aturan permainan: awal maksimal 50).
	for _, dim := range []string{"jiwa", "raga", "harta", "ilmu", "karma"} {
		if v, ada := parsed.Dimensions[dim]; ada && v >= 1 && v <= 100 {
			hasil.Character[dim] = clampDimensiAwal(int32(v))
			adaIsi = true
		}
	}
	if s := truncateRunes(strings.TrimSpace(parsed.Summary), 400); s != "" {
		hasil.Summary = s
		adaIsi = true
	}
	return adaIsi
}

// dasarDimensiAwal adalah titik mula setiap dimensi sebelum penyesuaian.
// Dipilih 35 supaya penambahan tertinggi (8 + 4 + 3) tepat berhenti di 50 —
// aturan permainan: statistik awal tidak boleh lebih dari 50.
const dasarDimensiAwal int32 = 35

// skorOnboarding menghitung arketipe & dimensi awal tanpa AI — cadangan yang
// selalu bisa diandalkan. Aturan seri diselesaikan ke huruf pertama
// (E, S, T, J) supaya hasilnya tetap sama untuk jawaban yang sama.
func skorOnboarding(zodiac content.Zodiac, jawaban map[string]string) (string, map[string]int32) {
	hitung := func(ids []string, opsi string) int {
		n := 0
		for _, id := range ids {
			if jawaban[id] == opsi {
				n++
			}
		}
		return n
	}
	pilih := func(ids []string, a, b string) string {
		na, nb := hitung(ids, a), hitung(ids, b)
		if na >= nb {
			return a
		}
		return b
	}

	ei := pilih([]string{"q1", "q2"}, "e", "i")
	sn := pilih([]string{"q3", "q4"}, "s", "n")
	tf := pilih([]string{"q5", "q6"}, "t", "f")
	jp := pilih([]string{"q7", "q8"}, "j", "p")
	arketipe := strings.ToUpper(ei + sn + tf + jp)

	dimensi := map[string]int32{
		"jiwa":  dasarDimensiAwal,
		"raga":  dasarDimensiAwal,
		"harta": dasarDimensiAwal,
		"ilmu":  dasarDimensiAwal,
		"karma": dasarDimensiAwal,
	}

	// Dimensi yang paling ingin dirapikan (q9).
	if d, ok := dimensiSah[jawaban["q9"]]; ok {
		dimensi[d] += 8
	}
	// Dimensi bawaan rasi bintang.
	if d, ok := dimensiSah[zodiac.Dimension]; ok {
		dimensi[d] += 3
	}
	// Tujuan 90 hari (q10) — pilihan siap pakai atau tulisan sendiri.
	if d, ok := dimensiSah[jawaban["q10"]]; ok {
		dimensi[d] += 4
	} else if d := dimensiDariTeks(jawaban["q10"]); d != "" {
		dimensi[d] += 4
	}

	for k, v := range dimensi {
		dimensi[k] = clampDimensiAwal(v)
	}
	return arketipe, dimensi
}

var dimensiSah = map[string]string{
	"jiwa": "jiwa", "raga": "raga", "harta": "harta", "ilmu": "ilmu", "karma": "karma",
}

// kataKunciDimensi dipakai untuk menebak dimensi dari jawaban tulisan sendiri.
var kataKunciDimensi = map[string][]string{
	"raga":  {"sehat", "olahraga", "lari", "gym", "tidur", "berat", "badan", "jalan", "makan", "diet", "stamina"},
	"harta": {"uang", "tabung", "nabung", "investasi", "gaji", "hemat", "utang", "bisnis", "usaha", "keuangan", "jualan"},
	"ilmu":  {"belajar", "baca", "kursus", "bahasa", "skill", "keterampilan", "coding", "koding", "sekolah", "kuliah", "sertifikat"},
	"jiwa":  {"tenang", "cemas", "overthink", "meditasi", "journaling", "jurnal", "stres", "fokus", "bahagia", "sabar", "pikiran"},
	"karma": {"bantu", "orang", "keluarga", "teman", "relawan", "sedekah", "berbagi", "sosial", "komunitas", "orang tua"},
}

func dimensiDariTeks(teks string) string {
	t := strings.ToLower(teks)
	if t == "" {
		return ""
	}
	for _, dim := range []string{"raga", "harta", "ilmu", "jiwa", "karma"} {
		for _, kata := range kataKunciDimensi[dim] {
			if strings.Contains(t, kata) {
				return dim
			}
		}
	}
	return ""
}

// clampDimensiAwal menjaga nilai dimensi AWAL tetap di rentang 5–50.
// Aturan permainan: statistik awal tidak boleh melebihi 50 — sisanya harus
// diraih lewat misi. Setelah onboarding, pertumbuhan dimensi memakai
// clampStat (0–100) karena di situ kemajuan sudah nyata.
func clampDimensiAwal(v int32) int32 {
	switch {
	case v < 5:
		return 5
	case v > 50:
		return 50
	default:
		return v
	}
}

func pilihArketipe(id string) content.Archetype {
	if a, ok := content.ArchetypeByID(id); ok {
		return a
	}
	daftar := content.All().Archetypes
	if len(daftar) > 0 {
		return daftar[0]
	}
	return content.Archetype{ID: "INTJ", Title: "INTJ (The Architect)"}
}

// daftarJawaban menyusun jawaban menjadi teks bernomor untuk prompt AI.
//
// Sepuluh jawaban baku ditulis lengkap dengan teks pertanyaannya; jawaban soal
// lanjutan menyusul di bawahnya. Teks pertanyaan lanjutan tidak ikut ditulis
// karena memang tidak disimpan di server — teks jawabannya sendiri sudah
// membawa maknanya.
func daftarJawaban(jawaban map[string]string) string {
	var b strings.Builder
	for i, q := range pertanyaanOnboarding {
		nilai := jawaban[q.ID]
		if nilai == "" {
			nilai = "(tidak dijawab)"
		}
		label := nilai
		for _, o := range q.Options {
			if o.Value == nilai {
				label = o.Label
				break
			}
		}
		fmt.Fprintf(&b, "%d. %s\n   Jawaban: %s\n", i+1, q.Text, label)
	}

	if lanjutan := jawabanTambahan(jawaban); len(lanjutan) > 0 {
		b.WriteString("\nJawaban pertanyaan lanjutan (digali khusus dari jawaban di atas):\n")
		for _, id := range lanjutan {
			fmt.Fprintf(&b, "- %s\n", jawaban[id])
		}
	}
	return b.String()
}

// jawabanTambahan mengembalikan id jawaban yang BUKAN bagian dari 10 pertanyaan
// baku — yaitu jawaban soal lanjutan — dalam urutan tetap supaya hasilnya bisa
// diuji dan kunci cache-nya tidak berubah-ubah.
func jawabanTambahan(jawaban map[string]string) []string {
	baku := make(map[string]bool, len(pertanyaanOnboarding))
	for _, q := range pertanyaanOnboarding {
		baku[q.ID] = true
	}
	out := make([]string, 0, 5)
	for id, nilai := range jawaban {
		if baku[id] || strings.TrimSpace(nilai) == "" {
			continue
		}
		out = append(out, id)
	}
	sort.Strings(out)
	return out
}

func kunciJawaban(nama, zodiacID string, jawaban map[string]string) string {
	h := sha256.New()
	h.Write([]byte(nama))
	h.Write([]byte{zodiacID[0]})
	for _, q := range pertanyaanOnboarding {
		h.Write([]byte(q.ID))
		h.Write([]byte(jawaban[q.ID]))
	}
	// Jawaban soal lanjutan ikut masuk kunci: dua pengguna dengan 10 jawaban
	// yang sama persis tetapi soal lanjutan berbeda tidak boleh berbagi cache.
	for _, id := range jawabanTambahan(jawaban) {
		h.Write([]byte(id))
		h.Write([]byte(jawaban[id]))
	}
	return hex.EncodeToString(h.Sum(nil))[:24]
}

func ringkasanBawaan(nama string, zodiac content.Zodiac, arketipe string) string {
	a := pilihArketipe(arketipe)
	return fmt.Sprintf(
		"%s, kamu berjalan sebagai %s dengan rasi %s %s. %s",
		nama, a.Title, zodiac.Icon, zodiac.Name, a.Desc,
	)
}
