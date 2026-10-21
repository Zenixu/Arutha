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
	"github.com/aruthtale/arutha/backend/internal/models"
)

// Aturan undian bakat.
//
//	bakatKartuPerRoll  — satu undian menampilkan sekaligus berapa kartu
//	bakatTukarPerKartu — berapa kali satu kartu boleh ditukar sebelum dipilih
//	bakatMaksDimiliki  — batas bakat yang boleh dimiliki sekaligus
//
// Satu undian diberikan setiap kali naik level; level 1 belum punya jatah, jadi
// undian pertama terbuka di level 2.
//
// Bentuk undiannya sengaja begitu: tiga kartu sekaligus supaya pengguna bisa
// MEMBANDINGKAN pilihan, dan satu kali tukar per kartu supaya kartu yang jelek
// bisa diganti tanpa memakan jatah undiannya. Aturan lama (tiga roll terpisah,
// satu bakat per roll, membuang = jatah hangus) membuat pengguna memutuskan
// tanpa pembanding dan dihukum karena berhati-hati.
const (
	bakatKartuPerRoll  = 3
	bakatTukarPerKartu = 1
	bakatMaksDimiliki  = 3
)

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
	Sumber   string
	Tukar    int32
	Sebelum  string
}

// KartuBakat adalah satu kartu undian yang masih menunggu keputusan.
type KartuBakat struct {
	Urutan   int32
	TalentID string
	Tukar    int32
	Sebelum  string
}

// SisaBakat merangkum keadaan undian bakat seorang pengguna.
type SisaBakat struct {
	Total    int // seluruh undian yang pernah diberikan
	Terpakai int // undian yang sudah selesai (dipilih maupun dilewati)
	Sisa     int // undian yang masih bisa dipakai, termasuk yang sedang berjalan
	Level    int32
	Terbuka  bool // undian level itu sudah dibuka dan kartunya menunggu
	Kartu    []KartuBakat
	Dimiliki []string
	// Reroll: sisa jatah "ganti seluruh kartu" gratis (hadiah setelah
	// mendaftar). Tidak dihitung dari riwayat seperti jatah undian — angkanya
	// ada di kolom arutha_user.reroll_bakat supaya bisa ditambah tanpa
	// mengubah aturan.
	Reroll int
}

// ringkasBakat menghitung keadaan undian dari level pengguna dan riwayatnya.
//
// Jatah tidak pernah disimpan sebagai angka tersendiri: selalu (level - 1),
// satu undian per level. Dengan begitu jatah tidak bisa meleset dari riwayatnya,
// dan tidak ada dua sumber kebenaran yang bisa berselisih.
//
// Undian yang sedang berjalan adalah level TERKECIL yang belum selesai — jatah
// level lama dihabiskan lebih dulu. Sebuah level dianggap selesai begitu tidak
// ada lagi kartunya yang berstatus 'pending', entah karena dipilih, dilewati,
// atau seluruh kartunya sudah ditolak.
func ringkasBakat(level int32, riwayat []RollBakat) SisaBakat {
	out := SisaBakat{}
	if level > 1 {
		out.Total = int(level - 1)
	}

	perLevel := map[int32][]RollBakat{}
	for _, r := range riwayat {
		if r.Aksi == "picked" {
			out.Dimiliki = append(out.Dimiliki, r.TalentID)
		}
		// Bakat pemberian admin berbagi tabel ini tetapi bukan bagian dari
		// riwayat undian: barisnya tidak boleh memakai jatah, jadi ia tidak
		// ikut dihitung sebagai undian level mana pun.
		if r.Sumber != "gacha" {
			continue
		}
		perLevel[r.Level] = append(perLevel[r.Level], r)
	}

	for l := int32(2); l <= level; l++ {
		kartu := perLevel[l]
		if len(kartu) == 0 {
			// Belum pernah diundi: inilah undian berikutnya.
			out.Level = l
			break
		}
		if !adaKartuPending(kartu) {
			out.Terpakai++
			continue
		}
		out.Level = l
		out.Terbuka = true
		for _, k := range kartu {
			if k.Aksi == "pending" {
				out.Kartu = append(out.Kartu, KartuBakat{
					Urutan:   k.Urutan,
					TalentID: k.TalentID,
					Tukar:    k.Tukar,
					Sebelum:  k.Sebelum,
				})
			}
		}
		sort.Slice(out.Kartu, func(i, j int) bool { return out.Kartu[i].Urutan < out.Kartu[j].Urutan })
		break
	}

	out.Sisa = out.Total - out.Terpakai
	if out.Sisa < 0 {
		out.Sisa = 0
	}
	return out
}

