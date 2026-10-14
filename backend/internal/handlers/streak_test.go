package handlers

import (
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/content"
)

func tanggalWIB(y int, m time.Month, d int) time.Time {
	return time.Date(y, m, d, 10, 0, 0, 0, content.ZonaArutha())
}

func tanggalAktif(t time.Time) pgtype.Date {
	return pgtype.Date{Time: t, Valid: true}
}

func TestStreakBerlaku(t *testing.T) {
	hari := tanggalWIB(2026, 10, 14)

	kasus := []struct {
		nama   string
		streak int32
		aktif  pgtype.Date
		ingin  int32
	}{
		{"aktif hari ini — rentetan tetap", 100, tanggalAktif(hari), 100},
		{"aktif kemarin — masih berlaku (masa tenggang)", 100, tanggalAktif(hari.AddDate(0, 0, -1)), 100},
		{"dua hari lalu — hangus", 100, tanggalAktif(hari.AddDate(0, 0, -2)), 0},
		{"lama tidak aktif — hangus", 57, tanggalAktif(hari.AddDate(0, 0, -30)), 0},
		{"belum pernah aktif — nol", 12, pgtype.Date{}, 0},
	}
	for _, k := range kasus {
		if hasil := streakBerlaku(k.streak, k.aktif, hari); hasil != k.ingin {
			t.Errorf("%s: streak %d jadi %d, seharusnya %d", k.nama, k.streak, hasil, k.ingin)
		}
	}
}

func TestStreakDiklaimHariIni(t *testing.T) {
	hari := tanggalWIB(2026, 10, 14)
	if !streakDiklaimHariIni(tanggalAktif(hari), hari) {
		t.Error("aktif hari ini seharusnya terbaca sudah diklaim")
	}
	if streakDiklaimHariIni(tanggalAktif(hari.AddDate(0, 0, -1)), hari) {
		t.Error("aktif kemarin tidak boleh terbaca sudah diklaim hari ini")
	}
	if streakDiklaimHariIni(pgtype.Date{}, hari) {
		t.Error("tanpa aktivitas tidak boleh terbaca sudah diklaim")
	}
}
