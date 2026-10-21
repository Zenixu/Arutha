package handlers

import (
	"encoding/json"
	"errors"
	"fmt"
	"log"
	"strconv"
	"strings"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/content"
	"github.com/aruthtale/arutha/backend/internal/db"
	"github.com/aruthtale/arutha/backend/internal/models"
)

// ── Konsol admin: tindakan ────────────────────────────────
//
// Berkas ini memuat endpoint yang MENGUBAH data orang lain. Tiga aturan yang
// dipegang di sini:
//
//   * Setiap rute dijaga middleware.RequireAdmin(). Tidak ada pemeriksaan peran
//     di dalam handler — satu tempat, tidak bisa lupa di satu rute.
//
//   * Setiap tindakan meninggalkan jejak di arutha_admin_action. Tindakan di
//     sini tidak bisa dibatalkan, jadi harus ada catatan siapa melakukan apa
//     kepada siapa. Kegagalan mencatat TIDAK menggagalkan tindakannya: lebih
//     baik tindakan berhasil tanpa jejak daripada admin mengulanginya dan
//     menggandakan hadiahnya.
//
//   * Tindakan yang merusak menuntut admin mengetik ulang username sasaran.
//     Kesalahan termahal di konsol admin bukan salah nilai, melainkan salah
//     baris — dan itu tidak bisa dicegah oleh dialog "yakin?".
//
// Misi spesial dibuat admin dan DIVERIFIKASI admin. Tidak ada jalur AI yang
// menyentuh berkas ini.

const (
	batasCariPengguna    = 50
	batasAntreanTinjauan = 100
	batasRiwayatAdmin    = 40
	// xpMaksSekaliBeri menjaga salah ketik: 5000 bukan 500000.
	xpMaksSekaliBeri = 100_000
)

// ── Pembantu kecil ────────────────────────────────────────

// waktuRFC3339 menyamakan bentuk waktu di seluruh konsol admin. Zona waktu
// selalu UTC supaya jam yang dilihat admin tidak bergeser sendiri.
func waktuRFC3339(t pgtype.Timestamptz) any {
	if !t.Valid {
		return nil
	}
	return t.Time.UTC().Format(time.RFC3339)
}

func waktuRFC3339Opsional(t pgtype.Timestamptz) any {
	if !t.Valid {
		return nil
	}
	return t.Time.UTC().Format(time.RFC3339)
}

// teksOpsional mengubah string kosong menjadi NULL, bukan string kosong, supaya
// kolom yang memang "tidak diisi" tidak berisi "".
func teksOpsional(s string) pgtype.Text {
	s = strings.TrimSpace(s)
	return pgtype.Text{String: s, Valid: s != ""}
}

// idDariParam membaca parameter jalur dan mengubahnya menjadi UUID.
func idDariParam(c *fiber.Ctx, nama string) (pgtype.UUID, error) {
	raw := c.Params(nama)
	if raw == "" {
		return pgtype.UUID{}, fiber.NewError(fiber.StatusBadRequest, "id tidak ada pada jalur")
	}
	id, err := parseUUID(raw)
	if err != nil || !id.Valid {
		return pgtype.UUID{}, fiber.NewError(fiber.StatusBadRequest, "id tidak valid")
	}
	return id, nil
}

// catatTindakan menulis satu baris jejak tindakan admin.
func (h *Handler) catatTindakan(c *fiber.Ctx, aktor, sasaran pgtype.UUID, aksi string, detail map[string]any) {
	b, err := json.Marshal(detail)
	if err != nil {
		b = []byte("{}")
	}
	_ = h.Q.CatatTindakanAdmin(c.Context(), db.CatatTindakanAdminParams{
		ActorID:  aktor,
		TargetID: sasaran,
		Aksi:     aksi,
		Detail:   b,
	})
}

// cocokkanKonfirmasi memastikan admin mengetik username sasaran dengan benar.
func cocokkanKonfirmasi(diketik, username string) bool {
	return strings.EqualFold(strings.TrimSpace(diketik), strings.TrimSpace(username))
}

