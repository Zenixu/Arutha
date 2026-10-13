// Package models berisi struktur data untuk request/response API.
package models

// RegisterRequest — payload pendaftaran.
type RegisterRequest struct {
	Username string `json:"username"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

// LoginRequest — payload masuk.
type LoginRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

// RefreshRequest — payload perbarui token.
type RefreshRequest struct {
	RefreshToken string `json:"refresh_token"`
}

// UpdateMeRequest — payload ubah profil.
type UpdateMeRequest struct {
	Username string `json:"username"`
}
