package content

import (
	"testing"
	"time"
)

func TestTarotAcakSelaluKartuSah(t *testing.T) {
	total := len(All().Tarot)
	if total == 0 {
		t.Fatal("daftar tarot kosong")
	}
	terlihat := map[string]bool{}
	for i := 0; i < 500; i++ {
		kartu, nomor := TarotAcak()
		if kartu.ID == "" || kartu.Meaning == "" || kartu.Image == "" {
			t.Fatalf("kartu tidak lengkap: %+v", kartu)
		}
		if nomor < 1 || nomor > total {
			t.Fatalf("nomor di luar rentang 1..%d: %d", total, nomor)
		}
		terlihat[kartu.ID] = true
	}
	// 500 undian pada 22 kartu seharusnya menjangkau semua kartu; kalau tidak,
	// artinya undiannya tidak benar-benar acak.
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

func TestNomorHariSelisihHari(t *testing.T) {
	z := ZonaArutha()
	a := time.Date(2026, 10, 14, 9, 0, 0, 0, z)
	b := a.AddDate(0, 0, 1)
	c := a.AddDate(0, 0, 2)

	if NomorHari(b)-NomorHari(a) != 1 {
		t.Fatalf("selisih sehari tidak terbaca 1: %d", NomorHari(b)-NomorHari(a))
	}
	if NomorHari(c)-NomorHari(a) != 2 {
		t.Fatalf("selisih dua hari tidak terbaca 2: %d", NomorHari(c)-NomorHari(a))
	}
	// Tengah malam dan menjelang tengah malam harus tetap hari yang sama.
	pagi := time.Date(2026, 10, 14, 0, 5, 0, 0, z)
	malam := time.Date(2026, 10, 14, 23, 55, 0, 0, z)
	if NomorHari(pagi) != NomorHari(malam) {
		t.Fatalf("pagi dan malam hari yang sama dianggap berbeda")
	}
	// Pergantian hari terjadi tepat di tengah malam WIB, bukan UTC.
	menjelang := time.Date(2026, 10, 14, 23, 59, 0, 0, z)
	lewat := time.Date(2026, 10, 15, 0, 1, 0, 0, z)
	if NomorHari(lewat)-NomorHari(menjelang) != 1 {
		t.Fatalf("pergantian hari WIB tidak terdeteksi")
	}
}