// beriTahuPengguna mengirim pemberitahuan ke kotak surat pengguna bahwa datanya
// baru diubah admin.
//
// Kegagalannya SENGAJA tidak menggagalkan tindakan — sama alasannya dengan
// catatTindakan. Tindakan admin sudah tersimpan saat fungsi ini dipanggil;
// menolaknya hanya karena surat pemberitahuan gagal dibuat berarti admin harus
// mengulang tindakan yang sudah berhasil, dan mengulang "tambah 50 XP" berarti
// memberi 50 XP dua kali. Lebih baik pengguna tidak menerima kabar daripada
// hadiahnya tergandakan. Bedanya dengan catatTindakan: yang ini menyangkut
// pengguna langsung, jadi kegagalannya dicatat ke log, bukan dibuang diam-diam.
func (h *Handler) beriTahuPengguna(c *fiber.Ctx, sasaran pgtype.UUID, judul, isi string) {
	err := h.Q.KirimNotifikasiAdmin(c.Context(), db.KirimNotifikasiAdminParams{
		PenggunaID: sasaran,
		Judul:      judul,
		Isi:        isi,
	})
	if err != nil {
		log.Printf("pemberitahuan admin ke %s gagal dikirim: %v", uuidString(sasaran), err)
		return
	}
	h.kabari(sasaran, notifikasi{Jenis: "mail"})
}

// pesanXP menyusun judul dan isi pemberitahuan untuk perubahan XP.
//
// Angka baru ikut ditulis supaya pengguna tidak perlu membuka halaman lain
// hanya untuk tahu XP-nya sekarang berapa.
func pesanXP(tambah int32, alasan string, xpBaru, levelBaru int32) (string, string) {
	naik := tambah > 0
	jumlah := tambah
	if !naik {
		jumlah = -tambah
	}

	kerja, judulKata := "menambahkan", "ditambah"
	if !naik {
		kerja, judulKata = "mengurangi", "dikurangi"
	}
	judul := fmt.Sprintf("XP kamu %s %d", judulKata, jumlah)

	var b strings.Builder
	fmt.Fprintf(&b, "Admin %s %d XP pada akunmu.", kerja, jumlah)
	if alasan != "" {
		fmt.Fprintf(&b, "\n\nAlasan dari admin: %s", alasan)
	}
	fmt.Fprintf(&b, "\n\nSekarang kamu punya %d XP (tingkat %d).", xpBaru, levelBaru)
	return judul, b.String()
}

// ── Pencarian & detail ────────────────────────────────────

// CariPenggunaAdmin — GET /admin/pengguna?cari=…&batas=…
func (h *Handler) CariPenggunaAdmin(c *fiber.Ctx) error {
	cari := strings.TrimSpace(c.Query("cari"))
	batas := int32(batasCariPengguna)
	if n, err := strconv.Atoi(c.Query("batas")); err == nil && n > 0 && n <= 200 {
		batas = int32(n)
	}

	baris, err := h.Q.CariPenggunaAdmin(c.Context(), db.CariPenggunaAdminParams{Cari: cari, Batas: batas})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mencari pengguna")
	}

	hasil := make([]fiber.Map, 0, len(baris))
	for _, p := range baris {
		hasil = append(hasil, fiber.Map{
			"id":               uuidString(p.ID),
			"username":         p.Username,
			"nama":             p.Nama,
			"email":            p.Email,
			"role":             p.Role,
			"level":            p.Level,
			"xp":               p.Xp,
			"streak":           p.Streak,
			"terakhir_aktif":   p.TerakhirAktif,
			"dibuat":           waktuRFC3339(p.CreatedAt),
			"sudah_perkenalan": p.SudahPerkenalan,
			"jiwa":             p.Jiwa,
			"raga":             p.Raga,
			"harta":            p.Harta,
			"ilmu":             p.Ilmu,
			"karma":            p.Karma,
		})
	}
	return c.JSON(fiber.Map{"pengguna": hasil, "cari": cari, "batas": batas})
}

// DetailPenggunaAdmin — GET /admin/pengguna/:id
func (h *Handler) DetailPenggunaAdmin(c *fiber.Ctx) error {
	id, err := idDariParam(c, "id")
	if err != nil {
		return err
	}
	p, err := h.Q.DetailPenggunaAdmin(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "akun tidak ditemukan")
	}
	return c.JSON(fiber.Map{"pengguna": fiber.Map{
		"id":               uuidString(p.ID),
		"username":         p.Username,
		"nama":             p.Nama,
		"email":            p.Email,
		"role":             p.Role,
		"level":            p.Level,
		"xp":               p.Xp,
		"streak":           p.Streak,
		"terakhir_aktif":   p.TerakhirAktif,
		"dibuat":           waktuRFC3339(p.CreatedAt),
		"sudah_perkenalan": p.SudahPerkenalan,
		"jumlah_bakat":     p.JumlahBakat,
		"jumlah_misi":      p.JumlahMisi,
		"jumlah_surat":     p.JumlahSurat,
	}})
}

