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

// GoogleLoginRequest — payload masuk dengan Google.
//
// `Credential` adalah ID token yang diterbitkan Google Identity Services di
// browser. Token itu TIDAK dipercaya begitu saja: server memverifikasinya ke
// Google lebih dulu sebelum menerbitkan token Arutha.
type GoogleLoginRequest struct {
	Credential string `json:"credential"`
}

// RefreshRequest — payload perbarui token.
type RefreshRequest struct {
	RefreshToken string `json:"refresh_token"`
}

// UpdateMeRequest — payload ubah profil.
type UpdateMeRequest struct {
	Username string `json:"username"`
}

// OnboardingQuestionsRequest — payload permintaan 10 pertanyaan onboarding.
type OnboardingQuestionsRequest struct {
	BirthDate string `json:"birth_date"` // format 2006-01-02
}

// OnboardingAnswer — satu jawaban pengguna atas pertanyaan onboarding.
type OnboardingAnswer struct {
	QuestionID string `json:"question_id"`
	Answer     string `json:"answer"` // nilai pilihan, atau teks bebas
}

// OnboardingAnalyzeRequest — payload penyelesaian onboarding.
type OnboardingAnalyzeRequest struct {
	Name      string             `json:"name"`
	BirthDate string             `json:"birth_date"` // format 2006-01-02
	Answers   []OnboardingAnswer `json:"answers"`
}
