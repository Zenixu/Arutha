package content

import "fmt"

// BobotLangka adalah peluang satu tingkat kelangkaan terundi, dalam persen.
type BobotLangka struct {
	Rarity string
	Persen float64
}

// BobotBakat menentukan peluang tiap tingkat kelangkaan.
//
// Angka Legendary (1%) dan Epic (10%) ditetapkan langsung oleh pemilik produk.
// Sisanya dibagi menurun mengikuti kelangkaannya: Common 45%, Uncommon 30%,
// Rare 14%. Jumlahnya tepat 100.
//
// Bobot ini berlaku untuk TINGKAT-nya, bukan untuk tiap bakat. Menambah satu
// bakat Legendary baru tidak mengubah peluang tingkat lain — hanya membuat
// setiap bakat Legendary lebih jarang. Kalau bobotnya dipasang per bakat,
// menambah isi katalog akan diam-diam menggeser peluang seluruh permainan.
var BobotBakat = []BobotLangka{
	{Rarity: "Common", Persen: 45},
	{Rarity: "Uncommon", Persen: 30},
	{Rarity: "Rare", Persen: 14},
	{Rarity: "Epic", Persen: 10},
	{Rarity: "Legendary", Persen: 1},
}

// UndiBakat memilih satu bakat dari `kandidat`.
//
// Dua langkah, seperti undian pada umumnya: tingkat kelangkaan diundi lebih
// dulu menurut bobotnya, baru bakat di dalam tingkat itu diundi rata.
//
// Tingkat yang tidak punya kandidat tersisa — misalnya semua bakat Legendary
// sudah dimiliki — otomatis dilewati: bobotnya dibuang dari perhitungan dan
// sisa bobot dinormalkan ulang. Tanpa itu, undian bisa berakhir kosong padahal
// masih banyak bakat yang bisa didapat.
//
// `acak` disuntikkan (bukan memanggil math/rand langsung) supaya urutan
// undiannya bisa ditentukan saat diuji.
func UndiBakat(kandidat []Talent, bobot []BobotLangka, acak func() float64) (Talent, bool) {
	if len(kandidat) == 0 {
		return Talent{}, false
	}

	perTingkat := make(map[string][]Talent, len(bobot))
	for _, t := range kandidat {
		perTingkat[t.Rarity] = append(perTingkat[t.Rarity], t)
	}

	adaTingkat := make([]BobotLangka, 0, len(bobot))
	total := 0.0
	for _, b := range bobot {
		if len(perTingkat[b.Rarity]) == 0 {
			continue
		}
		adaTingkat = append(adaTingkat, b)
		total += b.Persen
	}
	if len(adaTingkat) == 0 || total <= 0 {
		return Talent{}, false
	}

	// Langkah 1 — undi tingkatnya.
	undi := acak() * total
	pilih := adaTingkat[len(adaTingkat)-1].Rarity
	for _, b := range adaTingkat {
		undi -= b.Persen
		if undi < 0 {
			pilih = b.Rarity
			break
		}
	}

	// Langkah 2 — undi bakat di dalam tingkat itu, rata.
	isi := perTingkat[pilih]
	i := int(acak() * float64(len(isi)))
	if i < 0 {
		i = 0
	}
	if i >= len(isi) {
		i = len(isi) - 1
	}
	return isi[i], true
}

// BakatTersedia menyaring bakat yang masih boleh terundi.
//
// `terpakai` berisi bakat yang sudah dimiliki (tidak boleh didapat dua kali)
// dan bakat yang sudah dibuang pada sesi gacha yang sedang berjalan.
func BakatTersedia(semua []Talent, terpakai map[string]bool) []Talent {
	out := make([]Talent, 0, len(semua))
	for _, t := range semua {
		if terpakai[t.ID] {
			continue
		}
		out = append(out, t)
	}
	return out
}

// TalentByID mencari bakat berdasarkan id (mis. "l_polymath").
func TalentByID(id string) (Talent, bool) {
	for _, t := range world.Talents {
		if t.ID == id {
			return t, true
		}
	}
	return Talent{}, false
}

// periksaBakat memastikan katalog bakat dan tabel bobotnya tidak berselisih.
//
// Dijalankan sekali saat start: lebih baik gagal menyala daripada mengundi
// dengan peluang yang salah tanpa ada yang sadar.
func periksaBakat() {
	bobotAda := make(map[string]bool, len(BobotBakat))
	total := 0.0
	for _, b := range BobotBakat {
		if b.Persen <= 0 {
			panic(fmt.Sprintf("content: bobot %s harus lebih dari 0, ditemukan %v", b.Rarity, b.Persen))
		}
		bobotAda[b.Rarity] = true
		total += b.Persen
	}
	if total != 100 {
		panic(fmt.Sprintf("content: bobot bakat harus berjumlah 100%%, ditemukan %v", total))
	}

	perTingkat := map[string]int{}
	for _, t := range world.Talents {
		if !bobotAda[t.Rarity] {
			panic(fmt.Sprintf("content: bakat %s memakai tingkat %q yang tidak punya bobot", t.ID, t.Rarity))
		}
		perTingkat[t.Rarity]++
	}
	for _, b := range BobotBakat {
		if perTingkat[b.Rarity] == 0 {
			panic(fmt.Sprintf("content: tingkat %s punya bobot tetapi tidak punya bakat", b.Rarity))
		}
	}
}