// ── Tindakan pada akun ────────────────────────────────────

// BeriXP — POST /admin/pengguna/:id/xp
//
// Nilai `tambah` boleh negatif untuk mengurangi. Level dihitung ulang dari XP
// hasil akhir supaya XP dan level yang tersimpan tidak pernah berselisih.
func (h *Handler) BeriXP(c *fiber.Ctx) error {
	aktor, err := currentUserID(c)
	if err != nil {
		return err
	}
	sasaran, err := idDariParam(c, "id")
	if err != nil {
		return err
	}

	var req models.BeriXPRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	if req.Tambah == 0 {
		return fiber.NewError(fiber.StatusBadRequest, "jumlah XP tidak boleh nol")
	}
	if req.Tambah > xpMaksSekaliBeri || req.Tambah < -xpMaksSekaliBeri {
		return fiber.NewError(fiber.StatusBadRequest, "jumlah XP di luar batas yang masuk akal")
	}

	sebelum, err := h.Q.DetailPenggunaAdmin(c.Context(), sasaran)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "akun tidak ditemukan")
	}

	xpBaru := sebelum.Xp + req.Tambah
	if xpBaru < 0 {
		xpBaru = 0
	}
	levelBaru := levelForXP(xpBaru)

	sesudah, err := h.Q.SetXPAdmin(c.Context(), db.SetXPAdminParams{
		Xp:         xpBaru,
		Level:      levelBaru,
		PenggunaID: sasaran,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan XP")
	}

	alasan := strings.TrimSpace(req.Alasan)

	h.catatTindakan(c, aktor, sasaran, "beri_xp", map[string]any{
		"tambah":        req.Tambah,
		"alasan":        alasan,
		"xp_sebelum":    sebelum.Xp,
		"xp_sesudah":    sesudah.Xp,
		"level_sebelum": sebelum.Level,
		"level_sesudah": sesudah.Level,
	})

	// Perubahan XP tanpa kabar membuat pengguna mengira ada yang rusak: angkanya
	// berubah sendiri tanpa penjelasan. Pemberitahuan ini yang menjelaskannya.
	judul, isi := pesanXP(req.Tambah, alasan, sesudah.Xp, sesudah.Level)
	h.beriTahuPengguna(c, sasaran, judul, isi)
	h.kabari(sasaran, notifikasi{Jenis: "xp", XP: sesudah.Xp, Level: sesudah.Level})

	return c.JSON(fiber.Map{
		"xp":         sesudah.Xp,
		"level":      sesudah.Level,
		"naik_level": sesudah.Level > sebelum.Level,
		"turun":      sesudah.Xp < sebelum.Xp,
	})
}

// BeriBakat — POST /admin/pengguna/:id/bakat
//
// Bakat pemberian admin ditandai sumber 'admin', jadi tidak memakai jatah
// undian gacha pengguna.
func (h *Handler) BeriBakat(c *fiber.Ctx) error {
	aktor, err := currentUserID(c)
	if err != nil {
		return err
	}
	sasaran, err := idDariParam(c, "id")
	if err != nil {
		return err
	}

	var req models.BeriBakatRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	req.TalentID = strings.TrimSpace(req.TalentID)
	if req.TalentID == "" {
		return fiber.NewError(fiber.StatusBadRequest, "bakat belum dipilih")
	}

	bakat, ok := content.TalentByID(req.TalentID)
	if !ok {
		return fiber.NewError(fiber.StatusBadRequest, "bakat tidak ada di katalog")
	}

	sebelum, err := h.Q.DetailPenggunaAdmin(c.Context(), sasaran)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "akun tidak ditemukan")
	}

	_, err = h.Q.BeriBakatAdmin(c.Context(), db.BeriBakatAdminParams{
		PenggunaID: sasaran,
		Level:      sebelum.Level,
		TalentID:   bakat.ID,
		Rarity:     bakat.Rarity,
	})
	if errors.Is(err, pgx.ErrNoRows) {
		return fiber.NewError(fiber.StatusConflict, "akun itu sudah memiliki bakat tersebut")
	}
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memberi bakat")
	}

	h.catatTindakan(c, aktor, sasaran, "beri_bakat", map[string]any{
		"talent_id": bakat.ID,
		"nama":      bakat.Name,
		"rarity":    bakat.Rarity,
	})

	h.beriTahuPengguna(c, sasaran,
		fmt.Sprintf("Bakat baru: %s", bakat.Name),
		fmt.Sprintf("Admin memberimu bakat \"%s\" (%s) sebagai hadiah.\n\nLihat di halaman Bakat. Bakat ini tidak memakai jatah undianmu.",
			bakat.Name, bakat.Rarity))

	return c.JSON(fiber.Map{"talent_id": bakat.ID, "nama": bakat.Name, "rarity": bakat.Rarity})
}

