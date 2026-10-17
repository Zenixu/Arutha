# Arutha — RPG Pengembangan Diri dengan Pendamping AI

Aplikasi **Web + Android** yang mengubah pengembangan diri menjadi permainan RPG:
5 dimensi kehidupan (JIWA, RAGA, HARTA, ILMU, KARMA), misi (Daily/Weekly/Monthly/Spesial)
yang dibuat & diverifikasi AI, level/XP/streak, dan pendamping AI pribadi.

Dibangun untuk **Traspac Competition 2027** (bidang **Web/Mobile Apps**).

## Arsitektur
| Lapisan | Teknologi | Fase |
|---|---|---|
| Backend API | **Go** (Fiber v2) + **PostgreSQL** + **sqlc** | 1 |
| Web | **Next.js 16** (App Router, SSR) + Tailwind 4 | 2 |
| Android | **Capacitor** (static export) | 5 |
| AI | **Gemini + OpenRouter + Grok** (round-robin + race) | 3 |

## Struktur
```
arutha/
├── backend/     # API Go (cmd, internal, migrations, queries, seed)
├── web/         # Aplikasi web Next.js (App Router, src/)
│   ├── src/app/pratinjau-*/  # halaman pratinjau lokal (tanpa login) — SENGAJA
│   │                         # disimpan, di-ignore git, tidak ikut terkirim
│   ├── scripts/ # build-native.mjs (ekspor statis untuk Android)
│   └── android/ # proyek native Capacitor
├── docs/        # PRD & data referensi
├── uploads/     # gambar bukti misi (unggahan pengguna, di-ignore git)
├── docker-compose.yml
└── Makefile
```

Artefak build (`web/.next`, `web/out`, `web/android/app/build`, `backend/bin`)
**tidak** disimpan di repo — semuanya dibuat ulang oleh perintah build, dan bisa
dibuang kapan saja dengan `make bersih` (hentikan `pnpm dev` dulu). Ukuran proyek
tanpa `node_modules` sekitar **32 MB** setelah bersih.

## Menjalankan (lokal)
```bash
cp .env.example .env
docker compose up --build      # atau: make up
curl http://localhost:8080/healthz
```

> **Supabase: pakai port 6543, bukan 5432.** Pooler Supabase punya dua pintu —
> `:5432` mode sesi, `:6543` mode transaksi. Bila `:5432` menolak sambungan
> (`server closed the connection unexpectedly`, lalu backend diam beberapa saat
> sebelum gagal `ping database`), ganti port di `DATABASE_URL` ke **`:6543`**.
> Mode transaksi lebih longgar batas koneksinya; seluruh alur sudah diuji di
> sana (login berparameter, misi harian, unggah bukti).
> Port bentrok (mis. 5432 dipakai PostgreSQL lain)? Override:
> `DB_PORT=5433 API_PORT=8099 docker compose up --build`

### Aplikasi web
```bash
cd web
cp .env.example .env.local     # API_URL=http://localhost:8080
pnpm install
pnpm dev                       # http://localhost:3000
pnpm build && pnpm start       # versi produksi
```

### Masuk dengan Google (web)
1. Buat **OAuth Client ID** (tipe *Web application*) di Google Cloud Console.
2. Daftarkan origin `http://localhost:3000` (dan domain produksi) pada **Authorized JavaScript origins**.
3. Isi **dua tempat** dengan Client ID yang sama:
   - `.env` (root, untuk API Go): `GOOGLE_CLIENT_ID=...apps.googleusercontent.com`
   - `web/.env.local` (untuk halaman web): `NEXT_PUBLIC_GOOGLE_CLIENT_ID=...apps.googleusercontent.com`

Client ID memang **publik** (memang tampil di peramban). **Client secret tidak dipakai**
dan tidak perlu diisi: Arutha memverifikasi **ID token** hasil masuk ke
`https://oauth2.googleapis.com/tokeninfo` di server, lalu mencocokkan `aud` dengan Client ID.
Bila `GOOGLE_CLIENT_ID` kosong, endpoint `/auth/google` menjawab `503` dan tombolnya tidak
ditampilkan. Di **Android** tombol Google sengaja **tidak** ditampilkan (Google menolak alur
masuk di dalam WebView) — pengguna Android masuk dengan email & kata sandi.

#### Bila muncul "Akses diblokir: Error Otorisasi — no registered origin — Error 401: invalid_client"

Pesan itu **bukan** kesalahan kode. Artinya Client ID sudah benar dan dikenal Google,
tetapi **origin halaman web belum didaftarkan** di daftar izin Client ID tersebut.

Cara memperbaiki:

