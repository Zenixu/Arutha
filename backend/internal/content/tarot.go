package content

import "math/rand/v2"

// BacaanTarot adalah satu kartu beserta posisinya dalam bacaan tiga kartu.
//
// Posisinya dikirim server, bukan ditulis ulang di web, supaya nama posisinya
// hanya ada di satu tempat.
type BacaanTarot struct {
	Posisi string    `json:"posisi"`
	Kartu  TarotCard `json:"kartu"`
}

// PosisiTarot adalah urutan bacaan tiga kartu: masa lalu, kini, masa depan.
var PosisiTarot = [3]string{"Masa lalu", "Kini", "Masa depan"}

// TarotUndian mengundi satu nomor undian untuk satu pengguna pada satu hari.
//
// Nomor inilah yang disimpan handler ke basis data. Seluruh bacaan hari itu —
// tiga kartu — diturunkan darinya (lihat TarotTigaKartu), jadi kartunya tetap
// sama sepanjang hari dan berganti esok hari, tanpa perlu kolom baru di tabel.
func TarotUndian() int {
	return rand.IntN(1 << 30)
}

// TarotTigaKartu menurunkan bacaan tiga kartu dari satu nomor undian.
//
// Turunannya deterministik: undian yang sama selalu menghasilkan tiga kartu
// yang sama, dengan urutan yang sama. Itulah yang membuat bacaan hari ini
// tidak berubah-ubah walau halaman dibuka berkali-kali — dan membuat kolom
// `nomor` yang sudah ada tetap cukup, tanpa migrasi.
//
// Nomor lama yang tersimpan sebagai 1..22 tetap terbaca, karena nomornya hanya
// dipakai sebagai benih pengocokan.
//
// Seperti kartu tunggal sebelumnya, bacaan ini hanya permainan singkat: ia
// tidak mengubah XP, misi, atau statistik pengguna.
func TarotTigaKartu(undian int) []BacaanTarot {
	kartu := All().Tarot
	if len(kartu) == 0 {
		return nil
	}

	// PCG butuh dua kata benih, jadi kata kedua diturunkan dari yang pertama
	// supaya satu nomor undian saja sudah cukup.
	benih := uint64(uint32(undian))
	r := rand.New(rand.NewPCG(benih, benih*0x9e3779b97f4a7c15+1))

	urut := make([]TarotCard, len(kartu))
	copy(urut, kartu)
	r.Shuffle(len(urut), func(i, j int) {
		urut[i], urut[j] = urut[j], urut[i]
	})

	// Bacaan Arutha selalu tiga kartu. Kalau daftarnya lebih pendek dari itu
	// (tidak seharusnya terjadi), yang dikirim sebanyak yang ada.
	jumlah := len(PosisiTarot)
	if len(urut) < jumlah {
		jumlah = len(urut)
	}

	bacaan := make([]BacaanTarot, jumlah)
	for i := 0; i < jumlah; i++ {
		bacaan[i] = BacaanTarot{Posisi: PosisiTarot[i], Kartu: urut[i]}
	}
	return bacaan
}
