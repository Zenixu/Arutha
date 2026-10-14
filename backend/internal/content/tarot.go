package content

import "math/rand/v2"

// TarotAcak mengundi satu kartu Major Arcana beserta nomor tampilannya (1..22).
//
// Undian dilakukan sekali untuk satu pengguna pada satu hari: hasilnya
// disimpan handler di basis data, sehingga kartu yang sama muncul lagi
// sepanjang hari dan berganti esok hari, walau halaman dibuka berkali-kali.
//
// Kartu ini hanya permainan singkat: ia tidak mengubah XP, misi, atau
// statistik pengguna.
func TarotAcak() (TarotCard, int) {
	kartu := All().Tarot
	if len(kartu) == 0 {
		return TarotCard{}, 0
	}
	nomor := rand.IntN(len(kartu))
	return kartu[nomor], nomor + 1
}