func adaKartuPending(kartu []RollBakat) bool {
	for _, k := range kartu {
		if k.Aksi == "pending" {
			return true
		}
	}
	return false
}

// DaftarBakat — keadaan bakat pengguna: jatah, kartu undian yang sedang
// menunggu, bakat yang sudah dimiliki, dan peluang tiap tingkat.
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

// UndiBakat — membuka undian level yang sedang berjalan.
//
// Bila kartunya sudah ada, kartu ITU yang dikembalikan — bukan undian baru.
// Jadi menyegarkan halaman tidak bisa dipakai untuk mengundi ulang sampai dapat
// bakat yang diinginkan; hasil undiannya tersimpan di database, bukan hanya di
// peramban. Untuk mengganti kartu ada jalur tersendiri (TukarKartu), dan
// jumlahnya dibatasi.
func (h *Handler) UndiBakat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	s, err := h.ringkasBakatUser(c, id)
	if err != nil {
		return err
	}

	if s.Level == 0 || s.Sisa <= 0 {
		return fiber.NewError(fiber.StatusConflict,
			"belum ada jatah undian — naik level dulu untuk membuka undian baru")
	}

	if err := h.lengkapiKartu(c, id, s); err != nil {
		return err
	}
	if s, err = h.ringkasBakatUser(c, id); err != nil {
		return err
	}
	return c.JSON(balasanBakat(s))
}

// TukarKartu — menukar satu kartu undian yang masih menunggu keputusan.
//
// Tiap kartu hanya boleh ditukar sekali (lihat bakatTukarPerKartu). Yang
// menggantikannya diundi dari bakat yang belum dimiliki dan belum muncul di
// undian ini — termasuk kartu yang sudah ditukar keluar, supaya menukar tidak
// pernah mengembalikan bakat yang barusan dibuang.
func (h *Handler) TukarKartu(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	var req models.SlotRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "permintaan tidak terbaca")
	}
	s, err := h.ringkasBakatUser(c, id)
	if err != nil {
		return err
	}
	if !s.Terbuka {
		return fiber.NewError(fiber.StatusConflict, "tidak ada undian yang sedang berjalan")
	}

	var kartu *KartuBakat
	for i := range s.Kartu {
		if s.Kartu[i].Urutan == req.Slot {
			kartu = &s.Kartu[i]
			break
		}
	}
	if kartu == nil {
		return fiber.NewError(fiber.StatusConflict, "kartu itu tidak ada di undian ini")
	}
	if kartu.Tukar >= bakatTukarPerKartu {
		return fiber.NewError(fiber.StatusConflict, "kartu ini sudah pernah ditukar")
	}

	bakat, ok := undiSatuBakat(content.All().Talents, terpakaiDiUndian(s))
	if !ok {
		return fiber.NewError(fiber.StatusConflict, "semua bakat sudah kamu miliki")
	}

	if _, err := h.Q.BakatTukar(c.Context(), dbgen.BakatTukarParams{
		UserID:   id,
		Level:    s.Level,
		Urutan:   req.Slot,
		TalentID: bakat.ID,
		Rarity:   bakat.Rarity,
	}); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return fiber.NewError(fiber.StatusConflict, "kartu ini sudah pernah ditukar")
		}
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menukar kartu")
	}

	if s, err = h.ringkasBakatUser(c, id); err != nil {
		return err
	}
	return c.JSON(balasanBakat(s))
}

