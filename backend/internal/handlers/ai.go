package handlers

import (
	"encoding/json"
	"fmt"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/ai"
	"github.com/aruthtale/arutha/backend/internal/content"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

const (
	maxPesan      = 4000 // panjang maksimal satu pesan pengguna
	maxRiwayat    = 10   // jumlah pesan lama yang ikut dikirim ke AI
	maxMisiSekali = 5    // batas misi baru per permintaan
)

// chatRequest adalah isi permintaan POST /ai/chat.
type chatRequest struct {
	Mode    string       `json:"mode"`
	Message string       `json:"message"`
	History []ai.Message `json:"history"`
}

// Chat — mengobrol dengan The Arbiter atau Soul Guard.
//
// Seluruh panggilan AI terjadi di server; klien tidak pernah memegang kunci API
// (PRD §4.8). Jawaban dikembalikan apa adanya beserta asal penyedianya.
func (h *Handler) Chat(c *fiber.Ctx) error {
	uid, err := currentUserID(c)
	if err != nil {
		return err
	}

	var in chatRequest
	if err := c.BodyParser(&in); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "format permintaan tidak valid")
	}
	in.Message = strings.TrimSpace(in.Message)
	if in.Message == "" {
		return fiber.NewError(fiber.StatusBadRequest, "pesan tidak boleh kosong")
	}
	if len([]rune(in.Message)) > maxPesan {
		return fiber.NewError(fiber.StatusBadRequest, "pesan terlalu panjang (maksimal 4000 huruf)")
	}

	mode := strings.ToLower(strings.TrimSpace(in.Mode))
	system := ai.PromptArbiter
	switch mode {
	case "", "arbiter":
		mode, system = "arbiter", ai.PromptArbiter
	case "soulguard", "soul-guard", "soul_guard":
		mode, system = "soulguard", ai.PromptSoulGuard
	default:
		return fiber.NewError(fiber.StatusBadRequest, "mode tidak dikenal (pakai arbiter atau soulguard)")
	}

	msgs := sanitizeHistory(in.History)
	msgs = append(msgs, ai.Message{Role: ai.RoleUser, Content: in.Message})

	// Mesin AI selalu mengembalikan jawaban (cadangan bila semua penyedia gagal).
	//
	// Nada pesan cadangannya sengaja tetap hangat dan tidak menyebut "sistem",
	// "server", atau "layanan" — pengguna sedang mengobrol dengan pendampingnya,
	// bukan sedang membaca status layanan. Yang penting: dia tahu pesannya tidak
	// hilang, dan tahu apa yang harus dilakukan.
	resp, _ := h.AI.Generate(c.Context(), ai.Request{
		System:      system,
		Messages:    msgs,
		MaxTokens:   1600,
		Temperature: 0.7,
		Fallback: "Aku lagi nggak bisa mikir jernih sebentar ini, kayak sinyal yang " +
			"hilang di tengah jalan. Pesanmu nggak hilang, kok. Coba kirim ulang " +
			"sebentar lagi, ya.",
	})

	// Balasan dibersihkan dulu sebelum disimpan dan dikirim: tanda pisah panjang,
	// judul markdown, dan tanda kutip melengkung sering tetap muncul walau sudah
	// dilarang di system prompt, dan tampilannya jelek di layar ponsel.
	// Dibersihkan di sini supaya riwayat yang tersimpan sama dengan yang dilihat
	// pengguna — bukan hanya tampilannya yang dirapikan.
	resp.Text = ai.RapikanBalasan(resp.Text)

	// Simpan riwayat percakapan (kegagalan pencatatan tidak menggagalkan jawaban).
	_, _ = h.Q.CreateChatLog(c.Context(), dbgen.CreateChatLogParams{
		UserID:   uid,
		Mode:     mode,
		Message:  in.Message,
		Response: pgtype.Text{String: resp.Text, Valid: true},
	})

	return c.JSON(fiber.Map{
		"reply":    resp.Text,
		"mode":     mode,
		"provider": resp.Provider,
		"model":    resp.Model,
		"cached":   resp.Cached,
		"fallback": resp.Fallback,
	})
}

