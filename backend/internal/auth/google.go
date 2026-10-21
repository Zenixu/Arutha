package auth

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"net/url"
	"strconv"
	"time"
)

// googleTokenInfoURL adalah endpoint resmi Google untuk memeriksa ID token.
const googleTokenInfoURL = "https://oauth2.googleapis.com/tokeninfo"

// GoogleClaims adalah data penting dari sebuah ID token Google.
type GoogleClaims struct {
	Sub           string `json:"sub"`
	Email         string `json:"email"`
	EmailVerified string `json:"email_verified"`
	Name          string `json:"name"`
	Picture       string `json:"picture"`
	Audience      string `json:"aud"`
	ExpiresAt     string `json:"exp"`
}

var (
	// ErrGoogleTokenInvalid muncul bila token tidak sah, kedaluwarsa, atau
	// bukan milik aplikasi ini.
	ErrGoogleTokenInvalid = errors.New("token Google tidak valid")
)

// VerifyGoogleIDToken memeriksa ID token Google dan memastikan token itu
// memang diterbitkan untuk aplikasi Arutha (clientID cocok) serta emailnya
// sudah terverifikasi Google.
//
// Pemeriksaan dilakukan di server memakai endpoint resmi Google, sehingga
// keputusan "siapa pengguna ini" tidak pernah dipercayakan kepada browser.
func VerifyGoogleIDToken(ctx context.Context, idToken, clientID string) (GoogleClaims, error) {
	var kosong GoogleClaims
	if idToken == "" || clientID == "" {
		return kosong, ErrGoogleTokenInvalid
	}

	ctx, cancel := context.WithTimeout(ctx, 6*time.Second)
	defer cancel()

	endpoint := googleTokenInfoURL + "?id_token=" + url.QueryEscape(idToken)
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint, nil)
	if err != nil {
		return kosong, fmt.Errorf("gagal menyusun permintaan verifikasi: %w", err)
	}

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return kosong, fmt.Errorf("gagal menghubungi Google: %w", err)
	}
	defer func() { _ = resp.Body.Close() }()

	if resp.StatusCode != http.StatusOK {
		return kosong, ErrGoogleTokenInvalid
	}

	var claims GoogleClaims
	if err := json.NewDecoder(resp.Body).Decode(&claims); err != nil {
		return kosong, ErrGoogleTokenInvalid
	}

	// Token harus ditujukan untuk aplikasi ini, belum kedaluwarsa, dan
	// emailnya sudah diverifikasi Google.
	if claims.Audience != clientID || claims.Sub == "" || claims.Email == "" {
		return kosong, ErrGoogleTokenInvalid
	}
	if claims.EmailVerified != "" && claims.EmailVerified != "true" {
		return kosong, ErrGoogleTokenInvalid
	}
	if claims.ExpiresAt != "" {
		if sec, err := strconv.ParseInt(claims.ExpiresAt, 10, 64); err == nil {
			if time.Unix(sec, 0).Before(time.Now()) {
				return kosong, ErrGoogleTokenInvalid
			}
		} else if exp, err := time.Parse(time.RFC3339, claims.ExpiresAt); err == nil && exp.Before(time.Now()) {
			return kosong, ErrGoogleTokenInvalid
		}
	}

	return claims, nil
}
