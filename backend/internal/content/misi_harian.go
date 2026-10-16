package content

import (
	"math/rand/v2"
	"sort"
)

// MisiHarian adalah satu misi harian yang disusun server untuk satu hari.
//
// Bentuknya sengaja sama dengan misi bawaan (`misiBawaan` di handlers) supaya
// bisa ditulis lewat jalur yang sama — satu nilai JSON ke `CreateQuestsBulk`.
type MisiHarian struct {
	Judul     string `json:"judul"`
	Deskripsi string `json:"deskripsi"`
	Jenis     string `json:"jenis"`
	Dimensi   string `json:"dimensi"`
	XP        int    `json:"xp"`
}

// JumlahMisiHarian — berapa misi harian yang diberikan setiap hari.
//
// Delapan, dan pembagiannya condong ke dimensi yang paling rendah: yang paling
// rendah dapat 3, yang kedua 2, sisanya 1 masing-masing (3+2+1+1+1 = 8). Jadi
// pengguna yang ILMU-nya tertinggal akan lebih banyak menerima misi ILMU —
// itulah yang diminta pemilik produk: misi harian disusun dari statistik yang
// paling rendah.
const JumlahMisiHarian = 8

// bobotDimensi menentukan berapa misi yang diterima tiap peringkat dimensi,
// dari yang paling rendah nilainya ke yang paling tinggi.
var bobotDimensi = [5]int{3, 2, 1, 1, 1}