// ChatHistory — riwayat percakapan pengguna (terbaru lebih dulu).
func (h *Handler) ChatHistory(c *fiber.Ctx) error {
	uid, err := currentUserID(c)
	if err != nil {
		return err
	}
	limit := int32(c.QueryInt("limit", 20))
	if limit <= 0 || limit > 100 {
		limit = 20
	}
	logs, err := h.Q.ListChatLogs(c.Context(), dbgen.ListChatLogsParams{UserID: uid, Limit: limit})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengambil riwayat obrolan")
	}
	return c.JSON(fiber.Map{"history": logs})
}

// mentalCheckRequest adalah isi permintaan POST /ai/mental-check.
type mentalCheckRequest struct {
	Mood string `json:"mood"`
	Note string `json:"note"`
}

type mentalCheckResult struct {
	Reflection string `json:"reflection"`
	Suggestion string `json:"suggestion"`
	Tone       string `json:"tone"`
}

// MentalCheck — membaca suasana hati pengguna dan memberi satu langkah kecil.
func (h *Handler) MentalCheck(c *fiber.Ctx) error {
	uid, err := currentUserID(c)
	if err != nil {
		return err
	}

	var in mentalCheckRequest
	if err := c.BodyParser(&in); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "format permintaan tidak valid")
	}
	in.Mood = strings.TrimSpace(in.Mood)
	if in.Mood == "" {
		return fiber.NewError(fiber.StatusBadRequest, "suasana hati tidak boleh kosong")
	}
	if len([]rune(in.Note)) > 1000 {
		return fiber.NewError(fiber.StatusBadRequest, "catatan terlalu panjang (maksimal 1000 huruf)")
	}

	resp, _ := h.AI.Generate(c.Context(), ai.Request{
		System:      ai.PromptMentalCheck,
		Messages:    []ai.Message{{Role: ai.RoleUser, Content: ai.MentalCheckPrompt(in.Mood, in.Note)}},
		MaxTokens:   600,
		Temperature: 0.6,
		JSON:        true,
		Fallback:    `{"reflection":"Terima kasih sudah mencatat perasaanmu hari ini.","suggestion":"Tarik napas dalam-dalam tiga kali, lalu kerjakan satu hal kecil yang paling mudah.","tone":"tenang"}`,
	})

	result := mentalCheckResult{
		Reflection: "Terima kasih sudah mencatat perasaanmu hari ini.",
		Suggestion: "Tarik napas dalam-dalam tiga kali, lalu kerjakan satu hal kecil yang paling mudah.",
		Tone:       "tenang",
	}
	if raw := extractJSON(resp.Text); raw != "" {
		_ = json.Unmarshal([]byte(raw), &result)
	} else if t := strings.TrimSpace(resp.Text); t != "" {
		result.Reflection = t
	}

	// Catat ke jurnal suasana hati.
	if entry, err := h.Q.CreateMoodEntry(c.Context(), dbgen.CreateMoodEntryParams{
		UserID: uid,
		Mood:   truncateRunes(in.Mood, 40),
		Note:   pgtype.Text{String: in.Note, Valid: in.Note != ""},
	}); err == nil {
		_ = entry
	}

	return c.JSON(fiber.Map{
		"reflection": result.Reflection,
		"suggestion": result.Suggestion,
		"tone":       result.Tone,
		"provider":   resp.Provider,
		"model":      resp.Model,
		"fallback":   resp.Fallback,
	})
}

