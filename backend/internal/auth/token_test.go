package auth

import (
	"testing"
	"time"
)

func TestAccessTokenRoundTrip(t *testing.T) {
	secret := "secret-uji"
	token, err := GenerateAccessToken(secret, "user-123", "admin", time.Minute)
	if err != nil {
		t.Fatalf("GenerateAccessToken error: %v", err)
	}
	claims, err := ParseToken(secret, token)
	if err != nil {
		t.Fatalf("ParseToken error: %v", err)
	}
	if claims.UserID != "user-123" {
		t.Errorf("UserID = %q, mau %q", claims.UserID, "user-123")
	}
	if claims.Role != "admin" {
		t.Errorf("Role = %q, mau %q", claims.Role, "admin")
	}
}

func TestParseTokenRejectsWrongSecret(t *testing.T) {
	token, _ := GenerateAccessToken("secret-benar", "u1", "user", time.Minute)
	if _, err := ParseToken("secret-salah", token); err == nil {
		t.Fatal("token dengan secret salah harus ditolak")
	}
}

func TestParseTokenRejectsExpired(t *testing.T) {
	token, _ := GenerateAccessToken("s", "u1", "user", -time.Minute)
	if _, err := ParseToken("s", token); err == nil {
		t.Fatal("token kedaluwarsa harus ditolak")
	}
}

func TestGenerateRefreshToken(t *testing.T) {
	raw1, hash1 := GenerateRefreshToken()
	raw2, _ := GenerateRefreshToken()
	if raw1 == raw2 {
		t.Fatal("refresh token harus acak & unik")
	}
	if hash1 != HashSHA256(raw1) {
		t.Fatal("hash harus cocok dengan SHA-256 dari token mentah")
	}
	if len(raw1) != 64 { // 32 byte -> 64 hex
		t.Errorf("panjang token = %d, mau 64", len(raw1))
	}
}
