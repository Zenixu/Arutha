package content

import (
	"testing"
	"time"
)

// TestAwalMingguBerikutnya mengecek batas minggu jatah misi mingguan:
// hari yang sama tidak pernah mengembalikan dirinya, dan Senin selalu
// menjadi awal minggu berikutnya.
func TestAwalMingguBerikutnya(t *testing.T) {
	kasus := []struct {
		masuk string
		want  string
	}{
		{"2026-10-19T10:00:00+07:00", "2026-10-26"}, // Senin → Senin berikutnya
		{"2026-10-20T00:30:00+07:00", "2026-10-26"}, // Selasa dini hari
		{"2026-10-25T23:00:00+07:00", "2026-10-26"}, // Minggu malam
	}
	for _, k := range kasus {
		masuk, err := time.Parse(time.RFC3339, k.masuk)
		if err != nil {
			t.Fatalf("waktu uji tidak valid: %v", err)
		}
		if dapat := AwalMingguBerikutnya(masuk).Format("2006-01-02"); dapat != k.want {
			t.Errorf("AwalMingguBerikutnya(%s) = %s, ingin %s", k.masuk, dapat, k.want)
		}
	}
}

// TestAwalBulanBerikutnya mengecek jatah misi bulanan: pergantian bulannya
// terjadi pada tanggal 1, bukan tanggal yang sama.
func TestAwalBulanBerikutnya(t *testing.T) {
	kasus := []struct {
		masuk string
		want  string
	}{
		{"2026-10-01T05:00:00+07:00", "2026-11-01"},
		{"2026-10-19T12:00:00+07:00", "2026-11-01"},
		{"2026-10-31T23:59:00+07:00", "2026-11-01"},
		{"2026-12-31T23:59:00+07:00", "2027-01-01"}, // penyeberangan tahun
	}
	for _, k := range kasus {
		masuk, err := time.Parse(time.RFC3339, k.masuk)
		if err != nil {
			t.Fatalf("waktu uji tidak valid: %v", err)
		}
		if dapat := AwalBulanBerikutnya(masuk).Format("2006-01-02"); dapat != k.want {
			t.Errorf("AwalBulanBerikutnya(%s) = %s, ingin %s", k.masuk, dapat, k.want)
		}
	}
}

func TestZodiacForDateBatasRentang(t *testing.T) {
	kasus := []struct {
		tanggal string
		want    string
	}{
		{"1990-03-20", "pisces"},      // hari terakhir Pisces
		{"1990-03-21", "aries"},       // hari pertama Aries
		{"1990-04-19", "aries"},       // hari terakhir Aries
		{"1990-04-20", "taurus"},      // hari pertama Taurus
		{"1990-05-21", "gemini"},      // batas Gemini
		{"1990-06-21", "cancer"},      // batas Cancer
		{"1990-07-23", "leo"},         // batas Leo
		{"1990-08-23", "virgo"},       // batas Virgo
		{"1990-09-23", "libra"},       // batas Libra
		{"1990-10-23", "scorpio"},     // batas Scorpio
		{"1990-11-22", "sagittarius"}, // batas Sagittarius
		{"1990-12-21", "sagittarius"}, // hari terakhir Sagittarius
		{"1990-12-22", "capricorn"},   // hari pertama Capricorn
		{"1990-12-31", "capricorn"},   // Capricorn melewati pergantian tahun
		{"1990-01-01", "capricorn"},   // awal Januari masih Capricorn
		{"1990-01-19", "capricorn"},   // hari terakhir Capricorn
		{"1990-01-20", "aquarius"},    // hari pertama Aquarius
		{"1990-02-18", "aquarius"},    // hari terakhir Aquarius
		{"1990-02-19", "pisces"},      // hari pertama Pisces
	}
	for _, k := range kasus {
		z, ok := ZodiacForBirthDateString(k.tanggal)
		if !ok {
			t.Fatalf("%s: tidak ada rasi bintang yang cocok", k.tanggal)
		}
		if z.ID != k.want {
			t.Errorf("%s: dapat %q, seharusnya %q", k.tanggal, z.ID, k.want)
		}
	}
}

// Setiap tanggal dalam setahun harus punya tepat satu rasi bintang — tidak
// boleh ada hari yang kosong karena celah pada rentang.
func TestZodiacMenutupSeluruhTahun(t *testing.T) {
	for d := 0; d < 366; d++ {
		tgl := time.Date(1992, 1, 1, 0, 0, 0, 0, time.UTC).AddDate(0, 0, d)
		if _, ok := ZodiacForDate(tgl); !ok {
			t.Fatalf("tanggal %s tidak punya rasi bintang", tgl.Format("2006-01-02"))
		}
	}
}

func TestZodiacTanggalTidakValid(t *testing.T) {
	if _, ok := ZodiacForBirthDateString("bukan-tanggal"); ok {
		t.Error("tanggal ngawur seharusnya ditolak")
	}
}

func TestZodiacSetiapTandaPunyaBuffDanDimensi(t *testing.T) {
	dimensiSah := map[string]bool{"jiwa": true, "raga": true, "harta": true, "ilmu": true, "karma": true}
	for _, z := range All().Zodiacs {
		if z.Buff == "" || z.RPGEffect == "" {
			t.Errorf("%s: buff/rpgEffect kosong", z.ID)
		}
		if !dimensiSah[z.Dimension] {
			t.Errorf("%s: dimensi %q tidak dikenal", z.ID, z.Dimension)
		}
		if z.XPBoost <= 0 {
			t.Errorf("%s: xpBoost harus > 0", z.ID)
		}
	}
}

func TestArketipeLengkapDanUnik(t *testing.T) {
	terlihat := map[string]bool{}
	for _, a := range All().Archetypes {
		if a.ID == "" || a.Title == "" || a.Desc == "" {
			t.Errorf("arketipe %+v tidak lengkap", a)
		}
		if terlihat[a.ID] {
			t.Errorf("arketipe %q ganda", a.ID)
		}
		terlihat[a.ID] = true
		if _, ok := ArchetypeByID(a.ID); !ok {
			t.Errorf("ArchetypeByID(%q) tidak menemukan apa pun", a.ID)
		}
	}
}