// AIStatus — laporan keadaan mesin AI (dipakai halaman pengaturan & demo juri).
func (h *Handler) AIStatus(c *fiber.Ctx) error {
	payload := fiber.Map{
		"aktif":         false,
		"penyedia":      []any{},
		"lebar_balapan": h.Cfg.AI.RaceWidth,
		"batas_waktu":   h.Cfg.AI.RaceTimeout.String(),
	}
	if h.AI == nil {
		return c.JSON(payload)
	}

	items, hits, misses := 0, uint64(0), uint64(0)
	if cache := h.AI.Cache(); cache != nil {
		items, hits, misses = cache.Stats()
	}

	payload["aktif"] = h.Cfg.AI.Aktif()
	payload["penyedia"] = h.AI.Status()
	payload["cache"] = fiber.Map{
		"entri":        items,
		"tepat":        hits,
		"luput":        misses,
		"masa_berlaku": h.Cfg.AI.CacheTTL.String(),
	}
	return c.JSON(payload)
}

// --- Pembuatan misi oleh AI ---------------------------------------------

// generatedQuest adalah satu misi hasil AI sebelum divalidasi.
type generatedQuest struct {
	Konsekuensi string `json:"konsekuensi"`
	Title       string `json:"title"`
	Description string `json:"description"`
	Type        string `json:"type"`
	Dimension   string `json:"dimension"`
	XPReward    int32  `json:"xp_reward"`
}

type generatedQuestList struct {
	Quests []generatedQuest `json:"quests"`
}

// misiCadangan dipakai bila seluruh penyedia AI tidak dapat dihubungi,
// supaya tombol "misi baru" tetap memberi hasil (PRD §10.5).
//
// Disimpan lima, bukan tiga, supaya saat pengguna meminta lima misi sekaligus
// tombolnya tetap terisi penuh. Bahasanya sengaja dibuat pendek dan santai —
// sama seperti arahan di PromptQuestGen — agar misi dari AI dan misi cadangan
// tidak terasa berasal dari dua aplikasi berbeda.
const misiCadangan = `{"quests":[
{"title":"Jalan cepat 20 menit","description":"Keluar rumah, jalan cepat 20 menit tanpa berhenti. Nggak usah jauh, keliling kompleks juga cukup.","type":"daily","dimension":"raga","xp_reward":25},
{"title":"Baca 10 halaman","description":"Baca 10 halaman buku apa saja. Habis itu tulis satu kalimat yang paling nempel di kepala.","type":"daily","dimension":"ilmu","xp_reward":25},
{"title":"Bantu satu orang","description":"Bantu satu orang hari ini, tanpa diminta dan tanpa perlu diceritakan ke siapa-siapa.","type":"daily","dimension":"karma","xp_reward":25},
{"title":"Duduk diam 10 menit","description":"Cari tempat sepi, duduk diam 10 menit. Taruh HP jauh-jauh. Cuma napas dan sekitarmu.","type":"daily","dimension":"jiwa","xp_reward":20},
{"title":"Catat pengeluaran hari ini","description":"Tulis semua yang kamu keluarkan hari ini, sekecil apa pun. Cukup di catatan HP.","type":"daily","dimension":"harta","xp_reward":20}]}`

