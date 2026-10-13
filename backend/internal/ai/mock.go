package ai

import "strings"

// fallback mengembalikan jawaban bawaan ketika seluruh penyedia AI gagal
// atau ketika tidak ada kunci AI yang dipasang. Dengan begitu aplikasi tetap
// berfungsi penuh — hanya kualitas jawabannya yang statis (PRD §10.5).
func (p *Pool) fallback(req Request) Response {
	text := strings.TrimSpace(req.Fallback)
	if text == "" {
		text = defaultFallback
	}
	return Response{Text: text, Provider: "bawaan", Model: "cadangan", Fallback: true}
}

const defaultFallback = "Seluruh penyedia AI sedang tidak dapat dihubungi saat ini. " +
	"Coba lagi sebentar lagi — bagian Arutha yang lain tetap berjalan normal."
