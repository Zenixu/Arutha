package content

import (
	"encoding/json"
	"testing"
)

// Misi tambahan harus tetap RINGAN (keputusan #71). Kalau suatu saat daftarnya
// ditambah, uji ini yang mengingatkan bahwa misi tambahan bukan tempat menaruh
// misi berat atau hadiah besar.
func TestMisiTambahanTetapRingan(t *testing.T) {
	daftar := MisiTambahanRingan()
	if len(daftar) < 5 {
		t.Fatalf("daftar misi tambahan terlalu sedikit: %d", len(daftar))
	}

	judul := map[string]bool{}
	for _, m := range daftar {
		if m.Judul == "" {
			t.Fatal("ada misi tambahan tanpa judul")
		}
		if len([]rune(m.Judul)) > 40 {
			t.Errorf("judul misi tambahan terlalu panjang (%d huruf): %q", len([]rune(m.Judul)), m.Judul)
		}
		if len([]rune(m.Deskripsi)) < 20 {
			t.Errorf("deskripsi misi tambahan terlalu pendek: %q", m.Judul)
		}
		if m.XP <= 0 || m.XP > 25 {
			t.Errorf("hadiah misi tambahan harus kecil, dapat %d pada %q", m.XP, m.Judul)
		}
		if judul[m.Judul] {
			t.Errorf("judul misi tambahan kembar: %q", m.Judul)
		}
		judul[m.Judul] = true
	}
}

// Kandidat dikirim ke database sebagai JSON, jadi bentuknya harus bisa dibaca
// kembali menjadi daftar yang sama.
func TestKandidatMisiTambahanBerbentukJSON(t *testing.T) {
	var balik []MisiTambahan
	if err := json.Unmarshal([]byte(KandidatMisiTambahan()), &balik); err != nil {
		t.Fatalf("kandidat misi tambahan bukan JSON yang sah: %v", err)
	}
	if len(balik) != len(MisiTambahanRingan()) {
		t.Fatalf("jumlah kandidat berbeda: %d != %d", len(balik), len(MisiTambahanRingan()))
	}
	for i, m := range balik {
		if m.Judul == "" || m.XP <= 0 {
			t.Errorf("kandidat ke-%d tidak lengkap: %+v", i, m)
		}
	}
}

// Tengah malam berikutnya harus tepat di awal hari menurut zona Arutha (WIB),
// karena itu yang dipakai memberi tahu kapan jatah harian kembali.
func TestTengahMalamBerikutnya(t *testing.T) {
	// 2026-01-01 23:30 WIB (16:30 UTC) → 2026-01-02 00:00 WIB.
	masuk := TanggalHariIni()
	hasil := TengahMalamBerikutnya(masuk)
	if hasil.Hour() != 0 || hasil.Minute() != 0 || hasil.Second() != 0 {
		t.Fatalf("bukan awal hari: %s", hasil)
	}
	if hasil.Location() != ZonaArutha() {
		t.Fatalf("bukan zona Arutha: %s", hasil.Location())
	}
	if !hasil.After(masuk) {
		t.Fatalf("tengah malam berikutnya harus setelah waktu sekarang: %s <= %s", hasil, masuk)
	}
	if selisih := hasil.Sub(masuk).Hours(); selisih <= 0 || selisih > 24 {
		t.Fatalf("jarak ke tengah malam berikutnya tidak masuk akal: %.2f jam", selisih)
	}
}