// KirimSuratPengguna — POST /admin/pengguna/:id/surat
func (h *Handler) KirimSuratPengguna(c *fiber.Ctx) error {
	aktor, err := currentUserID(c)
	if err != nil {
		return err
	}
	sasaran, err := idDariParam(c, "id")
	if err != nil {
		return err
	}

	var req models.KirimSuratPenggunaRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	req.Judul = strings.TrimSpace(req.Judul)
	req.Isi = strings.TrimSpace(req.Isi)
	if req.Judul == "" || req.Isi == "" {
		return fiber.NewError(fiber.StatusBadRequest, "judul dan isi surat harus diisi")
	}
	if len([]rune(req.Judul)) > 120 || len([]rune(req.Isi)) > 4000 {
		return fiber.NewError(fiber.StatusBadRequest, "surat terlalu panjang")
	}

	if _, err := h.Q.KirimSuratAdmin(c.Context(), db.KirimSuratAdminParams{
		PenggunaID: sasaran,
		Judul:      req.Judul,
		Isi:        req.Isi,
	}); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengirim surat")
	}

	h.catatTindakan(c, aktor, sasaran, "kirim_surat", map[string]any{"judul": req.Judul})
	h.kabari(sasaran, notifikasi{Jenis: "mail"})
	return c.JSON(fiber.Map{"terkirim": true})
}

// ResetProgresPengguna — POST /admin/pengguna/:id/reset
func (h *Handler) ResetProgresPengguna(c *fiber.Ctx) error {
	aktor, err := currentUserID(c)
	if err != nil {
		return err
	}
	sasaran, err := idDariParam(c, "id")
	if err != nil {
		return err
	}

	var req models.KonfirmasiRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}

	sebelum, err := h.Q.DetailPenggunaAdmin(c.Context(), sasaran)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "akun tidak ditemukan")
	}
	if !cocokkanKonfirmasi(req.Konfirmasi, sebelum.Username) {
		return fiber.NewError(fiber.StatusBadRequest,
			"konfirmasi tidak cocok — ketik username akun itu persis untuk melanjutkan")
	}

	if err := h.Q.ResetProgresAdmin(c.Context(), sasaran); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengatur ulang progres")
	}

	h.catatTindakan(c, aktor, sasaran, "reset_progres", map[string]any{
		"username":   sebelum.Username,
		"xp_sebelum": sebelum.Xp,
		"level":      sebelum.Level,
	})

	// Dikirim SESUDAH reset. ResetProgresAdmin membuang seluruh surat milik
	// pengguna, jadi baris ini harus ditulis setelahnya — kalau tidak, ia ikut
	// terhapus dan pengguna hanya melihat akunnya kosong tanpa penjelasan.
	h.beriTahuPengguna(c, sasaran,
		"Progres akunmu diatur ulang",
		"Admin mengatur ulang progres akunmu.\n\n"+
			"XP, tingkat, rentetan, lima dimensi, riwayat misi, dan undian bakat kembali ke titik awal. "+
			"Yang tetap: nama, email, kata sandi, tanggal lahir, jawaban perkenalan, arketipe, dan zodiakmu.\n\n"+
			"Kalau kamu merasa ini keliru, balas surat ini supaya admin bisa memeriksa.")

	return c.JSON(fiber.Map{"diatur_ulang": true})
}