// RefreshQuests — minta AI menyusun misi baru sesuai kondisi pengguna.
func (h *Handler) RefreshQuests(c *fiber.Ctx) error {
	uid, err := currentUserID(c)
	if err != nil {
		return err
	}

	var in struct {
		Count  int      `json:"count"`
		Types  []string `json:"types"`
		Jenis  string   `json:"jenis"`       // pilihan panel: harian/mingguan/bulanan
		Tujuan string   `json:"tujuan"`      // apa yang ingin dikerjakan
		Durasi int      `json:"durasi_hari"` // tenggat misi bulanan
	}
	_ = c.BodyParser(&in)

	// Panel "Buat misi dengan AI": pengguna yang memilih jenis, tenggat, dan
	// apa yang ingin dikerjakan; AI mengisi rinciannya. Beda dengan jalur lama
	// (tombol sekali tekan): misi yang dibuat SATU, jenisnya dipaksa sesuai
	// pilihan, dan balasannya membawa kalimat konsekuensi.
	jenis := strings.ToLower(strings.TrimSpace(in.Jenis))
	durasi := 0

	// Jatah "Buat misi dengan AI" dipisah per jenis (keputusan #88): harian
	// sekali sehari, mingguan sekali seminggu, bulanan sekali sebulan — dan
	// menggunakannya untuk satu jenis tidak memakan jatah jenis lain. Diperiksa
	// di server, bukan hanya di tampilan, supaya tidak bisa dilewati dengan
	// memanggil API berkali-kali. Hitungannya memakai zona Arutha (WIB), sama
	// seperti tarot, laporan harian, dan kedaluwarsa misi.
	//
	// Jalur lama (tombol sekali tekan, tanpa `jenis`) membuat misi harian, jadi
	// ia memakai jatah harian.
	jenisJatah := jenis
	if jenisJatah == "" {
		jenisJatah = "daily"
	}
	if !allowedQuestTypes[jenisJatah] || jenisJatah == "special" {
		return fiber.NewError(fiber.StatusBadRequest, "jenis misi harus daily, weekly, atau monthly")
	}

	jatah, err := h.Q.JatahMisiAi(c.Context(), uid)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memeriksa jatah misi AI")
	}
	terpakai, berikutnya := jatahTerpakai(jenisJatah, jatah)
	if terpakai {
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
			"error": jatahPesan(jenisJatah, berikutnya),
			"misi_ai": fiber.Map{
				"harian":     !jatah.HarianTerpakai,
				"mingguan":   !jatah.MingguanTerpakai,
				"bulanan":    !jatah.BulananTerpakai,
				"berikutnya": berikutnya,
			},
		})
	}

	count := in.Count
	if count <= 0 {
		count = 3
	}
	if count > maxMisiSekali {
		count = maxMisiSekali
	}
	types := sanitizeTypes(in.Types)

	if jenis != "" {
		// Keabsahan jenis sudah diperiksa di atas (saat memilih jatah), jadi di
		// sini cukup memaksa jumlah dan daftar jenisnya.
		count, types = 1, []string{jenis}

		if jenis == "monthly" {
			durasi = in.Durasi
			if durasi == 0 {
				durasi = 30
			}
			if durasi < 7 || durasi > 30 {
				return fiber.NewError(fiber.StatusBadRequest, "durasi misi bulanan 7 sampai 30 hari")
			}
		}

		// Satu misi mingguan per minggu, satu misi bulanan per bulan. Batasnya
		// diperiksa di server, bukan hanya di tampilan, supaya tidak bisa
		// dilewati dengan memanggil API langsung.
		if jenis != "daily" {
			batas, err := h.Q.BatasMisiBerkala(c.Context(), uid)
			if err != nil {
				return fiber.NewError(fiber.StatusInternalServerError, "gagal memeriksa batas misi berkala")
			}
			if jenis == "weekly" && batas.MingguanAda {
				return c.Status(fiber.StatusConflict).JSON(fiber.Map{
					"error": "Kamu sudah membuat misi mingguan minggu ini. Selesaikan dulu, atau tunggu tenggatnya lewat.",
				})
			}
			if jenis == "monthly" && batas.BulananAda {
				return c.Status(fiber.StatusConflict).JSON(fiber.Map{
					"error": "Satu misi bulanan per bulan. Kamu sudah membuatnya bulan ini.",
				})
			}
		}
	}

	user, err := h.Q.GetUserByID(c.Context(), uid)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca data pengguna")
	}
	profile, err := h.Q.GetCharacterProfile(c.Context(), uid)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca profil karakter")
	}

	dimensi := map[string]int32{
		"jiwa": profile.Jiwa, "raga": profile.Raga, "harta": profile.Harta,
		"ilmu": profile.Ilmu, "karma": profile.Karma,
	}

	pesan := ai.QuestGenPrompt(user.Username, dimensi, count, types)
	if jenis != "" {
		pesan = ai.MisiKustomPrompt(user.Username, dimensi, jenis, durasi, sanksiUntuk(jenis), strings.TrimSpace(in.Tujuan))
	}
	resp, _ := h.AI.Generate(c.Context(), ai.Request{
		System:      ai.PromptQuestGen,
		Messages:    []ai.Message{{Role: ai.RoleUser, Content: pesan}},
		MaxTokens:   1200,
		Temperature: 0.9,
		JSON:        true,
		// Misi kustom tidak punya cadangan: kalau AI gagal, lebih baik pengguna
		// diminta mencoba lagi daripada mendapat misi yang tidak ada hubungannya
		// dengan apa yang ia tulis. Jatah harian juga belum terpakai saat itu.
		Fallback: misiCadangan,
	})

	// Judul misi yang sudah ada, supaya tidak ada duplikat.
	existing := map[string]bool{}
	if list, err := h.Q.ListQuestsByUser(c.Context(), uid); err == nil {
		for _, q := range list {
			existing[strings.ToLower(strings.TrimSpace(q.Title))] = true
		}
	}

	created := make([]dbgen.AruthaQuestLog, 0, count)
	for _, g := range parseGeneratedQuests(resp.Text) {
		if len(created) >= count {
			break
		}
		q, ok := h.simpanMisi(c, uid, g, existing, jenis, durasi)
		if !ok {
			continue
		}
		created = append(created, q)
	}

	if len(created) == 0 {
		if jenis != "" {
			return c.Status(fiber.StatusBadGateway).JSON(fiber.Map{
				"error": "AI belum bisa menyusun misi kali ini. Jatahmu belum terpakai, coba lagi sebentar lagi.",
			})
		}
		return c.JSON(fiber.Map{
			"quests":   []any{},
			"provider": resp.Provider,
			"fallback": resp.Fallback,
			"pesan":    "Belum ada misi baru yang bisa dibuat. Coba lagi sebentar lagi.",
		})
	}

	return c.JSON(fiber.Map{
		"quests":   created,
		"provider": resp.Provider,
		"model":    resp.Model,
		"fallback": resp.Fallback,
	})
}

