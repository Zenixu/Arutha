package auth

import "testing"

func TestHashPasswordAndCheck(t *testing.T) {
	hash, err := HashPassword("rahasia123")
	if err != nil {
		t.Fatalf("HashPassword error: %v", err)
	}
	if hash == "rahasia123" {
		t.Fatal("password tidak boleh disimpan sebagai teks polos")
	}
	if !CheckPassword(hash, "rahasia123") {
		t.Fatal("password benar harus lolos verifikasi")
	}
	if CheckPassword(hash, "salah") {
		t.Fatal("password salah harus gagal verifikasi")
	}
}