// misiHarianPerDimensi adalah kumpulan misi harian untuk tiap dimensi.
//
// Semuanya bisa dikerjakan dalam satu hari tanpa alat khusus dan tanpa biaya,
// sama seperti misi bawaan — supaya tidak ada pengguna yang terhalang hanya
// karena tidak punya perlengkapan. Tiap dimensi punya enam pilihan, jadi
// delapan misi yang dipilih setiap hari masih berganti-ganti dari hari ke hari.
var misiHarianPerDimensi = map[string][]MisiHarian{
	"jiwa": {
		{Judul: "Duduk diam sepuluh menit", Deskripsi: "Cari tempat sepi, duduk diam sepuluh menit. Taruh ponsel jauh-jauh — cuma napas dan sekitarmu.", XP: 25},
		{Judul: "Tulis tiga hal yang kamu syukuri", Deskripsi: "Catat tiga hal baik yang terjadi hari ini, sekecil apa pun itu.", XP: 30},
		{Judul: "Jurnal tiga baris sebelum tidur", Deskripsi: "Sebelum tidur, tulis tiga baris saja: apa yang terjadi, apa yang kamu rasa, apa yang kamu syukuri.", XP: 25},
		{Judul: "Napas 4-7-8 lima menit", Deskripsi: "Tarik napas empat detik, tahan tujuh detik, buang delapan detik. Ulangi sepuluh kali.", XP: 25},
		{Judul: "Matikan ponsel satu jam sebelum tidur", Deskripsi: "Simpan ponsel di luar jangkauan satu jam sebelum tidur, lalu lakukan hal tenang tanpa layar.", XP: 35},
		{Judul: "Ceritakan satu perasaan hari ini", Deskripsi: "Ceritakan satu hal yang kamu rasakan hari ini ke orang yang kamu percaya — boleh singkat.", XP: 35},
	},
	"raga": {
		{Judul: "Jalan cepat 20 menit", Deskripsi: "Berjalan kaki 20 menit tanpa distraksi untuk menjaga kebugaran.", XP: 35},
		{Judul: "Peregangan sepuluh menit", Deskripsi: "Setelah bangun atau sebelum tidur, regangkan badan sepuluh menit — leher, punggung, kaki.", XP: 25},
		{Judul: "Dua puluh push-up", Deskripsi: "Dua puluh push-up hari ini. Boleh dicicil lima-lima, yang penting selesai.", XP: 30},
		{Judul: "Minum delapan gelas air", Deskripsi: "Selesaikan delapan gelas air putih hari ini, sedikit-sedikit saja tidak apa-apa.", XP: 25},
		{Judul: "Tidur sebelum jam sebelas", Deskripsi: "Masuk kamar dan tidur sebelum jam 23.00 supaya badanmu benar-benar pulih.", XP: 35},
		{Judul: "Naik tangga, bukan lift", Deskripsi: "Hari ini pilih tangga setiap kali kamu berpindah lantai. Kalau tidak ada tangga, jalan kaki keliling sepuluh menit.", XP: 25},
	},
	"harta": {
		{Judul: "Catat pengeluaran hari ini", Deskripsi: "Tulis semua pengeluaran hari ini, sekecil apa pun. Cukup di catatan ponsel.", XP: 25},
		{Judul: "Sisihkan sepuluh persen hari ini", Deskripsi: "Dari uang yang kamu bawa hari ini, sisihkan sepuluh persen ke tempat tabungan — berapa pun jumlahnya.", XP: 35},
		{Judul: "Bawa bekal, tidak jajan di luar", Deskripsi: "Siapkan makanan atau minuman dari rumah supaya tidak membeli di luar hari ini.", XP: 30},
		{Judul: "Periksa satu langganan", Deskripsi: "Buka satu langganan yang kamu bayar dan tanyakan: masih dipakai tidak? Hentikan kalau tidak.", XP: 30},
		{Judul: "Bandingkan harga sebelum membeli", Deskripsi: "Sebelum membeli satu barang hari ini, bandingkan dulu harganya di dua tempat.", XP: 25},
		{Judul: "Hitung sisa uang dan rencanakan", Deskripsi: "Hitung sisa uangmu sekarang, lalu tentukan batas pengeluaran sampai akhir pekan.", XP: 35},
	},
	"ilmu": {
		{Judul: "Baca buku sepuluh halaman", Deskripsi: "Lanjutkan bacaanmu minimal sepuluh halaman hari ini.", XP: 35},
		{Judul: "Pelajari satu hal baru lima belas menit", Deskripsi: "Luangkan lima belas menit mempelajari satu hal yang belum kamu kuasai — apa saja.", XP: 30},
		{Judul: "Tulis satu hal yang kamu pelajari", Deskripsi: "Tulis satu hal yang kamu pelajari hari ini dengan kata-katamu sendiri. Tiga baris cukup.", XP: 25},
		{Judul: "Kerjakan satu latihan keterampilan", Deskripsi: "Kerjakan satu latihan untuk keterampilan yang sedang kamu asah — soal, kode, alat musik, atau bahasa.", XP: 30},
		{Judul: "Ringkas tiga poin dari satu video", Deskripsi: "Tonton satu video edukasi, lalu tulis tiga poin yang menurutmu paling berguna.", XP: 30},
		{Judul: "Ajarkan satu hal ke orang lain", Deskripsi: "Jelaskan satu hal yang kamu pahami ke orang lain — teman, adik, atau siapa pun. Mengajar itu menguatkan ingatan.", XP: 35},
	},
	"karma": {
		{Judul: "Bantu satu orang hari ini", Deskripsi: "Lakukan satu kebaikan kecil untuk orang di sekitarmu, tanpa diminta.", XP: 35},
		{Judul: "Ucapkan terima kasih dengan tulus", Deskripsi: "Cari satu orang yang pantas kamu terima kasihi hari ini, lalu ucapkan langsung — bukan sekadar lewat pesan.", XP: 25},
		{Judul: "Beri satu pujian yang jujur", Deskripsi: "Puji satu hal nyata dari seseorang hari ini. Sebutkan apa persisnya yang bagus.", XP: 25},
		{Judul: "Rapikan satu tempat bersama", Deskripsi: "Rapikan satu tempat yang bukan cuma milikmu — dapur, ruang kelas, atau ruang kerja bersama.", XP: 30},
		{Judul: "Hubungi satu teman lama", Deskripsi: "Sapa dan tanyakan kabar seseorang yang sudah lama tidak kamu hubungi.", XP: 35},
		{Judul: "Sisihkan sedikit untuk berbagi", Deskripsi: "Sisihkan sedikit rezekimu hari ini untuk orang yang membutuhkan — berapa pun, yang penting ikhlas.", XP: 30},
	},
}

