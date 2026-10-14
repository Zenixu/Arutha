package handlers

import (
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"unicode"

	"github.com/aruthtale/arutha/backend/internal/ai"
)

// minKataBukti adalah jumlah kata paling sedikit pada catatan bukti. Satu
// kalimat nyata selalu melewatinya, sedangkan "ok", "sudah", atau "beres"
// tidak pernah bisa.
const minKataBukti = 5

// periksaBuktiWajar memeriksa catatan bukti TANPA AI — penjaga yang tidak bisa
// dibohongi oleh model bahasa mana pun, karena aturannya pasti dan hasilnya
// sama setiap kali.
//
// Pemeriksaan ini berjalan SEBELUM The Arbiter dan menutup tiga celah yang
// paling sering dipakai untuk "menyelesaikan misi tanpa mengerjakan":
//
//  1. catatan tempelan yang isinya hanya salinan judul misi;
//  2. tulisan asal-asalan (huruf acak, kata diulang-ulang);
//  3. catatan terlalu pendek untuk memuat satu tindakan nyata.
//
// Mengembalikan (true, "") bila catatan lolos, atau (false, alasan) bila tidak.
func periksaBuktiWajar(proof, title, description string) (bool, string) {
	kata := pisahKata(proof)
	if len(kata) < minKataBukti {
		return false, "Catatan buktimu terlalu pendek. Ceritakan apa yang benar-benar kamu lakukan — minimal satu kalimat utuh."
	}

	unik := map[string]struct{}{}
	for _, k := range kata {
		unik[k] = struct{}{}
	}
	if len(unik)*3 < len(kata) {
		return false, "Catatan buktimu mengulang kata yang sama. Ceritakan tindakanmu dengan kalimatmu sendiri."
	}

	if adaTulisanAcak(proof) {
		return false, "Catatan buktimu terlihat asal-asalan. Tulis dengan kalimat biasa apa yang kamu lakukan."
	}

	if hanyaSalinanMisi(kata, title, description) {
		return false, "Catatanmu hanya menyalin misinya. Ceritakan apa yang benar-benar kamu lakukan."
	}

	return true, ""
}

// pisahKata memecah teks menjadi kata (huruf/angka) berhuruf kecil.
func pisahKata(teks string) []string {
	return strings.FieldsFunc(strings.ToLower(teks), func(r rune) bool {
		return !unicode.IsLetter(r) && !unicode.IsDigit(r)
	})
}

// adaTulisanAcak menandai catatan yang bukan kalimat sungguhan:
// kata tanpa huruf hidup, deretan huruf mati yang terlalu panjang, atau
// keseluruhan teks yang huruf hidupnya sedikit sekali.
func adaTulisanAcak(teks string) bool {
	for _, k := range pisahKata(teks) {
		if len(k) >= 4 && !strings.ContainsAny(k, "aeiou") {
			return true
		}
	}

	lower := strings.ToLower(teks)
	run, vokal, huruf := 0, 0, 0
	for _, r := range lower {
		if !unicode.IsLetter(r) {
			run = 0
			continue
		}
		huruf++
		if strings.ContainsRune("aeiou", r) {
			vokal++
			run = 0
			continue
		}
		run++
		if run >= 6 {
			return true
		}
	}
	// Bahasa Indonesia penuh huruf hidup (±40%). Teks yang huruf hidupnya
	// di bawah 25% hampir pasti bukan kalimat.
	return huruf >= 8 && vokal*4 < huruf
}

// hanyaSalinanMisi menandai catatan yang tidak lebih dari salinan judul atau
// deskripsi misi: kata-kata di luar kata misi hampir tidak ada.
func hanyaSalinanMisi(kata []string, title, description string) bool {
	acuan := map[string]struct{}{}
	for _, k := range pisahKata(title + " " + description) {
		acuan[k] = struct{}{}
	}
	baru := 0
	for _, k := range kata {
		if _, ada := acuan[k]; !ada {
			baru++
		}
	}
	// Tidak ada kata baru sama sekali, atau kata barunya kurang dari sepertiga.
	return baru == 0 || baru*3 < len(kata)
}

// bacaGambarBukti membaca foto bukti dari folder unggahan supaya bisa dikirim
// ke The Arbiter untuk benar-benar dilihat.
//
// Nama berkas diperiksa dengan pola ketat (hanya UUID + ekstensi gambar yang
// diizinkan), jadi permintaan tidak bisa dipakai membaca berkas lain di server.
func bacaGambarBukti(dir, url string) (ai.ImagePart, error) {
	nama := strings.TrimPrefix(url, "/uploads/")
	if !polaNamaGambar.MatchString(nama) {
		return ai.ImagePart{}, fmt.Errorf("nama gambar tidak sesuai pola")
	}

	var mime string
	switch strings.ToLower(filepath.Ext(nama)) {
	case ".jpg":
		mime = "image/jpeg"
	case ".png":
		mime = "image/png"
	case ".webp":
		mime = "image/webp"
	default:
		return ai.ImagePart{}, fmt.Errorf("jenis gambar tidak dikenal")
	}

	isi, err := os.ReadFile(filepath.Join(dir, nama))
	if err != nil {
		return ai.ImagePart{}, err
	}
	if len(isi) == 0 || len(isi) > maksUkuranGambar {
		return ai.ImagePart{}, fmt.Errorf("ukuran gambar tidak wajar")
	}
	return ai.ImagePart{MIME: mime, Data: isi}, nil
}