// bakatPengganti mengundi satu tangan BARU untuk reroll: sebanyak kartu yang
// sedang terbuka, semuanya berbeda, dan tidak ada yang sudah dimiliki maupun
// yang baru saja dibuang. `terpakaiDiUndian` sudah memuat ketiga kartu lama,
// jadi hasil reroll tidak pernah mengembalikan kartu yang sama.
func bakatPengganti(s SisaBakat) ([]content.Talent, bool) {
	terpakai := terpakaiDiUndian(s)
	baru := make([]content.Talent, 0, len(s.Kartu))
	for range s.Kartu {
		t, ok := undiSatuBakat(content.All().Talents, terpakai)
		if !ok {
			return nil, false
		}
		terpakai[t.ID] = true
		baru = append(baru, t)
	}
	return baru, true
}

// RerollSemuaBakat — mengganti SELURUH kartu undian yang sedang berjalan.
//
// Ini hadiah setelah mendaftar: satu kali per akun, dan TIDAK hangus — jatahnya
// disimpan sampai pengguna memakainya di undian mana pun (undian pertama baru
// terbuka di level 2, sedangkan akun baru masih level 1). Beda dengan
// TukarKartu yang mengganti satu kartu dan berlaku sekali per kartu, per level.
func (h *Handler) RerollSemuaBakat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	s, err := h.ringkasBakatUser(c, id)
	if err != nil {
		return err
	}
	if !s.Terbuka {
		return fiber.NewError(fiber.StatusConflict, "tidak ada undian yang sedang berjalan")
	}
	if s.Reroll <= 0 {
		return fiber.NewError(fiber.StatusConflict, "jatah reroll gratis sudah habis")
	}

	baru, ok := bakatPengganti(s)
	if !ok {
		return fiber.NewError(fiber.StatusConflict, "semua bakat sudah kamu miliki")
	}

	// Jatah dipotong lebih dulu: kalau dua permintaan datang bersamaan, hanya
	// satu yang berhasil memotong, jadi satu hadiah tidak bisa dipakai dua kali.
	if _, err := h.Q.BakatRerollPakai(c.Context(), id); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return fiber.NewError(fiber.StatusConflict, "jatah reroll gratis sudah habis")
		}
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memakai reroll")
	}

	for i, k := range s.Kartu {
		if _, err := h.Q.BakatRerollKartu(c.Context(), dbgen.BakatRerollKartuParams{
			UserID:   id,
			Level:    s.Level,
			Urutan:   k.Urutan,
			TalentID: baru[i].ID,
			Rarity:   baru[i].Rarity,
		}); err != nil {
			return fiber.NewError(fiber.StatusInternalServerError, "gagal mengganti kartu")
		}
	}

	if s, err = h.ringkasBakatUser(c, id); err != nil {
		return err
	}
	return c.JSON(balasanBakat(s))
}

// PilihBakat — mengambil satu kartu sebagai milik.
//
// Bila bakat yang dimiliki sudah penuh (atau masih lebih dari batas karena
// sisa aturan lama), pengguna WAJIB menunjuk sendiri bakat lama yang dilepas —
// server tidak memilihkan. Berapa yang harus dilepas dihitung dari jumlah yang
// dimiliki, jadi hasil akhirnya tidak pernah melebihi batas.
func (h *Handler) PilihBakat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	var req models.PilihBakatRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "permintaan tidak terbaca")
	}
	s, err := h.ringkasBakatUser(c, id)
	if err != nil {
		return err
	}
	if !s.Terbuka {
		return fiber.NewError(fiber.StatusConflict, "tidak ada undian yang sedang berjalan")
	}

	ada := false
	for _, k := range s.Kartu {
		if k.Urutan == req.Slot {
			ada = true
			break
		}
	}
	if !ada {
		return fiber.NewError(fiber.StatusConflict, "kartu itu tidak ada di undian ini")
	}

	dimiliki := map[string]bool{}
	for _, t := range s.Dimiliki {
		dimiliki[t] = true
	}
	wajibLepas := hitungWajibLepas(len(s.Dimiliki))
	if len(req.Lepas) != wajibLepas {
		return fiber.NewError(fiber.StatusConflict, pesanLepas(wajibLepas, len(s.Dimiliki)))
	}
	terlihat := map[string]bool{}
	for _, t := range req.Lepas {
		if !dimiliki[t] || terlihat[t] {
			return fiber.NewError(fiber.StatusConflict,
				"bakat yang mau dilepas bukan milikmu")
		}
		terlihat[t] = true
	}

	hasil, err := h.Q.BakatPilih(c.Context(), dbgen.BakatPilihParams{
		UserID: id,
		Level:  s.Level,
		Urutan: req.Slot,
		Lepas:  req.Lepas,
	})
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan pilihan")
	}
	if hasil.Dipilih != 1 {
		return fiber.NewError(fiber.StatusConflict, "undian ini sudah diputuskan")
	}
	if int(hasil.Dilepas) != wajibLepas {
		return fiber.NewError(fiber.StatusConflict, "bakat yang mau dilepas bukan milikmu")
	}

	if s, err = h.ringkasBakatUser(c, id); err != nil {
		return err
	}
	return c.JSON(balasanBakat(s))
}