1. Buka [Google Cloud Console](https://console.cloud.google.com/apis/credentials) →
   **APIs & Services → Credentials** (di tampilan baru: **Google Auth Platform → Clients**).
2. Pastikan Anda berada di proyek yang **memiliki** Client ID itu — nomor proyeknya
   terlihat di awal Client ID (mis. `963333299098-…`).
3. Klik OAuth 2.0 Client ID yang dipakai aplikasi.
4. **Perhatikan kotaknya.** Di halaman Client ID ada **dua** kotak yang mirip:
   - **Authorized JavaScript origins** ← **inilah yang dipakai Arutha** (letaknya di atas)
   - **Authorized redirect URIs** ← **bukan ini** (dipakai untuk alur pengalihan halaman)

   Menaruh alamat di kotak yang salah adalah penyebab paling sering: daftar
   JavaScript origins tetap kosong, sehingga Google membalas `no registered origin`.
5. Pada **Authorized JavaScript origins** → **ADD URI**, tambahkan:
   - `http://localhost:3000` — wajib untuk pengembangan lokal
   - `http://127.0.0.1:3000` — bila halaman dibuka lewat `127.0.0.1`

   > **Jangan** menaruh alamat IP jaringan di sini (mis. `http://192.168.18.88:3000`).
   > Google menolak host berupa alamat IP mentah dengan pesan *"must use a domain that
   > is a valid top private domain"*; hanya `localhost` dan `127.0.0.1` yang dikecualikan.
   > Karena itu tombol Google memang hanya bisa dipakai dari `localhost`. Untuk menguji
   > dari HP di jaringan lokal, pakailah aplikasi Android — di sana Arutha masuk dengan
   > email & kata sandi, tanpa tombol Google (memang begitu rancangannya).
6. **Save**, tunggu sekitar 5 menit (Google menulis *"it may take 5 minutes to a few
   hours"*), lalu muat ulang halaman dengan **Ctrl+Shift+R** — peramban menyimpan
   konfigurasi Google Identity Services yang lama.
7. Bila **OAuth consent screen** masih berstatus **Testing**, tambahkan juga akun Google
   yang dipakai untuk menguji ke daftar **Test users** — kalau tidak, akan muncul
   "Akses diblokir: Arutha belum diverifikasi".

> Bagian **Authorized redirect URIs** tidak perlu diisi untuk tombol Google Arutha,
> karena alurnya memakai ID token (tanpa pengalihan halaman). Isi bagian itu hanya bila
> Anda memakai alur pengalihan, mis. callback Supabase Auth.

#### Bila muncul "Cross-Origin-Opener-Policy policy would block the window.postMessage call. cv @ client:395"

Ini **peringatan (warning), bukan error** — dan **bukan berasal dari kode Arutha**.

Penjelasannya:

- Label `client:395` menunjuk ke berkas `client` milik **Google Identity Services**
  (`https://accounts.google.com/gsi/client`), tepatnya baris 395. Jadi pesannya datang
  dari skrip Google, bukan dari berkas Arutha.
- Tombol Google Arutha memakai **GIS resmi**, yang merender tombolnya di dalam
  **iframe** `accounts.google.com/gsi/button`. GIS berkomunikasi dengan iframe itu lewat
  `window.postMessage`; ketika peramban menilai komunikasi lintas-origin itu bisa
  terhalang kebijakan **COOP**, Chrome menuliskan peringatan tersebut.
- **Arutha sendiri tidak mengirim header COOP/COEP sama sekali.** `web/next.config.ts`
  tidak menyetel header apa pun; `curl -D - http://localhost:3000/register` tidak
  memuat satu pun header `cross-origin-*`, dan `window.crossOriginIsolated` bernilai
  `false`. Yang punya kebijakan COOP adalah halaman Google, bukan halaman Arutha.
- **Tidak menghalangi masuk.** Masuk dengan Google tetap berjalan; yang benar-benar
  menggagalkan proses adalah origin yang belum terdaftar (bagian di atas).
- **Jangan "memperbaiki" dengan menambahkan header COOP ke Arutha.** Justru itu yang
  bisa memutus hubungan jendela dan membuat tombol Google gagal bekerja. Peringatan ini
  aman diabaikan dan biasanya hilang sendiri setelah origin terdaftar dengan benar.

### Perkenalan (onboarding)
Setiap pengguna baru melewati alur **tentang dirimu → 10 pertanyaan → analisis AI → hasil**:

- **Tentang dirimu** — **nama panggilan & tanggal lahir dalam satu panel**. Tanggal lahir → rasi bintang dihitung **di server** (12 rasi dipetakan ke 5 dimensi, bonus XP 10%). Kalau keduanya sudah diisi saat mendaftar (atau masuk lewat Google), langkah ini **dilewati** dan pengguna langsung masuk ke pertanyaan.
- **10 pertanyaan** (8 sifat + 1 dimensi hidup + 1 tujuan 90 hari) → dinilai AI menjadi **arketipe** (16 tipe) + skor lima dimensi. Setiap pertanyaan punya **tiga pilihan siap-pakai (1, 2, 3) plus satu kolom jawaban sendiri**; pertanyaan terakhir boleh dilewati.
- **Layar tunggu analisis** menampilkan **tahap pemrosesan AI yang bercentang**, penghitung detik, dan **slide FAQ** bergantian (bakat, streak, buff rasi bintang, raih peringkat 1, The Arbiter) supaya waktu tunggu tidak terasa seperti aplikasi menggantung. Seluruh analisis dibungkus **pagar waktu 90 detik** — lewat dari itu perhitungan bawaan yang dipakai.
- **Statistik awal paling tinggi 50** untuk tiap dimensi (aturan permainan); sisanya diraih lewat misi.
- Jawaban disimpan di tabel **`onboarding_answer`**; hasilnya tampil kembali di panel **Identitas** pada `/profile`.
- Bila seluruh penyedia AI sedang sibuk, Arutha memakai **perhitungan bawaannya sendiri** agar pengguna tetap mendapat hasil.
- Selama `onboarded` masih `false`, halaman terlindungi otomatis mengarahkan ke **`/onboarding`**.

> **Nama tampil:** yang dipakai di seluruh halaman adalah **nama panggilan**. `username` hanya pegangan akun — saat mendaftar dengan email & kata sandi, username dibuat otomatis dari email. Keduanya bisa diubah di `/settings`.

### Tutorial per halaman (masing-masing sekali)
Setiap halaman utama menawarkan **Ikuti tutorial** atau **Lewati saja** saat pertama kali dibuka — bukan hanya dasbor:

| Halaman | Langkah | Yang diperkenalkan |
|---|---|---|
| **Dasbor** | 7 | ringkasan harian → kartu level → streak → peta dimensi → daftar misi → menu utama → penutup |
| **Misi** | 4 | empat jenis misi → tombol buat misi AI → mengerjakan & mengirim bukti → misi yang terlewat |
| **Peringkat** | 4 | enam kategori → mode 10 Besar / 1–100 → kotak posisimu → penutup |
| **Kodex** | 4 | pencarian & kisi kodeks → membuka satu entri → membaca tabnya → penutup |
| **Pendamping** | 6 | dua pendamping → **The Arbiter** → **Soul Guard** → ruang obrolan → cek suasana hati → penutup |
| **Karakter** | 4 | kartu karakterku → angka pendukung → lima dimensi → penutup |

- Bila diikuti, layar **diredupkan** dan hanya satu bagian yang **bercahaya**; penjelasannya berupa **balon percakapan gaya komik** di dekat bagian itu.
- **Tombol lain tidak bisa diklik** selama tutorial berjalan (empat lapis peredup menutupi seluruh layar kecuali bagian yang disorot), jadi pemula tidak tersesat ke halaman lain.
- Selesai atau dilewati, Arutha menandai **halaman itu** lewat **`POST /me/tutorial`** dengan isi `{halaman}` (tabel `arutha_tutorial`, `UNIQUE (user_id, halaman)`); peta `tutorial` per halaman ikut dikirim di `GET /me`, sehingga tawaran itu **tidak muncul lagi** — sementara tutorial halaman lain tetap muncul saat pertama kali dibuka.
- Penandanya **di server**, bukan di penyimpanan peramban, jadi membersihkan data situs tidak mengembalikannya. Kolom lama `arutha_user.tutorial_at` tetap diisi saat tutorial dasbor selesai agar data lama tetap terbaca.

> **Kurva XP & level:** level 1 mulai dari 0 XP; naik ke level 2 butuh **1.000 XP**, lalu **setiap level berikutnya bertambah 500 XP**. Aturan ini sama persis di backend Go (`kebutuhanLevel`, `xpUntukLevel`) dan di web (`xpNaikLevel`, `xpUntukLevel`).

### Bukti misi (wajib) & gambar (opsional)
Misi **tidak bisa ditandai selesai tanpa dikerjakan**. Saat menekan **Kerjakan & kirim bukti**, pengguna mengisi:

- **Catatan bukti — WAJIB** (15–1.000 karakter): apa yang benar-benar dikerjakan.
- **Gambar bukti — OPSIONAL** (maks **5 MB**, JPG/PNG/WebP).

Bukti diperiksa **tiga lapis**, dari yang paling murah:

1. **Aturan di Go (tanpa AI).** `periksaBuktiWajar` menolak catatan yang kurang dari **5 kata**, huruf acak, kata yang diulang-ulang, salinan judul/deskripsi misi, dan deretan angka. Penolakan ini **tidak memanggil model sama sekali**, jadi tidak bisa "dibujuk".
2. **Catatan kembar.** `CekBuktiSerupa` menolak catatan identik yang sudah pernah dipakai di misi lain (satu `EXISTS`).
3. **The Arbiter (AI).** Menilai catatan **dan benar-benar melihat fotonya** bila ada gambar. Hanya penyedia yang menyatakan bisa gambar yang dipakai (`GenerateVision`), fotonya dikecilkan lebih dulu (sisi maks 1024, keluaran JPEG), dan pagar waktunya **40 detik** — terpisah dari pagar balapan biasa (25 detik).

Hasil penilaiannya:

- **Sesuai misi** → misi selesai dengan **XP penuh** + pujian singkat.
- **Tidak sesuai** → misi **DITOLAK (422) dan tetap berjalan**; panel bukti tetap terbuka dengan tulisan pengguna utuh supaya tinggal diperbaiki. Status misi **tidak pernah** berubah secara optimistis di layar.
- **Ada foto tetapi tidak bisa diperiksa** → bukti **DITOLAK** dengan saran "kirim ulang tanpa foto". Celah "kirim foto kucing untuk misi olahraga" ditutup di sini — terukur **422 dalam 20,7 detik**.
- **Tanpa foto dan semua penyedia AI tidak terjangkau** → misi selesai dengan **XP penuh** (kegagalan layanan kami tidak boleh menghambat pengguna). Jalur berfoto **tidak** mendapat keringanan ini.

Gambar bukti disimpan di server (`UPLOAD_DIR` — **selalu tulis alamat mutlak** di `.env` supaya lokasinya tidak bergantung pada folder saat API dijalankan; **tidak** masuk git): tipe berkasnya diperiksa dari **isinya** (`http.DetectContentType`), namanya diganti **UUID** acak, dan hanya bisa dibuka oleh pengguna yang sudah masuk lewat `GET /uploads/{berkas}` — bukan folder publik.

### Laporan harian (misi mingguan & bulanan)
Misi **weekly** dan **monthly** tidak bisa diselesaikan sekali klik: keduanya dikerjakan **bertahap**, satu laporan setiap hari.

- **Satu laporan per hari per misi** — dijaga `UNIQUE (quest_id, tanggal)` di database; laporan kedua di hari yang sama dijawab **409**.
- **Ambang laporan** tersimpan sebagai **kolom generated** di `arutha_quest_log` (`min_laporan`): weekly **3** hari, monthly **4** hari, daily/spesial **0**. Karena dihitung database, misi baru — termasuk yang dibuat AI — otomatis benar.
- **Menekan "Kerjakan & kirim bukti" sebelum laporannya cukup** dijawab **422** dengan penjelasan sisa harinya; tombolnya juga dinonaktifkan di antarmuka.
- Laporan harian **dinilai dengan penjaga bukti yang sama** seperti penyelesaian misi.
- Kartu misi menampilkan **bilah kemajuan** ("Laporan harian 2 dari 3 hari") dan, bila hari ini sudah melapor, tulisan **"Laporan hari ini sudah terkirim"**.
- Pita ringkasan (cincin level · penggaris XP · tiga angka misi) berjajar **mendatar sejak 880 px**
  (`min-[880px]`), bukan baru di 1024 px. Di antara keduanya — lebar **957 px** pada tangkapan layar
  pemilik produk — ketiga zona menumpuk vertikal dan pita itu terlalu tinggi; sekarang mereka sejajar
  dan tingginya **152 px**. Di bawah 880 px mereka tetap menumpuk seperti di ponsel.
- Daftar misi tetap hemat: ringkasan laporan semua misi diambil **sekali** (`RingkasanLaporanPengguna … GROUP BY quest_id`), bukan satu kueri per misi.

### Kotak surat
Halaman **Kotak Surat** (`/mail`) menampung surat dari sistem dan pengumuman admin. Jenisnya dua: **`sistem`** (mis. surat sambutan) dan **`admin`**.

- Jumlah surat belum dibaca ikut dikirim di `GET /me` (`mail_belum_dibaca`) sehingga lencana di menu tampil **tanpa permintaan tambahan**; lencana mentok di **"9+"**.
- Dibaca satu per satu (`POST /mail/{id}/read`) atau sekaligus (`POST /mail/read-all`). Membaca surat orang lain dijawab **404** (bukan 403) karena `user_id` ikut di `WHERE`.
- **Admin** bisa menyiarkan pengumuman ke semua pengguna dari halaman Pengaturan (`POST /admin/broadcast`) — satu `INSERT … SELECT`, bukan satu per pengguna. Otorisasi admin **dicek di server**.
- Surat sambutan (715 huruf) ditulis di `content/surat.go` **dan** di migrasi `000007`, lalu dijaga uji panjang yang sama supaya tidak pernah berbeda; pembuatannya memakai `WHERE NOT EXISTS` sehingga **tidak pernah dobel**.

### Tarot harian & Codex
- **Kartu tarot hari ini** tampil di dasbor dan **tidak terbuka sendiri**: pengguna menekan **"Buka kartu hari ini"**, lalu server **mengundi** kartunya (`POST /tarot/buka`) dan **menyimpannya** di `arutha_tarot_draw` (`UNIQUE (user_id, tanggal)`). Sebelum dibuka, `GET /tarot/hari-ini` hanya mengirim `{tanggal, terbuka: false}` — **isi kartunya tidak dikirim**, jadi hasilnya tidak bisa diketahui lebih dulu. Setelah dibuka, kartunya **sama sepanjang hari** dan berganti esok hari; zona harinya tetap **WIB (UTC+7)**. **Selalu disertai peringatan di paling atas bagiannya**: *"Ini hanya hiburan. Jangan dibuat serius atau
  sampai dipercaya — cuma permainan untuk bersenang-senang, bukan ramalan dan bukan nasihat hidup."*
  Peringatan itu duduk tepat di bawah judul "Tarot harian" dan tampil sejak kartu masih tertutup (`0 / 3`),
  bukan setelah dibuka, supaya terbaca lebih dulu. Gayanya **12 px** dan **merah `#fb7185`**
  (token `--color-bahaya`) — tanpa emoji, tanpa garis rambut (pemisah kepala bagian sudah ada di
  atasnya), dan tanpa warna tombol aksi.
- **Codex** (`/codex`) adalah ensiklopedia dunia Arutha dalam **delapan tab**: rasi bintang (12), arketipe (16), bakat (43), tarot (22), lima dimensi (5), **istilah (18)**, aturan (14), pencapaian (4). Datanya dari `GET /codex` (endpoint **publik** — bisa dibaca tanpa token) dan dirender di server sehingga langsung terisi; halaman `/codex` sendiri dibuka dari dalam aplikasi, tamu diarahkan masuk lebih dulu.
- **Kamus Istilah tinggal di Codex → Istilah** — satu daftar istilah untuk seluruh aplikasi (18 entri), jadi tidak ada dua daftar yang bisa saling menyimpang. Tautan **`/codex?bagian=glosarium`** membuka Codex langsung pada bagian itu; halaman **Pengaturan** hanya memuat satu pintasan ringkas ke sana (satu ketuk, juga nyaman di ponsel). Istilah yang muncul sebagai kata di antarmuka (XP, Level, Streak) tetap bisa dibuka artinya **di tempat** lewat tooltip `<Term/>`.
- Setiap istilah berat diberi **penjelasan bahasa sehari-hari**: rasi bintang & arketipe punya baris **"Artinya untukmu"**, dan halaman diawali **"Cara pakai halaman ini"** (5 langkah) supaya orang awam tidak perlu paham istilah permainan lebih dulu.
- Gambar 22 kartu tarot disimpan **di dalam repo** (`web/public/tarot/`) supaya tidak bergantung pada layanan luar dan tetap tampil walau tanpa internet.

### Ganti nama panggilan (3× per minggu)
Di halaman **Pengaturan** ada dua bagian:

- **Nama Panggilan** — dibatasi **3 kali per 7 hari**. Batas ditegakkan **di server** dengan menghitung riwayat `arutha_name_change` pada 7 hari terakhir (jendela berjalan), jadi jatah kembali **satu per satu** tepat 7 hari setelah tiap pemakaian. Sisa jatah tampil di halaman ini dan ikut dikirim di `GET /me` (`name_change`); pergantian ke-4 dijawab **429**.
- **Pegangan Akun** — username (bebas diubah, lewat `PATCH /me`).
- **Keluar dari akun** — tombolnya **hanya ada di halaman Pengaturan** (di bagian Keamanan), bukan di bilah atas, supaya tidak ada tombol berbahaya yang mudah tersentuh.

### Rentetan hari (streak) punya masa tenggang
Rentetan **tidak langsung kembali ke 0** saat sehari tidak membuka Arutha:

- Dibuka **hari ini atau kemarin** → nilai tersimpan dipakai apa adanya. Sehari bolong **tidak menghapus** rentetan.
- **Dua hari berturut-turut** tidak membuka → rentetan **kembali ke 0**.
- Klaim: sudah klaim hari ini → **409**; terakhir aktif kemarin → **+1**; lebih lama atau belum pernah → **mulai lagi dari 1**.

Nilainya dihitung **saat dibaca** (`GET /me`, papan peringkat) dari `last_active` memakai zona **WIB** — jadi tidak ada perjalanan tambahan ke database.

### Misi harian yang terlewat menurunkan satu dimensi
Misi **`daily`** yang masih berjalan padahal dibuat **sebelum hari ini** (zona WIB) ditandai **`expired`** dan dimensi misi itu **turun 2 poin** (tidak pernah di bawah 0), lalu dicatat di `stat_history`. Di kartu misi muncul lencana **"Terlewat"** beserta penjelasan dimensi mana yang turun.

- Penandaan dijalankan **sekali** per misi (dijaga kolom `penalty_applied`) dan **paling banyak satu penurunan per dimensi per sapuan**, jadi tidak ada penalti beruntun.
- Karena statistik bergerak **dua arah**, angka lima dimensi jadi bermakna — bukan hanya bisa naik.

### Dasbor admin
Halaman **`/admin`** khusus peran `admin`, memuat semuanya dari **satu endpoint** `GET /admin/ringkasan` (satu kueri ke database):

- **Peserta** — empat kartu bersebelahan: total pengguna (dengan bilah "sudah perkenalan"), aktif 7 hari (dengan bilah "dari seluruh pengguna"), pendaftar baru, dan rata-rata level. Di ponsel kartunya **dua kolom**, di layar lebar empat kolom — lebarnya selalu sama.
- **Misi** — satu panel: total misi, **bilah bertumpuk** empat keadaan (berjalan · menunggu klaim · diklaim · terlewat) yang jumlahnya sama dengan totalnya, plus laporan harian sebagai syarat misi mingguan/bulanan.
- **Aktivitas lain** — tiga baris ringkas, bukan kartu: kartu tarot dibuka, ganti nama, dan surat belum dibaca.
- **Daftar pengguna terbaru** (30 terakhir) dengan level, XP, rentetan hari, tanggal aktif, dan lima dimensinya.
- **Siaran admin** untuk mengirim pesan ke semua pengguna.
- **Satu angka, satu tempat**: "menunggu klaim" (status `completed` — bukti sudah lolos, XP belum diambil) dibedakan dari "diklaim" (`claimed`), dan jumlah kartu tarot tidak lagi menempel pada kartu laporan harian.
- Keadaan mesin AI (penyedia, kunci, cache) **sengaja tidak ditampilkan** di antarmuka: yang penting aplikasi menjawab, bukan mesin apa yang menjawab. Datanya tetap bisa diperiksa lewat `GET /ai/status`.
- Menu ini **hanya muncul untuk admin**; halaman mengalihkan pengguna biasa ke `/dashboard`, dan server tetap menjawab **403** lewat `RequireAdmin` — menyembunyikan menu bukan pengamanan.

### Tampilan: satu rangka untuk semua halaman
- **Navigasi ada di atas, berbentuk pil.** Bilah atas adalah **satu bilah membulat yang mengambang**: lambang duduk di pilnya sendiri, butir menu jadi pil-pil, lalu pil rentetan hari dan dua lingkaran (surat & pengaturan) di ujung kanan. Di layar lebar menunya tampil **langsung di bilah itu**; di layar sempit seluruh menu dibuka lewat **laci dari kiri** (ditutup dengan tombol, klik latar, atau **Esc**). Tidak ada lagi bilah menu yang padat di bawah layar.
- **Responsif di semua halaman**: setiap halaman diperiksa pada lebar **360 px, 768 px, dan 1280 px** — tanpa geser horizontal, teks tidak terpotong, tombol tetap cukup besar untuk disentuh.
- **Tidak ada angka yang diulang dalam satu halaman.** Kartu level menulis angka level **sekali** (di dalam cincin) dan XP satu baris; panel lima dimensi jadi satu panel; label yang mubazir (mis. "STREAK", "Peta Dimensi" + "Nilai Tiap Dimensi") dihapus; penanda level & rentetan hari di bilah atas tidak ditampilkan di halaman dashboard karena halaman itu sudah menampilkannya besar.
- **Tanpa teks gradien.** Judul memakai satu warna pekat, dan tombol gradien diganti warna rata — gradien teks adalah pola yang paling sering terlihat seperti "buatan AI".
- **Footer publik** jadi komponen `SiteFooter` (tentang, tautan, catatan lomba) yang tersusun beberapa kolom.

### Papan peringkat
Halaman **Peringkat** (`/leaderboard`) menampilkan seluruh peserta yang sudah melewati perkenalan, dengan enam kategori: **Level** (total XP) dan lima dimensi (**Jiwa, Raga, Harta, Ilmu, Karma**). Ringkasan posisi sendiri selalu tampil di atas, dan baris pengguna ditandai **KAMU**.

- **Dua mode tampilan**: bawaannya **10 Besar + posisimu** — sepuluh baris teratas, lalu bila kamu ada di luar daftar, baris posisimu **disematkan di bawah** dengan pemisah *posisimu*; pilihan kedua **1–100** menampilkan sampai seratus baris dalam satu daftar. `batas` ikut menjadi bagian kunci cache supaya berpindah mode tidak menampilkan hasil mode sebelumnya.
- **Warna kategori mudah dibedakan**: tiap tab punya titik warna yang selalu tampil — emas (Level), ungu (Jiwa), merah jambu (Raga), **hijau limau (Harta)**, biru langit (Ilmu), hijau zamrud (Karma). Lencana **rentetan hari** memakai variabel warnanya sendiri (`--color-streak`) agar tidak pernah tertukar dengan warna dimensi.
- **Satu kueri per kategori** (`PapanPeringkat`): baris terurut diambil beserta jumlah peserta (sub-query skalar); **nomor peringkat dihitung saat menyusun balasan**, jadi tidak ada kueri kedua. Kueri kedua (`PeringkatSaya`) hanya dijalankan bila pengguna **tidak** ikut terambil — jadi jalur biasanya tetap satu perjalanan ke database.
- **Berpindah tab tanpa memuat ulang**: data tiap kategori disimpan di cache React Query, dan daftar lama tetap tampil (diredupkan) sampai data kategori baru tiba — tidak ada kerangka memuat yang berkedip.
- **Data contoh** ada di `backend/seed/peserta-demo.sql`: delapan akun berdomain `@arutha.example` (tanpa kata sandi, jelas bukan pengguna sungguhan) supaya papan bisa langsung diperagakan. Hapus semuanya dengan `delete from arutha_user where email like '%@arutha.example';`.

### Aplikasi Android
Satu kode, dua target. Halaman yang sama diekspor menjadi berkas statis, lalu
dibungkus Capacitor menjadi APK. Karena di dalam APK tidak ada server, aplikasi
memanggil API Go langsung dari perangkat dan menyimpan token di penyimpanan
privat aplikasi (bukan cookie peramban).

```bash
cd web
pnpm android:build        # ekspor statis Next -> out/
pnpm android:sync         # build + salin ke proyek native
pnpm android:apk          # hasil: android/app/build/outputs/apk/debug/app-debug.apk
```

Alamat API ditentukan saat build (bawaan `http://10.0.2.2:8080` untuk emulator):

```bash
NEXT_PUBLIC_API_URL=https://api.arutha.id pnpm android:apk
```

Untuk **ponsel sungguhan**, alamat itu harus menunjuk ke IP komputer di jaringan
yang sama (ponsel dan komputer harus satu Wi-Fi), karena `10.0.2.2` hanya berlaku
di emulator:

```bash
cd web
NEXT_PUBLIC_API_URL=http://192.168.18.89:8080 pnpm android:sync   # IP komputer
cd android && ./gradlew assembleDebug
```

> Setelah halaman web diubah, **jalankan `pnpm android:sync` lagi** sebelum
> membangun APK — kalau tidak, APK masih berisi tampilan versi lama (aset di
> `android/app/src/main/assets/public` tidak ikut berubah sendiri).
>
> Bila ponsel tidak bisa menghubungi API, buka port 8080 di firewall:
> `sudo firewall-cmd --add-port=8080/tcp` (Fedora).

> Build Android memerlukan **JDK 21** (Gradle 8.11 belum mendukung JDK 25) dan
> Android SDK dengan platform 35.

## Pengembangan backend
```bash
cd backend
go run ./cmd/api               # jalankan API
make sqlc                      # generate kode dari query SQL
make migrate                   # terapkan migrasi (golang-migrate)
```

## Catatan keamanan sesi
Token JWT **tidak pernah sampai ke browser**. Setelah masuk, token disimpan sebagai
cookie `httpOnly` oleh route handler Next, dan halaman web memanggil `/api/*` yang
diteruskan ke API Go dengan menyisipkan access token di sisi server. Alamat API Go
juga hanya dikenal server (`API_URL`, tanpa awalan `NEXT_PUBLIC_`).

Di Android tidak ada peramban maupun server perantara, jadi aturannya berbeda:
token disimpan di penyimpanan privat aplikasi (`@capacitor/preferences`) dan
dikirim sebagai header `Authorization` ke API Go. Access token berumur pendek dan
diperbarui otomatis memakai refresh token. Di kedua target, kunci AI tetap hanya
ada di server — aplikasi tidak pernah memegangnya.

## Status Pengembangan
- [x] **Fase 0 — Fondasi**: monorepo, Docker Compose, Makefile, CI (GitHub Actions).
- [x] **Fase 1 — Backend Go + Database**: autentikasi JWT (register/login/refresh/logout),
      profil & 5 dimensi (JIWA/RAGA/HARTA/ILMU/KARMA), misi (Daily/Weekly/Monthly/Spesial),
      streak, statistik + riwayat. **12 tabel** + data awal. Lolos `gofmt`, `go vet`, `go test`,
      dan uji end-to-end lewat HTTP.
- [x] **Fase 2 — Web Next.js (SSR)**: beranda pemasaran, daftar/masuk, dashboard, misi,
      karakter (radar & grafik dimensi), dan pengaturan. Halaman dirender di server
      (tanpa layar kosong saat dibuka), animasi tetap ada, dan setiap pengguna baru
      langsung menerima **10 misi bawaan**.
- [x] **Fase 3 — Mesin AI multi-penyedia**: paket `internal/ai` dengan **race 2 penyedia**
      (Gemini + OpenRouter, masing-masing 4 kunci dirotasi) → **fallback Grok lewat 9router**,
      *circuit breaker*, cache dua lapis (memori + tabel `ai_cache`), dan jawaban cadangan
      bawaan. Fitur: **obrolan The Arbiter / Soul Guard**, **cek kondisi emosi**, **pembuatan
      misi oleh AI**, serta **penilaian bukti misi oleh The Arbiter** (lihat bagian *Bukti
      misi* di bawah). Sudah terhubung sampai antarmuka web di halaman
      **`/companion`**. Lolos `gofmt`, `go vet`, `go test`, dan uji end-to-end (HTTP + peramban).
- [x] **Fase 3+ — Masuk dengan Google & Perkenalan**: tombol **Google Identity Services**
      resmi di halaman masuk/daftar (hanya web; Android memakai email & kata sandi), ID token
      diverifikasi **di server**, akun Google lama/email terdaftar/akun baru ditangani terpisah,
      dan `password_hash` menjadi NULLABLE untuk akun Google. Pengguna baru langsung masuk alur
      **tentang dirimu → 10 pertanyaan → analisis AI → rasi bintang + arketipe**; data dunia Arutha
      (12 rasi, 16 arketipe, bakat, tarot, codex) kini **satu sumber di server** lewat
      `GET /codex`. Lolos `gofmt`, `go vet`, `go test`, `pnpm lint`, `pnpm build`, dan
      uji alur penuh lewat peramban.
- [x] **Penyempurnaan Perkenalan**: **nama panggilan + tanggal lahir dalam satu langkah** dan
      diminta juga di formulir daftar email & kata sandi (sehingga pengguna manual **langsung ke
      pertanyaan**), **tiga pilihan bernomor (1, 2, 3) + satu jawaban sendiri** di setiap
      pertanyaan, **layar tunggu analisis AI** dengan tahap pemrosesan bercentang + penghitung
      detik + **slide FAQ**, serta **nama tampil memakai nama panggilan** (bukan username hasil
      bentukan email) di seluruh halaman. Terbukti end-to-end lewat peramban.
- [x] **Kurva XP, batas statistik awal & tutorial dasar**: naik ke level 2 butuh **1.000 XP**
      lalu **bertambah 500 setiap level berikutnya** (aturan yang sama di Go dan Next.js),
      **statistik awal dijepit maksimal 50** (`clampDimensiAwal`, termasuk di prompt AI),
      **pagar waktu analisis perkenalan 90 detik**, dan **tutorial dasar sekali seumur akun**
      di dasbor (opsi *Ikuti* / *Lewati*; saat diikuti layar diredupkan, hanya satu bagian
      bercahaya, tombol lain tidak bisa diklik, penjelasan berupa **balon percakapan gaya
      komik**). Terbukti end-to-end lewat peramban.
- [x] **Bukti misi wajib + gambar opsional + ganti nama berjatah**: misi **tidak bisa
      ditandai selesai tanpa catatan bukti** (minimal 15 huruf) — **The Arbiter menilai
      catatannya**, dan catatan asal-asalan (huruf acak, kata diulang, hanya menyalin judul
      misi) membuat misi **ditolak (422) dan tetap berjalan**, sehingga sistem tidak bisa
      dibohongi dengan satu klik. Gambar bukti **opsional** (maks 5 MB, tipe diperiksa dari
      isinya, nama acak, hanya bisa dibuka pemiliknya). Di halaman **Pengaturan** ada bagian
      **Nama Panggilan** dengan batas **3 kali per 7 hari** (jendela berjalan, ditegakkan di
      server) dan bagian **Pegangan Akun** untuk username yang bebas diubah.
- [x] **Fase 4 — Kebijakan AI & performa**: aplikasi dipangkas supaya **tidak menempuh
      perjalanan ke database lebih banyak dari yang perlu**. Kueri berurutan digabung jadi
      satu kueri per alur (onboarding **14 → 2** permintaan, pengisian misi bawaan **10 → 1**,
      klaim misi dan ganti nama masing-masing jadi **1**), kueri lama yang tidak terpakai
      dihapus, dan **pemeriksaan koneksi pooler hanya dilakukan setelah menganggur lebih dari
      tiga menit** — sebelumnya pool bawaan memeriksa setiap koneksi yang menganggur lebih
      dari satu detik, sehingga permintaan pertama setelah pengguna berhenti sejenak selalu
      dua kali lebih lambat. Terukur: `GET /me` setelah jeda 2,5 detik turun dari **1.382 ms
      menjadi 273 ms**; seluruh halaman web selesai dalam **±0,4 detik** (satu perjalanan ke
      database) dan seluruh endpoint data **±360 ms**. Rinciannya di PRD §6.6.
- [x] **Fase 5 — Android (Capacitor)**: dari **satu basis kode** yang sama, halaman
      diekspor statis (`output: 'export'`) dan dibundel menjadi **APK**. Di Android
      aplikasi memanggil API Go langsung dengan token di penyimpanan privat
      (`@capacitor/preferences`) dan diperbarui otomatis; penjagaan sesi lewat
      gerbang **`NativeGate`** di perangkat. Layar tunggu berupa animasi singkat,
      bukan kerangka (skeleton). APK debug terbukti ter-build
      (`web/android/app/build/outputs/apk/debug/app-debug.apk`).
- [x] **Papan peringkat (backend + halaman)**: `GET /leaderboard?kategori=…` dengan enam
      kategori (Level/total XP + lima dimensi) dalam **satu kueri** — jumlah peserta lewat
      sub-query skalar dan **nomor peringkat dihitung saat menyusun balasan**, jadi tidak ada
      kueri kedua. Halaman **`/leaderboard`** punya tab kategori, ringkasan posisi sendiri,
      dan menandai baris pengguna dengan **KAMU**; masuk ke menu utama.
      Data contoh peserta ada di `backend/seed/peserta-demo.sql`. Terukur: halaman **±0,39 detik**,
      endpoint **±0,33 detik**; tidak ada kerangka memuat (skeleton) di HTML mana pun.
- [x] **Kotak surat**: surat **sistem** (mis. surat sambutan) dan pengumuman **admin** di halaman
      **`/mail`**. Daftar surat beserta **jumlah belum dibaca** diambil dalam **satu kueri**, dan
      angka itu ikut `GET /me` sehingga lencana menu tampil tanpa permintaan tambahan. Membaca
      surat orang lain dijawab **404**; admin menyiarkan pengumuman dengan **satu `INSERT … SELECT`**.
      Surat sambutan ditulis di kode **dan** di migrasi lalu dijaga uji panjang yang sama (**715 huruf**).
- [x] **Tarot harian & Codex**: kartu tarot hari ini di dasbor **tidak terbuka sendiri** — pengguna
      menekan **"Buka kartu hari ini"**, server **mengundi** lalu menyimpannya (`arutha_tarot_draw`),
      dan sebelum dibuka isi kartunya **tidak dikirim** ke peramban. Halaman **`/codex`** berisi
      **delapan tab** ensiklopedia dunia Arutha dengan **bahasa sehari-hari** (baris "Artinya untukmu",
      "Cara pakai halaman ini", dan 16 istilah) dari `GET /codex` yang bisa dibaca **tanpa login**.
      22 gambar kartu tarot disimpan **di dalam repo** (`web/public/tarot/`).
- [x] **Penjaga bukti tiga lapis**: (1) aturan Go murni tanpa AI (minimal 5 kata, menolak huruf
      acak, kata diulang, salinan judul misi, deretan angka) → ditolak **tanpa memanggil model**;
      (2) catatan kembar yang sudah dipakai di misi lain ditolak satu `EXISTS`; (3) The Arbiter
      menilai catatan **dan benar-benar melihat fotonya** (`GenerateVision`, foto dikecilkan dulu,
      pagar 40 detik). **Foto yang tidak bisa diperiksa DITOLAK** — terukur **422 dalam 20,7 detik**
      untuk "foto kucing pada misi olahraga".
- [x] **Laporan harian misi weekly/monthly**: misi bertahap — **satu laporan per hari** (dijaga
      `UNIQUE (quest_id, tanggal)`, laporan kedua di hari yang sama **409**), ambang **kolom generated**
      (`min_laporan`: weekly 3, monthly 4), dan misi **tidak bisa diselesaikan** sebelum laporannya
      cukup (**422**). Kartu misi menampilkan bilah kemajuan laporan dan tombol
      **"Kirim laporan hari ini"**. Ringkasan laporan semua misi diambil **sekali**, bukan per misi.
- [x] **Rentetan hari bertegangan**: sehari tidak membuka tidak menghapus rentetan; **dua hari
      berturut-turut** baru kembali ke 0, dan membuka di hari ke-2 menaikkannya (+1). Dihitung saat
      dibaca (`GET /me`, papan peringkat) dari `last_active` memakai zona **WIB**, jadi **tanpa
      perjalanan tambahan** ke database. Ada uji khusus (`streak_test.go`, 5 kasus).
- [x] **Misi harian terlewat menurunkan dimensi**: misi `daily` yang lewat ditandai **`expired`**
      dan dimensinya **turun 2** (tidak di bawah 0), dicatat di `stat_history`, **sekali** per misi
      (`penalty_applied`) dan **maksimal satu penurunan per dimensi per sapuan**. Kartu misi
      menampilkan lencana **"Terlewat"** beserta penjelasan dimensi yang turun.
- [x] **Navigasi atas + laci dari kiri, responsif di semua halaman**: bilah menu bawah dihapus.
      Bilah atas berbentuk **pil mengambang** (lambang di pilnya sendiri, butir menu jadi pil,
      pil/lingkaran di ujung kanan); di layar sempit menu dibuka lewat **laci dari kiri**
      (tutup dengan tombol, klik latar, atau **Esc**). Diperiksa pada **360/768/1280 px** — tidak ada
      geser horizontal di halaman mana pun. Tombol **Keluar** dipindah ke **Pengaturan**.
- [x] **Halaman Karakter ditata **tiga kolom kartu** seperti referensi**: tiap kolom menumpuk
      kartunya sendiri — *Identitas · Profil · Bakat* / *Ringkasan angka · Lima Dimensi* /
      *Riwayat · Perkembangan* — sehingga tidak ada kartu yang dipaksa memanjang dan menyisakan
      rongga kosong. Panel Lima Dimensi dipecah jadi **Lima Dimensi** dan **Perkembangan** agar
      tinggi ketiga kolom berimbang. Diperiksa: kolom **357 px** seragam, tanpa geser horizontal
      pada 390 px & 1440 px.
- [x] **Halaman Karakter & Dashboard ditata ulang**: Karakter jadi **kumpulan kartu** (identitas,
      level, lima dimensi, catatan perkembangan); dashboard memakai **campuran** kartu besar, baris
      ringkas, dan panel — bukan deretan kotak seragam.
- [x] **Halaman Karakter dirapikan (hasil audit tampilan)**: empat angka pendukung (rata-rata
      dimensi, tanggal lahir, jumlah perubahan, perubahan terakhir) digabung jadi **satu deretan
      ringkasan** — kotak berbingkai di halaman itu turun **20 → 6** dan panel **9 → 5**. Grafik
      perkembangan **menempel** di panel Lima Dimensi (dipisah garis tipis) alih-alih jadi panel
      sendiri. Riwayat perubahan menampilkan **selisih (+1/−2) di samping nilai saat itu** dengan
      pemisah garis tipis dan tombol **Tampilkan semua**; panel Identitas jadi **dua kolom** dengan
      penjelasan panjang di balik tombol buka-tutup `<details>`. Tinggi halaman turun **18–19 %**;
      diperiksa pada **360/390/768/1024/1440 px** tanpa geser horizontal dan tanpa teks terpotong.
- [x] **Beranda dirapikan**: lima dimensi, fitur, dan cara kerja tidak lagi berupa deretan kotak
      seragam — lima dimensi jadi **satu panel berbaris** dengan pemisah garis tipis, fitur jadi
      **daftar tanpa kotak** (ikon kecil sebagai penanda), dan cara kerja jadi **satu panel tiga
      kolom**. Kotak berbingkai di beranda turun **18 → 5** dan panel **16 → 4**; kartu-di-dalam-kartu
      dihapus, animasi mengapung terus-menerus dihapus, dan kartu ilustrasi diberi keterangan
      **"contoh tampilan aplikasi — bukan data pengguna"**. Tinggi beranda turun **10–23 %**
      (360 px: 5.452 → 4.206 px; 1440 px: 2.787 → 2.512 px).
- [x] **Dashboard dirapikan (hasil audit tampilan)**: yang diubah **struktur informasinya**, bukan
      sekadar paddingnya. Tiga panel terpisah (level+XP, rentetan hari, statistik misi) digabung jadi
      **satu panel ringkasan** — angka jadi fokus, label kecil di bawahnya, pemisahnya garis tipis —
      dan aturan rentetan hari pindah ke **tooltip istilah**. Daftar misi dipecah menurut status
      sebenarnya: **Perlu dikerjakan** (kartu), **Menunggu hadiah** (baris ringkas + tombol Klaim),
      dan **Riwayat** (baris ringkas: XP, dimensi, waktu, status, tombol buka rincian). **Form bukti
      tidak lagi menempel di setiap kartu** — ia muncul sebagai panel saat pengguna menekan
      "Kerjakan & kirim bukti" atau "Lihat rincian misi", sehingga tidak ada lagi kartu yang ikut
      memanjang karena tetangganya punya form panjang. Deskripsi misi jadi **ringkasan dua baris**
      (teks lengkapnya ada di panel), kartu tarot jadi **satu baris pendek**, dan pada panel Lima
      Dimensi angka diletakkan **di samping label** supaya kelima nilai sejajar dan mudah
      dibandingkan. Panel bukti memakai animasi CSS, bukan pustaka animasi — saat tab tidak terlihat
      `requestAnimationFrame` berhenti, dan dulu itu membuat panel bisa tertinggal menutupi layar.
      Tinggi dashboard turun **16–35 %** (360 px: 3.109 → 2.023 px; 768 px: 2.213 → 1.803 px;
      1440 px: 1.663 → 1.398 px) tanpa menghapus satu fitur pun.
- [x] **Sesi tidak lagi terputus saat berpindah halaman**: penyegaran token dijalankan **sebelum**
      halaman digambar (di `src/proxy.ts`) dan hasilnya dititipkan ke permintaan yang sedang berjalan,
      bukan sesudahnya. Halaman yang dijaga ditambah menjadi sepuluh (`/codex`, `/leaderboard`,
      `/mail`, `/admin` ikut masuk), dan cookie hanya dihapus bila penyegaran **benar-benar ditolak**.
      Sebelumnya access token 15 menit yang sudah habis membuat halaman beranda menganggap pengunjung
      belum masuk, sehingga akun terasa "keluar sendiri".
- [x] **Tipografi & footer**: **Black Ops One** dipakai hanya untuk frasa pembuka beranda, selebihnya
      **Poppins** (keduanya dihosting sendiri oleh Next.js); judul dibuat **satu warna** dan
      ukurannya diturunkan supaya tidak pecah baris. Footer ditata ulang — di ponsel kisi tetap dua
      kolom dengan kolom tautan rata kanan — dan teks "dibuat untuk Traspac Competition 2027"
      diganti **"dibuat oleh aruthtale"**.
- [x] **Halaman Misi dirapikan (hasil audit tampilan)**: kartu misi memakai **satu struktur dasar** untuk
      semua jenis — lencana XP **menempel di judul**, ringkasan dua baris, **satu baris keterangan**
      (dimensi · jenis · kemajuan laporan), bilah tipis (hanya misi berkala), dan **satu tombol**.
      Garis pemisah di dalam kartu dihapus dan kartunya memakai permukaan `.panel-soft` tanpa garis
      ungu tegas, sehingga selisih tinggi kartu berkala dan harian tinggal **12 px** (sebelumnya
      82–101 px) dan grid desktop seimbang. **Satu aksi utama per keadaan**: selama laporan harian
      belum cukup tombolnya **"Laporan hari ini"**, setelah cukup berganti menjadi **"Kerjakan & kirim
      bukti"** — tidak ada tombol yang dihapus, dan aturan server (penyelesaian dijawab **422** bila
      laporan belum cukup) tetap ditegakkan. **Saringan satu baris** di semua ukuran: di ponsel
      stripnya digeser ke samping dengan ujung memudar sebagai penanda, dan tombol "Buat misi dengan
      AI" pindah ke **baris judul** supaya tidak menambah tinggi area saringan. Area di atas misi
      pertama turun **285 → 194 px** (360 px) dan **181 → 153 px** (1440 px); tinggi halaman Misi
      turun **8–17 %**. Bilah kemajuan dilepas dari pustaka animasi menjadi transisi CSS agar
      nilainya benar sejak gambar pertama dan tetap beranimasi saat berubah.
- [x] **Dasbor admin** (`/admin`): **satu endpoint** `GET /admin/ringkasan` (satu kueri) berisi
      ringkasan pemakaian, daftar 30 pengguna terbaru beserta lima dimensinya, dan siaran admin.
      Menu hanya muncul untuk admin, halaman mengalihkan pengguna biasa, dan server tetap menjawab
      **403** lewat `RequireAdmin`. Kartu **"Mesin AI"** tidak ditampilkan di antarmuka: pengguna
      tidak perlu melihat daftar penyedia dan kunci (endpoint `GET /ai/status` tetap ada di server).
- [x] **Kerapian tampilan**: seluruh **teks gradien** dihapus dan diganti warna pekat, tombol
      gradien jadi warna rata, dan **footer publik** disusun ulang menjadi komponen `SiteFooter`
      berkolom (tentang, tautan, catatan lomba).
- [x] **Halaman Karakter dirapikan lagi (riwayat, bakat, ubah profil, gambar)**: riwayat perubahan
      **tidak lagi menumpuk** — barisnya dikelompokkan **per hari** dengan tanggal ditulis **sekali**
      sebagai judul kelompok ("Hari ini", "Kemarin"), ditambah baris judul kolom dan lebar kolom yang
      dikunci supaya angka sejajar. **Bakat naik ke atas** (sesudah ringkasan angka, sebelum Lima
      Dimensi) karena di bawah ia terlewat; **rasi bintang & arketipe juga naik** ke tepat di bawah
      judul, dan kalimat pengantar yang cuma mengulang isi halaman dihapus. Kartu identitas kini
      memuat **foto persegi, bio (maks 200 huruf), dan tombol Ubah profil** — didukung migrasi
      `000014_bio_profil` dan endpoint `PATCH /me/profil`; bio & foto dikirim sebagai **pointer**
      supaya "tidak dikirim" beda dari "dikosongkan", dan alamat foto divalidasi di server. **Gambar
      unggahan dikonversi ke WebP di peramban** (sisi terpanjang 1600 px, mutu 0.82) karena server Go
      tidak membawa libwebp — foto uji 3000×2000 (380 KB) tersimpan jadi **14 KB**. Panel ubah profil
      dipasang lewat **portal ke `document.body`**: kartu beranimasi `anim-rise` berakhir pada
      `transform`, dan itu menjadikannya acuan bagi keturunan `position: fixed` — tanpa portal,
      latarnya hanya menutupi sekotak kecil di dalam kartu.
- [x] **Beranda ditulis ulang mengikuti referensi tata letak — seluruh kerangkanya, bukan hanya
      bagian bawah**: pemilik produk menilai hasil pertama belum mirip, jadi bentuknya diambil
      ulang dari **geometri yang diukur pada piksel** gambar referensi (gambar ternyata **wireframe
      potret** — kartu mockup ≈ **608 × 880 px**, bukan lanskap 1080 × 1080). **(1) Bilah atas
      berbentuk pil**: lambang di dalam pil, empat tautan (Lima Dimensi · Fitur · Cara Kerja ·
      Codex), pil tombol **Mulai gratis**, lalu satu **lingkaran** di ujung kanan. **(2) Pembuka**
      dengan judul bertingkat dan blok contoh aplikasi di kanan. **(3) Kisi lima dimensi 3 × 2
      bersudut membulat** — tiap petak berisi penanda angka kecil di kanan atas dan **huruf besar**
      di kiri bawah, judul serta keterangan di bawahnya; petak keenam diisi catatan *"Cara
      membacanya"* berpola sama supaya tidak ada lubang di kanan bawah. **(4) Tiga kotak langkah
      144 px bertingkat** (0 / +160 / +40 px) berisi angka besar. **(5) Panel ajakan akhir** dengan
      satu tombol pil violet. **Sudut membulat besar** menggantikan aturan lama 4 px untuk beranda
      — aturan bentuk lama diperbarui atas izin pemilik produk; aturan lain tetap (tanpa gradien,
      glow, emoji, kartu-dalam-kartu, bayangan jatuh). Pelajaran cara mengukur: **deskripsi gambar
      tidak lagi dipakai untuk mengukur** karena terbukti tidak konsisten antar panggilan —
      geometrinya diambil dari piksel dengan skrip Python (deteksi kerataan lokal + peta ASCII +
      daftar komponen terhubung). Token warna **khusus beranda** tetap: kanvas `#0b0a16`, permukaan
      `#14122a`, teks sekunder `#a9a4d4`, judul gading `#f4f1e9`, label kecil emas redup `#c6a463`
      — **tombol tetap violet `#8b5cf6`** karena warna aksi sudah dikunci. Diperiksa di peramban:
      audit `getComputedStyle` **0 temuan** (tanpa gradien/bayangan/blur/backdrop), tanpa geser
      horizontal pada **390 px (390 = 390)** dan **1440 px**, urutan kotak langkah terukur
      **2199 / 2359 / 2239 px** (selisih 0 / +160 / +40), tombol utama **`#8b5cf6` teks putih**.

- [x] **Animasi dipakai hemat, tanpa menambah pustaka**: `framer-motion` sudah dipakai 13 komponen dan
      chunk-nya (**47,0 KB**) sudah ikut terkirim di beranda, sedangkan paket `motion` adalah **nama
      baru pustaka yang sama** — memasang keduanya berarti dua lapis animasi di satu halaman;
      `npx motion-ai` resmi tetapi bukan runtime situs (nol pengaruh ke bundel), jadi tidak
      dijalankan. Komponen **"Ring"** dari Galeri Motion UI **ditolak** karena berbayar (Motion+) dan
      menyembunyikan 4–5 dari 6 misi: bagian *Misi yang perlu dikerjakan* di Dasbor jadi **rel geser
      `scroll-snap` bawaan peramban** — 0 byte tambahan, tanpa JavaScript per frame, tetap bisa
      digeser jari/roda/papan ketik, ditambah tombol panah dan titik penanda. Grafik statistik
      Karakter memakai **garis yang tergambar** (`pathLength` 0 → 1) dan angka yang **menghitung
      naik** pada SVG yang sudah ada (contoh `motion.dev/examples/vue-line-graph` hanya diambil
      idenya — itu Vue + Motion+). Beranda mendapat animasi hemat: tiap bagian **muncul** saat masuk
      layar, angka **menghitung naik**, bilah **tumbuh** (`scaleX`). Aturan yang dikunci: hanya
      **`transform` + `opacity`** (berjalan di kompositor, bukan mesin tata letak), **sekali jalan**,
      **tidak ada animasi yang mengikuti gulir**, dan **"kurangi gerak"** dihormati lewat hook
      sendiri `useKurangGerak` (hook bawaan membaca media query saat render, sehingga HTML server dan
      render klien bisa berbeda). Angka yang beranimasi menulis langsung ke simpul teks lewat
      `animate()` — bukan state React — jadi tidak ada render ulang 60×/detik dan nilai akhirnya
      tetap terbaca tanpa JavaScript. **Terukur pada build produksi** (jumlah berkas yang
      benar-benar terkirim, terkompresi): beranda **270,0 → 275,5 KB** (+5,5 KB / +2,0 %), Dasbor
      **297,1 → 297,2 KB**, Masuk **297,1 → 297,2 KB**, Karakter **291,9 → 297,3 KB**.
- [x] **Seluruh gradien dan glow dihapus — aplikasi benar-benar rata**: aturan "tanpa gradien, glow,
      bayangan jatuh" sudah lama dikunci, tetapi masih ada sisa dari masa sebelumnya dan semuanya
      dibersihkan dalam satu pass. **(a)** `.aurora` — tiga `radial-gradient` yang menjadi latar
      lima halaman (Masuk, Daftar, tidak-ditemukan, gerbang aplikasi, perkenalan) dihapus, latarnya
      kini warna rata dari token. **(b)** `.panel-glow` — bayangan cahaya ungu di tujuh tempat
      dihapus, termasuk properti `glow` pada komponen `Panel` yang ternyata tidak dipakai siapa pun.
      **(c)** `.shimmer` beserta `@keyframes arutha-shimmer` dihapus dari punggung kartu tarot.
      **(d)** Bilah kemajuan level di Dasbor berubah dari gradien violet menjadi **violet rata
      `#8b5cf6`**. **(e)** Punggung kartu tarot berubah dari gradien radial menjadi permukaan rata.
      **(f)** Sorotan hover baris misi berubah dari gradien emas tipis menjadi sorotan rata
      `hover:bg-white/5`, sesuai konvensi 13 pemakaian lain. Terukur dengan `getComputedStyle`
      menyapu seluruh elemen di **12 halaman**: **0 gradien, 0 filter, 0 bayangan teks, dan 0
      `backdrop-filter` pada panel**; `box-shadow` yang tersisa hanya **cincin 1 px** (bukan bayangan
      jatuh), dan `backdrop-filter` hanya ada di **latar dialog yang muncul sesaat** (toast, sorotan
      tutorial, laci menu) yang memang perlu memisahkan diri dari isi di belakangnya. Tanpa geser
      horizontal pada **360 / 768 / 1280 px**. Tujuh halaman dalam **tidak** ditata ulang menjadi
      tiga kolom seperti Karakter: setelah diukur, ketujuhnya sudah rapi (satu panel berisi baris
      berpemisah garis rambut, bukan deretan kotak sejenis), jadi yang dibutuhkan memang hanya
      pembersihan warna.
- [x] **Halaman Masuk & Daftar dirapikan lewat rancangan Stitch, dan berpindah di antara keduanya
      memakai transisi di tempat**: rancangannya dibuat dengan **Stitch CLI** pada proyek Arutha
      (layar *Arutha - Masuk* dan *Arutha - Buat Karakter Baru*). Yang diadopsi adalah
      **strukturnya** — satu kartu **420 px**, lambang dan nama **sebaris di tengah** (dulu lambang
      besar `h-14` bertumpuk di atas judul), judul + subjudul, kolom isian, tombol utama, pemisah
      *"atau"*, tombol Google, satu catatan, **garis rambut** sebelum baris pindah halaman, dan
      *"← Kembali ke beranda"* di bawah kartu. **Tipografinya tetap Poppins milik aplikasi** karena
      Stitch memakai Geist beserta label huruf besar berfont mono yang tidak dipakai di halaman mana
      pun; kalimat yang mengulang dihapus (catatan *"Setelah mendaftar…"* sudah ada di subjudul) dan
      tombol Google berubah dari pil menjadi **persegi membulat**. **Perpindahannya tidak memuat
      ulang halaman**: satu kartu yang sama, hanya isinya yang berganti dengan **animasi masuk
      0,28 detik**, lalu alamatnya diperbarui lewat `history.pushState` — tautan `/login` dan
      `/register` tetap benar, tombol kembali peramban tetap bekerja, dan **email serta kata sandi
      yang sudah diketik tidak hilang**. Sekalian diperbaiki satu bug: tombol Google memakai lebar
      tetap hasil pengukuran pertama dan tidak mau menyusut, sehingga kartu tidak bisa mengecil dan
      halaman **bisa digeser mendatar 60 px di 360 px**; sekarang lebarnya mengikuti wadah
      (dibatasi 200–400 px, batas Google) dan digambar ulang lewat `ResizeObserver`. **Terukur**:
      kartu **420 px** di ≥768 px, **328 px** di 360 px, **358 px** di 390 px, luapan **0** baik saat
      muat segar maupun setelah jendela dikecilkan dari 1280 ke 360 px, dan audit `getComputedStyle`
      **0 temuan**.
- [x] **Bagian Lima Dimensi di beranda jadi kartu bergambar**: tiap dimensi kini punya **gambar WebP**
      600 × 600 (6–12 KB) berisi lambang geometris berwarna dimensinya — **bintang** (Jiwa), **belah
      ketupat** (Raga), **kristal** (Harta), **buku terbuka** (Ilmu), **neraca** (Karma), dan
      **penggaris 0–100** untuk kartu penutup. Huruf besar **J/R/A/H/K** beserta penanda angka urut,
      label *"01 / 05"*, dan label *"Catatan"* dihapus karena namanya sudah berdiri di bawah gambarnya.
      Kisinya jadi **dua kolom di ponsel** (dulu satu kolom) dan tiga kolom di ≥1024 px. Tinggi bagian
      itu di 360 px turun **3442 → 1345 px**; 6 gambar termuat, tanpa geser horizontal pada
      **360/390/768/1280 px**, dan audit `getComputedStyle` **0 gradien / 0 bayangan / 0 filter**.
      Lambangnya digambar sendiri sebagai vektor lalu dirasterkan ke WebP — **pembuat gambar AI tidak
      bisa dipakai**: kuota gratis keempat kunci Gemini untuk model gambar habis, OpenRouter menolak
      tanpa saldo, dan Pollinations yang gratis menyisipkan **tanda air**.
- [x] **Rentetan hari pindah ke sebelah tanggal, dan kartu misi disusun ulang**: bagian *Rentetan hari*
      dihapus dari rel kanan (isinya cuma satu angka dan satu tombol) dan pindah ke kepala dashboard —
      pil api + jumlah hari + tombol **Klaim hari ini**, dipisah garis rambut dari hari & tanggal.
      Kartu misi mengikuti kerangka kartu referensi: **nama dimensi di kiri** dan **hadiah XP di pojok
      kanan atas**, lalu judul, keterangan tiga baris, jenis misi, dan **satu tombol aksi selebar kartu
      yang menempel di dasar** (`mt-auto`) sehingga kartu dalam satu baris sama tinggi. **Tanpa gambar**,
      sesuai permintaan. **Animasi saat misi dipilih**: kartu menandai dirinya (bingkai violet + membesar
      3 %) selama 180 ms sebelum panel menutupinya, kartu yang sedang ditengok di rel membesar 1,5 %,
      dan panelnya kini tumbuh (`scale` 0,97 → 1) di samping meluncur naik. Bentuk `rows` pada `QuestCard`
      dihapus sebagai kode mati. Terukur: tanpa geser horizontal pada **360/768/1440 px**, kartu rel sama
      tinggi (**219 px**), audit `getComputedStyle` **0 gradien / 0 filter**.
- [x] **Lima soal lanjutan jadi pilihan, dan misi tampil sebagai cincin yang bisa diputar**: setelah
      sepuluh soal baku habis muncul **panel tawaran** — *lanjut ke 5 soal lanjutan* atau *cukup,
      langsung lihat hasilnya* — dan selama mengerjakan soal lanjutan pun masih ada tautan berhenti,
      jadi tidak ada lagi soal yang dikerjakan karena terpaksa. Rel geser mendatar di *Misi untukmu*
      diganti **cincin** (`CincinGeser`): kartu depan penuh, kartu sisi turun, mengecil, meredup, dan
      **miring ke belakang** (`rotateY` 26°/tingkat + `perspective` 1500 px), susunannya **melingkar**
      sehingga tidak ada sisi kosong, dan tingginya diseragamkan supaya tepi cincinnya rata. Putarannya
      lewat tarikan jari, tombol panah, titik penanda, atau tombol arah papan ketik. `RelGeser` dihapus.
      Penunjuk baru dikunci (`setPointerCapture`) setelah tarikannya lewat ambang 48 px — mengunci sejak
      `pointerdown` membuat tombol **Kerjakan & kirim bukti** di dalam kartu tidak bisa diklik sama sekali.
      Panel buktinya juga dipasang ke `document.body` lewat `createPortal` — `position: fixed` di dalam
      cincin yang bertransformasi membuat panelnya tidak menempel di layar (terukur hanya 258 px lebar
      dengan 217 px di luar layar), sehingga tombolnya tidak terjangkau.
      Terukur: kartu depan **340 × 219 px** (desktop) dan **251 × 219 px** di 390 px dengan tetangganya
      masih terlihat 105 px; tanpa geser horizontal pada **360/768/1440 px**.
- [x] **Bagian "Semua yang kamu butuhkan" jadi tumpukan kartu yang terbuka satu per satu saat digulir**:
      enam butir fitur yang semula berjajar kini menjadi satu bagian yang **dipaku di layar** selama tiga
      layar guliran — tiap kartu berisi ikon, judul, keterangan, garis rambut, dua keterangan pendek
      berisi fakta nyata, dan satu tombol; kartu berikutnya mengintip di bawah dan penghitung
      **`01 / 06`** mengikuti. Tidak memakai pustaka animasi gulir: tingginya memanjang sebagai jalur
      gulir sementara isinya `sticky`, pendengar `scroll` (diringkas `requestAnimationFrame`) hanya
      **menghitung indeks**, dan perpindahannya dikerjakan **transisi CSS** `transform` + `opacity` —
      jadi tidak ada tata letak yang dihitung ulang tiap frame. Saat **"kurangi gerak"** dipilih,
      bagiannya tidak dipaku dan keenam kartunya tampil sebagai daftar biasa. Catatan teknis: `sticky`
      tidak berfungsi karena pembungkus beranda memakai `overflow-hidden` (wadah gulir mematikan
      `sticky` untuk keturunannya) — diganti **`overflow-clip`**. Terukur: menempel di layar (atas
      **0 px**), penghitung berpindah 01 → 06, kartu berikutnya mengintip (opasitas **0,3**), di 390 px
      kartunya **322 × 387 px** dan muat di layar, audit `getComputedStyle` **0 gradien / 0 bayangan /
      0 filter**.

- [x] **Misi harian disusun server setiap hari, condong ke dimensi yang paling rendah**: sebelumnya
      misi harian dibuat **sekali** saja (lima bawaan saat mendaftar + tiga dari tombol AI), lalu
      semuanya ditandai `expired` keesokan harinya dan **tidak ada yang menggantikannya** — jadi
      pengguna yang sudah lewat sehari tidak punya satu pun misi harian yang bisa dikerjakan
      (terukur: 8 misi harian, 8 `expired`, 0 aktif). Sekarang tiap hari server menyusun **8 misi
      harian** dari kolam **30 misi** (enam per dimensi): dimensi diurutkan dari nilai terkecil,
      lalu yang terendah dapat **3**, kedua terendah **2**, sisanya **1**. Daftarnya ditentukan
      pengocokan ber-benih (nomor hari + id pengguna) sehingga tetap sama sepanjang hari, berbeda
      antar pengguna, dan berganti besok. **Tanpa AI, tanpa migrasi, tanpa kueri baru.** Terukur
      pada akun pemilik: pembagian **RAGA 3, HARTA 2, JIWA/ILMU/KARMA 1** — sesuai dimensi
      terendahnya; lima uji Go baru menjaganya.
- [x] **Menu bilah atas diletakkan tepat di tengah**: sebelumnya menu mengikuti arus flex
      sesudah pil merek, sehingga titik tengahnya meleset **98 px** ke kiri dari titik tengah bilah
      (617 vs 715 pada bilah 1152 px) dan jarak dari merek hanya **16 px** — itu yang membuat
      bagian kiri dan tengah terlihat tidak rapi. Sekarang menu diposisikan `absolute left-1/2`
      dengan `-translate-x-1/2`. **Terukur**: meleset **0 px** pada 1440 / 1280 / 1024 px, jarak
      merek→menu **116 px**, tanpa tumpang tindih; logo dikecilkan dari 36 px ke 32 px sehingga
      ada napas di dalam pil merek.
- [x] **Bacaan tarot yang sudah dipakai hari itu tidak lagi tertutup saat dimuat ulang**:
      keadaannya dibedakan tegas — hari yang **belum** dipakai: kipas tertutup, penghitung
      `0 / 3`, tombol **Kocok kartu** tersedia; hari yang **sudah** dipakai: tiga kartunya
      langsung terbuka beserta ketiga baris bacaannya, tanpa tombol kocok, dan **tetap terbuka
      sesudah refresh**. Yang disimpan server adalah **isi** bacaannya, bukan kartu mana yang dulu
      diketuk, jadi kipasnya membuka tiga kartu di posisi tetap. Diperiksa di peramban: muat
      pertama 3 kartu terbuka dengan bacaan yang sama, sesudah refresh tetap 3 kartu terbuka.
- [x] **Bacaan tarot harian jadi tiga kartu yang dibuka sendiri pengguna**: kipas **sebelas
      kartu** tertutup dengan tombol **Kocok kartu**, dan tiap ketukan pengguna membalik satu
      kartu lalu menyingkap satu baris bacaan berurutan — masa lalu, kini, masa depan. Tidak ada
      kartu yang terbuka sendiri, termasuk saat kembali di hari yang sama. Bagiannya pindah dari
      rel kanan ke **dasar bagian misi**. **Tanpa migrasi**: kolom `nomor` yang sudah ada kini
      dipakai sebagai satu nomor undian harian, dan ketiga kartunya diturunkan darinya lewat
      pengocokan ber-benih (`math/rand/v2` PCG) — bacaannya tetap sama sepanjang hari, dan nomor
      lama 1..22 tetap terbaca. Balasan server berubah dari satu `kartu` menjadi `bacaan` (tiga
      objek berisi `posisi` + `kartu`), dengan nama posisinya dikirim server supaya hanya ada di
      satu tempat. Dua uji Go baru menjaganya: undian yang sama harus menghasilkan bacaan yang
      sama persis, dan tiga kartunya tidak boleh kembar. **Gambar kartu dikonversi ke WebP** dan
      diseragamkan jadi 400×600 — sumber lamanya 225–600 px tingginya, jadi bentuk kartunya tidak
      sama. Terukur: kipas **520 × 236 px** di desktop dan **348 × 166 px** di 390 px, kartu ujung
      tetap di dalam wadah, ketukan 1/2/3 membuka bertahap, tanpa geser horizontal.
- [x] **Peringkat jadi dua panel, bukan tujuh belas kotak berbingkai**: sepuluh baris peserta
      kehilangan bingkainya masing-masing dan duduk di satu panel berpemisah garis rambut, dan
      enam tab kategori menjadi satu kontrol bersegmen (warna tiap kategori tetap terbaca dari
      titiknya). Terukur: **0 dari 10 baris** masih berbingkai, tanpa geser horizontal.
- [x] **Bilah atas dirapikan dan kipas tarot diperbesar**: seluruh isi bilah atas disetel
      **setinggi 40 px** — pil merek, butir menu, lencana rentetan, dan tombol ikon — karena
      sebelumnya tingginya campur (52 / 32 / 36 px) sehingga garis tengahnya tidak sejajar.
      Terukur: keempat jenis elemen itu kini tepat 40 px dengan tepi atas-bawah yang sama. Kipas
      tarot di desktop diperbesar dari 520 px ke **680 px** (kartunya 90 × 154 px).
- [x] **Gambar tarot diganti gambar asli (Rider-Waite-Smith)**: 22 kartu Major Arcana diunduh
      dari **Wikimedia Commons** — dek 1909 ini **domain publik**, jadi boleh dipakai, dan justru
      yang paling dikenali orang. **Rasio kartunya dipertahankan apa adanya (1 : 1,72), tidak
      dipotong ke 2 : 3** — kartu Rider-Waite punya pita judul di dasarnya, dan memotongnya
      berarti membuang nama kartunya sendiri. Geometri kipasnya disetel ulang supaya pas persis:
      wadah 2 : 1, kartu 13,3% × 45,3%, titik putar 209%, bentangan 130°. Lebar 360 px mutu 78 —
      berkasnya 1,4 MB, dan tetap dimuat satu per satu.
- [x] **Kocokan otomatis**: kipas tarot mengocok dirinya sendiri begitu bagiannya masuk layar
      (`IntersectionObserver` ambang 0,4) — pemicunya saat kipasnya **terlihat**, bukan saat
      halaman dimuat, karena bagian ini duduk di bawah layar sehingga kocokan yang berjalan saat
      halaman dibuka tidak akan pernah terlihat.
| Path | Isi |
|---|---|
| `/` | Beranda: bilah atas berbentuk pil, pembuka bertingkat + contoh aplikasi, **kisi lima dimensi berupa kartu bergambar WebP** (bintang · belah ketupat · kristal · buku terbuka · neraca · penggaris) yang tersusun **dua kolom di ponsel**, **bagian "Semua yang kamu butuhkan" berupa tumpukan kartu yang menempel di layar dan terbuka satu per satu saat digulir** (penghitung `01 / 06`, kartu berikutnya mengintip di bawah), tiga kotak langkah bertingkat, panel ajakan akhir. Tiap bagian **muncul** halus saat masuk layar, angkanya **menghitung naik**, dan bilahnya **tumbuh** |
| `/login`, `/register` | Masuk & daftar akun — **satu kartu yang sama**, berpindah di antara keduanya dengan **transisi di tempat** (tanpa muat ulang, isian yang sudah diketik tidak hilang). Termasuk **Masuk dengan Google** (web saja). Formulir daftar meminta **nama panggilan + email + tanggal lahir + kata sandi** |
| `/onboarding` | Perkenalan: tentang dirimu (nama + tanggal lahir) → 10 pertanyaan → **tawaran lanjutan** → analisis AI → rasi bintang & arketipe. Setelah 10 pertanyaan muncul panel pilihan: **lanjut ke 5 soal lanjutan** (dibuat AI dari jawabanmu) atau **cukup, langsung lihat hasilnya** — dan soal lanjutan masih bisa dihentikan kapan saja. Langkah "tentang dirimu" dilewati bila datanya sudah terisi |
| `/dashboard` | Ringkasan padat: satu panel level/XP/statistik misi, **rentetan hari menempel pada hari & tanggal** di kepala halaman (bersama tombol **Klaim hari ini**), misi untukmu dalam **tiga kelompok** (perlu dikerjakan · menunggu hadiah · riwayat) — bagian *perlu dikerjakan* tampil sebagai **cincin yang bisa diputar** — kartu depan penuh, kartu sisi turun, mengecil, meredup, dan miring ke belakang; diputar lewat tarikan jari, tombol panah, titik penanda, atau tombol arah papan ketik. Tiap kartu misi berbingkai garis rambut dengan **hadiah XP di pojok kanan atas**, judul, keterangan, dan **satu tombol aksi selebar kartu** di dasarnya; kartu yang sedang ditengok sedikit membesar, dan begitu misi dipilih kartunya menandai dirimu lebih dulu sebelum panel bukti terbuka. Di dasar bagian misi duduk **bacaan tarot harian**: kipas kartu tertutup yang **mengocok dirinya sendiri begitu masuk layar** (tombol **Kocok kartu** tetap ada untuk mengocoknya lagi), lalu dibuka sendiri pengguna satu per satu — tiap ketukan membalik satu kartu dan menyingkap satu baris bacaan (masa lalu, kini, masa depan). Yang **belum** dipakai hari itu kipasnya tertutup dan hanya pengguna yang membukanya; yang **sudah** dipakai langsung tampil terbuka beserta ketiga bacaannya dan **tetap terbuka walau halaman dimuat ulang**. Gambarnya **22 kartu Major Arcana Rider-Waite-Smith** yang sudah domain publik. Undiannya per pengguna per hari: tiap orang berbeda, hasilnya terkunci sepanjang hari, dan besok bisa dibuka lagi. Rel kanan berisi panel lima dimensi |
| `/quests` | Semua misi dengan saringan **Daily/Weekly/Monthly/Spesial** yang bisa digeser di ponsel + tombol "Buat misi dengan AI" di baris judul (**jatahnya satu kali sehari** — begitu terpakai, tombolnya mati dan berlabel *Jatah AI habis*). **Misi harian disusun server setiap hari — 8 misi, lebih banyak untuk dimensi yang paling rendah** (yang terendah 3, kedua 2, sisanya 1), dari kolam 30 misi tanpa AI; daftarnya tetap sama sepanjang hari dan berganti besok. Misi harian yang terlewat memunculkan **paling banyak satu misi tambahan ringan** (XP 15, ±5 menit). Menyelesaikan misi **wajib mengirim catatan bukti** (gambar opsional) dan dinilai The Arbiter; misi **weekly/monthly** memakai **laporan harian** bertahap — tombolnya berganti sendiri: **"Laporan hari ini"** lebih dulu, lalu **"Kerjakan & kirim bukti"** |
| `/companion` | Pendamping AI: obrolan The Arbiter / Soul Guard, cek kondisi emosi |
| `/profile` | Karakter: **tiga kolom kartu** — *Identitas* (rasi bintang & arketipe), *Profil* (foto, bio, level), *Bakat*, *Ringkasan angka*, *Lima Dimensi* (radar + bilah), *Riwayat perubahan* berkelompok per hari, dan *Perkembangan* (grafik arah yang **garisnya tergambar** saat masuk layar) |
| `/leaderboard` | Papan peringkat: kategori (Level + lima dimensi) sebagai **satu kontrol bersegmen**, ringkasan posisi sendiri, dan daftar peserta dalam **satu panel berpemisah garis rambut** (bukan tiap baris berbingkai) dengan barismu ditandai **KAMU**, serta dua mode — **10 Besar + posisimu** (bawaan) atau **1–100** |
| `/mail` | Kotak surat: surat sistem & pengumuman admin, lencana belum dibaca di menu |
| `/codex` | Ensiklopedia dunia Arutha: delapan tab (rasi bintang, arketipe, bakat, tarot, lima dimensi, **istilah**, aturan, pencapaian) dengan **bahasa sehari-hari** — bisa dibaca tanpa masuk |
| `/settings` | **Nama Panggilan** (batas 3× per minggu + sisa jatah), **Pegangan Akun** (username bebas), informasi akun, pintasan **Kamus Istilah** (satu ketuk ke Kodex → Istilah), **Keluar dari akun**, dan siaran admin (hanya untuk admin) |
| `/admin` | **Dasbor admin** (khusus peran `admin`): ringkasan pemakaian, daftar pengguna terbaru, dan siaran |

### Endpoint API
| Method | Path | Auth |
|---|---|---|
| GET | `/healthz` | — |
| POST | `/auth/register` | — |
| POST | `/auth/login` | — |
| POST | `/auth/refresh` | — |
| POST | `/auth/logout` | Bearer |
| POST | `/auth/google` | — (ID token Google) |
| POST | `/onboarding/questions` | Bearer |
| POST | `/onboarding/analyze` | Bearer |
| GET | `/codex` | — |
| GET | `/tarot/hari-ini` | Bearer |
| POST | `/tarot/buka` | Bearer |
| GET | `/mail` | Bearer |
| POST | `/mail/{id}/read` | Bearer |
| POST | `/mail/read-all` | Bearer |
| POST | `/admin/broadcast` | Bearer + admin |
| GET | `/admin/ringkasan` | Bearer + admin |
| GET | `/me` | Bearer |
| PATCH | `/me` | Bearer |
| POST | `/me/name` | Bearer |
| POST | `/me/tutorial` | Bearer — body `{halaman}`; menandai **satu halaman** selesai diperkenalkan |
| POST | `/uploads` | Bearer |
| GET | `/uploads/{berkas}` | Bearer |
| GET | `/quests?type=daily\|weekly\|monthly\|special` | Bearer |
| POST | `/quests/{id}/complete` | Bearer |
| POST | `/quests/{id}/claim` | Bearer |
| POST | `/quests/{id}/report` | Bearer (laporan harian misi weekly/monthly) |
| GET | `/quests/{id}/reports` | Bearer |
| POST | `/streak/claim` | Bearer |
| GET | `/stats` | Bearer |
| GET | `/stats/history?limit=20` | Bearer |
| GET | `/leaderboard?kategori=level\|jiwa\|raga\|harta\|ilmu\|karma&batas=10\|100` | Bearer |
| POST | `/quests/refresh` | Bearer — **429** bila jatah misi AI hari itu sudah terpakai (balasannya memuat waktu jatah kembali) |
| POST | `/ai/chat` | Bearer |
| GET | `/ai/history?limit=20` | Bearer |
| POST | `/ai/mental-check` | Bearer |
| GET | `/ai/status` | Bearer |

## Perkakas database
```bash
# Migrasi (golang-migrate) — memakai DATABASE_URL dari .env
migrate -path backend/migrations -database "$DATABASE_URL" up

# Supabase CLI — membuat tabel baru & memeriksa isi database
supabase migration new <nama_migrasi>     # buat berkas migrasi
supabase db push                          # terapkan ke Supabase
supabase db diff                          # lihat perbedaan skema
```
> **Kunci AI & rahasia lain hanya ada di `.env`** (gitignored) dan **tidak pernah** dikirim ke
> peramban: seluruh panggilan AI dijalankan backend Go, dan web hanya bicara ke `/api/*`.

## Dokumen
- **PRD produk**: [`docs/prd-arutha.md`](docs/prd-arutha.md)
- **Data referensi** (archetype, talent, tarot, zodiak, codex): [`docs/reference-data/`](docs/reference-data/)
