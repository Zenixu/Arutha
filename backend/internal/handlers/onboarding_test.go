package handlers

import (
	"testing"

	"github.com/aruthtale/arutha/backend/internal/content"
)

func zodiakLeo(t *testing.T) content.Zodiac {
	t.Helper()
	z, ok := content.ZodiacByID("leo") // Leo → dimensi KARMA, buff +10%
	if !ok {
		t.Fatal("zodiak leo tidak ditemukan")
	}
	return z
}

func TestSkorOnboardingMenentukanArketipe(t *testing.T) {
	leo := zodiakLeo(t)
	kasus := []struct {
		nama     string
		jawaban  map[string]string
		arketipe string
	}{
		{
			nama: "semua huruf pertama (E, S, T, J)",
			jawaban: map[string]string{
				"q1": "e", "q2": "e", "q3": "s", "q4": "s",
				"q5": "t", "q6": "t", "q7": "j", "q8": "j",
			},
			arketipe: "ESTJ",
		},
		{
			nama: "semua huruf kedua (I, N, F, P)",
			jawaban: map[string]string{
				"q1": "i", "q2": "i", "q3": "n", "q4": "n",
				"q5": "f", "q6": "f", "q7": "p", "q8": "p",
			},
			arketipe: "INFP",
		},
		{
			nama: "campuran I, N, F, J",
			jawaban: map[string]string{
				"q1": "i", "q2": "i", "q3": "n", "q4": "n",
				"q5": "f", "q6": "f", "q7": "j", "q8": "j",
			},
			arketipe: "INFJ",
		},
		{
			nama: "seri diputuskan ke huruf pertama (E, S, T, J)",
			jawaban: map[string]string{
				"q1": "e", "q2": "i", "q3": "s", "q4": "n",
				"q5": "t", "q6": "f", "q7": "j", "q8": "p",
			},
			arketipe: "ESTJ",
		},
	}
	for _, k := range kasus {
		didapat, _ := skorOnboarding(leo, k.jawaban)
		if didapat != k.arketipe {
			t.Errorf("%s: dapat %q, seharusnya %q", k.nama, didapat, k.arketipe)
		}
	}
}

func TestSkorOnboardingMenyesuaikanDimensi(t *testing.T) {
	leo := zodiakLeo(t)

	// Jawaban netral: q9 memilih ILMU, rasi Leo menambahkan KARMA.
	jawaban := map[string]string{"q9": "ilmu"}
	_, dimensi := skorOnboarding(leo, jawaban)

	if dimensi["ilmu"] != 43 {
		t.Errorf("ilmu seharusnya 43 (35 + 8), dapat %d", dimensi["ilmu"])
	}
	if dimensi["karma"] != 38 {
		t.Errorf("karma seharusnya 38 (35 + 3 dari rasi Leo), dapat %d", dimensi["karma"])
	}
	if dimensi["raga"] != 35 || dimensi["harta"] != 35 || dimensi["jiwa"] != 35 {
		t.Errorf("dimensi lain seharusnya tetap 35, dapat %v", dimensi)
	}

	// Tujuan 90 hari yang ditulis sendiri ikut menggeser dimensi terkait.
	jawaban = map[string]string{"q9": "ilmu", "q10": "Ingin rajin membaca buku teknis"}
	_, dimensi = skorOnboarding(leo, jawaban)
	if dimensi["ilmu"] != 47 {
		t.Errorf("ilmu seharusnya 47 (35 + 8 + 4 dari kata 'membaca'), dapat %d", dimensi["ilmu"])
	}
}

func TestSkorOnboardingSelaluDalamBatas(t *testing.T) {
	leo := zodiakLeo(t)
	// Jawaban paling ekstrem sekaligus: pilih dimensi yang sama di q9 dan q10.
	jawaban := map[string]string{"q9": "karma", "q10": "karma"}
	_, dimensi := skorOnboarding(leo, jawaban)
	for dim, v := range dimensi {
		if v < 5 || v > 50 {
			t.Errorf("dimensi %s = %d di luar batas awal 5–50", dim, v)
		}
	}
}

// TestLevelNaikBertambah500 memastikan aturan level: 1.000 XP untuk level
// pertama, lalu bertambah 500 setiap kenaikan berikutnya.
func TestLevelNaikBertambah500(t *testing.T) {
	if got := kebutuhanLevel(1); got != 1000 {
		t.Errorf("level 1→2 butuh 1000 XP, dapat %d", got)
	}
	if got := kebutuhanLevel(2); got != 1500 {
		t.Errorf("level 2→3 butuh 1500 XP, dapat %d", got)
	}
	if got := kebutuhanLevel(3); got != 2000 {
		t.Errorf("level 3→4 butuh 2000 XP, dapat %d", got)
	}

	kasus := []struct {
		xp    int32
		level int32
	}{
		{0, 1}, {999, 1}, {1000, 2}, {2499, 2}, {2500, 3}, {4499, 3}, {4500, 4},
	}
	for _, k := range kasus {
		if got := levelForXP(k.xp); got != k.level {
			t.Errorf("levelForXP(%d) seharusnya %d, dapat %d", k.xp, k.level, got)
		}
	}

	// Kemajuan di dalam level harus konsisten dengan kebutuhan level itu.
	level, masuk, butuh := progresLevel(1200)
	if level != 2 || masuk != 200 || butuh != 1500 {
		t.Errorf("progresLevel(1200) = (%d, %d, %d), ingin (2, 200, 1500)", level, masuk, butuh)
	}
}

func TestCariJSONTerakhir(t *testing.T) {
	kasus := []struct {
		nama string
		teks string
		want string
	}{
		{
			nama: "JSON polos",
			teks: `{"archetype":"INTJ"}`,
			want: `{"archetype":"INTJ"}`,
		},
		{
			nama: "penalaran dulu lalu JSON",
			teks: "Mari kita timbang jawabannya.\nJawaban pengguna condong ke N.\n" + `{"archetype":"INFJ","dimensions":{"jiwa":55}}`,
			want: `{"archetype":"INFJ","dimensions":{"jiwa":55}}`,
		},
		{
			nama: "kurung kurawal di dalam teks",
			teks: `{"summary":"Dia menulis {ini} di jurnal","archetype":"ISTJ"}`,
			want: `{"summary":"Dia menulis {ini} di jurnal","archetype":"ISTJ"}`,
		},
		{
			nama: "pagar kode markdown",
			teks: "```json\n{\"archetype\":\"ENFP\"}\n```",
			want: `{"archetype":"ENFP"}`,
		},
	}
	for _, k := range kasus {
		didapat := cariJSONTerakhir(k.teks)
		if didapat != k.want {
			t.Errorf("%s:\n  dapat  %s\n  harap  %s", k.nama, didapat, k.want)
		}
	}
}

func TestCariJSONTerakhirTanpaJSON(t *testing.T) {
	if got := cariJSONTerakhir("Tidak ada JSON sama sekali di sini."); got != "" {
		t.Errorf("seharusnya kosong, dapat %q", got)
	}
}
