package handlers

import (
	"testing"
)

func roll(level, urutan int32, id, aksi string) RollBakat {
	return RollBakat{Level: level, Urutan: urutan, TalentID: id, Aksi: aksi}
}

func TestRingkasBakatLevelSatu(t *testing.T) {
	s := ringkasBakat(1, nil)
	if s.Total != 0 || s.Sisa != 0 || s.Level != 0 {
		t.Fatalf("level 1 seharusnya belum punya jatah, dapat %+v", s)
	}
}

func TestRingkasBakatLevelDuaKosong(t *testing.T) {
	s := ringkasBakat(2, nil)
	if s.Total != 3 || s.Sisa != 3 {
		t.Errorf("jatah %d/%d, seharusnya 3/3", s.Sisa, s.Total)
	}
	if s.Level != 2 || s.Urutan != 1 || s.SisaSesi != 3 {
		t.Errorf("sesi level %d roll %d (sisa %d), seharusnya level 2 roll 1 (sisa 3)",
			s.Level, s.Urutan, s.SisaSesi)
	}
	if s.Pending != nil {
		t.Error("belum ada undian, seharusnya tidak ada yang menunggu")
	}
}

func TestRingkasBakatMenungguKeputusan(t *testing.T) {
	riwayat := []RollBakat{roll(2, 1, "c_karma_1", "pending")}
	s := ringkasBakat(2, riwayat)

	if s.Pending == nil || s.Pending.TalentID != "c_karma_1" {
		t.Fatalf("undian yang menunggu tidak terbaca: %+v", s.Pending)
	}
	if s.Sisa != 2 || s.Urutan != 2 || s.SisaSesi != 2 {
		t.Errorf("sisa %d, urutan berikutnya %d, sisa sesi %d — seharusnya 2/2/2",
			s.Sisa, s.Urutan, s.SisaSesi)
	}
}

func TestRingkasBakatJatahHabis(t *testing.T) {
	riwayat := []RollBakat{
		roll(2, 1, "c_karma_1", "picked"),
		roll(2, 2, "u_all_1", "discarded"),
		roll(2, 3, "c_raga_3", "picked"),
	}
	s := ringkasBakat(2, riwayat)

	if s.Total != 3 || s.Terpakai != 3 || s.Sisa != 0 {
		t.Errorf("jatah %d terpakai %d sisa %d, seharusnya 3/3/0", s.Total, s.Terpakai, s.Sisa)
	}
	if s.Level != 0 {
		t.Errorf("sesi masih level %d padahal jatah habis", s.Level)
	}
	if len(s.Dimiliki) != 2 {
		t.Errorf("dimiliki %d bakat, seharusnya 2", len(s.Dimiliki))
	}
	if s.Pending != nil {
		t.Error("tidak ada yang menunggu, seharusnya nil")
	}
}

// Jatah level lama dihabiskan lebih dulu: sesi baru tidak dibuka selagi masih
// ada sisa di level sebelumnya.
func TestRingkasBakatSesiPalingLamaDulu(t *testing.T) {
	riwayat := []RollBakat{
		roll(2, 1, "c_karma_1", "picked"),
		roll(2, 2, "c_raga_3", "picked"),
		roll(2, 3, "c_ilmu_3", "picked"),
	}
	s := ringkasBakat(3, riwayat)

	if s.Total != 6 || s.Sisa != 3 {
		t.Errorf("jatah %d sisa %d, seharusnya 6/3", s.Total, s.Sisa)
	}
	if s.Level != 3 || s.Urutan != 1 {
		t.Errorf("sesi level %d roll %d, seharusnya level 3 roll 1", s.Level, s.Urutan)
	}
}

// "Buang" hanya berlaku pada sesi yang sedang berjalan. Yang dibuang di level
// sebelumnya tidak boleh ikut terbawa.
func TestRingkasBakatBuangHanyaSesiBerjalan(t *testing.T) {
	riwayat := []RollBakat{
		roll(2, 1, "c_karma_1", "picked"),
		roll(2, 2, "u_all_1", "discarded"),
		roll(2, 3, "c_raga_3", "picked"),
		roll(3, 1, "r_all_1", "discarded"),
	}
	s := ringkasBakat(3, riwayat)

	if s.Level != 3 || s.Urutan != 2 {
		t.Fatalf("sesi level %d roll %d, seharusnya level 3 roll 2", s.Level, s.Urutan)
	}
	if len(s.Dibuang) != 1 || s.Dibuang[0] != "r_all_1" {
		t.Errorf("dibuang %v, seharusnya hanya r_all_1 dari level 3", s.Dibuang)
	}
}

// Dua level tertinggal: yang paling lama tetap didahulukan.
func TestRingkasBakatDuaLevelTertinggal(t *testing.T) {
	riwayat := []RollBakat{roll(2, 1, "c_karma_1", "discarded")}
	s := ringkasBakat(4, riwayat)

	if s.Total != 9 || s.Sisa != 8 {
		t.Errorf("jatah %d sisa %d, seharusnya 9/8", s.Total, s.Sisa)
	}
	if s.Level != 2 || s.Urutan != 2 {
		t.Errorf("sesi level %d roll %d, seharusnya level 2 roll 2", s.Level, s.Urutan)
	}
	if len(s.Dibuang) != 1 || s.Dibuang[0] != "c_karma_1" {
		t.Errorf("dibuang %v, seharusnya c_karma_1", s.Dibuang)
	}
}

// Riwayat yang lebih banyak dari jatah (tidak mungkin terjadi karena indeks
// unik, tetapi mungkin kalau level diturunkan) tidak boleh menghasilkan sisa
// negatif.
func TestRingkasBakatSisaTidakNegatif(t *testing.T) {
	riwayat := []RollBakat{
		roll(2, 1, "a", "picked"),
		roll(2, 2, "b", "picked"),
		roll(2, 3, "c", "picked"),
		roll(3, 1, "d", "picked"),
	}
	s := ringkasBakat(2, riwayat)
	if s.Sisa < 0 {
		t.Errorf("sisa %d, seharusnya tidak negatif", s.Sisa)
	}
}
