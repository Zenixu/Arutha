package handlers

import "testing"

func TestNormalisasiKategoriPapan(t *testing.T) {
	kasus := []struct {
		nama    string
		diminta string
		harapan string
		catatan string
	}{
		{"kosong jatuh ke bawaan", "", "level", "permintaan tanpa kategori"},
		{"spasi saja jatuh ke bawaan", "   ", "level", "spasi tidak dianggap kategori"},
		{"kategori bawaan", "level", "level", ""},
		{"huruf besar dirapikan", "RAGA", "raga", "kategori tidak peka huruf besar/kecil"},
		{"spasi di ujung dibuang", "  jiwa  ", "jiwa", ""},
		{"kategori tidak dikenal jatuh ke bawaan", "ngawur", "level", "tautan lama tetap berguna"},
		{"xp bukan kategori", "xp", "level", "urutan total XP tetap bernama level"},
	}

	for _, k := range kasus {
		t.Run(k.nama, func(t *testing.T) {
			if dapat := normalisasiKategoriPapan(k.diminta); dapat != k.harapan {
				t.Fatalf("normalisasiKategoriPapan(%q) = %q, ingin %q (%s)",
					k.diminta, dapat, k.harapan, k.catatan)
			}
		})
	}
}

func TestBatasPapan(t *testing.T) {
	kasus := []struct {
		nama    string
		diminta int
		harapan int32
	}{
		{"nol jadi bawaan", 0, 20},
		{"negatif jadi bawaan", -5, 20},
		{"satu diterima", 1, 1},
		{"bawaan", 20, 20},
		{"batas atas diterima", 100, 100},
		{"di atas batas atas jadi bawaan", 101, 20},
		{"jauh di atas batas jadi bawaan", 5000, 20},
	}

	for _, k := range kasus {
		t.Run(k.nama, func(t *testing.T) {
			if dapat := batasPapan(k.diminta); dapat != k.harapan {
				t.Fatalf("batasPapan(%d) = %d, ingin %d", k.diminta, dapat, k.harapan)
			}
		})
	}
}
