package handlers

import (
	"context"
	"encoding/json"
	"log"

	"github.com/jackc/pgx/v5/pgtype"

	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// misiBawaan adalah satu misi bawaan untuk pengguna baru.
//
// Nama kunci JSON-nya harus sama dengan yang dibaca CreateQuestsBulk, karena
// seluruh daftar dikirim ke database sebagai satu nilai JSON.
type misiBawaan struct {
	Judul     string `json:"judul"`
	Deskripsi string `json:"deskripsi"`
	Jenis     string `json:"jenis"`
	Dimensi   string `json:"dimensi"`
	Xp        int32  `json:"xp"`
}

// starterQuests — misi awal agar pengguna baru langsung punya langkah pertama
// dan tidak melihat halaman kosong. Dibuat di server agar setiap klien
// (web maupun Android) menerima keadaan yang sama.
var starterQuests = []misiBawaan{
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
//
// Seluruh daftar dikirim sebagai satu nilai JSON dan ditulis dalam satu
// perjalanan ke database. Sebelumnya sepuluh misi berarti sepuluh perjalanan
// berurutan, dan itu terasa di halaman pertama setelah mendaftar.
// Kegagalan di sini tidak membatalkan pendaftaran — hanya dicatat di log.
func (h *Handler) seedStarterQuests(ctx context.Context, userID pgtype.UUID) {
	payload, err := json.Marshal(starterQuests)
	if err != nil {
		log.Printf("gagal menyusun misi awal: %v", err)
		return
	}
	if err := h.Q.CreateQuestsBulk(ctx, dbgen.CreateQuestsBulkParams{
		UserID: userID,
		Misi:   payload,
	}); err != nil {
		log.Printf("gagal membuat misi awal: %v", err)
	}
}
