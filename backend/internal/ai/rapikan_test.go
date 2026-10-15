package ai

import "testing"

func TestRapikanBalasan(t *testing.T) {
	kasus := []struct {
		nama   string
		masuk  string
		keluar string
	}{
		{
			nama:   "tanda pisah panjang jadi koma",
			masuk:  "Loop itu—konsep yang sama—di semua bahasa.",
			keluar: "Loop itu, konsep yang sama, di semua bahasa.",
		},
		{
			nama:   "rentang angka tetap pakai tanda hubung",
			masuk:  "Sisihkan 10–20 menit aja.",
			keluar: "Sisihkan 10-20 menit aja.",
		},
		{
			nama:   "judul markdown dibuang penandanya",
			masuk:  "### Langkah\n\nMulai dari yang kecil.",
			keluar: "Langkah\n\nMulai dari yang kecil.",
		},
		{
			nama:   "butir bintang jadi tanda hubung",
			masuk:  "* Potong jadi tiga\n* Mulai dari yang gampang",
			keluar: "- Potong jadi tiga\n- Mulai dari yang gampang",
		},
		{
			nama:   "tanda kutip melengkung disamakan",
			masuk:  "Katanya “mulai aja dulu”, gitu.",
			keluar: "Katanya \"mulai aja dulu\", gitu.",
		},
		{
			nama:   "spasi tak-terpisah jadi spasi biasa",
			masuk:  "10\u00a0menit\u00a0aja",
			keluar: "10 menit aja",
		},
		{
			nama:   "baris kosong beruntun dirapatkan",
			masuk:  "Satu.\n\n\n\nDua.",
			keluar: "Satu.\n\nDua.",
		},
		{
			nama:   "tanda hubung non-putus jadi biasa",
			masuk:  "To\u2011do list kecil",
			keluar: "To-do list kecil",
		},
		{
			nama:   "tanda seru beruntun jadi satu",
			masuk:  "Ayo mulai!!!",
			keluar: "Ayo mulai!",
		},
		{
			nama:   "elipsis satu karakter jadi tiga titik",
			masuk:  "Coba dulu\u2026",
			keluar: "Coba dulu...",
		},
		{
			nama:   "teks kosong dibiarkan kosong",
			masuk:  "",
			keluar: "",
		},
	}

	for _, k := range kasus {
		t.Run(k.nama, func(t *testing.T) {
			hasil := RapikanBalasan(k.masuk)
			if hasil != k.keluar {
				t.Errorf("\nmasuk : %q\nharap : %q\ndapat : %q", k.masuk, k.keluar, hasil)
			}
		})
	}
}

// TestRapikanBalasanBlokKodeUtuh memastikan kode tidak ikut diubah: mengganti
// tanda hubung atau tanda kutip di dalam kode bisa mengubah artinya.
func TestRapikanBalasanBlokKodeUtuh(t *testing.T) {
	masuk := "Coba ini:\n\n```go\nx := a—b // “kode”\n```\n\nSisanya—aman."
	harap := "Coba ini:\n\n```go\nx := a—b // “kode”\n```\n\nSisanya, aman."
	dapat := RapikanBalasan(masuk)
	if dapat != harap {
		t.Errorf("\nharap : %q\ndapat : %q", harap, dapat)
	}
}
