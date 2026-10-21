// Package models berisi struktur data untuk request/response API.
package models

// RegisterRequest — payload pendaftaran lewat email & kata sandi.
//
// Nama panggilan dan tanggal lahir diminta sejak awal supaya pengguna yang
// mendaftar tanpa Google bisa langsung masuk ke 10 pertanyaan perkenalan
// (dua langkah awal tidak perlu ditanyakan lagi).
type RegisterRequest struct {
	Name      string `json:"name"`
	Email     string `json:"email"`
	Password  string `json:"password"`
	BirthDate string `json:"birth_date"` // format 2006-01-02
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

// UpdateMeRequest — payload ubah pegangan akun.
//
// `Username` adalah pegangan unik yang dipakai untuk masuk/rujukan. Nama
// panggilan tidak diubah lewat sini karena jumlah pergantiannya dibatasi
// 3 kali per 7 hari, sehingga ia punya jalur sendiri (GantiNamaRequest).
type UpdateMeRequest struct {
	Username string `json:"username"`
}

// GantiNamaRequest — payload ganti nama panggilan.
type GantiNamaRequest struct {
	Name string `json:"name"`
}

// UpdateProfilRequest — payload ubah bio dan/atau foto profil karakter.
//
// Keduanya bertipe penunjuk supaya "tidak dikirim" bisa dibedakan dari
// "dikirim kosong". Tanpa pembedaan itu, menyimpan bio saja akan menghapus
// fotonya, dan sebaliknya.
type UpdateProfilRequest struct {
	Bio       *string `json:"bio"`
	AvatarUrl *string `json:"avatar_url"`
}

// GantiKataSandiRequest — payload ganti kata sandi di halaman pengaturan.
type GantiKataSandiRequest struct {
	OldPassword string `json:"old_password"`
	NewPassword string `json:"new_password"`
}

// ForgotPasswordRequest — payload permintaan reset kata sandi lewat email.
type ForgotPasswordRequest struct {
	Email string `json:"email"`
}

// ResetPasswordRequest — payload eksekusi reset kata sandi dengan token.
type ResetPasswordRequest struct {
	Token       string `json:"token"`
	NewPassword string `json:"new_password"`
}

// SiarkanSuratRequest — payload surat dari admin untuk seluruh pengguna.
type SiarkanSuratRequest struct {
	Judul string `json:"judul"`
	Isi   string `json:"isi"`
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

// OnboardingFollowUpRequest — payload permintaan 5 pertanyaan lanjutan.
//
// Isinya sama dengan jawaban yang dikirim ke analisis, karena pertanyaan
// lanjutan memang dibuat DARI jawaban 10 pertanyaan baku.
type OnboardingFollowUpRequest struct {
	Name      string             `json:"name"`
	BirthDate string             `json:"birth_date"` // format 2006-01-02
	Answers   []OnboardingAnswer `json:"answers"`
}

// OnboardingAnalyzeRequest — payload penyelesaian onboarding.
type OnboardingAnalyzeRequest struct {
	Name      string             `json:"name"`
	BirthDate string             `json:"birth_date"` // format 2006-01-02
	Answers   []OnboardingAnswer `json:"answers"`
}

// ── Konsol admin ──────────────────────────────────────────

// BeriXPRequest — tambahan XP untuk satu akun. Nilai negatif mengurangi.
type BeriXPRequest struct {
	Tambah int32  `json:"tambah"`
	Alasan string `json:"alasan"`
}

// BeriBakatRequest — satu bakat yang diberikan admin, di luar undian gacha.
type BeriBakatRequest struct {
	TalentID string `json:"talent_id"`
}

// ── Undian bakat ──────────────────────────────────────────

// SlotRequest — menunjuk satu kartu undian (1–3).
type SlotRequest struct {
	Slot int32 `json:"slot"`
}

// PilihBakatRequest — mengambil satu kartu, sekaligus melepas bakat lama.
//
// `Lepas` wajib berisi tepat sebanyak yang diharuskan server: kalau bakat yang
// dimiliki sudah penuh, mengambil kartu baru berarti melepas yang lama, dan
// server tidak pernah memilihkan sendiri mana yang dilepas.
type PilihBakatRequest struct {
	Slot  int32    `json:"slot"`
	Lepas []string `json:"lepas"`
}

// LepasBakatRequest — melepas satu bakat yang sudah dimiliki, tanpa undian.
type LepasBakatRequest struct {
	TalentID string `json:"talent_id"`
}

// KirimSuratPenggunaRequest — surat pribadi dari admin ke satu akun.
type KirimSuratPenggunaRequest struct {
	Judul string `json:"judul"`
	Isi   string `json:"isi"`
}

// KonfirmasiRequest — dipakai tindakan yang tidak bisa dibatalkan.
//
// Admin harus mengetik ulang username sasaran; kalau tidak sama persis,
// permintaan ditolak. Ini menutup kesalahan paling mahal di konsol admin:
// mengklik baris yang salah.
type KonfirmasiRequest struct {
	Konfirmasi string `json:"konfirmasi"`
}

// MisiSpesialRequest — payload membuat atau menyunting misi spesial.
type MisiSpesialRequest struct {
	Judul     string `json:"judul"`
	Deskripsi string `json:"deskripsi"`
	Dimension string `json:"dimension"` // jiwa/raga/harta/ilmu/karma, boleh kosong
	XPReward  int32  `json:"xp_reward"`
	MinLevel  int32  `json:"min_level"`
	Aktif     bool   `json:"aktif"`
}

// PutuskanPengajuanRequest — keputusan admin atas satu pengajuan misi spesial.
// Hadiahnya tidak dikirim klien: nilainya diambil dari misi yang bersangkutan.
type PutuskanPengajuanRequest struct {
	Status  string `json:"status"` // approved atau rejected
	Catatan string `json:"catatan"`
}

// AjukanMisiSpesialRequest — bukti yang dikirim pengguna untuk satu misi.
type AjukanMisiSpesialRequest struct {
	Bukti string `json:"bukti"`
}
