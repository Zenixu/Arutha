package handlers

import "testing"

func TestPeriksaBuktiWajarMenolak(t *testing.T) {
	judul := "Lakukan olahraga ringan selama dua puluh menit setiap hari"
	deskripsi := "Jadwalkan dan lakukan olahraga minimal tiga kali dalam seminggu."

	kasus := []struct {
		nama  string
		bukti string
	}{
		{"terlalu pendek", "ok sudah beres"},
		{"kata diulang", "test test test test test"},
		{"huruf acak", "asdkjhasd qwerty zxcvbn"},
		{"huruf acak tanpa vokal", "qwrtpsdfg hjklmnbcv"},
		{"menyalin judul", judul},
		{"menyalin judul dan deskripsi", judul + " " + deskripsi},
		{"deretan angka", "1111 2222 3333 4444 5555"},
	}

	for _, k := range kasus {
		if ok, _ := periksaBuktiWajar(k.bukti, judul, deskripsi); ok {
			t.Errorf("kasus %q seharusnya DITOLAK, tetapi lolos: %q", k.nama, k.bukti)
		}
	}
}

func TestPeriksaBuktiWajarMeloloskan(t *testing.T) {
	judul := "Jalan cepat 20 menit"
	deskripsi := "Jalan cepat keliling kompleks untuk menjaga kebugaran."

	kasus := []string{
		"tadi pagi saya jalan cepat 20 menit keliling kompleks sampai keringatan",
		"saya jogging tiga puluh menit di lapangan dekat rumah, lalu pendinginan",
		"olahraga rutin: push up 20 kali dan sit up 30 kali selesai sebelum sarapan",
		"sudah olahraga ringan, tadi sore bersepeda keliling kampung bersama adik",
	}

	for _, bukti := range kasus {
		if ok, pesan := periksaBuktiWajar(bukti, judul, deskripsi); !ok {
			t.Errorf("bukti wajar seharusnya LOLOS, tetapi ditolak (%s): %q", pesan, bukti)
		}
	}
}

func TestBacaGambarBuktiMenolakNamaLuarPola(t *testing.T) {
	kasus := []string{
		"../../.env",
		"/uploads/../../.env",
		"bukan-uuid.jpg",
		"9f1c0a3e-1111-2222-3333-444455556666.svg",
	}
	for _, url := range kasus {
		if _, err := bacaGambarBukti("/tmp", url); err == nil {
			t.Errorf("nama %q seharusnya ditolak", url)
		}
	}
}