// urutanDimensi tetap, dipakai sebagai pemecah seri supaya hasilnya selalu
// sama untuk nilai dimensi yang sama.
var urutanDimensi = []string{"jiwa", "raga", "harta", "ilmu", "karma"}

// MisiHarianHariIni menyusun misi harian untuk satu hari.
//
// `nilai` adalah lima nilai dimensi pengguna dan `benih` adalah angka yang
// tetap untuk satu pengguna pada satu hari (dihitung pemanggil). Dua sifat yang
// dijaga:
//
//   - **Condong ke dimensi terendah.** Dimensi diurutkan dari nilai terkecil,
//     lalu tiap peringkat menerima misi sebanyak `bobotDimensi` — yang terendah
//     paling banyak. Ini yang membuat pengguna yang ILMU-nya tertinggal lebih
//     sering menerima misi ILMU.
//   - **Tetap sepanjang hari.** Pemilihan misinya memakai pengocokan ber-benih,
//     jadi benih yang sama selalu menghasilkan daftar yang sama — daftarnya
//     tidak berubah-ubah walau halaman dibuka berkali-kali, dan berganti besok
//     karena benihnya ikut tanggal.
func MisiHarianHariIni(nilai map[string]int, benih uint64) []MisiHarian {
	urut := make([]string, len(urutanDimensi))
	copy(urut, urutanDimensi)

	// Dari nilai terkecil ke terbesar. Seri dipecah oleh urutan tetap di atas
	// supaya hasilnya tidak bergantung pada urutan map.
	sort.SliceStable(urut, func(i, j int) bool { return nilai[urut[i]] < nilai[urut[j]] })

	r := rand.New(rand.NewPCG(benih, benih*0x9e3779b97f4a7c15+1))

	hasil := make([]MisiHarian, 0, JumlahMisiHarian)
	for peringkat, dimensi := range urut {
		bobot := 1
		if peringkat < len(bobotDimensi) {
			bobot = bobotDimensi[peringkat]
		}

		pilihan := misiHarianPerDimensi[dimensi]
		if bobot > len(pilihan) {
			bobot = len(pilihan)
		}

		// Salinan dikocok lalu diambil sebanyak bobotnya, jadi tidak ada misi
		// yang muncul dua kali dalam satu hari.
		kocok := make([]MisiHarian, len(pilihan))
		copy(kocok, pilihan)
		r.Shuffle(len(kocok), func(a, b int) { kocok[a], kocok[b] = kocok[b], kocok[a] })

		for i := 0; i < bobot; i++ {
			misi := kocok[i]
			// Dimensi dan jenis diisi di sini: di dalam kolam keduanya tidak
			// ditulis, karena kolamnya sudah dikelompokkan per dimensi —
			// menuliskannya berulang di tiap entri hanya menambah tempat yang
			// bisa lupa diperbarui.
			misi.Jenis = "daily"
			misi.Dimensi = dimensi
			hasil = append(hasil, misi)
		}
	}
	return hasil
}

// KandidatMisiHarian mengembalikan seluruh isi kolam misi harian — dipakai
// pengujian dan dokumentasi supaya isinya bisa diperiksa tanpa menyalin.
func KandidatMisiHarian() map[string][]MisiHarian {
	out := make(map[string][]MisiHarian, len(misiHarianPerDimensi))
	for dimensi, daftar := range misiHarianPerDimensi {
		salinan := make([]MisiHarian, len(daftar))
		copy(salinan, daftar)
		out[dimensi] = salinan
	}
	return out
}
