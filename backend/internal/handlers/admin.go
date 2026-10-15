package handlers

import (
	"time"

	"github.com/gofiber/fiber/v2"
)

// batasPenggunaAdmin: jumlah pengguna terbaru yang dikirim ke dasbor admin.
const batasPenggunaAdmin = 30

// ringkasanAdminDTO — angka pokok untuk dasbor admin.
type ringkasanAdminDTO struct {
	TotalPengguna    int32 `json:"total_pengguna"`
	Aktif7Hari       int32 `json:"aktif_7_hari"`
	Baru7Hari        int32 `json:"baru_7_hari"`
	JumlahAdmin      int32 `json:"jumlah_admin"`
	SudahPerkenalan  int32 `json:"sudah_perkenalan"`
	TotalMisi        int32 `json:"total_misi"`
	MisiBerjalan     int32 `json:"misi_berjalan"`
	MisiSelesai      int32 `json:"misi_selesai"`
	MisiDiklaim      int32 `json:"misi_diklaim"`
	MisiTerlewat     int32 `json:"misi_terlewat"`
	TotalLaporan     int32 `json:"total_laporan"`
	SuratBelumDibaca int32 `json:"surat_belum_dibaca"`
	TarotDibuka      int32 `json:"tarot_dibuka"`
	GantiNama        int32 `json:"ganti_nama"`
	RataLevel        int32 `json:"rata_level"`
	// MenungguTinjauan: pengajuan misi spesial yang belum diputus admin. Angka
	// ini yang dipakai konsol admin untuk memberi tahu ada yang menunggu.
	MenungguTinjauan int32 `json:"menunggu_tinjauan"`
}

// penggunaAdminDTO — satu baris tabel pengguna di dasbor admin.
type penggunaAdminDTO struct {
	ID              string `json:"id"`
	Username        string `json:"username"`
	Nama            string `json:"nama"`
	Role            string `json:"role"`
	Level           int32  `json:"level"`
	XP              int32  `json:"xp"`
	Streak          int32  `json:"streak"`
	TerakhirAktif   string `json:"terakhir_aktif"`
	Dibuat          string `json:"dibuat"`
	SudahPerkenalan bool   `json:"sudah_perkenalan"`
	Jiwa            int32  `json:"jiwa"`
	Raga            int32  `json:"raga"`
	Harta           int32  `json:"harta"`
	Ilmu            int32  `json:"ilmu"`
	Karma           int32  `json:"karma"`
}

// RingkasanAdmin — GET /admin/ringkasan (khusus admin, dijaga middleware).
//
// Mengirim dua hal sekaligus: angka ringkasan seluruh aplikasi dan daftar
// pengguna terbaru, supaya dasbor admin cukup sekali memuat.
func (h *Handler) RingkasanAdmin(c *fiber.Ctx) error {
	ringkas, err := h.Q.RingkasanAdmin(c.Context())
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca ringkasan admin")
	}

	baris, err := h.Q.DaftarPenggunaAdmin(c.Context(), batasPenggunaAdmin)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca daftar pengguna")
	}

	// Antrean tinjauan dibaca terpisah supaya kegagalannya tidak menjatuhkan
	// seluruh dasbor: angka 0 lebih baik daripada halaman kosong.
	menunggu, err := h.Q.JumlahMenungguTinjauan(c.Context())
	if err != nil {
		menunggu = 0
	}

	pengguna := make([]penggunaAdminDTO, 0, len(baris))
	for _, p := range baris {
		pengguna = append(pengguna, penggunaAdminDTO{
			ID:              uuidString(p.ID),
			Username:        p.Username,
			Nama:            p.Nama,
			Role:            p.Role,
			Level:           p.Level,
			XP:              p.Xp,
			Streak:          p.Streak,
			TerakhirAktif:   p.TerakhirAktif,
			Dibuat:          p.CreatedAt.Time.UTC().Format(time.RFC3339),
			SudahPerkenalan: p.SudahPerkenalan,
			Jiwa:            p.Jiwa,
			Raga:            p.Raga,
			Harta:           p.Harta,
			Ilmu:            p.Ilmu,
			Karma:           p.Karma,
		})
	}

	return c.JSON(fiber.Map{
		"ringkasan": ringkasanAdminDTO{
			TotalPengguna:    ringkas.TotalPengguna,
			Aktif7Hari:       ringkas.Aktif7Hari,
			Baru7Hari:        ringkas.Baru7Hari,
			JumlahAdmin:      ringkas.JumlahAdmin,
			SudahPerkenalan:  ringkas.SudahPerkenalan,
			TotalMisi:        ringkas.TotalMisi,
			MisiBerjalan:     ringkas.MisiBerjalan,
			MisiSelesai:      ringkas.MisiSelesai,
			MisiDiklaim:      ringkas.MisiDiklaim,
			MisiTerlewat:     ringkas.MisiTerlewat,
			TotalLaporan:     ringkas.TotalLaporan,
			SuratBelumDibaca: ringkas.SuratBelumDibaca,
			TarotDibuka:      ringkas.TarotDibuka,
			GantiNama:        ringkas.GantiNama,
			RataLevel:        ringkas.RataLevel,
			MenungguTinjauan: menunggu,
		},
		"pengguna": pengguna,
		"batas":    batasPenggunaAdmin,
	})
}