// angkaPoin mencari angka sebelum kata "poin" di kalimat konsekuensi.
var angkaPoin = regexp.MustCompile(`[0-9]+ ?poin`)

// rapikanKonsekuensi memaksa besar sanksi di kalimat AI sama dengan yang benar-
// benar dipotong server. Kalimatnya tetap tulisan AI; hanya angkanya yang
// ditimpa, karena janji yang berbeda dari kenyataan lebih buruk daripada
// kalimat yang sedikit kaku.
func rapikanKonsekuensi(teks string, poin int) string {
	benar := strconv.Itoa(poin) + " poin"
	if angkaPoin.MatchString(teks) {
		return angkaPoin.ReplaceAllString(teks, benar)
	}
	return teks
}

// simpanMisi memvalidasi hasil AI lalu menyimpannya sebagai misi pengguna.
// paksa adalah jenis yang dipilih pengguna di panel AI; bila kosong, jenisnya
// mengikuti jawaban AI seperti jalur lama. durasi hanya dipakai misi bulanan.
func (h *Handler) simpanMisi(c *fiber.Ctx, uid pgtype.UUID, g generatedQuest, existing map[string]bool, paksa string, durasi int) (dbgen.AruthaQuestLog, bool) {
	title := truncateRunes(strings.TrimSpace(g.Title), 60)
	if title == "" || existing[strings.ToLower(title)] {
		return dbgen.AruthaQuestLog{}, false
	}

	qt := strings.ToLower(strings.TrimSpace(g.Type))
	if !allowedQuestTypes[qt] {
		qt = "daily"
	}
	if paksa != "" {
		qt = paksa
	}
	dim := strings.ToLower(strings.TrimSpace(g.Dimension))
	if !allowedDimensions[dim] {
		dim = "jiwa"
	}

	konsekuensi := pgtype.Text{}
	durasiHari := pgtype.Int4{}
	if paksa != "" {
		if k := truncateRunes(strings.TrimSpace(g.Konsekuensi), 160); k != "" {
			konsekuensi = pgtype.Text{String: rapikanKonsekuensi(k, sanksiUntuk(paksa)), Valid: true}
		}
	}
	if durasi > 0 {
		durasiHari = pgtype.Int4{Int32: int32(durasi), Valid: true}
	}

	xp := g.XPReward
	if xp < 10 {
		xp = 10
	}
	if max := maxXPForType(qt); xp > max {
		xp = max
	}

	q, err := h.Q.CreateQuest(c.Context(), dbgen.CreateQuestParams{
		UserID:      uid,
		Title:       title,
		Description: pgtype.Text{String: truncateRunes(strings.TrimSpace(g.Description), 160), Valid: true},
		Type:        qt,
		Dimension:   pgtype.Text{String: dim, Valid: true},
		XpReward:    xp,
		// Misi dari tombol "Buat misi dengan AI" — penandanya dipakai untuk
		// menegakkan jatah sehari sekali (keputusan #70).
		Sumber: "ai",
		// Kalimat sanksi hanya ditulis AI saat pengguna memilih sendiri jenis
		// dan tenggatnya; misi jalur lama tidak punya janji yang perlu ditagih.
		Konsekuensi: konsekuensi,
		DurasiHari:  durasiHari,
	})
	if err != nil {
		return dbgen.AruthaQuestLog{}, false
	}
	existing[strings.ToLower(title)] = true
	return q, true
}

