package content

import (
	"math/rand/v2"
	"testing"
)

func TestBobotBakatBerjumlah100(t *testing.T) {
	total := 0.0
	for _, b := range BobotBakat {
		total += b.Persen
	}
	if total != 100 {
		t.Fatalf("bobot bakat berjumlah %v, seharusnya 100", total)
	}
}

func TestBobotBakatSesuaiKeputusan(t *testing.T) {
	ingin := map[string]float64{"Legendary": 1, "Epic": 10}
	ada := map[string]float64{}
	for _, b := range BobotBakat {
		ada[b.Rarity] = b.Persen
	}
	for tingkat, persen := range ingin {
		if ada[tingkat] != persen {
			t.Errorf("bobot %s = %v%%, seharusnya %v%%", tingkat, ada[tingkat], persen)
		}
	}
}

// denganAcak membuat fungsi acak tiruan yang mengeluarkan nilai berurutan dari
// daftar, lalu mengulang dari awal. Dipakai supaya hasil undian bisa ditentukan
// persis saat diuji.
func denganAcak(nilai ...float64) func() float64 {
	i := 0
	return func() float64 {
		v := nilai[i%len(nilai)]
		i++
		return v
	}
}

func bakatUji(tingkat string, jumlah int) []Talent {
	out := make([]Talent, 0, jumlah)
	for i := 0; i < jumlah; i++ {
		out = append(out, Talent{
			ID:     tingkat + "_" + string(rune('a'+i)),
			Name:   tingkat,
			Rarity: tingkat,
		})
	}
	return out
}

func TestUndiBakatKandidatKosong(t *testing.T) {
	if _, ok := UndiBakat(nil, BobotBakat, denganAcak(0)); ok {
		t.Error("kandidat kosong seharusnya tidak menghasilkan bakat")
	}
}

// Undian memakai dua angka acak: yang pertama memilih tingkat, yang kedua
// memilih bakat di dalam tingkat itu. Karena itu tiap kasus di bawah
// mengirimkan dua angka.
func TestUndiBakatMemilihTingkatYangBenar(t *testing.T) {
	kandidat := append(
		append(bakatUji("Common", 2), bakatUji("Epic", 2)...),
		bakatUji("Legendary", 2)...,
	)

	kasus := []struct {
		nama    string
		undi    []float64
		ingin   string
		inginID string
	}{
		// Hanya tiga tingkat yang punya kandidat di sini, jadi bobotnya
		// dinormalkan ulang: total 45 + 10 + 1 = 56. Setelah dibagi 56,
		// Common menempati 0–0,804, Epic 0,804–0,982, Legendary 0,982–1.
		{"angka 0 — tingkat pertama", []float64{0, 0}, "Common", "Common_a"},
		{"angka 0,5 — masih Common", []float64{0.5, 0}, "Common", "Common_a"},
		{"angka 0,5 — bakat kedua", []float64{0.5, 0.9}, "Common", "Common_b"},
		{"tepat sebelum batas Epic", []float64{0.80, 0}, "Common", "Common_a"},
		{"masuk Epic", []float64{0.85, 0}, "Epic", "Epic_a"},
		{"masih Epic", []float64{0.95, 0}, "Epic", "Epic_a"},
		{"masuk Legendary", []float64{0.99, 0}, "Legendary", "Legendary_a"},
		{"angka tertinggi — tetap Legendary", []float64{1, 1}, "Legendary", "Legendary_b"},
	}

	for _, k := range kasus {
		got, ok := UndiBakat(kandidat, BobotBakat, denganAcak(k.undi...))
		if !ok {
			t.Fatalf("%s: undian gagal", k.nama)
		}
		if got.Rarity != k.ingin || got.ID != k.inginID {
			t.Errorf("%s: dapat %s/%s, seharusnya %s/%s",
				k.nama, got.Rarity, got.ID, k.ingin, k.inginID)
		}
	}
}

// Tingkat yang tidak punya kandidat tersisa harus dilewati, bukan menghasilkan
// undian kosong — misalnya saat semua bakat Legendary sudah dimiliki.
func TestUndiBakatMelewatiTingkatKosong(t *testing.T) {
	kandidat := bakatUji("Rare", 1)

	// Angka tertinggi sekalipun harus jatuh ke Rare, satu-satunya yang tersisa.
	for _, angka := range []float64{0, 0.5, 0.99, 1} {
		got, ok := UndiBakat(kandidat, BobotBakat, denganAcak(angka, 0))
		if !ok || got.Rarity != "Rare" {
			t.Fatalf("angka %v: dapat %v (ok=%v), seharusnya Rare", angka, got.Rarity, ok)
		}
	}
}

// Sebaran undian harus mengikuti bobotnya. Diuji dengan 200.000 undian: cukup
// banyak untuk menstabilkan hasil, cukup cepat untuk dijalankan tiap kali.
func TestUndiBakatSebaranMengikutiBobot(t *testing.T) {
	kandidat := make([]Talent, 0, 43)
	for _, b := range BobotBakat {
		kandidat = append(kandidat, bakatUji(b.Rarity, 6)...)
	}

	const jumlah = 200_000
	rng := rand.New(rand.NewPCG(2027, 10))
	hitung := map[string]int{}
	for i := 0; i < jumlah; i++ {
		b, ok := UndiBakat(kandidat, BobotBakat, rng.Float64)
		if !ok {
			t.Fatal("undian gagal di tengah pengujian sebaran")
		}
		hitung[b.Rarity]++
	}

	// Toleransi 1 poin persen: pada 200.000 undian, simpangan bakunya jauh di
	// bawah itu untuk tingkat yang peluangnya besar. Untuk Legendary (1%)
	// toleransinya lebih ketat supaya "1 persen" benar-benar diuji.
	for _, b := range BobotBakat {
		dapat := float64(hitung[b.Rarity]) / jumlah * 100
		toleransi := 1.0
		if b.Persen <= 2 {
			toleransi = 0.3
		}
		if selisih := dapat - b.Persen; selisih > toleransi || selisih < -toleransi {
			t.Errorf("%s terundi %.2f%%, seharusnya %.2f%% (toleransi %.1f)",
				b.Rarity, dapat, b.Persen, toleransi)
		}
	}
}

func TestBakatTersediaMenyaring(t *testing.T) {
	semua := []Talent{
		{ID: "a", Rarity: "Common"},
		{ID: "b", Rarity: "Rare"},
		{ID: "c", Rarity: "Legendary"},
	}
	hasil := BakatTersedia(semua, map[string]bool{"b": true})
	if len(hasil) != 2 {
		t.Fatalf("tersisa %d bakat, seharusnya 2", len(hasil))
	}
	for _, b := range hasil {
		if b.ID == "b" {
			t.Error("bakat yang sudah terpakai masih ikut terundi")
		}
	}
}

// Katalog sungguhan harus lolos pemeriksaan yang dijalankan saat start; kalau
// tidak, init() sudah panic dan tes ini tidak akan pernah berjalan.
func TestKatalogBakatCocokDenganBobot(t *testing.T) {
	perTingkat := map[string]int{}
	for _, b := range All().Talents {
		perTingkat[b.Rarity]++
	}
	for _, b := range BobotBakat {
		if perTingkat[b.Rarity] == 0 {
			t.Errorf("tingkat %s punya bobot tetapi tidak punya bakat", b.Rarity)
		}
	}
	if len(All().Talents) != 43 {
		t.Errorf("katalog bakat berisi %d, seharusnya 43", len(All().Talents))
	}
}