// HapusPenggunaAdmin — DELETE /admin/pengguna/:id
func (h *Handler) HapusPenggunaAdmin(c *fiber.Ctx) error {
	aktor, err := currentUserID(c)
	if err != nil {
		return err
	}
	sasaran, err := idDariParam(c, "id")
	if err != nil {
		return err
	}

	var req models.KonfirmasiRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}

	sebelum, err := h.Q.DetailPenggunaAdmin(c.Context(), sasaran)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "akun tidak ditemukan")
	}
	if uuidString(aktor) == uuidString(sasaran) {
		return fiber.NewError(fiber.StatusBadRequest, "akun yang sedang dipakai tidak bisa dihapus")
	}
	if sebelum.Role == "admin" {
		return fiber.NewError(fiber.StatusBadRequest, "akun admin tidak dihapus dari konsol ini")
	}
	if !cocokkanKonfirmasi(req.Konfirmasi, sebelum.Username) {
		return fiber.NewError(fiber.StatusBadRequest,
			"konfirmasi tidak cocok — ketik username akun itu persis untuk melanjutkan")
	}

	if err := h.Q.HapusPenggunaAdmin(c.Context(), sasaran); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menghapus akun")
	}

	// Jejak ditulis SESUDAH penghapusan. target_id sengaja tetap diisi walau
	// akunnya sudah tidak ada: kolomnya tidak berelasi, jadi catatannya bertahan
	// dan tetap bisa dibaca (nama pelaku & sasaran ditampilkan sebagai
	// "(akun dihapus)" bila barisnya sudah hilang).
	h.catatTindakan(c, aktor, sasaran, "hapus_akun", map[string]any{
		"username": sebelum.Username,
		"email":    sebelum.Email,
		"level":    sebelum.Level,
		"xp":       sebelum.Xp,
	})
	return c.JSON(fiber.Map{"dihapus": true})
}

// ── Misi spesial ──────────────────────────────────────────

// rapikanMisi memeriksa payload misi dan mengembalikan pesan galat bila tidak
// masuk akal. Daftar dimensi yang sah dipakai bersama dengan onboarding
// (dimensiSah di onboarding.go) supaya nama dimensinya tidak pernah bercabang.
func rapikanMisi(req *models.MisiSpesialRequest) error {
	req.Judul = strings.TrimSpace(req.Judul)
	req.Deskripsi = strings.TrimSpace(req.Deskripsi)
	req.Dimension = strings.ToLower(strings.TrimSpace(req.Dimension))

	if len([]rune(req.Judul)) < 4 {
		return fiber.NewError(fiber.StatusBadRequest, "judul misi minimal 4 huruf")
	}
	if len([]rune(req.Judul)) > 120 {
		return fiber.NewError(fiber.StatusBadRequest, "judul misi terlalu panjang")
	}
	if len([]rune(req.Deskripsi)) > 1000 {
		return fiber.NewError(fiber.StatusBadRequest, "deskripsi misi terlalu panjang")
	}
	if req.Dimension != "" {
		if _, ok := dimensiSah[req.Dimension]; !ok {
			return fiber.NewError(fiber.StatusBadRequest, "dimensi tidak dikenal")
		}
	}
	if req.XPReward < 0 || req.XPReward > 10_000 {
		return fiber.NewError(fiber.StatusBadRequest, "hadiah XP harus antara 0 dan 10000")
	}
	if req.MinLevel < 1 || req.MinLevel > 99 {
		return fiber.NewError(fiber.StatusBadRequest, "tingkat minimum harus antara 1 dan 99")
	}
	return nil
}

