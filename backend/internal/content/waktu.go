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
