package content

import (
	"hash/fnv"
	"time"
)

// zonaArutha adalah zona waktu yang dipakai untuk menentukan pergantian hari
// (WIB, UTC+7). Ditulis tetap supaya tidak bergantung pada basis data zona
// waktu sistem.
var zonaArutha = time.FixedZone("WIB", 7*60*60)

// TanggalHariIni mengembalikan waktu sekarang menurut zona waktu Arutha.
func TanggalHariIni() time.Time { return time.Now().In(zonaArutha) }

// TarotHariIni memilih satu kartu Major Arcana untuk satu pengguna pada satu
// tanggal. Pilihannya bersifat deterministik — dihitung dari id pengguna dan
// tanggal, bukan dari angka acak — sehingga:
//
//   - kartu yang sama muncul sepanjang hari, walau halaman dibuka berkali-kali;
//   - kartunya berganti sendiri esok hari;
//   - tidak ada data yang perlu disimpan, jadi tidak ada perjalanan ke basis data.
//
// Kartu ini hanya permainan singkat: ia tidak mengubah XP, misi, atau statistik.
func TarotHariIni(userID string, tanggal time.Time) (TarotCard, int) {
	kartu := All().Tarot
	if len(kartu) == 0 {
		return TarotCard{}, 0
	}
	h := fnv.New32a()
	_, _ = h.Write([]byte(userID + "|" + tanggal.Format("2006-01-02")))
	nomor := int(h.Sum32() % uint32(len(kartu)))
	return kartu[nomor], nomor
}
