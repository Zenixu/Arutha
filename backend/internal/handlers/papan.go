package handlers

import (
	"strings"

	"github.com/gofiber/fiber/v2"

	"github.com/aruthtale/arutha/backend/internal/content"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// kategoriPapan — kategori papan peringkat yang dikenal. "level" adalah
// urutan bawaan (total XP); lima sisanya mengurutkan satu dimensi.
var kategoriPapan = map[string]bool{
	"level": true,
	"jiwa":  true,
	"raga":  true,
	"harta": true,
	"ilmu":  true,
	"karma": true,
}

// normalisasiKategoriPapan memilih kategori yang benar-benar dipakai.
// Kategori yang tidak dikenal tidak dianggap galat: permintaan itu jatuh ke
// urutan bawaan, jadi tautan lama atau salah tulis tetap menampilkan halaman
// yang berguna.
func normalisasiKategoriPapan(kategori string) string {
	k := strings.ToLower(strings.TrimSpace(kategori))
	if !kategoriPapan[k] {
		return "level"
	}
	return k
}

// batasPapan menentukan jumlah baris yang diambil. Nilai di luar 1–100
// dikembalikan ke bawaan supaya satu permintaan tidak bisa menarik seluruh
// tabel sekaligus.
func batasPapan(batas int) int32 {
	if batas <= 0 || batas > 100 {
		return 20
	}
	return int32(batas)
}

// barisPapan — satu baris papan peringkat yang dikirim ke antarmuka.
//
// `Nilai` adalah angka yang dipakai untuk mengurutkan: total XP bila
// kategorinya "level", atau nilai dimensi bila kategorinya sebuah dimensi.
type barisPapan struct {
	Peringkat int    `json:"peringkat"`
	ID        string `json:"id"`
	Nama      string `json:"nama"`
	Username  string `json:"username"`
	AvatarURL string `json:"avatar_url,omitempty"`
	Level     int32  `json:"level"`
	XP        int32  `json:"xp"`
	Streak    int32  `json:"streak"`
	Nilai     int32  `json:"nilai"`
	Saya      bool   `json:"saya"`
}

// PapanPeringkat — papan peringkat satu kategori (bawaan "level").
//
// Peringkat dihitung di sini karena barisnya sudah tersusun dari yang
// tertinggi — tidak perlu query kedua.
func (h *Handler) PapanPeringkat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}

	kategori := normalisasiKategoriPapan(c.Query("kategori"))
	batas := batasPapan(c.QueryInt("batas", 20))

	rows, err := h.Q.PapanPeringkat(c.Context(), dbgen.PapanPeringkatParams{
		Kategori: kategori,
		Batas:    batas,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengambil papan peringkat")
	}

	saya := uuidString(id)
	sekarang := content.TanggalHariIni()
	baris := make([]barisPapan, 0, len(rows))
	var total int32
	var peringkatSaya int
	for i, r := range rows {
		nomor := i + 1
		uid := uuidString(r.ID)
		baris = append(baris, barisPapan{
			Peringkat: nomor,
			ID:        uid,
			Nama:      r.Name.String,
			Username:  r.Username,
			AvatarURL: r.AvatarUrl.String,
			Level:     r.Level,
			XP:        r.Xp,
			// Rentetan yang hangus karena lama tidak aktif tidak ikut
			// ditampilkan — aturannya sama dengan GET /me (#49).
			Streak: streakBerlaku(r.Streak, r.LastActive, sekarang),
			Nilai:  r.SkorDimensi,
			Saya:   uid == saya,
		})
		total = r.TotalPeserta
		if uid == saya {
			peringkatSaya = nomor
		}
	}

	// Pengguna yang berada di luar daftar teratas tetap perlu tahu posisinya
	// (keputusan #72). Barisnya diambil terpisah HANYA bila ia tidak ikut
	// terambil, jadi jalur biasa — pengguna ada di daftar — tetap satu
	// perjalanan ke database, dan halaman tidak perlu mengambil 100 baris
	// hanya untuk menemukan satu orang.
	var barisSaya *barisPapan
	if peringkatSaya == 0 {
		if r, err := h.Q.PeringkatSaya(c.Context(), dbgen.PeringkatSayaParams{
			Kategori: kategori,
			UserID:   id,
		}); err == nil {
			nomor := int(r.Peringkat)
			total = r.TotalPeserta
			peringkatSaya = nomor
			barisSaya = &barisPapan{
				Peringkat: nomor,
				ID:        uuidString(r.ID),
				Nama:      r.Name.String,
				Username:  r.Username,
				AvatarURL: r.AvatarUrl.String,
				Level:     r.Level,
				XP:        r.Xp,
				Streak:    streakBerlaku(r.Streak, r.LastActive, sekarang),
				Nilai:     r.SkorDimensi,
				Saya:      true,
			}
		}
	}

	return c.JSON(fiber.Map{
		"kategori":      kategori,
		"total_peserta": total,
		// 0 berarti pengguna berada di luar daftar teratas yang diambil.
		"peringkat_saya": peringkatSaya,
		// Baris lengkap pengguna bila ia tidak ikut pada daftar teratas;
		// null bila ia memang sudah ada di daftar itu.
		"saya":  barisSaya,
		"baris": baris,
	})
}
