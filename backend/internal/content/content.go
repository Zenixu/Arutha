// Package content memuat data dunia Arutha (rasi bintang, arketipe, bakat,
// tarot, dan Codex) dari berkas JSON yang ditanam ke dalam biner.
//
// Data ini adalah sumber kebenaran tunggal: server memakainya untuk menghitung
// rasi bintang dari tanggal lahir, menyusun prompt AI, dan memberi buff XP;
// klien memakainya lewat endpoint GET /codex sehingga tidak ada data ganda.
package content

import (
	"embed"
	"encoding/json"
	"fmt"
	"time"
)

//go:embed data/*.json
var files embed.FS

// Zodiac adalah satu rasi bintang (12 tanda).
type Zodiac struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Element     string `json:"element"`
	Icon        string `json:"icon"`
	StartMonth  int    `json:"startMonth"`
	StartDay    int    `json:"startDay"`
	EndMonth    int    `json:"endMonth"`
	EndDay      int    `json:"endDay"`
	Description string `json:"description"`
	Buff        string `json:"buff"`
	RPGEffect   string `json:"rpgEffect"`
	// Arti menjelaskan sifat rasi bintang ini dengan bahasa sehari-hari,
	// supaya pengguna yang belum terbiasa dengan istilah astrologi tetap paham.
	Arti      string  `json:"arti"`
	Dimension string  `json:"dimension"` // dimensi yang mendapat buff XP
	XPBoost   float64 `json:"xpBoost"`   // mis. 0.10 = +10%
}

// Archetype adalah satu arketipe kepribadian (16 tipe).
type Archetype struct {
	ID     string `json:"id"`
	Title  string `json:"title"`
	Group  string `json:"group"`
	Color  string `json:"color"`
	Bg     string `json:"bg"`
	Border string `json:"border"`
	Desc   string `json:"desc"`
	// Arti menjelaskan tipe ini dengan bahasa sehari-hari.
	Arti string `json:"arti"`
}

// Talent adalah satu bakat yang bisa dimiliki pengguna.
//
// Sebuah bakat memberi SALAH SATU dari dua jenis bonus, tidak keduanya:
// XPBoost menambah XP yang didapat, StatBoost menambah laju kenaikan satu
// dimensi. Karena itu keduanya penunjuk — bakat yang tidak memakai salah
// satunya tidak mengirim kolom kosong ke klien.
type Talent struct {
	ID        string           `json:"id"`
	Name      string           `json:"name"`
	Desc      string           `json:"desc"`
	Rarity    string           `json:"rarity"`
	XPBoost   *TalentXPBoost   `json:"xpBoost,omitempty"`
	StatBoost *TalentStatBoost `json:"statBoost,omitempty"`
}

// TalentXPBoost adalah bonus XP milik sebuah bakat.
type TalentXPBoost struct {
	// Condition membatasi kapan bonus berlaku: ALWAYS, MORNING, NIGHT,
	// STREAK_3, atau STREAK_7.
	Condition string  `json:"condition"`
	Value     float64 `json:"value"`
}

// TalentStatBoost adalah bonus laju satu dimensi milik sebuah bakat.
type TalentStatBoost struct {
	// Stat adalah nama dimensi: JIWA, RAGA, HARTA, ILMU, atau KARMA.
	Stat  string  `json:"stat"`
	Value float64 `json:"value"`
}

// TarotCard adalah satu kartu Major Arcana.
type TarotCard struct {
	ID      string `json:"id"`
	Name    string `json:"name"`
	Meaning string `json:"meaning"`
	Image   string `json:"image"`
}

// Codex adalah ensiklopedia aturan & koleksi dunia Arutha.
//
// Selain empat bagian utama, Codex membawa dua bagian bantu yang membuatnya
// mudah dipakai orang awam: Glosarium (arti istilah yang sering muncul) dan
// CaraPakai (langkah singkat memakai halaman Codex).
type Codex struct {
	CaraPakai    []string     `json:"caraPakai"`
	Glosarium    []CodexEntry `json:"glosarium"`
	Dimensions   []CodexEntry `json:"dimensions"`
	Rules        []CodexEntry `json:"rules"`
	MysticItems  []CodexEntry `json:"mysticItems"`
	Achievements []CodexEntry `json:"achievements"`
}

