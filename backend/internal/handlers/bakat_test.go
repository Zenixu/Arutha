package handlers

import (
	"testing"

	"github.com/aruthtale/arutha/backend/internal/content"
)

func kartu(level, urutan int32, id, aksi string) RollBakat {
	return RollBakat{Level: level, Urutan: urutan, TalentID: id, Aksi: aksi, Sumber: "gacha"}
}

func hadiahAdmin(level int32, id string) RollBakat {
	return RollBakat{Level: level, Urutan: 1, TalentID: id, Aksi: "picked", Sumber: "admin"}
}

func TestRingkasBakatLevelSatu(t *testing.T) {
	s := ringkasBakat(1, nil)
	if s.Total != 0 || s.Sisa != 0 || s.Level != 0 || s.Terbuka {
		t.Fatalf("level 1 seharusnya belum punya jatah, dapat %+v", s)
	}
}

func TestRingkasBakatLevelDuaKosong(t *testing.T) {
	s := ringkasBakat(2, nil)
	if s.Total != 1 || s.Sisa != 1 {
		t.Errorf("jatah %d/%d, seharusnya 1/1", s.Sisa, s.Total)
	}
	if s.Level != 2 || s.Terbuka {
		t.Errorf("undian berikutnya level %d (terbuka=%v), seharusnya level 2 dan belum terbuka",
			s.Level, s.Terbuka)
	}
	if len(s.Kartu) != 0 {
		t.Errorf("kartu %d, seharusnya belum ada", len(s.Kartu))
	}
}

// Satu undian menampilkan tiga kartu sekaligus dan BELUM dianggap terpakai
// selama belum ada keputusan — pengguna harus bisa menukar kartunya dulu.
func TestRingkasBakatTigaKartuMenunggu(t *testing.T) {
	riwayat := []RollBakat{
		kartu(2, 1, "c_karma_1", "pending"),
		kartu(2, 2, "c_raga_1", "pending"),
		kartu(2, 3, "c_ilmu_1", "pending"),
	}
	s := ringkasBakat(2, riwayat)

	if !s.Terbuka || s.Level != 2 {
		t.Fatalf("undian seharusnya terbuka di level 2, dapat %+v", s)
	}
	if len(s.Kartu) != 3 {
		t.Fatalf("kartu %d, seharusnya 3", len(s.Kartu))
	}
	if s.Kartu[0].Urutan != 1 || s.Kartu[2].Urutan != 3 {
		t.Errorf("kartu tidak terurut: %+v", s.Kartu)
	}
	if s.Terpakai != 0 || s.Sisa != 1 {
		t.Errorf("terpakai %d sisa %d, seharusnya 0/1", s.Terpakai, s.Sisa)
	}
}

func TestRingkasBakatSudahDipilih(t *testing.T) {
	riwayat := []RollBakat{
		kartu(2, 1, "c_karma_1", "picked"),
		kartu(2, 2, "c_raga_1", "discarded"),
		kartu(2, 3, "c_ilmu_1", "discarded"),
	}
	s := ringkasBakat(3, riwayat)

	if s.Terpakai != 1 || s.Sisa != 1 {
		t.Errorf("terpakai %d sisa %d, seharusnya 1/1", s.Terpakai, s.Sisa)
	}
	if s.Level != 3 || s.Terbuka {
		t.Errorf("undian berikutnya level %d (terbuka=%v), seharusnya level 3 dan belum terbuka",
			s.Level, s.Terbuka)
	}
	if len(s.Dimiliki) != 1 || s.Dimiliki[0] != "c_karma_1" {
		t.Errorf("dimiliki %v, seharusnya c_karma_1", s.Dimiliki)
	}
}

