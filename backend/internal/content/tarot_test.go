package content

import (
	"strconv"
	"testing"
	"time"
)

func TestTarotHariIniDeterministik(t *testing.T) {
	tanggal := time.Date(2026, 10, 14, 9, 0, 0, 0, zonaArutha)
	a, na := TarotHariIni("user-1", tanggal)
	b, nb := TarotHariIni("user-1", tanggal)
	if a.ID != b.ID || na != nb {
		t.Fatalf("kartu tidak stabil: %s/%d vs %s/%d", a.ID, na, b.ID, nb)
	}
	if a.ID == "" || a.Meaning == "" {
		t.Fatalf("kartu tidak lengkap: %+v", a)
	}
	// Tanggal berbeda tetap harus menghasilkan kartu yang sah.
	besok, _ := TarotHariIni("user-1", tanggal.AddDate(0, 0, 1))
	if besok.ID == "" {
		t.Fatal("kartu besok kosong")
	}
}

func TestTarotHariIniMenjangkauSemuaKartu(t *testing.T) {
	tanggal := time.Date(2026, 10, 14, 9, 0, 0, 0, zonaArutha)
	total := len(All().Tarot)
	if total == 0 {
		t.Fatal("daftar tarot kosong")
	}
	terlihat := map[string]bool{}
	for i := 0; i < 500; i++ {
		kartu, nomor := TarotHariIni("pengguna-"+strconv.Itoa(i), tanggal)
		if nomor < 0 || nomor >= total {
			t.Fatalf("nomor di luar rentang: %d (total %d)", nomor, total)
		}
		terlihat[kartu.ID] = true
	}
	if len(terlihat) != total {
		t.Fatalf("hanya %d dari %d kartu yang bisa muncul", len(terlihat), total)
	}
}

func TestTanggalHariIniZonaWIB(t *testing.T) {
	_, offset := TanggalHariIni().Zone()
	if offset != 7*60*60 {
		t.Fatalf("zona waktu bukan WIB: offset %d detik", offset)
	}
}
