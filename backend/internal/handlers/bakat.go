package handlers

import (
	"errors"
	"math/rand/v2"
	"sort"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/content"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// bakatRollPerLevel adalah berapa kali pengguna boleh mengundi setiap kali naik
// level. Level 1 belum punya jatah: undian pertama baru terbuka di level 2.
const bakatRollPerLevel = 3

// urutanLangka menentukan urutan tampil dari yang paling langka, dipakai untuk
// mengurutkan daftar bakat yang sudah dimiliki.
var urutanLangka = map[string]int{
	"Common": 0, "Uncommon": 1, "Rare": 2, "Epic": 3, "Legendary": 4,
}

// RollBakat adalah satu baris riwayat undian dalam bentuk yang dipakai
// perhitungan di bawah — bukan bentuk basis datanya, supaya aturan jatahnya
// bisa diuji tanpa database.
type RollBakat struct {
	Level    int32
	Urutan   int32
	TalentID string
	Aksi     string
}

// SisaBakat merangkum keadaan undian bakat seorang pengguna.
type SisaBakat struct {
	Total         int   // seluruh roll yang pernah diberikan
	Terpakai      int   // roll yang sudah diundi
	Sisa          int   // roll yang masih bisa dipakai
	Level         int32 // level yang sedang dijalani (0 bila tidak ada sisa)
	Urutan        int32 // roll ke berapa berikutnya di level itu
	SisaSesi      int   // sisa roll pada level itu
	Pending       *RollBakat
	PendingUrutan int32 // urutan roll yang sedang menunggu keputusan (0 bila tidak ada)
	Dimiliki      []string
	Dibuang       []string // hanya yang dibuang pada sesi yang sedang berjalan
}

// ringkasBakat menghitung keadaan undian dari level pengguna dan riwayatnya.
//
// Jatah tidak pernah disimpan sebagai angka tersendiri: selalu
// (level - 1) × 3. Dengan begitu jatah tidak bisa meleset dari riwayatnya, dan
// tidak ada dua sumber kebenaran yang bisa berselisih.
//
// Sesi yang sedang berjalan adalah level TERKECIL yang masih punya sisa roll —
// jatah level lama dihabiskan lebih dulu. Daftar `Dibuang` juga hanya berlaku
// untuk sesi itu, sesuai keputusan bahwa buang tidak permanen.
func ringkasBakat(level int32, riwayat []RollBakat) SisaBakat {
	out := SisaBakat{}
	if level > 1 {
		out.Total = int(level-1) * bakatRollPerLevel
	}

	terpakaiPerLevel := map[int32]int{}
	for i := range riwayat {
		r := &riwayat[i]
		terpakaiPerLevel[r.Level]++
		switch r.Aksi {
		case "picked":
			out.Dimiliki = append(out.Dimiliki, r.TalentID)
		case "pending":
			out.Pending = r
			out.PendingUrutan = r.Urutan
		}
	}

	out.Terpakai = len(riwayat)
	out.Sisa = out.Total - out.Terpakai
	if out.Sisa < 0 {
		out.Sisa = 0
	}

	for l := int32(2); l <= level; l++ {
		if terpakaiPerLevel[l] < bakatRollPerLevel {
			out.Level = l
			out.Urutan = int32(terpakaiPerLevel[l] + 1)
			out.SisaSesi = bakatRollPerLevel - terpakaiPerLevel[l]
			break
		}
	}

	if out.Level > 0 {
		for _, r := range riwayat {
			if r.Level == out.Level && r.Aksi == "discarded" {
				out.Dibuang = append(out.Dibuang, r.TalentID)
			}
		}
	}
	return out
}

// DaftarBakat — keadaan bakat pengguna: sisa jatah, kandidat yang sedang
// menunggu keputusan, bakat yang sudah dimiliki, dan peluang tiap tingkat.
func (h *Handler) DaftarBakat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	s, err := h.ringkasBakatUser(c, id)
	if err != nil {
		return err
	}
	return c.JSON(balasanBakat(s))
}

// UndiBakat — mengundi satu kandidat bakat.
//
// Bila sudah ada kandidat yang belum diputuskan, kandidat ITU yang dikembalikan
// — bukan undian baru. Jadi menyegarkan halaman tidak bisa dipakai untuk
// mengundi ulang sampai dapat bakat yang diinginkan; hasil undiannya sendiri
// ikut tersimpan di database, bukan hanya di peramban.
func (h *Handler) UndiBakat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	s, err := h.ringkasBakatUser(c, id)
	if err != nil {
		return err
	}

	if s.Pending == nil {
		if s.Sisa <= 0 || s.Level == 0 {
			return fiber.NewError(fiber.StatusConflict,
				"belum ada jatah undian — naik level dulu untuk mendapat roll baru")
		}
		if err := h.undiSatuBakat(c, id, s); err != nil {
			return err
		}
		if s, err = h.ringkasBakatUser(c, id); err != nil {
			return err
		}
	}
	return c.JSON(balasanBakat(s))
}

// PilihBakat — mengambil kandidat yang sedang menunggu sebagai milik.
func (h *Handler) PilihBakat(c *fiber.Ctx) error { return h.putuskanBakat(c, "picked") }

// BuangBakat — membuang kandidat yang sedang menunggu.
//
// Yang dibuang tidak muncul lagi pada roll berikutnya DI SESI YANG SAMA, tetapi
// tidak dilarang selamanya: setelah naik level berikutnya, ia bisa terundi lagi.
func (h *Handler) BuangBakat(c *fiber.Ctx) error { return h.putuskanBakat(c, "discarded") }

