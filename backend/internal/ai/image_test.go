package ai

import (
	"bytes"
	"image"
	"image/color"
	"image/jpeg"
	"image/png"
	"math/rand"
	"testing"
)

func TestKecilkanGambarMemperkecilDanMengubahKeJPEG(t *testing.T) {
	src := image.NewRGBA(image.Rect(0, 0, 2000, 1500))
	rng := rand.New(rand.NewSource(7))
	for y := 0; y < 1500; y++ {
		for x := 0; x < 2000; x++ {
			// Derau sungguhan supaya PNG tidak bisa dipadatkan dengan mudah —
			// meniru foto, bukan gambar berpola.
			src.Set(x, y, color.RGBA{
				R: uint8(rng.Intn(256)),
				G: uint8(rng.Intn(256)),
				B: uint8(rng.Intn(256)),
				A: 255,
			})
		}
	}
	var buf bytes.Buffer
	if err := png.Encode(&buf, src); err != nil {
		t.Fatalf("gagal menyiapkan gambar uji: %v", err)
	}
	asli := buf.Bytes()

	hasil, mime := kecilkanGambar(asli, "image/png")
	if mime != "image/jpeg" {
		t.Fatalf("mime seharusnya image/jpeg, dapat %q", mime)
	}
	if len(hasil) >= len(asli) {
		t.Fatalf("gambar tidak mengecil: %d → %d bita", len(asli), len(hasil))
	}
	img, err := jpeg.Decode(bytes.NewReader(hasil))
	if err != nil {
		t.Fatalf("hasil bukan JPEG yang sah: %v", err)
	}
	b := img.Bounds()
	if b.Dx() > sisiMaksGambar || b.Dy() > sisiMaksGambar {
		t.Fatalf("sisi terpanjang masih %dx%d (batas %d)", b.Dx(), b.Dy(), sisiMaksGambar)
	}
}

func TestKecilkanGambarMengembalikanApaAdanyaBilaTidakTerbaca(t *testing.T) {
	isi := []byte("bukan gambar sama sekali")
	hasil, mime := kecilkanGambar(isi, "image/png")
	if string(hasil) != string(isi) || mime != "image/png" {
		t.Fatalf("isi asli seharusnya dikembalikan apa adanya")
	}
}