// BuatMisiSpesial — POST /admin/misi-spesial
func (h *Handler) BuatMisiSpesial(c *fiber.Ctx) error {
	aktor, err := currentUserID(c)
	if err != nil {
		return err
	}
	var req models.MisiSpesialRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	if err := rapikanMisi(&req); err != nil {
		return err
	}

	misi, err := h.Q.BuatMisiSpesial(c.Context(), db.BuatMisiSpesialParams{
		Judul:      req.Judul,
		Deskripsi:  teksOpsional(req.Deskripsi),
		Dimension:  teksOpsional(req.Dimension),
		XpReward:   req.XPReward,
		MinLevel:   req.MinLevel,
		Aktif:      req.Aktif,
		DibuatOleh: aktor,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membuat misi")
	}

	h.catatTindakan(c, aktor, pgtype.UUID{}, "buat_misi", map[string]any{
		"misi_id":   uuidString(misi.ID),
		"judul":     req.Judul,
		"xp_reward": req.XPReward,
	})
	return c.JSON(fiber.Map{"id": uuidString(misi.ID)})
}

// UbahMisiSpesial — POST /admin/misi-spesial/:id
func (h *Handler) UbahMisiSpesial(c *fiber.Ctx) error {
	aktor, err := currentUserID(c)
	if err != nil {
		return err
	}
	misiID, err := idDariParam(c, "id")
	if err != nil {
		return err
	}
	var req models.MisiSpesialRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	if err := rapikanMisi(&req); err != nil {
		return err
	}

	misi, err := h.Q.UbahMisiSpesial(c.Context(), db.UbahMisiSpesialParams{
		Judul:     req.Judul,
		Deskripsi: teksOpsional(req.Deskripsi),
		Dimension: teksOpsional(req.Dimension),
		XpReward:  req.XPReward,
		MinLevel:  req.MinLevel,
		Aktif:     req.Aktif,
		MisiID:    misiID,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "misi tidak ditemukan")
	}

	h.catatTindakan(c, aktor, pgtype.UUID{}, "ubah_misi", map[string]any{
		"misi_id": uuidString(misi.ID),
		"judul":   req.Judul,
		"aktif":   misi.IsActive,
	})
	return c.JSON(fiber.Map{"id": uuidString(misi.ID), "aktif": misi.IsActive})
}

// HapusMisiSpesial — DELETE /admin/misi-spesial/:id
//
// Pengajuan yang sudah masuk ikut terhapus (ON DELETE CASCADE). Karena itu
// jawabannya menyebut berapa pengajuan yang ikut hilang — admin berhak tahu
// sebelum menyesal.
func (h *Handler) HapusMisiSpesial(c *fiber.Ctx) error {
	aktor, err := currentUserID(c)
	if err != nil {
		return err
	}
	misiID, err := idDariParam(c, "id")
	if err != nil {
		return err
	}

	if err := h.Q.HapusMisiSpesial(c.Context(), misiID); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menghapus misi")
	}
	h.catatTindakan(c, aktor, pgtype.UUID{}, "hapus_misi", map[string]any{"misi_id": uuidString(misiID)})
	return c.JSON(fiber.Map{"dihapus": true})
}

// DaftarMisiSpesial — GET /admin/misi-spesial
func (h *Handler) DaftarMisiSpesial(c *fiber.Ctx) error {
	baris, err := h.Q.DaftarMisiSpesial(c.Context())
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca daftar misi")
	}
	hasil := make([]fiber.Map, 0, len(baris))
	for _, g := range baris {
		hasil = append(hasil, fiber.Map{
			"id":        uuidString(g.ID),
			"judul":     g.Title,
			"deskripsi": g.Deskripsi,
			"dimension": g.Dimension,
			"xp_reward": g.XpReward,
			"min_level": g.MinLevel,
			"aktif":     g.IsActive,
			"dibuat":    waktuRFC3339(g.CreatedAt),
			"menunggu":  g.Menunggu,
			"disetujui": g.Disetujui,
		})
	}
	return c.JSON(fiber.Map{"misi": hasil})
}

// ── Antrean pengajuan (ACC manual oleh admin) ─────────────