// LewatiBakat — menutup undian tanpa mengambil apa pun.
//
// Dipakai saat bakat yang dimiliki sudah penuh dan pengguna tidak mau mengganti
// satu pun. Jatahnya tetap terpakai: melewati adalah keputusan, bukan
// pembatalan — kalau tidak, undian yang dilewati bisa dicoba lagi tanpa henti
// sampai keluar bakat yang diinginkan.
func (h *Handler) LewatiBakat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	s, err := h.ringkasBakatUser(c, id)
	if err != nil {
		return err
	}
	if !s.Terbuka {
		return fiber.NewError(fiber.StatusConflict, "tidak ada undian yang sedang berjalan")
	}
	if err := h.Q.BakatLewati(c.Context(), dbgen.BakatLewatiParams{
		UserID: id,
		Level:  s.Level,
	}); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal melewati undian")
	}
	if s, err = h.ringkasBakatUser(c, id); err != nil {
		return err
	}
	return c.JSON(balasanBakat(s))
}

// LepasBakat — melepas satu bakat yang dimiliki tanpa menunggu undian.
//
// Hanya berguna saat jumlah bakat melebihi batas, dan itu hanya mungkin dari
// sisa aturan lama yang belum membatasi jumlahnya. Tanpa jalur ini, satu-satunya
// cara merapikannya adalah menunggu undian berikutnya — dan pengguna yang tidak
// mau mengundi akan terjebak dengan jumlah yang tidak sah.
func (h *Handler) LepasBakat(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	var req models.LepasBakatRequest
	if err := c.BodyParser(&req); err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "permintaan tidak terbaca")
	}
	if _, err := h.Q.BakatLepas(c.Context(), dbgen.BakatLepasParams{
		UserID:   id,
		TalentID: req.TalentID,
	}); err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return fiber.NewError(fiber.StatusConflict, "bakat itu bukan milikmu")
		}
		return fiber.NewError(fiber.StatusInternalServerError, "gagal melepas bakat")
	}

	s, err := h.ringkasBakatUser(c, id)
	if err != nil {
		return err
	}
	return c.JSON(balasanBakat(s))
}

// lengkapiKartu memastikan undian yang sedang berjalan punya tiga kartu.
//
// Biasanya tidak melakukan apa pun: kartunya sudah lengkap sejak undian dibuka.
// Kalau ada slot yang kosong, slot itulah yang diundi. Kartu yang sudah ada
// tidak pernah diundi ulang — BakatUndi memenangkan baris lama — jadi menekan
// "Undi sekarang" berkali-kali tetap menghasilkan kartu yang sama.
func (h *Handler) lengkapiKartu(c *fiber.Ctx, id pgtype.UUID, s SisaBakat) error {
	terpakai := terpakaiDiUndian(s)
	ada := map[int32]bool{}
	for _, k := range s.Kartu {
		ada[k.Urutan] = true
	}

	for u := int32(1); u <= bakatKartuPerRoll; u++ {
		if ada[u] {
			continue
		}
		bakat, ok := undiSatuBakat(content.All().Talents, terpakai)
		if !ok {
			return fiber.NewError(fiber.StatusConflict, "semua bakat sudah kamu miliki")
		}
		terpakai[bakat.ID] = true
		if _, err := h.Q.BakatUndi(c.Context(), dbgen.BakatUndiParams{
			UserID:   id,
			Level:    s.Level,
			Urutan:   u,
			TalentID: bakat.ID,
			Rarity:   bakat.Rarity,
		}); err != nil {
			return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan hasil undian")
		}
	}
	return nil
}

