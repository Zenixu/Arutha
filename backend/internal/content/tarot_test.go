package content

import (
	"testing"
	"time"
)

// Bacaan harus selalu tiga kartu berbeda yang lengkap, sebanyak apa pun
// undiannya — dan undian yang sama harus menghasilkan bacaan yang sama persis,
// karena itulah yang membuat kartu hari ini tidak berubah-ubah.
func TestTarotTigaKartuSahDanTetap(t *testing.T) {
	total := len(All().Tarot)
	if total < 3 {
		t.Fatalf("daftar tarot terlalu pendek: %d kartu", total)
	}

	for i := 0; i < 300; i++ {
		undian := TarotUndian()
		bacaan := TarotTigaKartu(undian)

		if len(bacaan) != len(PosisiTarot) {
			t.Fatalf("undian %d menghasilkan %d kartu, harusnya %d", undian, len(bacaan), len(PosisiTarot))
		}

		terlihat := map[string]bool{}
		for posisi, b := range bacaan {
			if b.Posisi != PosisiTarot[posisi] {
				t.Fatalf("posisi ke-%d salah: %q", posisi, b.Posisi)
			}
			k := b.Kartu
			if k.ID == "" || k.Name == "" || k.Meaning == "" || k.Image == "" {
				t.Fatalf("kartu tidak lengkap: %+v", k)
			}
			if terlihat[k.ID] {
				t.Fatalf("kartu %q muncul dua kali dalam satu bacaan", k.ID)
			}
			terlihat[k.ID] = true
		}

		// Undian yang sama, bacaan yang sama — urutannya pun sama.
		ulang := TarotTigaKartu(undian)
		for posisi := range bacaan {
			if bacaan[posisi].Kartu.ID != ulang[posisi].Kartu.ID {
				t.Fatalf("undian %d tidak konsisten di posisi %d", undian, posisi)
			}
		}
	}
}

// Undian yang berbeda harus benar-benar menyentuh seluruh dek, bukan berkutat
// di beberapa kartu yang sama.
func TestTarotTigaKartuMenjangkauSeluruhDek(t *testing.T) {
	total := len(All().Tarot)
	terlihat := map[string]bool{}
	for i := 0; i < 400; i++ {
		for _, b := range TarotTigaKartu(TarotUndian()) {
			terlihat[b.Kartu.ID] = true
		}
	}
	if len(terlihat) != total {
		t.Fatalf("hanya %d dari %d kartu yang bisa muncul", len(terlihat), total)
	}
}

// Nomor lama yang sudah tersimpan (1..22) harus tetap terbaca tanpa galat,
// supaya baris undian yang sudah ada sebelum perubahan ini tidak rusak.
func TestTarotTigaKartuNomorLamaTetapTerbaca(t *testing.T) {
	for nomor := 1; nomor <= len(All().Tarot); nomor++ {
		if len(TarotTigaKartu(nomor)) != len(PosisiTarot) {
			t.Fatalf("nomor lama %d tidak menghasilkan %d kartu", nomor, len(PosisiTarot))
		}
	}
}

func TestPosisiTarotTigaDanBerbeda(t *testing.T) {
	if len(PosisiTarot) != 3 {
		t.Fatalf("posisi bacaan harus 3, ada %d", len(PosisiTarot))
	}
	terlihat := map[string]bool{}
	for _, p := range PosisiTarot {
		if p == "" || terlihat[p] {
			t.Fatalf("posisi kosong atau kembar: %q", p)
		}
		terlihat[p] = true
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
