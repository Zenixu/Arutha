package ai

import (
	"bytes"
	"image"
	"image/jpeg"

	// Pengurai PNG didaftarkan lewat efek samping impor, sehingga image.Decode
	// bisa membaca PNG selain JPEG bawaan.
	_ "image/png"
)

// sisiMaksGambar adalah panjang sisi terpanjang foto bukti setelah diperkecil.
// Cukup untuk mengenali isi foto, tetapi jauh lebih cepat dikirim dan diperiksa
// daripada foto asli dari ponsel yang bisa berukuran beberapa megabita.
const sisiMaksGambar = 1024

// kecilkanGambar memperkecil foto bukti sebelum dikirim ke model penglihat.
//
// Foto bukti tidak perlu tajam untuk dinilai: yang perlu dikenali hanya isinya
// (orang sedang berolahraga, buku catatan, makanan, dan seterusnya). Dengan
// memperkecilnya, pemeriksaan menjadi jauh lebih cepat dan lebih jarang gagal.
// Bila gambar tidak bisa diurai, isi aslinya dikembalikan apa adanya supaya
// pemeriksaan tetap berjalan.
func kecilkanGambar(isi []byte, mime string) ([]byte, string) {
	src, _, err := image.Decode(bytes.NewReader(isi))
	if err != nil {
		return isi, mime
	}

	b := src.Bounds()
	w, h := b.Dx(), b.Dy()
	if w <= 0 || h <= 0 {
		return isi, mime
	}
	if w <= sisiMaksGambar && h <= sisiMaksGambar && mime == "image/jpeg" {
		return isi, mime
	}

	if w > sisiMaksGambar || h > sisiMaksGambar {
		if w >= h {
			h = h * sisiMaksGambar / w
			w = sisiMaksGambar
		} else {
			w = w * sisiMaksGambar / h
			h = sisiMaksGambar
		}
	}
	if w < 1 {
		w = 1
	}
	if h < 1 {
		h = 1
	}

	// Penyusutan sederhana: satu titik wakil untuk tiap kotak. Cukup untuk
	// penilaian isi foto dan tidak memerlukan pustaka tambahan.
	dst := image.NewRGBA(image.Rect(0, 0, w, h))
	for y := 0; y < h; y++ {
		sy := b.Min.Y + y*b.Dy()/h
		for x := 0; x < w; x++ {
			sx := b.Min.X + x*b.Dx()/w
			dst.Set(x, y, src.At(sx, sy))
		}
	}

	var buf bytes.Buffer
	if err := jpeg.Encode(&buf, dst, &jpeg.Options{Quality: 80}); err != nil {
		return isi, mime
	}
	if buf.Len() >= len(isi) {
		return isi, mime
	}
	return buf.Bytes(), "image/jpeg"
}