// DaftarPengajuanSpesial — GET /admin/pengajuan?saring=pending
func (h *Handler) DaftarPengajuanSpesial(c *fiber.Ctx) error {
	saring := strings.TrimSpace(c.Query("saring"))
	if saring != "" && saring != "pending" && saring != "approved" && saring != "rejected" {
		return fiber.NewError(fiber.StatusBadRequest, "penyaring tidak dikenal")
	}

	baris, err := h.Q.DaftarPengajuanSpesial(c.Context(), db.DaftarPengajuanSpesialParams{
		Saring: saring,
		Batas:  batasAntreanTinjauan,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca antrean pengajuan")
	}

	hasil := make([]fiber.Map, 0, len(baris))
	for _, s := range baris {
		hasil = append(hasil, fiber.Map{
			"id":             uuidString(s.ID),
			"status":         s.Status,
			"bukti":          s.Bukti,
			"dikirim":        waktuRFC3339(s.CreatedAt),
			"diputus":        waktuRFC3339Opsional(s.ReviewedAt),
			"catatan_admin":  s.CatatanAdmin,
			"xp_awarded":     s.XpAwarded,
			"user_id":        uuidString(s.UserID),
			"username":       s.Username,
			"nama":           s.Nama,
			"level_pengguna": s.LevelPengguna,
			"misi_id":        uuidString(s.QuestID),
			"judul_misi":     s.JudulMisi,
			"hadiah_misi":    s.HadiahMisi,
		})
	}
	return c.JSON(fiber.Map{"pengajuan": hasil, "saring": saring})
}

// PutuskanPengajuan — POST /admin/pengajuan/:id
//
// Inilah satu-satunya jalan sebuah pengajuan berubah status, dan hanya admin
// yang bisa memanggilnya. Hadiahnya dibaca dari misi, bukan dari badan
// permintaan.
func (h *Handler) PutuskanPengajuan(c *fiber.Ctx) error {
	aktor, err := currentUserID(c)
	if err != nil {
		return err
	}
	pengajuanID, err := idDariParam(c, "id")
	if err != nil {
		return err
	}

	var req models.PutuskanPengajuanRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	req.Status = strings.ToLower(strings.TrimSpace(req.Status))
	if req.Status != "approved" && req.Status != "rejected" {
		return fiber.NewError(fiber.StatusBadRequest, "keputusan harus 'approved' atau 'rejected'")
	}
	req.Catatan = strings.TrimSpace(req.Catatan)
	if len([]rune(req.Catatan)) > 1000 {
		return fiber.NewError(fiber.StatusBadRequest, "catatan terlalu panjang")
	}

	hadiah, err := h.Q.HadiahPengajuan(c.Context(), pengajuanID)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "pengajuan tidak ditemukan")
	}
	if hadiah.Status != "pending" {
		return fiber.NewError(fiber.StatusConflict, "pengajuan itu sudah diputus sebelumnya")
	}

	// Hadiah hanya diberikan bila disetujui. Misi tanpa hadiah XP tetap sah.
	xpDiberikan := int32(0)
	if req.Status == "approved" {
		xpDiberikan = hadiah.XpReward
	}

	diputus, err := h.Q.PutuskanPengajuan(c.Context(), db.PutuskanPengajuanParams{
		Status:      req.Status,
		Catatan:     teksOpsional(req.Catatan),
		XpAwarded:   xpDiberikan,
		ReviewedBy:  aktor,
		PengajuanID: pengajuanID,
	})
	if errors.Is(err, pgx.ErrNoRows) {
		// Admin lain memutus lebih dulu. Kueri hanya mengubah baris berstatus
		// 'pending', jadi perlombaan ini berakhir tanpa hadiah ganda.
		return fiber.NewError(fiber.StatusConflict, "pengajuan itu baru saja diputus admin lain")
	}
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan keputusan")
	}

	if req.Status == "approved" && diputus.XpAwarded > 0 {
		if err := h.beriHadiahMisi(c, diputus.UserID, diputus.XpAwarded, hadiah.Dimension); err != nil {
			return fiber.NewError(fiber.StatusInternalServerError, "keputusan tersimpan tetapi hadiah gagal diberikan")
		}
	}

	h.catatTindakan(c, aktor, diputus.UserID, "putus_pengajuan", map[string]any{
		"pengajuan_id": uuidString(diputus.ID),
		"misi":         hadiah.JudulMisi,
		"keputusan":    req.Status,
		"xp_diberikan": diputus.XpAwarded,
		"catatan":      req.Catatan,
	})
	return c.JSON(fiber.Map{"status": req.Status, "xp_diberikan": diputus.XpAwarded})
}

// beriHadiahMisi menambahkan XP (dan satu kenaikan dimensi bila misinya
// menunjuk dimensi) kepada pengguna yang pengajuannya disetujui.
func (h *Handler) beriHadiahMisi(c *fiber.Ctx, pengguna pgtype.UUID, xpTambah int32, dimension string) error {
	sebelum, err := h.Q.DetailPenggunaAdmin(c.Context(), pengguna)
	if err != nil {
		return err
	}
	xpBaru := sebelum.Xp + xpTambah
	if _, err := h.Q.SetXPAdmin(c.Context(), db.SetXPAdminParams{
		Xp:         xpBaru,
		Level:      levelForXP(xpBaru),
		PenggunaID: pengguna,
	}); err != nil {
		return err
	}
	if dimension != "" {
		if err := h.Q.TerapkanHadiahSpesial(c.Context(), db.TerapkanHadiahSpesialParams{
			PenggunaID: pengguna,
			Dimension:  dimension,
		}); err != nil {
			return err
		}
	}
	return nil
}

