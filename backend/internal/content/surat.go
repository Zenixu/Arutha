package content

import "fmt"

// JudulSuratSambutan — judul surat pertama yang diterima setiap pengguna.
const JudulSuratSambutan = "Selamat datang di Arutha"

// IsiSuratSambutan menyusun isi surat sambutan dengan nama pengguna.
//
// Surat ini ditulis tangan sekali di sini, bukan disusun dari templat, supaya
// bunyinya tetap hangat dan jelas. Isi yang sama dipakai migrasi
// 000007_kotak_surat untuk pengguna yang sudah menyelesaikan perkenalan
// sebelum kotak surat ini ada.
func IsiSuratSambutan(nama string) string {
	if nama == "" {
		nama = "sahabat"
	}
	return fmt.Sprintf(`Halo, %s!

Perkenalanmu sudah selesai dan lima dimensi karaktermu sudah terbaca. Ini titik awal perjalananmu.

Tiga hal yang bisa kamu mulai sekarang:
1. Buka Dashboard — misi harianmu sudah menunggu. Selesaikan dengan catatan yang jujur; Arutha menilai proses, bukan sekadar centang.
2. Sapa The Arbiter di Pendamping — dia bisa menyusun misi baru yang lebih sesuai keadaanmu hari ini.
3. Lihat Papan Peringkat — bandingkan posisimu dengan peserta lain, lalu pilih satu dimensi yang mau kamu naikkan minggu ini.

Satu hal yang perlu kamu tahu: bukti misi dibaca sungguhan. Catatan asal-asalan akan ditolak, dan itu bukan hukuman — itu cara Arutha menjaga agar angkamu berarti.

Selamat bertumbuh.
— Arutha`, nama)
}