// Melewati undian tetap memakai jatahnya — kalau tidak, undian yang dilewati
// bisa dicoba lagi tanpa henti sampai keluar bakat yang diinginkan.
func TestRingkasBakatDilewati(t *testing.T) {
	riwayat := []RollBakat{
		kartu(2, 1, "c_karma_1", "discarded"),
		kartu(2, 2, "c_raga_1", "discarded"),
		kartu(2, 3, "c_ilmu_1", "discarded"),
	}
	s := ringkasBakat(2, riwayat)

	if s.Terbuka {
		t.Error("undian yang seluruh kartunya ditolak seharusnya sudah selesai")
	}
	if s.Terpakai != 1 || s.Sisa != 0 || s.Level != 0 {
		t.Errorf("terpakai %d sisa %d level %d, seharusnya 1/0/0", s.Terpakai, s.Sisa, s.Level)
	}
	if len(s.Dimiliki) != 0 {
		t.Errorf("dimiliki %v, seharusnya kosong", s.Dimiliki)
	}
}

// Bakat pemberian admin berbagi tabel yang sama, tetapi bukan bagian riwayat
// undian: ia tidak boleh memakai jatah, dan tidak boleh membuat undian sebuah
// level dianggap sudah diundi.
func TestRingkasBakatHadiahAdminTidakMemakaiJatah(t *testing.T) {
	riwayat := []RollBakat{hadiahAdmin(2, "u_all_1")}
	s := ringkasBakat(2, riwayat)

	if s.Total != 1 || s.Terpakai != 0 || s.Sisa != 1 {
		t.Errorf("jatah %d terpakai %d sisa %d, seharusnya 1/0/1", s.Total, s.Terpakai, s.Sisa)
	}
	if s.Level != 2 || s.Terbuka {
		t.Errorf("undian berikutnya level %d (terbuka=%v), seharusnya level 2 dan belum terbuka",
			s.Level, s.Terbuka)
	}
	if len(s.Dimiliki) != 1 || s.Dimiliki[0] != "u_all_1" {
		t.Errorf("dimiliki %v, seharusnya u_all_1", s.Dimiliki)
	}
}

// Undian level lama dihabiskan lebih dulu: level 4 yang belum diundi tidak
// boleh dilompati selagi level 3 masih menunggu.
func TestRingkasBakatLevelLamaDidahulukan(t *testing.T) {
	riwayat := []RollBakat{
		kartu(2, 1, "c_karma_1", "picked"),
		kartu(2, 2, "c_raga_1", "picked"),
		kartu(2, 3, "c_ilmu_1", "picked"),
	}
	s := ringkasBakat(4, riwayat)

	if s.Total != 3 || s.Sisa != 2 {
		t.Errorf("jatah %d sisa %d, seharusnya 3/2", s.Total, s.Sisa)
	}
	if s.Level != 3 {
		t.Errorf("undian berikutnya level %d, seharusnya level 3", s.Level)
	}
}

// Sisa aturan lama: sebuah level bisa punya satu kartu yang belum diputuskan
// sementara kartu lain sudah ditolak. Yang penting undiannya JANGAN dianggap
// selesai selagi masih ada kartu menunggu.
func TestRingkasBakatKartuDariAturanLama(t *testing.T) {
	riwayat := []RollBakat{
		kartu(2, 1, "c_karma_1", "pending"),
		kartu(2, 2, "c_raga_1", "discarded"),
		kartu(2, 3, "c_ilmu_1", "discarded"),
	}
	s := ringkasBakat(2, riwayat)

	if !s.Terbuka || len(s.Kartu) != 1 || s.Kartu[0].Urutan != 1 {
		t.Fatalf("seharusnya satu kartu menunggu di level 2, dapat %+v", s.Kartu)
	}
}

// Kartu yang sudah ditukar membawa catatan tukarnya ke halaman, supaya tombol
// "Tukar" bisa dimatikan dan bakat yang sudah dibuang tidak terundi lagi.
func TestRingkasBakatTukarTercatat(t *testing.T) {
	riwayat := []RollBakat{
		{Level: 2, Urutan: 1, TalentID: "c_karma_1", Aksi: "pending", Sumber: "gacha",
			Tukar: 1, Sebelum: "c_raga_1"},
		kartu(2, 2, "c_ilmu_1", "pending"),
		kartu(2, 3, "c_harta_1", "pending"),
	}
	s := ringkasBakat(2, riwayat)

	if len(s.Kartu) != 3 {
		t.Fatalf("kartu %d, seharusnya 3", len(s.Kartu))
	}
	if s.Kartu[0].Tukar != 1 || s.Kartu[0].Sebelum != "c_raga_1" {
		t.Errorf("kartu pertama %+v, seharusnya sudah ditukar sekali dari c_raga_1", s.Kartu[0])
	}
	if s.Kartu[1].Tukar != 0 {
		t.Errorf("kartu kedua seharusnya belum ditukar: %+v", s.Kartu[1])
	}
}

