package handlers

import (
	"encoding/json"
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

	// Jatah "Buat misi dengan AI" berlaku SEKALI SEHARI (keputusan #70).
	// Diperiksa di server, bukan hanya di tampilan, supaya tidak bisa dilewati
	// dengan memanggil API berkali-kali. Hitungan harinya memakai zona Arutha
	// (WIB), sama seperti tarot, laporan harian, dan kedaluwarsa misi.
	terpakai, err := h.Q.MisiAiHariIni(c.Context(), uid)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memeriksa jatah misi AI")
	}
	if terpakai {
		return c.Status(fiber.StatusTooManyRequests).JSON(fiber.Map{
			"error": "Jatah buat misi dengan AI hari ini sudah dipakai. Jatahnya kembali besok.",
			"misi_ai": fiber.Map{
				"boleh":      false,
				"berikutnya": content.TengahMalamBerikutnya(time.Now()).Format(time.RFC3339),
			},
		})
	}

	var in struct {
		Count int      `json:"count"`
		Types []string `json:"types"`
	}
	_ = c.BodyParser(&in)
	count := in.Count
	if count <= 0 {
		count = 3
	}
	if count > maxMisiSekali {
		count = maxMisiSekali
	}
	types := sanitizeTypes(in.Types)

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

	resp, _ := h.AI.Generate(c.Context(), ai.Request{
		System:      ai.PromptQuestGen,
		Messages:    []ai.Message{{Role: ai.RoleUser, Content: ai.QuestGenPrompt(user.Username, dimensi, count, types)}},
		MaxTokens:   1200,
		Temperature: 0.9,
		JSON:        true,
		Fallback:    misiCadangan,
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
		q, ok := h.simpanMisi(c, uid, g, existing)
		if !ok {
			continue
		}
		created = append(created, q)
	}

	if len(created) == 0 {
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

// simpanMisi memvalidasi hasil AI lalu menyimpannya sebagai misi pengguna.
func (h *Handler) simpanMisi(c *fiber.Ctx, uid pgtype.UUID, g generatedQuest, existing map[string]bool) (dbgen.AruthaQuestLog, bool) {
	title := truncateRunes(strings.TrimSpace(g.Title), 60)
	if title == "" || existing[strings.ToLower(title)] {
		return dbgen.AruthaQuestLog{}, false
	}

	qt := strings.ToLower(strings.TrimSpace(g.Type))
	if !allowedQuestTypes[qt] {
		qt = "daily"
	}
	dim := strings.ToLower(strings.TrimSpace(g.Dimension))
	if !allowedDimensions[dim] {
		dim = "jiwa"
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

// truncateRunes memotong teks berdasarkan jumlah huruf (aman untuk UTF-8).
func truncateRunes(s string, n int) string {
	r := []rune(s)
	if len(r) <= n {
		return s
	}
	return strings.TrimSpace(string(r[:n]))
}