// --- Pembantu ------------------------------------------------------------

var allowedQuestTypes = map[string]bool{"daily": true, "weekly": true, "monthly": true, "special": true}
var allowedDimensions = map[string]bool{"jiwa": true, "raga": true, "harta": true, "ilmu": true, "karma": true}

func maxXPForType(t string) int32 {
	switch t {
	case "weekly":
		return 100
	case "monthly", "special":
		return 200
	default:
		return 40
	}
}

// sanitizeTypes menyaring daftar jenis misi yang diminta pengguna.
func sanitizeTypes(in []string) []string {
	out := make([]string, 0, len(in))
	for _, t := range in {
		t = strings.ToLower(strings.TrimSpace(t))
		if allowedQuestTypes[t] {
			out = append(out, t)
		}
	}
	return out
}

// sanitizeHistory membatasi riwayat percakapan yang dikirim ke AI.
func sanitizeHistory(in []ai.Message) []ai.Message {
	out := make([]ai.Message, 0, maxRiwayat)
	start := 0
	if len(in) > maxRiwayat {
		start = len(in) - maxRiwayat
	}
	for _, m := range in[start:] {
		if m.Role != ai.RoleUser && m.Role != ai.RoleAssistant {
			continue
		}
		content := truncateRunes(strings.TrimSpace(m.Content), 2000)
		if content == "" {
			continue
		}
		out = append(out, ai.Message{Role: m.Role, Content: content})
	}
	return out
}

// parseGeneratedQuests membaca daftar misi dari jawaban AI dengan toleran.
func parseGeneratedQuests(raw string) []generatedQuest {
	body := extractJSON(raw)
	if body == "" {
		return nil
	}
	var list generatedQuestList
	if err := json.Unmarshal([]byte(body), &list); err == nil && len(list.Quests) > 0 {
		return list.Quests
	}
	var arr []generatedQuest
	if err := json.Unmarshal([]byte(body), &arr); err == nil {
		return arr
	}
	return nil
}

// extractJSON mengambil bagian JSON dari jawaban model yang kadang menambah teks.
func extractJSON(raw string) string {
	s := strings.TrimSpace(raw)
	s = strings.TrimPrefix(s, "```json")
	s = strings.TrimPrefix(s, "```")
	s = strings.TrimSuffix(s, "```")
	start := strings.IndexAny(s, "{[")
	if start < 0 {
		return ""
	}
	endObj := strings.LastIndex(s, "}")
	endArr := strings.LastIndex(s, "]")
	end := endObj
	if endArr > end {
		end = endArr
	}
	if end <= start {
		return ""
	}
	return strings.TrimSpace(s[start : end+1])
}