// RiwayatTindakan — GET /admin/riwayat
func (h *Handler) RiwayatTindakan(c *fiber.Ctx) error {
	baris, err := h.Q.RiwayatTindakanAdmin(c.Context(), batasRiwayatAdmin)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca riwayat tindakan")
	}
	hasil := make([]fiber.Map, 0, len(baris))
	for _, a := range baris {
		var detail map[string]any
		if err := json.Unmarshal(a.Detail, &detail); err != nil {
			detail = map[string]any{}
		}
		hasil = append(hasil, fiber.Map{
			"id":      uuidString(a.ID),
			"aksi":    a.Aksi,
			"detail":  detail,
			"waktu":   waktuRFC3339(a.CreatedAt),
			"pelaku":  a.Pelaku,
			"sasaran": a.Sasaran,
		})
	}
	return c.JSON(fiber.Map{"riwayat": hasil})
}

// ── Sisi pengguna: misi spesial ───────────────────────────

// MisiSpesialSaya — GET /misi-spesial
//
// Hanya misi yang aktif dan sesuai tingkat pengguna. Misi yang sudah diajukan
// tetap ikut tampil supaya pengguna tahu keputusannya.
func (h *Handler) MisiSpesialSaya(c *fiber.Ctx) error {
	uid, err := currentUserID(c)
	if err != nil {
		return err
	}
	profil, err := h.Q.GetUserByID(c.Context(), uid)
	if err != nil {
		return fiber.NewError(fiber.StatusUnauthorized, "akun tidak ditemukan")
	}

	baris, err := h.Q.MisiSpesialUntukPengguna(c.Context(), db.MisiSpesialUntukPenggunaParams{
		PenggunaID: uid,
		Level:      profil.Level,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal membaca misi spesial")
	}

	hasil := make([]fiber.Map, 0, len(baris))
	for _, g := range baris {
		hasil = append(hasil, fiber.Map{
			"id":               uuidString(g.ID),
			"judul":            g.Title,
			"deskripsi":        g.Deskripsi,
			"dimension":        g.Dimension,
			"xp_reward":        g.XpReward,
			"min_level":        g.MinLevel,
			"status_pengajuan": g.StatusPengajuan,
			"catatan_admin":    g.CatatanAdmin,
			"diajukan_pada":    waktuRFC3339Opsional(g.DiajukanPada),
		})
	}
	return c.JSON(fiber.Map{"misi": hasil})
}

// AjukanMisiSpesial — POST /misi-spesial/:id/ajukan
func (h *Handler) AjukanMisiSpesial(c *fiber.Ctx) error {
	uid, err := currentUserID(c)
	if err != nil {
		return err
	}
	misiID, err := idDariParam(c, "id")
	if err != nil {
		return err
	}

	var req models.AjukanMisiSpesialRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "data tidak valid")
	}
	req.Bukti = strings.TrimSpace(req.Bukti)
	if len([]rune(req.Bukti)) < 10 {
		return fiber.NewError(fiber.StatusBadRequest, "tulis bukti minimal 10 huruf supaya admin bisa menilai")
	}
	if len([]rune(req.Bukti)) > 2000 {
		return fiber.NewError(fiber.StatusBadRequest, "bukti terlalu panjang")
	}

	if _, err := h.Q.AjukanMisiSpesial(c.Context(), db.AjukanMisiSpesialParams{
		QuestID:    misiID,
		PenggunaID: uid,
		Bukti:      teksOpsional(req.Bukti),
	}); errors.Is(err, pgx.ErrNoRows) {
		return fiber.NewError(fiber.StatusConflict, "kamu sudah mengajukan misi ini dan masih menunggu tinjauan")
	} else if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal mengirim pengajuan")
	}

	return c.JSON(fiber.Map{"terkirim": true, "menunggu": true})
}
