package content

import "time"

// zonaArutha adalah zona waktu yang dipakai untuk menentukan pergantian hari
// (WIB, UTC+7). Ditulis tetap supaya tidak bergantung pada zona waktu sistem
// maupun zona waktu basis data.
var zonaArutha = time.FixedZone("WIB", 7*60*60)

// ZonaArutha mengembalikan zona waktu Arutha (WIB).
func ZonaArutha() *time.Location { return zonaArutha }

// TanggalHariIni mengembalikan waktu sekarang menurut zona waktu Arutha.
func TanggalHariIni() time.Time { return time.Now().In(zonaArutha) }

// Hari mengubah sebuah waktu menjadi tanggal "2006-01-02" menurut zona Arutha.
func Hari(t time.Time) string { return t.In(zonaArutha).Format("2006-01-02") }

// TengahMalamBerikutnya mengembalikan awal hari berikutnya menurut zona Arutha.
// Dipakai untuk memberi tahu pengguna kapan jatah harian kembali — misalnya
// jatah "Buat misi dengan AI" yang berlaku sehari sekali (keputusan #70).
func TengahMalamBerikutnya(t time.Time) time.Time {
	lokal := t.In(zonaArutha)
	return time.Date(lokal.Year(), lokal.Month(), lokal.Day(), 0, 0, 0, 0, zonaArutha).AddDate(0, 0, 1)
}

// AwalMingguBerikutnya mengembalikan Senin 00.00 minggu berikutnya menurut zona
// Arutha. Dipakai untuk memberi tahu pengguna kapan jatah misi mingguan
// kembali — batas minggu mengikuti Senin, sama seperti BatasMisiBerkala.
func AwalMingguBerikutnya(t time.Time) time.Time {
	lokal := t.In(zonaArutha)
	selisih := (8 - int(lokal.Weekday())) % 7
	if selisih == 0 {
		selisih = 7
	}
	awal := time.Date(lokal.Year(), lokal.Month(), lokal.Day(), 0, 0, 0, 0, zonaArutha)
	return awal.AddDate(0, 0, selisih)
}

// AwalBulanBerikutnya mengembalikan tanggal 1 pukul 00.00 bulan berikutnya
// menurut zona Arutha. Dipakai untuk memberi tahu pengguna kapan jatah misi
// bulanan kembali.
func AwalBulanBerikutnya(t time.Time) time.Time {
	lokal := t.In(zonaArutha)
	return time.Date(lokal.Year(), lokal.Month(), 1, 0, 0, 0, 0, zonaArutha).AddDate(0, 1, 0)
}

// NomorHari mengubah sebuah waktu menjadi jumlah hari sejak 1970 menurut zona
// Arutha. Selisih dua NomorHari menyatakan selisih hari kalender — dipakai
// untuk aturan masa tenggang streak dan kedaluwarsa misi harian, tanpa perlu
// membaca apa pun dari basis data.
//
// Tengah hari dipakai sebagai titik hitung supaya pembagian tidak pernah
// bergeser karena perbedaan jam.
func NomorHari(t time.Time) int {
	tt := t.In(zonaArutha)
	y, m, d := tt.Date()
	return int(time.Date(y, m, d, 12, 0, 0, 0, zonaArutha).Unix() / 86400)
}
