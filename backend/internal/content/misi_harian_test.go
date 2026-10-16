package content

import "testing"

// Jumlah misi harian harus tetap, dan yang paling rendah dimensinya harus
// mendapat paling banyak — itulah inti permintaan pemilik produk.
func TestMisiHarianCondongKeDimensiTerendah(t *testing.T) {
	nilai := map[string]int{"jiwa": 40, "raga": 40, "harta": 40, "ilmu": 5, "karma": 40}

	misi := MisiHarianHariIni(nilai, 12345)
	if len(misi) != JumlahMisiHarian {
		t.Fatalf("jumlah misi %d, harusnya %d", len(misi), JumlahMisiHarian)
	}

	perDimensi := map[string]int{}
	for _, m := range misi {
		perDimensi[m.Dimensi]++
	}

	if perDimensi["ilmu"] != 3 {
		t.Fatalf("dimensi terendah (ilmu) dapat %d misi, harusnya 3 — rincian: %v", perDimensi["ilmu"], perDimensi)
	}
	// Setiap dimensi tetap kebagian, tidak ada yang nol.
	for _, d := range urutanDimensi {
		if perDimensi[d] == 0 {
			t.Fatalf("dimensi %s tidak dapat misi sama sekali: %v", d, perDimensi)
		}
	}
}

// Dua dimensi terendah harus mendapat lebih banyak daripada sisanya.
func TestMisiHarianPeringkatKeduaDapatDua(t *testing.T) {
	nilai := map[string]int{"jiwa": 50, "raga": 50, "harta": 50, "ilmu": 3, "karma": 10}

	perDimensi := map[string]int{}
	for _, m := range MisiHarianHariIni(nilai, 999) {
		perDimensi[m.Dimensi]++
	}

	if perDimensi["ilmu"] != 3 || perDimensi["karma"] != 2 {
		t.Fatalf("pembagian tidak sesuai: %v", perDimensi)
	}
	if perDimensi["jiwa"] != 1 || perDimensi["raga"] != 1 || perDimensi["harta"] != 1 {
		t.Fatalf("dimensi tertinggi harusnya 1 misi: %v", perDimensi)
	}
}

// Benih yang sama harus menghasilkan daftar yang sama persis — kalau tidak,
// daftarnya berubah-ubah setiap halaman dibuka.
func TestMisiHarianTetapUntukBenihSama(t *testing.T) {
	nilai := map[string]int{"jiwa": 20, "raga": 30, "harta": 10, "ilmu": 40, "karma": 25}

	pertama := MisiHarianHariIni(nilai, 777)
	kedua := MisiHarianHariIni(nilai, 777)

	if len(pertama) != len(kedua) {
		t.Fatalf("panjang berbeda: %d vs %d", len(pertama), len(kedua))
	}
	for i := range pertama {
		if pertama[i].Judul != kedua[i].Judul || pertama[i].Dimensi != kedua[i].Dimensi {
			t.Fatalf("misi ke-%d berbeda: %q vs %q", i, pertama[i].Judul, kedua[i].Judul)
		}
	}
}

// Tidak boleh ada judul yang muncul dua kali dalam satu hari.
func TestMisiHarianTanpaKembar(t *testing.T) {
	nilai := map[string]int{"jiwa": 10, "raga": 10, "harta": 10, "ilmu": 10, "karma": 10}

	for benih := uint64(1); benih <= 200; benih++ {
		terlihat := map[string]bool{}
		for _, m := range MisiHarianHariIni(nilai, benih) {
			if m.Judul == "" || m.Deskripsi == "" || m.Jenis != "daily" || m.XP <= 0 {
				t.Fatalf("misi tidak lengkap: %+v", m)
			}
			if terlihat[m.Judul] {
				t.Fatalf("judul kembar pada benih %d: %q", benih, m.Judul)
			}
			terlihat[m.Judul] = true
		}
	}
}

// Daftarnya harus berganti dari hari ke hari, bukan itu-itu saja.
func TestMisiHarianBergantiAntarHari(t *testing.T) {
	nilai := map[string]int{"jiwa": 22, "raga": 41, "harta": 17, "ilmu": 33, "karma": 28}

	terlihat := map[string]bool{}
	for benih := uint64(1); benih <= 60; benih++ {
		for _, m := range MisiHarianHariIni(nilai, benih) {
			terlihat[m.Judul] = true
		}
	}

	// 60 hari × 8 misi pada kolam 30 judul: hampir semuanya harus pernah muncul.
	if len(terlihat) < 25 {
		t.Fatalf("hanya %d dari 30 judul yang pernah muncul — misinya tidak bervariasi", len(terlihat))
	}
}

// Kolamnya harus lengkap: setiap dimensi punya cukup pilihan untuk menutup
// bobot terbesarnya (3), dan semua misinya lengkap isinya.
func TestKolamMisiHarianLengkap(t *testing.T) {
	kolam := KandidatMisiHarian()
	if len(kolam) != 5 {
		t.Fatalf("jumlah dimensi di kolam: %d, harusnya 5", len(kolam))
	}
	for dimensi, daftar := range kolam {
		if len(daftar) < bobotDimensi[0] {
			t.Fatalf("dimensi %s hanya punya %d misi, kurang dari bobot terbesar %d", dimensi, len(daftar), bobotDimensi[0])
		}
		for _, m := range daftar {
			if m.Judul == "" || m.Deskripsi == "" || m.XP <= 0 {
				t.Fatalf("misi %s tidak lengkap: %+v", dimensi, m)
			}
		}
	}
}