// terpakaiDiUndian menyusun himpunan bakat yang tidak boleh terundi lagi di
// undian ini: yang sudah dimiliki, kartu yang sedang tampil, dan bakat yang
// sudah ditukar keluar dari undian ini.
func terpakaiDiUndian(s SisaBakat) map[string]bool {
	terpakai := make(map[string]bool, len(s.Dimiliki)+2*len(s.Kartu))
	for _, t := range s.Dimiliki {
		terpakai[t] = true
	}
	for _, k := range s.Kartu {
		terpakai[k.TalentID] = true
		if k.Sebelum != "" {
			terpakai[k.Sebelum] = true
		}
	}
	return terpakai
}

// undiSatuBakat mengundi satu bakat dari kandidat yang belum terpakai.
func undiSatuBakat(semua []content.Talent, terpakai map[string]bool) (content.Talent, bool) {
	return content.UndiBakat(content.BakatTersedia(semua, terpakai), content.BobotBakat, rand.Float64)
}

// hitungWajibLepas menentukan berapa bakat lama yang harus dilepas supaya
// jumlah bakat setelah mengambil satu kartu baru tidak melebihi batas.
//
// Selama jumlahnya masih di bawah batas, mengambil kartu tidak menghilangkan
// apa pun. Begitu penuh, satu kartu baru berarti satu bakat lama harus pergi —
// dan bila jumlahnya lebih dari batas (sisa aturan lama), selisihnya ikut
// dirapikan sekalian supaya hasil akhirnya benar-benar tiga.
func hitungWajibLepas(dimiliki int) int {
	n := dimiliki + 1 - bakatMaksDimiliki
	if n < 0 {
		return 0
	}
	return n
}

// pesanLepas menjelaskan berapa bakat lama yang harus dilepas, dalam bahasa
// yang bisa dibaca pengguna.
func pesanLepas(wajib, dimiliki int) string {
	switch {
	case wajib <= 0:
		return "kamu belum perlu melepas bakat apa pun"
	case dimiliki > bakatMaksDimiliki:
		return "bakatmu melebihi batas — pilih bakat mana yang dilepas"
	default:
		return "bakatmu sudah penuh — pilih dulu bakat mana yang dilepas"
	}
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
			Sumber:   r.Sumber,
			Tukar:    r.Tukar,
			Sebelum:  r.Sebelum,
		})
	}
	s := ringkasBakat(user.Level, riwayat)
	s.Reroll = int(user.RerollBakat)
	return s, nil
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

	var kartu any
	sisaTukar := 0
	if s.Terbuka {
		daftar := make([]fiber.Map, 0, len(s.Kartu))
		for _, k := range s.Kartu {
			t, ok := content.TalentByID(k.TalentID)
			if !ok {
				continue
			}
			boleh := k.Tukar < bakatTukarPerKartu
			if boleh {
				sisaTukar++
			}
			daftar = append(daftar, fiber.Map{
				"slot":        k.Urutan,
				"bakat":       t,
				"tukar":       k.Tukar,
				"boleh_tukar": boleh,
			})
		}
		kartu = daftar
	}

	var sesi any
	if s.Level > 0 {
		sesi = fiber.Map{
			"level":      s.Level,
			"terbuka":    s.Terbuka,
			"sisa_tukar": sisaTukar,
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

	return fiber.Map{
		"batas": bakatMaksDimiliki,
		"jatah": fiber.Map{
			"per_level": 1,
			"total":     s.Total,
			"terpakai":  s.Terpakai,
			"sisa":      s.Sisa,
		},
		"sesi":     sesi,
		"reroll":   s.Reroll,
		"kartu":    kartu,
		"dimiliki": dimiliki,
		"bobot":    bobot,
	}
}
