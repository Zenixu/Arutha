package handlers

import (
	"context"
	"log"

	"github.com/jackc/pgx/v5/pgtype"

	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// starterQuest adalah satu misi bawaan untuk pengguna baru.
type starterQuest struct {
	Title       string
	Description string
	Type        string
	Dimension   string
	XpReward    int32
}

// starterQuests — misi awal agar pengguna baru langsung punya langkah pertama
// dan tidak melihat halaman kosong. Dibuat di server agar setiap klien
// (web maupun Android) menerima keadaan yang sama.
var starterQuests = []starterQuest{
	// Misi harian
	{"Jalan cepat 20 menit", "Berjalan kaki 20 menit tanpa distraksi untuk menjaga kebugaran.", "daily", "raga", 50},
	{"Tulis tiga hal yang kamu syukuri", "Catat tiga hal baik yang terjadi hari ini.", "daily", "jiwa", 40},
	{"Baca buku 10 halaman", "Lanjutkan bacaanmu minimal 10 halaman hari ini.", "daily", "ilmu", 45},
	{"Catat pengeluaran hari ini", "Tulis semua pengeluaran hari ini agar keuanganmu terkendali.", "daily", "harta", 40},
	{"Bantu satu orang hari ini", "Lakukan satu kebaikan kecil untuk orang di sekitarmu.", "daily", "karma", 45},

	// Misi mingguan
	{"Olahraga 3 kali minggu ini", "Jadwalkan dan lakukan olahraga minimal tiga kali.", "weekly", "raga", 120},
	{"Pelajari satu keterampilan baru", "Luangkan waktu untuk mempelajari hal baru yang berguna.", "weekly", "ilmu", 130},
	{"Hubungi satu teman lama", "Sapa dan tanyakan kabar seseorang yang sudah lama tidak kamu hubungi.", "weekly", "karma", 100},

	// Misi bulanan
	{"Evaluasi keuangan bulan ini", "Tinjau pemasukan dan pengeluaranmu, lalu susun rencana bulan depan.", "monthly", "harta", 250},

	// Misi spesial
	{"Ikuti tantangan komunitas Arutha", "Ambil bagian dalam tantangan bersama untuk menguatkan JIWA-mu.", "special", "jiwa", 200},
}

// seedStarterQuests membuat misi bawaan untuk pengguna baru.
// Kegagalan di sini tidak membatalkan pendaftaran — hanya dicatat di log.
func (h *Handler) seedStarterQuests(ctx context.Context, userID pgtype.UUID) {
	for _, quest := range starterQuests {
		_, err := h.Q.CreateQuest(ctx, dbgen.CreateQuestParams{
			UserID:      userID,
			Title:       quest.Title,
			Description: pgtype.Text{String: quest.Description, Valid: quest.Description != ""},
			Type:        quest.Type,
			Dimension:   pgtype.Text{String: quest.Dimension, Valid: true},
			XpReward:    quest.XpReward,
		})
		if err != nil {
			log.Printf("gagal membuat misi awal %q: %v", quest.Title, err)
		}
	}
}
