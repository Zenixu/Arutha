package content

import (
	"strings"
	"testing"
)

// Surat sambutan dipakai dua tempat: aplikasi (saat perkenalan selesai) dan
// migrasi 000007 (untuk pengguna yang sudah ada). Keduanya harus menghasilkan
// surat yang sama, jadi bentuknya dikunci di uji ini.
func TestIsiSuratSambutan(t *testing.T) {
	isi := IsiSuratSambutan("Raka Wijaya")

	if !strings.Contains(isi, "Halo, Raka Wijaya!") {
		t.Errorf("surat tidak menyapa pengguna dengan namanya:\n%s", isi)
	}
	if !strings.Contains(isi, "Selamat bertumbuh.") {
		t.Errorf("surat tidak ditutup dengan salam penutup")
	}
	if !strings.Contains(isi, "— Arutha") {
		t.Errorf("surat tidak ditandatangani Arutha")
	}
	// Panjang yang sama dengan surat hasil migrasi 000007 untuk nama yang sama
	// (dihitung dalam jumlah huruf, bukan byte).
	if n := len([]rune(isi)); n != 715 {
		t.Errorf("panjang surat %d huruf, ingin 715 (samakan dengan migrasi 000007)", n)
	}
}

func TestIsiSuratSambutanTanpaNama(t *testing.T) {
	if isi := IsiSuratSambutan(""); !strings.Contains(isi, "Halo, sahabat!") {
		t.Errorf("nama kosong harus disapa \"sahabat\":\n%s", isi)
	}
}