// undiSatuBakat mengundi satu bakat lalu menyimpannya sebagai 'pending'.
//
// Yang dikecualikan dari undian: bakat yang sudah dimiliki, dan bakat yang
// sudah dibuang pada sesi ini.
func (h *Handler) undiSatuBakat(c *fiber.Ctx, id pgtype.UUID, s SisaBakat) error {
	terpakai := make(map[string]bool, len(s.Dimiliki)+len(s.Dibuang))
	for _, t := range s.Dimiliki {
		terpakai[t] = true
	}
	for _, t := range s.Dibuang {
		terpakai[t] = true
	}

	kandidat := content.BakatTersedia(content.All().Talents, terpakai)
	bakat, ok := content.UndiBakat(kandidat, content.BobotBakat, rand.Float64)
	if !ok {
		return fiber.NewError(fiber.StatusConflict, "semua bakat sudah kamu miliki")
	}

	if _, err := h.Q.BakatUndi(c.Context(), dbgen.BakatUndiParams{
		UserID:   id,
		Level:    s.Level,
		Urutan:   s.Urutan,
		TalentID: bakat.ID,
		Rarity:   bakat.Rarity,
	}); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan hasil undian")
	}
	return nil
}

// putuskanBakat menetapkan keputusan pengguna pada undian yang sedang menunggu.
func (h *Handler) putuskanBakat(c *fiber.Ctx, aksi string) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	s, err := h.ringkasBakatUser(c, id)
	if err != nil {
		return err
	}
	if s.Pending == nil {
		return fiber.NewError(fiber.StatusConflict, "tidak ada undian yang menunggu keputusan")
	}

	if _, err := h.Q.BakatPutuskan(c.Context(), dbgen.BakatPutuskanParams{
		Aksi:   aksi,
		UserID: id,
		Level:  s.Pending.Level,
		Urutan: s.Pending.Urutan,
	}); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return fiber.NewError(fiber.StatusConflict, "undian ini sudah diputuskan")
		}
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan pilihan")
	}

	if s, err = h.ringkasBakatUser(c, id); err != nil {
		return err
	}
	return c.JSON(balasanBakat(s))
}

// ringkasBakatUser membaca level pengguna dan seluruh riwayat undiannya, lalu
// meringkasnya.
func (h *Handler) ringkasBakatUser(c *fiber.Ctx, id pgtype.UUID) (SisaBakat, error) {
	user, err := h.Q.GetUserByID(c.Context(), id)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return SisaBakat{}, fiber.NewError(fiber.StatusNotFound, "pengguna tidak ditemukan")
		}
		return SisaBakat{}, fiber.NewError(fiber.StatusInternalServerError, "gagal membaca data pengguna")
	}

	rows, err := h.Q.BakatRiwayat(c.Context(), id)
	if err != nil {
		return SisaBakat{}, fiber.NewError(fiber.StatusInternalServerError, "gagal membaca riwayat bakat")
	}

	riwayat := make([]RollBakat, 0, len(rows))
	for _, r := range rows {
		riwayat = append(riwayat, RollBakat{
			Level:    r.Level,
			Urutan:   r.Urutan,
			TalentID: r.TalentID,
			Aksi:     r.Aksi,
		})
	}
	return ringkasBakat(user.Level, riwayat), nil
}

// balasanBakat menyusun balasan untuk klien.
//
// Bakat yang sudah dimiliki diurutkan dari yang paling langka supaya yang
// istimewa terlihat lebih dulu, dan peluang tiap tingkat ikut dikirim —
// undian yang peluangnya disembunyikan membuat orang merasa dipermainkan.
func balasanBakat(s SisaBakat) fiber.Map {
	dimiliki := make([]content.Talent, 0, len(s.Dimiliki))
	for _, id := range s.Dimiliki {
		if t, ok := content.TalentByID(id); ok {
			dimiliki = append(dimiliki, t)
		}
	}
	sort.SliceStable(dimiliki, func(i, j int) bool {
		return urutanLangka[dimiliki[i].Rarity] > urutanLangka[dimiliki[j].Rarity]
	})

	var kandidat any
	if s.Pending != nil {
		if t, ok := content.TalentByID(s.Pending.TalentID); ok {
			kandidat = t
		}
	}

	// Jumlah bakat per tingkat, supaya halaman bisa menulis "1% · 6 bakat".
	jumlahPerTingkat := map[string]int{}
	for _, t := range content.All().Talents {
		jumlahPerTingkat[t.Rarity]++
	}
	bobot := make([]fiber.Map, 0, len(content.BobotBakat))
	for _, b := range content.BobotBakat {
		bobot = append(bobot, fiber.Map{
			"rarity": b.Rarity,
			"persen": b.Persen,
			"jumlah": jumlahPerTingkat[b.Rarity],
		})
	}

	var sesi any
	if s.Level > 0 {
		sesi = fiber.Map{
			"level":  s.Level,
			"urutan": s.Urutan,
			"sisa":   s.SisaSesi,
			// Posisi kandidat yang sedang menunggu (0 bila tidak ada). Dipakai
			// halaman untuk menulis "Roll 2 dari 3" — supaya pengguna tahu
			// kapan roll terakhirnya tiba sebelum memutuskan membuang.
			"urutan_kandidat": s.PendingUrutan,
		}
	}

	return fiber.Map{
		"jatah": fiber.Map{
			"per_level": bakatRollPerLevel,
			"total":     s.Total,
			"terpakai":  s.Terpakai,
			"sisa":      s.Sisa,
		},
		"sesi":     sesi,
		"kandidat": kandidat,
		"dimiliki": dimiliki,
		"dibuang":  s.Dibuang,
		"bobot":    bobot,
	}
}