// Riwayat yang lebih banyak dari jatah (tidak mungkin terjadi karena indeks
// unik, tetapi mungkin kalau level diturunkan) tidak boleh menghasilkan sisa
// negatif.
func TestRingkasBakatSisaTidakNegatif(t *testing.T) {
	riwayat := []RollBakat{
		kartu(2, 1, "a", "picked"),
		kartu(2, 2, "b", "picked"),
		kartu(2, 3, "c", "picked"),
		kartu(3, 1, "d", "picked"),
		kartu(3, 2, "e", "picked"),
		kartu(3, 3, "f", "picked"),
	}
	s := ringkasBakat(2, riwayat)
	if s.Sisa < 0 {
		t.Errorf("sisa %d, seharusnya tidak negatif", s.Sisa)
	}
}

// Berapa bakat lama yang harus dilepas supaya jumlahnya setelah mengambil satu
// kartu baru tidak melebihi batas. Ini aturan yang paling mudah salah hitung,
// jadi diuji satu per satu sampai jauh di atas batas.
func TestHitungWajibLepas(t *testing.T) {
	kasus := []struct {
		dimiliki int
		harus    int
	}{
		{0, 0},
		{1, 0},
		{2, 0},
		{3, 1},
		{4, 2},
		{5, 3},
	}
	for _, k := range kasus {
		if dapat := hitungWajibLepas(k.dimiliki); dapat != k.harus {
			t.Errorf("dimiliki %d: wajib lepas %d, seharusnya %d", k.dimiliki, dapat, k.harus)
		}
	}
}

// TestBakatPenggantiTidakMengembalikanKartuLama memastikan reroll benar-benar
// mengganti seluruh tangan: jumlahnya sama, tidak ada yang kembar, dan tidak
// ada kartu lama (apalagi bakat yang sudah dimiliki) yang ikut terundi lagi.
func TestBakatPenggantiTidakMengembalikanKartuLama(t *testing.T) {
	semua := content.All().Talents
	if len(semua) < 6 {
		t.Skip("butuh minimal 6 bakat untuk menguji reroll")
	}

	lama := []KartuBakat{
		{Urutan: 1, TalentID: semua[0].ID},
		{Urutan: 2, TalentID: semua[1].ID},
		{Urutan: 3, TalentID: semua[2].ID},
	}
	s := SisaBakat{Terbuka: true, Kartu: lama, Dimiliki: []string{semua[3].ID}}

	baru, ok := bakatPengganti(s)
	if !ok {
		t.Fatal("reroll seharusnya berhasil")
	}
	if len(baru) != len(lama) {
		t.Fatalf("reroll memberi %d kartu, seharusnya %d", len(baru), len(lama))
	}

	terpakai := map[string]bool{semua[3].ID: true}
	for _, k := range lama {
		terpakai[k.TalentID] = true
	}
	for _, t2 := range baru {
		if terpakai[t2.ID] {
			t.Errorf("reroll mengembalikan bakat yang sudah terpakai: %s", t2.ID)
		}
		terpakai[t2.ID] = true
	}
}

// TestBakatPenggantiHabis memastikan reroll menolak (bukan mengembalikan kartu
// kosong) ketika seluruh bakat sudah dimiliki.
func TestBakatPenggantiHabis(t *testing.T) {
	semua := content.All().Talents
	dimiliki := make([]string, 0, len(semua))
	for _, t2 := range semua {
		dimiliki = append(dimiliki, t2.ID)
	}
	s := SisaBakat{Terbuka: true, Kartu: []KartuBakat{{Urutan: 1}, {Urutan: 2}, {Urutan: 3}}, Dimiliki: dimiliki}
	if _, ok := bakatPengganti(s); ok {
		t.Fatal("reroll seharusnya gagal saat semua bakat sudah dimiliki")
	}
}