// CodexEntry adalah satu kartu penjelasan di dalam Codex.
type CodexEntry struct {
	ID       string `json:"id,omitempty"`
	Title    string `json:"title,omitempty"`
	Name     string `json:"name,omitempty"`
	Desc     string `json:"desc,omitempty"`
	Examples string `json:"examples,omitempty"`
	// Arti adalah penjelasan sehari-hari: apa gunanya hal ini untuk pengguna.
	Arti    string `json:"arti,omitempty"`
	IconKey string `json:"iconKey,omitempty"`
	Rarity  string `json:"rarity,omitempty"`
	Color   string `json:"color,omitempty"`
	Bg      string `json:"bg,omitempty"`
	Border  string `json:"border,omitempty"`
}

// World adalah keseluruhan data dunia yang sudah dimuat.
type World struct {
	Zodiacs    []Zodiac
	Archetypes []Archetype
	Talents    []Talent
	Tarot      []TarotCard
	Codex      Codex
}

var world World

func init() {
	must := func(name string, dst any) {
		raw, err := files.ReadFile("data/" + name)
		if err != nil {
			panic(fmt.Sprintf("content: gagal membaca %s: %v", name, err))
		}
		if err := json.Unmarshal(raw, dst); err != nil {
			panic(fmt.Sprintf("content: %s tidak valid: %v", name, err))
		}
	}
	must("zodiacs.json", &world.Zodiacs)
	must("archetypes.json", &world.Archetypes)
	must("talents.json", &world.Talents)
	must("tarot.json", &world.Tarot)
	must("codex.json", &world.Codex)

	if len(world.Zodiacs) != 12 {
		panic(fmt.Sprintf("content: zodiak harus 12, ditemukan %d", len(world.Zodiacs)))
	}
	if len(world.Archetypes) != 16 {
		panic(fmt.Sprintf("content: arketipe harus 16, ditemukan %d", len(world.Archetypes)))
	}

	// Katalog bakat dan tabel bobotnya harus cocok — lihat bakat.go.
	periksaBakat()
}

// All mengembalikan seluruh data dunia (salinan dangkal, aman untuk dibaca).
func All() World { return world }

// ZodiacByID mencari rasi bintang berdasarkan id (mis. "leo").
func ZodiacByID(id string) (Zodiac, bool) {
	for _, z := range world.Zodiacs {
		if z.ID == id {
			return z, true
		}
	}
	return Zodiac{}, false
}

// ArchetypeByID mencari arketipe berdasarkan id (mis. "INTJ").
func ArchetypeByID(id string) (Archetype, bool) {
	for _, a := range world.Archetypes {
		if a.ID == id {
			return a, true
		}
	}
	return Archetype{}, false
}

// ZodiacForDate menentukan rasi bintang dari tanggal lahir.
//
// Rentang Capricorn melewati pergantian tahun (22 Des – 19 Jan), jadi
// pengecekan memakai rentang yang boleh "melingkar".
func ZodiacForDate(t time.Time) (Zodiac, bool) {
	m, d := int(t.Month()), t.Day()
	for _, z := range world.Zodiacs {
		start := z.StartMonth*100 + z.StartDay
		end := z.EndMonth*100 + z.EndDay
		cur := m*100 + d
		if start <= end {
			if cur >= start && cur <= end {
				return z, true
			}
			continue
		}
		// Melingkar (mis. Capricorn): 22/12 … 31/12 atau 01/01 … 19/01.
		if cur >= start || cur <= end {
			return z, true
		}
	}
	return Zodiac{}, false
}

// ZodiacForBirthDateString membaca tanggal "2006-01-02" lalu menentukan rasi bintang.
func ZodiacForBirthDateString(s string) (Zodiac, bool) {
	t, err := time.Parse("2006-01-02", s)
	if err != nil {
		return Zodiac{}, false
	}
	return ZodiacForDate(t)
}
