package content

import "encoding/json"

// MisiTambahan adalah satu misi tambahan ringan yang diberikan ketika misi
// harian terlewat (keputusan #71).
//
// Misi tambahan sengaja TIDAK berat: semuanya bisa selesai dalam sekitar lima
// menit dan tidak menuntut alat apa pun. Tujuannya mengembalikan pengguna ke
// kebiasaan kecil, bukan menghukum — jadi hadiahnya juga kecil dan dimensinya
// mengikuti dimensi misi yang terlewat, supaya pengguna bisa memperbaiki
// dimensi itu tanpa merasa dihukum dua kali.
type MisiTambahan struct {
	Judul     string `json:"judul"`
	Deskripsi string `json:"deskripsi"`
	XP        int    `json:"xp"`
}

// xpMisiTambahan — hadiah misi tambahan, kecil dan seragam supaya tidak
// menjadi cara cepat mengumpulkan XP.
const xpMisiTambahan = 15

// misiTambahanRingan adalah kumpulan misi tambahan. Semuanya bisa dikerjakan
// tanpa alat, di dalam rumah, dan tidak memerlukan biaya.
var misiTambahanRingan = []MisiTambahan{
	{
		Judul:     "Tarik napas dalam tiga menit",
		Deskripsi: "Duduk tenang, tarik napas empat detik, tahan empat detik, lalu buang empat detik. Ulangi lima kali tanpa memegang ponsel.",
		XP:        xpMisiTambahan,
	},
	{
		Judul:     "Minum air putih enam gelas",
		Deskripsi: "Selesaikan enam gelas air putih hari ini, sedikit-sedikit saja tidak apa-apa.",
		XP:        xpMisiTambahan,
	},
	{
		Judul:     "Rapikan meja kerja lima menit",
		Deskripsi: "Singkirkan lima barang yang tidak perlu dari meja kerjamu, cukup lima menit.",
		XP:        xpMisiTambahan,
	},
	{
		Judul:     "Jalan santai sepuluh menit",
		Deskripsi: "Keluar sebentar lalu jalan santai tanpa target jarak. Yang penting badan bergerak.",
		XP:        xpMisiTambahan,
	},
	{
		Judul:     "Tulis satu hal yang kamu syukuri",
		Deskripsi: "Tulis satu kalimat tentang hal baik yang terjadi hari ini, sekecil apa pun itu.",
		XP:        xpMisiTambahan,
	},
	{
		Judul:     "Sapa satu orang hari ini",
		Deskripsi: "Kirim pesan singkat ke satu orang yang sudah lama tidak kamu kabari. Cukup menanyakan kabarnya.",
		XP:        xpMisiTambahan,
	},
	{
		Judul:     "Baca tiga halaman",
		Deskripsi: "Baca tiga halaman apa saja — buku, artikel, atau catatan lama. Tidak harus selesai.",
		XP:        xpMisiTambahan,
	},
	{
		Judul:     "Bereskan satu sudut kamar",
		Deskripsi: "Pilih satu sudut kecil kamarmu dan rapikan selama lima menit saja.",
		XP:        xpMisiTambahan,
	},
}

// kandidatMisiTambahanJSON adalah daftar di atas dalam bentuk JSON. Dihitung
// sekali saat program mulai karena isinya tidak pernah berubah, dan dipakai
// server untuk memilih SATU misi tambahan langsung di dalam kueri sapuan
// (tidak perlu perjalanan tambahan ke database).
var kandidatMisiTambahanJSON = func() string {
	b, err := json.Marshal(misiTambahanRingan)
	if err != nil {
		// Tidak mungkin terjadi: seluruh isinya string dan bilangan.
		return "[]"
	}
	return string(b)
}()

// KandidatMisiTambahan mengembalikan daftar misi tambahan sebagai JSON untuk
// kueri sapuan misi harian yang terlewat.
func KandidatMisiTambahan() string { return kandidatMisiTambahanJSON }

// MisiTambahanRingan mengembalikan salinan daftar misi tambahan — dipakai
// pengujian dan dokumentasi supaya isinya bisa diperiksa tanpa menyalin.
func MisiTambahanRingan() []MisiTambahan {
	out := make([]MisiTambahan, len(misiTambahanRingan))
	copy(out, misiTambahanRingan)
	return out
}
