package handlers

import (
	"testing"

	"github.com/aruthtale/arutha/backend/internal/ai"
)

func TestExtractJSON(t *testing.T) {
	kasus := []struct {
		nama string
		in   string
		want string
	}{
		{"objek polos", `{"a":1}`, `{"a":1}`},
		{"dengan pagar kode", "```json\n{\"a\":1}\n```", `{"a":1}`},
		{"dengan kalimat pembuka", `Tentu! {"a":1} Semoga membantu.`, `{"a":1}`},
		{"larik", `[{"a":1},{"b":2}]`, `[{"a":1},{"b":2}]`},
		{"tanpa json", "maaf saya tidak bisa", ""},
		{"kosong", "", ""},
	}
	for _, k := range kasus {
		t.Run(k.nama, func(t *testing.T) {
			if got := extractJSON(k.in); got != k.want {
				t.Fatalf("extractJSON(%q) = %q, ingin %q", k.in, got, k.want)
			}
		})
	}
}

func TestParseGeneratedQuests(t *testing.T) {
	valid := `{"quests":[{"title":"Jalan 20 menit","description":"Jalan cepat","type":"daily","dimension":"raga","xp_reward":25}]}`
	got := parseGeneratedQuests(valid)
	if len(got) != 1 {
		t.Fatalf("ingin 1 misi, dapat %d", len(got))
	}
	if got[0].Title != "Jalan 20 menit" || got[0].Dimension != "raga" || got[0].XPReward != 25 {
		t.Fatalf("misi tidak terbaca dengan benar: %+v", got[0])
	}

	if got := parseGeneratedQuests("```json\n" + valid + "\n```"); len(got) != 1 {
		t.Fatalf("harus toleran terhadap pagar kode, dapat %d misi", len(got))
	}
	if got := parseGeneratedQuests(`[{"title":"A","type":"daily","dimension":"jiwa","xp_reward":10}]`); len(got) != 1 {
		t.Fatalf("harus menerima bentuk larik, dapat %d misi", len(got))
	}
	if got := parseGeneratedQuests("bukan json"); got != nil {
		t.Fatalf("jawaban tidak valid harus menghasilkan nil, dapat %+v", got)
	}
}

func TestSanitizeTypes(t *testing.T) {
	got := sanitizeTypes([]string{"daily", "SALAH", "weekly", "", "special"})
	if len(got) != 3 {
		t.Fatalf("ingin 3 jenis sah, dapat %d (%v)", len(got), got)
	}
	for _, v := range got {
		if !allowedQuestTypes[v] {
			t.Fatalf("jenis %q seharusnya tidak lolos penyaringan", v)
		}
	}
}

func TestSanitizeHistory(t *testing.T) {
	masuk := make([]ai.Message, 0, 15)
	for i := 0; i < 15; i++ {
		masuk = append(masuk, ai.Message{Role: ai.RoleUser, Content: "pesan"})
	}
	got := sanitizeHistory(masuk)
	if len(got) != maxRiwayat {
		t.Fatalf("ingin %d pesan, dapat %d", maxRiwayat, len(got))
	}

	// Peran asing dan pesan kosong harus dibuang.
	campur := []ai.Message{
		{Role: "sistem-asing", Content: "harus dibuang"},
		{Role: ai.RoleUser, Content: "halo"},
		{Role: ai.RoleAssistant, Content: "hai"},
		{Role: ai.RoleUser, Content: "   "},
	}
	bersih := sanitizeHistory(campur)
	if len(bersih) != 2 {
		t.Fatalf("ingin 2 pesan sah, dapat %d (%+v)", len(bersih), bersih)
	}
	for _, m := range bersih {
		if m.Role != ai.RoleUser && m.Role != ai.RoleAssistant {
			t.Fatalf("peran %q tidak boleh lolos", m.Role)
		}
	}
}

func TestMaxXPForType(t *testing.T) {
	kasus := map[string]int32{"daily": 40, "weekly": 100, "monthly": 200, "special": 200, "entah": 40}
	for jenis, ingin := range kasus {
		if got := maxXPForType(jenis); got != ingin {
			t.Fatalf("maxXPForType(%q) = %d, ingin %d", jenis, got, ingin)
		}
	}
}

func TestTruncateRunes(t *testing.T) {
	if got := truncateRunes("halo dunia", 4); got != "halo" {
		t.Fatalf("ingin %q, dapat %q", "halo", got)
	}
	if got := truncateRunes("pendek", 20); got != "pendek" {
		t.Fatalf("teks pendek tidak boleh berubah, dapat %q", got)
	}
	// Aman untuk huruf beraksen/emoji (tidak memotong di tengah byte).
	if got := truncateRunes("naïve 日本語", 5); len([]rune(got)) != 5 {
		t.Fatalf("pemotongan harus berbasis huruf, dapat %q", got)
	}
}

func TestRapikanKonsekuensi(t *testing.T) {
	kasus := []struct {
		nama string
		in   string
		poin int
		want string
	}{
		{"angka salah ditimpa", "Kalau lewat, RAGA turun 15 poin. Ayo konsisten.", 5, "Kalau lewat, RAGA turun 5 poin. Ayo konsisten."},
		{"tanpa spasi tetap rapi", "ILMU turun 10poin kalau gagal.", 10, "ILMU turun 10 poin kalau gagal."},
		{"tanpa angka dibiarkan", "Kalau tidak selesai, kamu harus mengulang dari awal.", 5, "Kalau tidak selesai, kamu harus mengulang dari awal."},
	}
	for _, k := range kasus {
		if got := rapikanKonsekuensi(k.in, k.poin); got != k.want {
			t.Errorf("%s: dapat %q, mau %q", k.nama, got, k.want)
		}
	}
}