// cariJSONTerakhir mengambil objek JSON lengkap dari keluaran AI, dengan
// mengutamakan objek yang paling akhir.
//
// Sebagian model kadang menulis penalaran lebih dulu lalu menutupnya dengan
// JSON. Pemindaian kurung kurawal yang berimbang (tanda kutip di dalam teks
// tidak dihitung) membuat jawaban seperti itu tetap terbaca, dan objek terakhir
// yang benar-benar bisa diurai akan dipilih.
func cariJSONTerakhir(raw string) string {
	var tumpukan []int
	var kandidat []string
	dalamTeks, escape := false, false

	for i := 0; i < len(raw); i++ {
		ch := raw[i]
		if dalamTeks {
			switch {
			case escape:
				escape = false
			case ch == '\\':
				escape = true
			case ch == '"':
				dalamTeks = false
			}
			continue
		}
		switch ch {
		case '"':
			dalamTeks = true
		case '{':
			tumpukan = append(tumpukan, i)
		case '}':
			if n := len(tumpukan); n > 0 {
				awal := tumpukan[n-1]
				tumpukan = tumpukan[:n-1]
				if len(tumpukan) == 0 {
					kandidat = append(kandidat, raw[awal:i+1])
				}
			}
		}
	}

	for i := len(kandidat) - 1; i >= 0; i-- {
		var uji map[string]any
		if err := json.Unmarshal([]byte(kandidat[i]), &uji); err == nil && len(uji) > 0 {
			return kandidat[i]
		}
	}
	return ""
}

// jatahTerpakai memilih jatah yang relevan untuk sebuah jenis misi dan
// mengembalikan kapan jatahnya kembali. Jenisnya sudah pasti sah di pemanggil,
// jadi di sini hanya memetakan nama jenis ke kolom yang sesuai.
func jatahTerpakai(jenis string, j dbgen.JatahMisiAiRow) (bool, string) {
	sekarang := time.Now()
	switch jenis {
	case "weekly":
		return j.MingguanTerpakai, content.AwalMingguBerikutnya(sekarang).Format(time.RFC3339)
	case "monthly":
		return j.BulananTerpakai, content.AwalBulanBerikutnya(sekarang).Format(time.RFC3339)
	default:
		return j.HarianTerpakai, content.TengahMalamBerikutnya(sekarang).Format(time.RFC3339)
	}
}

// jatahPesan menerangkan jatah mana yang habis dan kapan kembali, sesuai jenis
// misinya — supaya pengguna tidak menunggu tengah malam padahal yang habis
// adalah jatah mingguannya.
func jatahPesan(jenis, berikutnya string) string {
	switch jenis {
	case "weekly":
		return fmt.Sprintf("Jatah misi mingguan minggu ini sudah dipakai. Jatahnya kembali %s.", waktuKembali(berikutnya))
	case "monthly":
		return fmt.Sprintf("Jatah misi bulanan bulan ini sudah dipakai. Jatahnya kembali %s.", waktuKembali(berikutnya))
	default:
		return fmt.Sprintf("Jatah misi harian hari ini sudah dipakai. Jatahnya kembali %s.", waktuKembali(berikutnya))
	}
}

// waktuKembali mengubah waktu ISO menjadi keterangan singkat ("Senin 00.00").
func waktuKembali(iso string) string {
	t, err := time.Parse(time.RFC3339, iso)
	if err != nil {
		return "besok"
	}
	return t.In(content.ZonaArutha()).Format("Senin 15:04")
}

// truncateRunes memotong teks berdasarkan jumlah huruf (aman untuk UTF-8).
func truncateRunes(s string, n int) string {
	r := []rune(s)
	if len(r) <= n {
		return s
	}
	return strings.TrimSpace(string(r[:n]))
}
