package handlers

import (
	"errors"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgtype"

	"github.com/aruthtale/arutha/backend/internal/content"
	dbgen "github.com/aruthtale/arutha/backend/internal/db"
)

// tenggangStreakHari adalah masa tenggang streak (keputusan #49).
//
// Artinya: sehari tidak membuka aplikasi TIDAK menghanguskan rentetan; baru
// dua hari berturut-turut tidak aktif membuat streak kembali 0. Rentetan tetap
// dihitung dari aktivitas terakhir, jadi tidak ada perjalanan tambahan ke
// database untuk menjaganya.
const tenggangStreakHari = 1

// selisihHari menghitung berapa hari kalender (zona WIB) yang sudah lewat sejak
// sebuah tanggal: 0 berarti hari ini, 1 berarti kemarin. `false` berarti
// tanggalnya belum pernah ada.
func selisihHari(dari pgtype.Date, sekarang time.Time) (int, bool) {
	if !dari.Valid {
		return 0, false
	}
	return content.NomorHari(sekarang) - content.NomorHari(dari.Time), true
}

// streakBerlaku menghitung streak yang benar-benar berlaku sekarang.
//
// Sehari tidak aktif tidak menghanguskan apa pun; dua hari atau lebih
// berturut-turut tidak aktif barulah membuat streak kembali 0.
func streakBerlaku(streak int32, lastActive pgtype.Date, sekarang time.Time) int32 {
	selisih, ada := selisihHari(lastActive, sekarang)
	if !ada || selisih > tenggangStreakHari {
		return 0
	}
	return streak
}

// streakDiklaimHariIni menandai apakah rentetan hari ini sudah diklaim, supaya
// tombol klaim di antarmuka tahu keadaannya.
func streakDiklaimHariIni(lastActive pgtype.Date, sekarang time.Time) bool {
	selisih, ada := selisihHari(lastActive, sekarang)
	return ada && selisih <= 0
}

// ClaimStreak — klaim streak harian.
//
// Aturannya (keputusan #49):
//
//   - sudah aktif hari ini        → 409, rentetan tidak digandakan;
//   - terakhir aktif KEMARIN      → rentetan naik satu;
//   - lebih lama dari itu / baru  → rentetan mulai lagi dari 1.
//
// Perbandingan tanggalnya memakai zona WIB, sama seperti tarot dan laporan
// harian, supaya pergantian hari di semua fitur terjadi pada saat yang sama.
func (h *Handler) ClaimStreak(c *fiber.Ctx) error {
	id, err := currentUserID(c)
	if err != nil {
		return err
	}
	user, err := h.Q.GetUserByID(c.Context(), id)
	if err != nil {
		return fiber.NewError(fiber.StatusNotFound, "pengguna tidak ditemukan")
	}

	sekarang := content.TanggalHariIni()
	selisih, ada := selisihHari(user.LastActive, sekarang)

	if ada && selisih <= 0 {
		return fiber.NewError(fiber.StatusConflict, "streak hari ini sudah diklaim")
	}

	baru := int32(1)
	if ada && selisih == tenggangStreakHari {
		baru = user.Streak + 1
	}

	updated, err := h.Q.SetStreak(c.Context(), dbgen.SetStreakParams{ID: id, Streak: baru})
	if err != nil {
		// Pagar atomik di SQL: bila dua permintaan datang bersamaan, yang kedua
		// tidak menemukan baris (last_active sudah diperbarui oleh yang pertama).
		if errors.Is(err, pgx.ErrNoRows) {
			return fiber.NewError(fiber.StatusConflict, "streak hari ini sudah diklaim")
		}
		return fiber.NewError(fiber.StatusInternalServerError, "gagal memperbarui streak")
	}
	return c.JSON(fiber.Map{
		"streak":      updated.Streak,
		"last_active": content.Hari(sekarang),
	})
}

