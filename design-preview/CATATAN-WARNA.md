# Catatan warna — dari palet PRD ke palet v8

Berkas acuan: `arutha-v8.html` (+ `arutha-v8.png`). Berkas palet v7 sudah dihapus
dari folder ini; v8 memuat penyempurnaannya — kanvas nyaris netral, garis rambut
putih, dan lima dimensi pada satu busur warna.

## Keluhan

> "hanya tinggal warna saja yang masih terasa ai slop, warna hitam yang saling
> menabrak itu rasanya sangat kurang"

Keluhan itu benar, dan penyebabnya bisa diukur.

## Diagnosis — dihitung di OKLCH, bukan dikira-kira

| Permukaan | Hex | L | chroma | hue |
|---|---|---|---|---|
| kanvas | `#0A0913` | 14,7% | 0,0215 | 288° |
| bilah | `#16132B` | 20,4% | **0,0467** | 287° |
| kartu | `#1A1734` | 22,5% | **0,0550** | 286° |

Tiga cacat:

1. **Chroma naik seiring ketinggian** (0,022 → 0,047 → 0,055). Ini terbalik.
   Referensi: *"as lightness increases in dark surfaces, chroma needs to pull
   back to avoid muddy bleed"*. Karena chroma justru naik, permukaan yang
   seharusnya terlihat paling terang malah paling keruh.
2. **Rentang hue 2°** (288 → 286). Seluruh antarmuka satu warna — tidak ada
   kontras suhu, jadi tidak ada isyarat kedalaman.
3. **Hanya dua tingkat permukaan.** Referensi: *"skipping the third tier is the
   most common reason dark UIs feel flat"*.

Jadi "hitam yang menabrak" itu bukan soal kurang gelap — tapi **keruh + monokrom
+ kurang lapisan**.

## Referensi yang dipakai

- UI/UX Atlas — *Dark Mode Design (luminance-based elevation)*
  `https://uiuxatlas.com/lessons/color/dark-mode-design/`
  Tangga elevasi: base 10% → raised 13% → overlay 17% → modal 21% → sunken 7%,
  langkah 3–5 poin OKLCH. Chroma tint dibatasi satu digit (`oklch(17% 0.015 250)`).
- Brainy — *Dark Mode Color Systems*
  `https://brainy.ink/paper/dark-mode-color-systems`
  Empat tingkat permukaan wajib. Kanvas near-black bertint, bukan hitam pekat.
- Radix Colors — makna 12 langkah skala
  `https://www.radix-ui.com/colors/docs/overview/usage`

## Palet baru

Kanvas nyaris netral (sedikit sejuk), permukaan naik makin hangat/violet.
**Terang yang jadi isyarat kedalaman; hue bergeser sebagai isyarat kedua.**

| Peran | Hex | L | chroma | hue |
|---|---|---|---|---|
| tenggelam (input) | `#030405` | 10,5% | 0,004 | 255° |
| kanvas | `#0A0B0E` | 15,0% | 0,006 | 262° |
| bilah instrumen | `#17161D` | 20,5% | 0,013 | 288° |
| kartu / hover | `#24212A` | 25,5% | 0,017 | 300° |

Perubahan intinya:

- **Chroma turun 3–4×** (0,047 → 0,013 di lapis yang sama). Ini yang menghapus
  kesan "ungu keruh".
- **Hue bergeser +38°** dari kanvas ke kartu (262° → 300°): sejuk di bawah,
  hangat di atas. Isyarat kedalaman kedua tanpa menambah kecerahan.
- **Tiga tingkat nyata** (kanvas / bilah / kartu) plus satu tingkat tenggelam.
- **Garis jadi rambut putih** `rgba(255,255,255,.075)`, bukan garis ungu gelap.
  Garis terang transparan terbaca sebagai tepi cahaya, bukan sebagai kotak.
- `--fg-3` dinaikkan ke `#878996` agar label mikro 10px tetap lolos AA.

## Verifikasi

Diukur di DOM, bukan dinilai dari tangkapan layar:

| Teks | Kontras | AA (4,5:1) |
|---|---|---|
| Subjudul hero (`--fg-2`) | 8,22:1 | lolos |
| Metadata misi, label mikro, riwayat, ticker (`--fg-3`) | 5,67:1 | lolos |
| Teks utama (`--fg`) | 16,6:1 | lolos |
| Emas di kanvas | 12,4:1 | lolos |

Tata letak tidak berubah: garis atas dua kolom tetap sejajar, tinggi kolom
berselisih 11px, tidak ada elemen meluber.

## Yang perlu diputuskan tim

Palet ini **menggantikan** empat token di PRD §16.1:

| Token PRD | Nilai PRD | Nilai v7 |
|---|---|---|
| latar | `#0A0913` | `#0A0B0E` |
| panel | `#16132B` | `#17161D` |
| border | `#2E2856` | `rgba(255,255,255,.075)` |
| muted | `#A8A3CC` | tetap `#A8A3CC` |

Emas `#F2C85B`, violet `#8B5CF6`, teks `#ECE9FF` **tidak berubah**. Kalau tim
memutuskan token PRD wajib harfiah, cukup kembalikan empat nilai di `:root`;
tata letak tidak perlu disentuh.

## Catatan tentang model penglihatan

Model penglihatan yang dipakai untuk memeriksa desain ini **tidak dapat
dipercaya untuk klaim detail**. Sepanjang sesi ia melaporkan "teks terpotong",
"bar lebih pendek dari wadah", "angka cincin tidak sejajar", dan "kontras teks
sekunder terlalu rendah" — **semuanya terbukti salah** saat diukur di DOM.

Yang ia berguna untuk: penilaian kesan menyeluruh. Ketika ditanya "kolom mana
yang paling terasa ungu keruh", jawabannya konsisten dengan angka OKLCH dan
dengan keluhan pengguna. Jadi: pakai untuk arah, verifikasi dengan angka.

---

# v8 — warna lima dimensi & bilah atas

Berkas: `arutha-v8.html` (+ `arutha-v8.png`) · pembanding:
`warna-dimensi-sebelum-sesudah.png`

## Warna lima dimensi

**Masalah:** kelimanya terasa "bertabrakan". Terukur: sebaran terang
60,6%–84,9% (**beda 24,4 poin**) dan chroma 0,139–0,219. Bukan satu keluarga —
mata membacanya sebagai lima warna yang saling berebut, bukan lima anggota satu
sistem.

**Perbaikan:** bukan memilih lima warna baru yang "bagus", tapi menyusunnya
sebagai **satu busur** — terang dan chroma dibuat **sama persis**, hue melangkah
rata 39°.

| | JIWA | RAGA | HARTA | ILMU | KARMA |
|---|---|---|---|---|---|
| sebelum | `#8B5CF6` | `#FB7185` | `#A3E635` | `#38BDF8` | `#34D399` |
| sesudah | `#C495F4` | `#86AAFF` | `#22BEF3` | `#00C9C0` | `#65C67D` |
| hue | 306° | 267° | 228° | 189° | 150° |

Semua pada L 75% · C 0,14 — jadi tidak ada satu warna yang lebih "berat" dari
yang lain.

**Jebakan yang ditemukan di jalan:** busur pertama saya berhenti di H134° →
hijau zaitun `#88BF63` yang justru **keruh**, lebih buruk daripada hijau lama.
Wilayah kuning-hijau butuh chroma lebih tinggi supaya terbaca bersih. Menggeser
ujung busur ke H150° menghasilkan `#65C67D` yang bersih. **Pelajaran: jangan
taruh ujung spektrum di wilayah kuning-hijau dengan chroma rendah.**

**Verifikasi:** tidak ada warna keruh lagi (diperiksa ulang), tata letak tidak
berubah — luber 0, teks terpotong 0, selisih tinggi kolom 11px.

## Bilah atas

- Badge **"Level 7"** di kanan dihapus, digantikan **ikon gerigi** ke
  `/settings`.
- **"Pengaturan" dihapus dari menu tengah** (kini 6 butir: Dashboard, Misi,
  Peringkat, Codex, Pendamping, Karakter) — setelan sudah punya pintunya sendiri
  di kanan, jadi tidak perlu dua.
- Jarak logo → menu dinaikkan dari 30px ke **44px**.
- Gerigi: sempat saya buat sendiri (6 gigi) tetapi pada 16px bentuknya lebih
  kotor daripada ikon Feather 8-gigi yang standar — jadi pakai Feather.

> **Catatan PRD:** §16.3 mengunci tujuh label navigasi termasuk "Pengaturan".
> Menghapusnya dari menu adalah permintaan langsung pengguna; kalau PRD harus
> dipatuhi harfiah, kembalikan satu baris `<a href="/settings">Pengaturan</a>`.

## v8 — tata letak ponsel & bilah atas

Berkas: `arutha-v8-hp-layar.png` (satu layar) · `arutha-v8-hp.png` (halaman penuh)
· `arutha-v8-hp-menu.png` (menu terbuka) · `arutha-v8-bilah-atas.png` (bilah atas desktop)

**Masalah terbesar yang ditemukan: di HP tidak ada navigasi sama sekali.** Menu
mendatar hanya disembunyikan (`display:none` di bawah 1080px), dan tombol
hamburger yang tersisa **tidak membuka apa pun** — tidak ada panel menu di
kodenya. Halaman setinggi 2.635px itu bisa digulir tapi tidak bisa pindah ke
Misi / Peringkat / Codex.

**Keputusan akhir (revisi kedua):** satu tombol menu di **kiri atas** yang
membuka panel turun berisi keenam butir. Percobaan pertama memakai bilah bawah
enam butir; atas permintaan pengguna, bilah bawah itu dibuang seluruhnya.

| | sebelum | sesudah |
|---|---|---|
| navigasi ≤900px | tidak ada | satu tombol menu di kiri atas |
| bilah bawah | (pernah dicoba) | **dihapus seluruhnya** |
| celah merek ↔ menu (desktop) | 44px | **68px** |
| sasaran sentuh ikon | 32px | 40px |
| baris misi | satu baris padat | judul+hadiah / aksi, aksi 44px |
| ticker | membungkus, garis menggantung | jaring dua kolom |

**Titik ganti 900px, bukan 820px.** Melebarkan celah merek–menu memakan 24px
ruang bilah atas; pada 830–870px sisa ruangnya cuma **18px**, jadi menu mendatar
akan pecah. Pada 901px sisa ruang terukur **70px** — aman.

**Menu turun** ditandai `aria-expanded`, dan tertutup lewat tombol Esc, klik di
luar, klik tautan, atau saat layar dilebarkan ke ≥901px. Tautannya setinggi 47px.

**Tabir peredup.** Panel memakai latar `var(--ink-2)` yang opak, ditambah tabir
`rgba(5,4,10,.62)` di bawahnya. Tabir ini **elemen tersendiri, bukan
`body::before`** — `body::before` sudah dipakai untuk butir film, dan `.topbar`
memakai `backdrop-filter`, yang menjebak `position:fixed` di dalamnya sehingga
tabir akan menempel di bilah atas alih-alih di layar.

**Diklaim cacat, ternyata bukan** (semua terbantah saat diukur — model
penglihatan salah berulang kali):

| klaim | hasil ukur |
|---|---|
| "jarak bar grafik tidak konsisten" | **seragam 28px** |
| "'144 puncak' mepet tepi kanan" | **16px** dari tepi, persis selebar gutter |
| "garis warna kiri hanya setengah tinggi baris" | **87px dari 118px** — seluruh tinggi isi baris |
| "bilah atas terlalu sesak" | sisa ruang **112px** |
| "panel menu tembus pandang, isi halaman menembus" | seluruh piksel di dalam panel berkumpul di `rgb(24–26, 23–25, 30–32)` = warna panel + butir film; **0 piksel** warna halaman (`rgb(8,8,13)`) menembus |

**Verifikasi:** 0 elemen meluber pada 1440 / 1200 / 1024 / 940 / 901 / 900 /
768 / 480 / 360 / 320px. Butir film `body::before` masih utuh. Desktop tidak
berubah selain celah merek–menu: menu mendatar, dua kolom, tanpa tombol menu.

---

# Diterapkan ke proyek asli (`web/src`)

Sebelum ini v8 hanya ada di `design-preview/`. Bagian ini mencatat apa yang
benar-benar diubah di aplikasi React-nya.

## Yang diubah

| berkas | perubahan |
|---|---|
| `app/globals.css` | palet "ink": `void #0A0B0E`, `void2 #030405`, `surface #17161D`, `surface2 #24212A`, `line rgba(255,255,255,.075)`; lima dimensi jadi satu busur; token baru `bahaya` |
| `components/app-shell.tsx` | "Pengaturan" keluar dari menu tengah; lencana level → ikon gerigi; celah merek–menu 44px → 68px; `shrink-0` pada avatar & menu |
| `components/dimension-radar.tsx` | garis poligon pakai `var(--color-arcana)`, bukan hex `#8b5cf6` |
| `ui/input.tsx`, `ui/button.tsx`, `ui/badge.tsx`, `toast.tsx`, `auth-form.tsx`, `google-button.tsx`, `onboarding-flow.tsx`, `onboarding-waiting.tsx`, `profile-cards.tsx`, `tarot-card.tsx`, `admin-dashboard.tsx` | pesan galat, tombol bahaya, lencana kedaluwarsa, dan status "Terlewat" pindah dari warna dimensi RAGA ke token `bahaya` |
| `summary-panel.tsx`, `stat-trend-chart.tsx`, `quest-row.tsx`, `app/icon.svg`, `app/layout.tsx` | hex keras → token tema |

## Kenapa token `bahaya` perlu ada

RAGA dulu `#FB7185` (merah muda) — **satu warna untuk dua makna**: dimensi RAGA
dan seluruh pesan galat. Begitu RAGA pindah ke busur sejuk (`#86AAFF`, biru),
semua pesan galat ikut jadi biru. Karena itu makna "salah" dipisahkan menjadi
token sendiri (`#FB7185`). Sekarang mengganti warna RAGA tidak lagi mengubah
warna galat — dan sebaliknya.

## Perbedaan dengan pratinjau

- **Violet tetap dipakai** (`--color-arcana`). Di pratinjau violet hanya muncul
  sebagai cahaya latar; di aplikasi asli ia aksen kedua yang dipakai di 50+
  tempat (tombol, lencana, kaca, sorotan). Menggantinya bukan bagian dari
  permintaan ini, jadi dibiarkan.
- **Butir aktif di laci tetap ungu**, bukan emas seperti pratinjau, supaya
  sejalan dengan penanda "aktif" lain di aplikasi (tab Peringkat, dan lainnya).

## Jebakan yang ditemukan saat menerapkan

1. **Avatar menciut.** `<span class="h-9 w-9">` tanpa `shrink-0` diperas flexbox
   menjadi **23px** (dari 36px) pada lebar 1024px, karena total isi bilah atas
   melebihi wadahnya. Menu tengah juga tidak punya `shrink-0`, sehingga labelnya
   yang berdesakan. Keduanya diberi `shrink-0`; merek (`min-w-0`) yang jadi
   penyerapnya.
2. **Celah 68px terlalu lebar untuk 1024px.** Setelah `shrink-0`, sisa ruang di
   1024px hanya **12px** — rentetan hari yang panjang akan memotong merek.
   Margin menu dibuat bertingkat: `lg:ml-8` (celah 44px) di 1024–1279px,
   `xl:ml-14` (celah 68px) di ≥1280px.
3. **`mpo` tersisip ke berkas uji Go.**
   `backend/internal/content/misi_tambahan_test.go` sempat kemasukan teks acak di
   baris kosong. Dikembalikan lewat `git checkout`; `go build ./...` dan
   `go test -count=1 ./internal/content/` lolos.

## Verifikasi

- `npx tsc --noEmit` — lolos.
- `npx next build` — lolos, 20 halaman tergenerate (termasuk `/settings`).
- Diukur di DOM pada komponen **asli** (`AppShell`) dengan data tiruan:
  - menu tengah **6 butir**, tanpa "Pengaturan"; ikon gerigi ada; lencana level
    sudah tidak ada;
  - celah merek ↔ menu: **68px** di 1440/1280px, **44px** di 1100/1024px;
  - luber **0** pada 1440 / 1280 / 1100 / 1024 / 1023 / 768 / 390px;
  - laci HP: 6 butir, tinggi **44px**, latar `rgb(23,22,29)` (opak).
- Warna terhitung: `text-bahaya` = `rgb(251,113,133)`, `text-raga` =
  `rgb(134,170,255)` — galat tetap merah, RAGA biru.

Tangkapan: `arutha-asli-bilah-atas.png`, `arutha-asli-laci-hp.png`,
`arutha-asli-bilah-hp.png`.

---

# Isi dashboard (Tahap 3)

Cangkang saja tidak cukup: isi `/dashboard` ditulis ulang agar memakai tata letak
v8, bukan tumpukan kartu seragam.

## Tiga lapisan, bukan tumpukan panel

| Berkas | Peran |
| --- | --- |
| `components/dasbor/pita-ringkasan.tsx` (baru) | Jalur instrumen mendatar: cincin level, penggaris XP berskala 0/1.000/2.000/3.000/4.000, tiga angka misi, ticker tiga butir. |
| `components/dasbor/rel-dasbor.tsx` (baru) | Rel kanan: kartu tarot harian, lima dimensi (nilai + selisih sepekan), rentetan hari. |
| `components/dashboard-view.tsx` (ditulis ulang) | Menyusun keduanya + misi sebagai `QuestBoard layout="rows"`. |
| `app/(app)/dashboard/page.tsx` (ditulis ulang) | Ambil paralel: misi, statistik, riwayat 60, tarot; cabang `NATIVE` untuk Android. |
| `components/summary-panel.tsx` | **Dihapus** (digantikan pita ringkasan). |

Pemisah antar zona memakai **garis rambut** (`border-line`), bukan kotak
bersaing — satu lapisan permukaan per kelompok (PRD §16.1).

## Varian, bukan duplikasi

- `QuestCard` dapat prop `variant: "card" | "row"`; blok aksi diekstrak jadi satu
  variabel `aksi` sehingga aturan tombol **mustahil** berbeda antara halaman Misi
  dan dashboard.
- `QuestBoard` dapat prop `layout: "grid" | "rows"`; `rows` dirender `<ul>`,
  `grid` tetap `sm:grid-cols-2 xl:grid-cols-3`.
- Jangkar tutorial `data-tour="misi-daftar"` tetap dipasang di kartu pertama pada
  **kedua** tata letak.

## Yang sengaja TIDAK dibuat

| Blok pratinjau | Alasan |
| --- | --- |
| "Pencapaian / lencana" | Tidak ada modelnya — `pencapaian`/`achievement`/`lencana`/`badge` tidak ditemukan di `lib/types.ts` maupun backend. |
| Grafik "XP 7 hari" | `stat_history` menyimpan **nilai absolut lima dimensi** tiap kejadian, bukan delta XP. Angkanya akan karangan. |
| "Pengali XP" | `pengali`/`multiplier` tidak ada di mana pun. |

Prinsipnya: jangan mengisi dashboard dengan angka yang tidak dimiliki aplikasi.

## Verifikasi

- `npx tsc --noEmit` lolos; `npx next build` lolos (21 rute).
- Diukur di DOM pada komponen **asli** dengan data tiruan:
  - dua kolom ≥1024px (misi 726px + rel 330px), satu kolom <1024px;
  - luber **0** pada 1440/1280/1200/1100/1024/1023/900/768/640/480/390/360/320px;
  - keenam jangkar tutorial ada: `ringkasan`, `level`, `streak`, `dimensi`,
    `misi`, `nav`;
  - tidak ada galat konsol.
- Label tiga angka misi diukur dengan `Range`: "Berjalan" 58,1px, "Menunggu"
  66,3px, "Diklaim" 47,1px di dalam sel 103px → **tidak ada** yang terpotong.

Halaman pratinjau `app/pratinjau-dasbor/page.tsx` dibuat untuk memeriksa tanpa
masuk akun; ia menjawab **404** saat produksi (`notFound()`), jadi tidak mungkin
ikut terbit. Hapus dengan `rm -rf src/app/pratinjau-dasbor` bila tidak diperlukan.

Tangkapan: `dasbor-v8-1440.png`, `dasbor-v8-1024.png`, `dasbor-v8-390.png`,
`dasbor-v8-angka.png`.

## Tahap 4 — aksen aksi pindah dari emas ke violet

> "tombol button itu jangan kuning dong rasanya sangat jelek"

Emas dan violet bertabrakan karena keduanya dipakai untuk hal yang sama:
**aksi**. Di atas kanvas gelap, tombol emas juga kehilangan kontras — kuning
berbenturan dengan putihnya teks, jadi terbaca kotor. Perannya dipisah:

| Peran | Warna | Dipakai di |
| --- | --- | --- |
| **Aksi** | violet `#8B5CF6`, teks **putih** | semua tombol utama, tautan, keadaan terpilih, cincin fokus |
| **Merek** | emas `#F2C85B` | hanya lambang "A" (bilah atas, beranda, masuk, footer) dan medali peringkat 1 |

Aturannya: **teks di atas violet selalu putih, teks di atas emas selalu gelap
(`text-void`)**. Sebelumnya tombol violet masih memakai `text-void` — teks gelap
di atas ungu hanya punya kontras 3,1:1 dan gagal WCAG AA untuk teks kecil.

### Yang diubah

- 47 baris `aurum` → `arcana` di `web/src/**/*.ts{,x}`, kecuali lambang merek dan
  medali juara 1.
- Tombol: `text-void` → `text-white` pada 9 baris yang berlatar violet padat.
- Gradien emas di `pita-ringkasan.tsx` (cincin level, penggaris XP) → violet.
- Gradien emas di `.aurora` → `arcana2`.
- Cincin fokus (`:focus-visible`) dan kilau `.shimmer` → violet.
- Tiga tempat yang terlewat skrip pertama: ikon tutorial, ikon daftar Codex,
  lencana surat belum dibaca.

## Beranda mengikuti rancangan Stitch v9

Desain Stitch disimpan sebagai `stitch-v9-beranda.png` (acuan), hasil
penerapannya `beranda-v10-1440.png` dan `beranda-v10-390.png`.

Yang diambil dari rancangan itu:

- **Kanvas rata satu warna** — kelas `.aurora` dilepas dari beranda. Tidak ada
  cahaya latar maupun gradien; pemisah antar bagian murni garis rambut 1 px.
- **Sudut tajam** — panel dan tombol memakai `rounded`/`rounded-sm` (2–4 px),
  bukan `rounded-xl` (12 px). Hanya lencana dan bulatan langkah yang tetap
  penuh. Ini yang membuat halaman terbaca sebagai "instrumen", bukan kartu.
- **Label monospace huruf kapital** dengan `tracking` lebar untuk semua label
  kecil (`IDENTITAS AGEN`, `MISI HARI INI`, `PETA KEMAJUAN`, `Pilar 01`).
- **Kepala bagian tiga tingkat**: label violet → judul → satu kalimat penjelas.
- **Baris dimensi berkolom tiga**: kotak huruf + nama/pilar, penjelasan, lalu
  penghitung `01 / 05` di kanan.
- **Ikon fitur berbingkai** kotak 36 px bergaris violet tipis, bukan ikon telanjang.
- **Langkah**: satu panel tiga kolom berpemisah garis tegak, tiap kolom diberi
  label tahap di kakinya.

Yang **tidak** diikuti dari Stitch, karena bertentangan dengan aplikasi:

- Font Geist + JetBrains Mono → tetap **Poppins** (PRD #68) dan monospace bawaan.
- Nama fitur karangan Stitch ("Pohon Keterampilan", "Privasi Tanpa Kompromi",
  "Siklus Mingguan", …) → tetap enam fitur yang benar-benar ada.
- Warna dimensi karangan → tetap `DIMENSION_HEX` (satu busur warna).
- Lambang merek: Stitch membuatnya violet; di sini tetap **emas** sebagai
  penanda merek. Kalau ingin ikut violet, ubah `bg-aurum` → `bg-arcana` pada
  lima tempat lambang "A".

### Verifikasi

- `npx tsc --noEmit` lolos; `npx next build` lolos.
- Luber **0** pada 1440/1280/1100/1024/900/820/768/640/480/430/390/360/320px.
- Elemen emas di beranda tinggal **2** (lambang di bilah atas dan footer);
  di dashboard tinggal **1**.
- Semua tombol berlatar violet berteks putih: `rgb(139, 92, 246)` + `rgb(255, 255, 255)`.

Tangkapan tambahan: `masuk-1440.png`, `daftar-1440.png`, `dasbor-v9-1440.png`.

---

## Tahap 5 — tipografi beranda dikembalikan, latar diberi cahaya bergerak

Tiga permintaan sekaligus: (1) panel pita ringkasan dashboard masih kurang,
(2) tipografi beranda dikembalikan seperti semula, (3) latar diberi animasi
halus supaya tidak hitam polos.

### 1. Tipografi beranda kembali ke Poppins

Rancangan Stitch v9 memakai **JetBrains Mono untuk semua label kecil**. Itu
diterapkan, lalu terasa salah: label seperti `IDENTITAS AGEN`, `PETA KEMAJUAN`,
`Pilar 01`, dan wordmark `ARUTHA` jadi terbaca seperti keluaran terminal.

Yang dikembalikan:

- Wordmark bilah atas: `font-mono text-xs tracking-[0.2em]` → `text-sm font-bold tracking-wide`.
- Semua label kecil: `font-mono text-[10px] tracking-[0.18em]` → `text-[11px] tracking-wider`.
- Tautan navigasi: `font-mono text-[11px]` → `text-sm`.
- Ukuran judul `<h1>` dikembalikan ke skala semula (`22 → 30 → 36 px`).
- Bobot teks dinaikkan (`font-medium` → `font-semibold`, judul bagian `font-bold`).

Hasil: **0 berkas** di `web/src` masih memakai `font-mono`. Yang tersisa hanya
satu tempat yang memang pantas monospace, yaitu blok kode di halaman Codex.

### 2. Cahaya latar yang bergerak

`globals.css` dapat dua tambahan:

- `@keyframes arutha-aurora` — hanya `transform` dan `opacity` yang dianimasikan,
  jadi tidak ada perhitungan tata letak ulang di tiap bingkai (aman untuk GPU).
- `.aurora-hidup` — tiga `radial-gradient` violet tipis, satu putaran **44 detik**,
  `ease-in-out`, `infinite`.

Dipasang di `app/page.tsx` sebagai **satu lapisan tetap di belakang isi**:

```tsx
<div className="relative isolate min-h-dvh bg-void">
  <div aria-hidden className="aurora-hidup pointer-events-none fixed inset-0 -z-10" />
```

`isolate` membuat lapisan ber-`z-index` negatif tetap berada **di atas** latar
kanvas tetapi **di bawah** seluruh isi — tanpa perlu membungkus isi dengan
`div` tambahan dan tanpa menyentuh tata letak yang sudah lolos uji luber.

Dimatikan pada `prefers-reduced-motion` (ditambahkan ke daftar `animation: none`).

### 3. Panel pita ringkasan — masalahnya "kosong", bukan "jelek"

Panel ini sudah benar secara struktur; yang salah adalah **tampilannya saat
akun masih baru**. Di level 1 dengan 0 XP, seluruh panel jadi kelabu: cincin
level kelabu, jalur bilah hitam, penanda nyaris tak terlihat. Panel terbaca
seperti rusak, bukan seperti belum terisi.

Empat perbaikan, semuanya menyasar keadaan 0 itu:

| Bagian | Sebelum | Sesudah |
|---|---|---|
| Cincin level | `stroke="var(--color-line)"` (kelabu) | violet 22% + **titik penanda titik nol** di puncak cincin |
| Angka level | mengambang di lubang cincin | duduk di **cakram** `bg-surface2` |
| Jalur bilah XP | `bg-void2` (hitam) | `color-mix(arcana 16%, void2)` — jalur tetap terlihat berwarna |
| Penanda posisi | batang putih 3 px, bayangan gelap | **kapsul putih 5 px dengan cincin violet** — terbaca sejak 0% |
| Tiga angka misi | label kelabu seragam | **titik warna**: Berjalan violet, Menunggu jingga, Diklaim hijau |
| Angka skala | 9,5 px | 10,5 px; jalur 6 px → 8 px |
| Baris ticker | 10,5 px | 11 px |

Titik warna di tiga angka misi bukan hiasan: ketiganya memang keadaan yang
berbeda (sedang jalan, menunggu diklaim, sudah diklaim), dan warna yang sama
dipakai status misi di seluruh aplikasi.

### Verifikasi Tahap 5

- `npx tsc --noEmit` lolos; `npx next build` lolos.
- Beranda: luber **0** pada 1440 dan 390 px; animasi terbukti berjalan
  (`transform` berubah antar-bingkai), `pointer-events: none`.
- Panel diuji pada **dua keadaan**: level 1 / 0 XP (kasus di gambar) dan
  level 7 / 13.740 XP. Luber **0** pada 12 lebar (1440 → 360 px).
- Tangkapan: `beranda-v11-1440.png`, `beranda-v11-390.png`,
  `dasbor-lv1.png`, `dasbor-v10-1440.png`, `dasbor-lv7-390.png`.

---

## Tahap 5b — panel pita ringkasan diberi sudut tumpul

Panel ini sebelumnya **strip rata**: hanya garis rambut di tepi atas, tanpa
tepi kiri-kanan, menempel penuh pada tepi kolom. Akibatnya ia terbaca sebagai
"bagian halaman", bukan sebagai satu benda — dan di sebelah kartu misi yang
bersudut 20 px di bawahnya, ia jadi satu-satunya bidang bersudut siku.

Yang diubah:

| Bagian | Sebelum | Sesudah |
|---|---|---|
| Panel | `border-t` + gradien yang memudar ke kanvas | `rounded-2xl` + `border` penuh + permukaan rata `bg-surface/45` |
| Bantalan | nol di kiri, hanya bantalan dalam antar zona | `px-5 lg:px-6` untuk semua zona dan baris ticker |
| Tepi | `overflow-hidden` belum ada | ditambahkan, supaya isi tidak menembus lengkungan sudut |

Radius dipilih **16 px** (`rounded-2xl`) — sengaja lebih kecil daripada
`--radius-xl2` (20 px) milik `.panel`, karena bidangnya jauh lebih lebar dan
lebih pendek; pada bidang selebar 1100 px, 20 px terbaca berlebihan.

Gradien yang memudar ke kanvas **dilepas**: begitu panel punya tepi sendiri,
permukaan rata terbaca lebih bersih daripada gradien yang berhenti mendadak
di dalam kotak.

### Verifikasi Tahap 5b

- `npx tsc --noEmit` lolos; `npx next build` lolos.
- Luber **0** di 1440 dan 390 px.
- Diperiksa pada dua keadaan (level 1 / 0 XP dan level 7 / 13.740 XP):
  keempat sudut tumpul, garis pemisah antar zona dan garis di atas ticker
  berhenti sebelum lengkungan, tidak ada isi yang terpotong.
- Tangkapan: `dasbor-1440.png`, `dasbor-lv1.png`, `dasbor-390.png`.

---

## Tahap 6 — Codex: detail dibuka oleh pembaca, bukan ditumpahkan

Keluhan: *"codex juga harusnya jika user belum membuka detail informasi, jangan
tampilkan keseluruhan informasi dahulu."*

### Masalahnya bukan bahasa, tapi kepadatan

Bahasa Codex sudah sederhana sejak keputusan #56. Yang tersisa adalah masalah
lain: **setiap kartu langsung memuat seluruh isinya** — judul, deskripsi, kotak
"artinya untukmu", contoh, dan lencana efek. Dengan **43 bakat**, **18 istilah**,
**16 arketipe**, dan **14 aturan**, hasilnya satu dinding teks: tidak ada yang
bisa dipindai, dan yang dicari justru tenggelam di antara yang tidak dicari.

Ini pola yang sudah dipakai di tempat lain dalam aplikasi — #51 (kartu tarot
tidak terbuka sendiri), #66(d) (form bukti keluar dari kartu), #66(e) (deskripsi
misi jadi dua baris) — hanya belum diterapkan di Codex.

### Yang diubah

Satu komponen `Kartu` baru, dipakai semua tab:

| Keadaan | Yang tampil |
|---|---|
| **Tertutup** (bawaan) | judul · lencana · ringkasan deskripsi **dipotong dua baris** · tanda panah |
| **Terbuka** (setelah diketuk) | semua di atas tanpa potongan, plus kotak "artinya untukmu", contoh, dan efek |

Aturan tambahan:

- **Saat mencari, semua kartu otomatis terbuka.** Kalau tidak, mengetik kata yang
  hanya ada di bagian tersembunyi (mis. "meditasi" pada Dimensi Jiwa) akan
  memunculkan kartu yang isinya tidak terlihat cocok — hasil pencarian jadi
  terasa salah. Sudah diuji: cari "meditasi" → 1 kartu, terbuka sendiri.
- **Entri tanpa isi tambahan tidak dibuatkan tombol.** 18 istilah di tab Istilah
  hanya punya judul + arti, jadi kartunya dibiarkan terbuka — tombol yang tidak
  memunculkan apa pun hanya membingungkan.
- **Tarot sengaja dibiarkan seperti semula.** Isinya satu kalimat + nomor kartu;
  tidak ada "detail" yang disembunyikan. Kalau dipaksa tertutup, tab ini jadi 22
  kartu telungkup yang harus diketuk satu per satu.
- Kisi diberi `items-start` supaya kartu ringkas tidak ditarik setinggi kartu
  yang sedang terbuka.
- Ditambah satu baris petunjuk: "Ketuk kartu untuk membaca selengkapnya."

### Hasil yang terukur

| Tab | Jumlah | Tinggi kartu tertutup |
|---|---|---|
| Bakat | 43 | **78 px** (seragam) |
| Istilah | 18 | 106–151 px, tanpa tombol |
| Rasi bintang | 12 | 97–136 px |
| Aturan | 14 | 117–175 px |
| Arketipe | 16 | 97–137 px |
| Pencapaian | 4 | 78–97 px |
| Tarot | 22 | 130 px, tanpa tombol |

Pada tab Lima dimensi, kartu tertutup seragam **117 px** dan `aria-expanded`
bernilai `false` untuk kelimanya; setelah diketuk, kartu pertama menjadi 309 px
dan `aria-expanded` berubah `true`.

### Verifikasi Tahap 6

- `npx tsc --noEmit` lolos; `npx next build` lolos.
- Luber **0** pada 390 / 768 / 1024 / 1440 px.
- Buka–tutup kartu, dan perilaku pencarian, diuji lewat klik dan pengetikan
  sungguhan di peramban — bukan hanya dibaca dari kode.
- Tangkapan: `codex-tertutup.png`, `codex-terbuka.png`, `codex-bakat.png`,
  `codex-bakat-390.png`, `codex-istilah.png`.

### Catatan: halaman pratinjau

Untuk memeriksa halaman ini tanpa masuk ke akun, dibuat
`app/pratinjau-codex/page.tsx` — merender `CodexView` asli dengan data pengguna
tiruan, sementara **isi Codex tetap diambil dari server**. Seperti
`pratinjau-dasbor`, halaman ini menjawab **404 di produksi**.

---

## Tahap 7 — Bakat: undian (gacha) alih-alih daftar pilih

**Masalah.** Sebelumnya bakat hanya bisa dibaca lewat Codex: 43 entri dalam satu
daftar, tanpa cara mendapatkannya. Pemain tidak punya momen apa pun saat naik
level — dan tidak ada alasan untuk merasa senang mendapat bakat langka, karena
semuanya tampil sama saja.

**Keputusan yang diambil (dari pemilik produk).**

- Setiap naik level memberi **3 roll**; satu roll menampilkan **satu** kandidat.
- Kalau tidak cocok, kandidat itu **dibuang** — dan yang dibuang tidak muncul
  lagi pada roll berikutnya **di sesi level itu**. Setelah naik level, ia bisa
  terundi lagi.
- Kalau cocok, bisa **langsung diambil**; sisa roll tidak hangus.
- Peluang tiap tingkat: **Legendaris 1%, Epik 10%**, sisanya menyesuaikan —
  Langka 14%, Agak langka 30%, Umum 45% (jumlah 100).
- Bakat pertama bisa dipilih **mulai level 2**.

**Bagaimana peluangnya dihitung.** Bobot dipasang pada **tingkat**, bukan pada
bakat. Artinya menambah satu bakat Legendaris tidak menggeser peluang tingkat
lain — ia hanya membuat tiap bakat Legendaris lebih jarang. Kalau bobotnya
dipasang per bakat, setiap penambahan isi katalog akan mengubah permainan yang
sudah berjalan.

**Jatah dihitung, bukan disimpan.** Jatah = `(level − 1) × 3` dikurangi jumlah
undian yang sudah tercatat. Karena dihitung, jatah tidak bisa hilang kalau
permintaan gagal di tengah jalan, dan tidak ada dua sumber kebenaran yang bisa
berselisih.

**Yang menutup celah curang.**

- Indeks unik `(user_id, level, urutan)` pada `arutha_talent_roll` membuat satu
  posisi roll hanya bisa diundi sekali — menyegarkan halaman tidak memberi
  kandidat baru.
- Kandidat disimpan lebih dulu sebagai `pending`. Menutup lalu membuka halaman
  menampilkan kandidat yang **sama**, bukan undian baru.
- Pemilihan tidak memakai badan permintaan: server yang menentukan undian mana
  yang sedang menunggu, jadi klien tidak bisa menunjuk undian milik orang lain.

**Tampilan.**

- Halaman **Bakat** (`/bakat`): panel undian, daftar bakat yang dimiliki, dan
  tabel peluang. Kandidat adalah hal paling menonjol di halaman — nama besar,
  garis warna tingkat di atasnya, lalu dua tombol: **Ambil bakat ini** (violet)
  dan **Buang** (garis).
- Kandidat **bukan** kotak di dalam kotak: penandanya hanya garis warna tingkat.
  Halaman ini sudah punya satu lapisan permukaan (panel); lapisan kedua akan
  membuat isinya terasa sesak.
- **Beranda** menampilkan satu baris ajakan saat ada roll tersisa atau kandidat
  menunggu, lalu hilang sendiri saat tidak ada. Berupa baris ramping, bukan
  panel — ia pengingat sesaat, bukan bagian tetap beranda.
- **Karakter** menampilkan ringkasan bakat yang dimiliki (paling banyak 4) dan
  menautkan ke halaman Bakat.
- **Codex** tetap memuat seluruh katalog sebagai bacaan, dengan tautan ke halaman
  Bakat tempat bakat bisa diundi.
- Teks "Roll 2 dari 3" ditampilkan supaya pemain tahu kapan roll terakhirnya
  tiba **sebelum** memutuskan membuang. Pada roll terakhir, catatannya berubah:
  kalau dibuang, jatahnya tidak kembali.

**Warna.** Emas sengaja **tidak** dipakai untuk bakat Legendaris, meski itu
pilihan yang menggoda. Di aplikasi ini emas hanya menandai lambang merek dan
medali peringkat 1; memakainya untuk tingkat kelangkaan akan mengaburkan arti
keduanya. Tingkat dibedakan lewat kepekatan violet dan terangnya putih.

**Diuji.**

- `go test ./...` lolos, termasuk uji sebaran **200.000 undian** yang memastikan
  Legendaris ≈1% dan Epik ≈10%, serta uji `ringkasBakat` untuk level 1 (0 jatah)
  dan level 2 (3 jatah).
- `npx tsc --noEmit` dan `npx next build` lolos; `/bakat` masuk daftar rute.
- Empat keadaan halaman diuji di peramban sungguhan: kandidat menunggu, siap
  mengundi, jatah habis, dan masih level 1. Luber **0** pada 390–1440 px.
- Tangkapan: `bakat-kandidat.png`, `bakat-siap.png`, `bakat-habis.png`,
  `bakat-kosong.png`, `bakat-kandidat-390.png`, `beranda-ajakan-bakat.png`,
  `karakter-bakat-ada.png`, `karakter-bakat-menunggu.png`,
  `karakter-bakat-kosong.png`.

**Halaman pratinjau baru.** `app/pratinjau-bakat/page.tsx` dan
`app/pratinjau-karakter/page.tsx` — merender komponen aslinya dengan keadaan
undian tiruan, sementara nama dan keterangan bakatnya tetap diambil dari katalog
server. Keduanya menjawab **404 di produksi**.

**Yang belum dijalankan.** Migrasi `000011_bakat` sudah ditulis tetapi **belum
diterapkan** ke basis data. Selama belum diterapkan, `GET /talents` akan gagal
dan ajakan di beranda tidak muncul — halaman lain tetap normal. Terapkan dengan
`make migrate` (setara `migrate -path migrations -database "$DATABASE_URL" up`).

---

## Tahap 8 — Peringkat: membuang sisa emas dan cahaya

**Masalah.** Di halaman Papan Peringkat masih ada dua hal yang melanggar aturan
warna yang sudah disepakati:

1. Baris milik sendiri diberi **cincin emas**
   (`shadow-[0_0_0_1px_rgba(242,200,91,.25)]`), padahal emas di aplikasi ini
   hanya untuk lambang merek dan medali juara 1. Baris peringkat 5 pun jadi
   terlihat seperti juara.
2. Panel "posisimu" memakai **`panel-glow`** — cahaya ungu yang jatuh ke bawah.
   Di halaman itu hanya panel tersebut yang bercahaya, jadi mata tertarik ke
   bingkainya, bukan ke angkanya. Ikon pialanya juga masih kotak **emas**.

**Yang diubah.**

- Cincin emas di baris sendiri **dihapus**; yang menandai cukup garis ungu dan
  lencana **KAMU**.
- `panel-glow` **dihapus** dari panel posisi.
- Kotak piala emas → kotak netral dengan ikon ungu. Emas kembali hanya dipakai
  untuk medali peringkat 1–3 (juara 1 emas, 2 perak, 3 perunggu) — itu memang
  artinya.
- Ditambah satu baris: **"1.240 XP lagi untuk menyalip Budi Santoso."**

**Kenapa baris itu, bukan kalimat penyemangat.** Angka jarak menjawab pertanyaan
yang sebenarnya ada di kepala pembaca papan peringkat — "berapa lagi?". Ia
dihitung dari selisih nilai dengan orang **tepat di atas** yang muncul di daftar
yang sedang tampil, dan hanya muncul kalau kamu memang ada di daftar itu dan
bukan yang teratas. Kalau tidak, tidak ada pembanding — dan barisnya tidak
ditampilkan sama sekali, bukan diisi angka karangan.

**Diuji.**

- `npx tsc --noEmit` dan `npx next build` lolos.
- Diperiksa di peramban: tidak ada lagi `panel-glow` maupun nilai warna emas
  (`242,200,91`) di halaman ini; baris pengejar terbaca "1.240 XP lagi untuk
  menyalip Budi Santoso."
- Luber **0** pada 390 px dan 1440 px.
- Tangkapan: `peringkat-bersih.png`, `peringkat-bersih-390.png`.
- Halaman pratinjau baru: `app/pratinjau-peringkat/page.tsx` (404 di produksi).

**Catatan.** `panel-glow` masih dipakai di beberapa layar lain: kartu identitas
Karakter, formulir masuk, halaman menunggu, dan halaman 404. Layar-layar itu
tampil sekali lalu ditinggalkan, jadi cahayanya belum tentu salah di sana —
tetapi kalau aturan "tidak ada cahaya" berlaku menyeluruh, ketiganya perlu
dibersihkan juga.

---

## Tahap 9 — Perkenalan yang menggali, dan tiga halaman yang dirapikan

### 9a. Lima soal lanjutan yang disusun AI

**Masalah.** Sepuluh soal baku menerima jawaban yang benar tetapi dangkal.
Pertanyaan baku harus adil untuk semua orang, jadi ia tidak bisa menyambung dari
apa yang baru saja ditulis pengguna.

**Keputusan.** Setelah sepuluh soal baku dijawab, AI menyusun **lima soal
lanjutan** dari jawaban itu, lalu kelimanya ikut dianalisis — total 15 soal.
Soal lanjutan tidak dinilai terpisah; ia hanya memperkaya bahan.

**Aturan yang dipegang.**

- **Selalu lima.** Ada bank cadangan `pertanyaanLanjutanBawaan` (id `f1`–`f5`,
  satu per dimensi). Kalau AI gagal, bank itu yang dipakai — pengguna tidak
  pernah melihat jumlah soal yang berubah-ubah.
- **Kegagalan tidak menahan.** Kalau bank cadangan pun tidak terpakai, alur
  langsung lanjut ke analisis dengan 10 jawaban yang sudah ada. Lebih baik
  kehilangan lima soal daripada menahan orang di layar perkenalan.
- **Bilah kemajuan memakai pembagian tetap** — 10 soal baku = 60% bilah, 5 soal
  lanjutan = 25%, sisanya untuk langkah awal dan analisis. Kalau bilah dihitung
  dari jumlah soal yang sedang tampil, ia akan **mundur** saat daftar berubah
  dari 10 ke 15.
- **Jawaban lanjutan ikut disimpan** dan ikut masuk kunci cache analisis —
  dua orang dengan jawaban baku sama tetapi lanjutan berbeda tidak boleh
  berbagi hasil analisis.
- Id soal lanjutan ditetapkan server (`f1`–`f5`), **bukan** diambil dari
  keluaran model. Kalau id dari model dipakai apa adanya, satu keluaran aneh
  bisa menimpa jawaban soal baku.

**Diuji.** `onboarding_lanjutan_test.go`: bentuk bank cadangan, penolakan
keluaran AI yang cacat (bukan JSON, kurang dari lima, pilihan kembar, teks
terlalu pendek), penerimaan keluaran yang dibungkus pagar kode, pemotongan
jawaban pada 300 huruf, dan urutan jawaban lanjutan yang tetap. `go test ./...`
lolos.

### 9b. Tiga halaman: satu komponen `Lipat`

**Masalah.** Tiga halaman menumpuk seluruh isinya sekaligus: Pengaturan berupa
lima panel formulir berturut-turut, Kotak Surat satu daftar datar tanpa
pemisah, dan Pendamping membuka dengan tiga kotak mode berisi keterangan.

**Keputusan.** Dibuat satu komponen bersama, `ui/lipat.tsx` — baris berjudul
yang bisa dibuka, dengan **ringkasan satu baris yang selalu terlihat**. Baris
tertutup tetap menjawab pertanyaan pembacanya ("Raka · sisa 3 dari 3 jatah
minggu ini"), jadi melipat tidak berarti menyembunyikan.

Komponen ini **tidak** membungkus isinya dengan panel kedua: satu kelompok cukup
satu lapisan permukaan, dan pemisah antar baris dibuat induknya
(`divide-y divide-line`).

| Halaman | Sebelum | Sesudah |
|---|---|---|
| Pengaturan | 5 panel terbuka, ±660 px untuk bagian yang bisa dilipat | **1 panel, 214 px**, 3 baris tertutup |
| Kotak Surat | daftar datar | 3 kelompok: Hari ini / Minggu ini / Lebih lama, tiap kepala menyebut jumlah dan yang belum dibaca |
| Pendamping | 3 kotak mode + keterangan masing-masing | **1 baris tombol, 94 px**, keterangan hanya untuk mode aktif |

**Pilihan yang diambil.**

- **Informasi Akun tetap terbuka** — email, level, XP, dan rentetan hari adalah
  hal yang paling sering dicari saat membuka Pengaturan. Melipatnya justru
  menambah satu klik untuk jawaban yang paling umum.
- **Keamanan dilipat** karena ujungnya tombol keluar; jangan sampai terklik
  sambil menggulir.
- **"Hari ini" dihitung dari tanggal, bukan 24 jam** — surat pukul 23.00 kemarin
  tidak boleh terbaca sebagai hari ini.
- **Keterangan mode hanya sekali** — kalau ketiganya mencetak keterangan, bagian
  atas percakapan jadi lebih tinggi daripada isinya.

**Diuji.** `npx tsc --noEmit` dan `npx next build` lolos. Diperiksa di peramban
sungguhan lewat `app/pratinjau-pengaturan/page.tsx` (404 di produksi): membuka
dan menutup baris, mengganti mode Pendamping, dan mengukur ulang pada 390 px —
luber **0**, dan **0** panel bersarang di dalam baris lipatan.

### Catatan yang masih terbuka

- Migrasi `000011_bakat` **sudah diterapkan** ke basis data (versi `11`, tidak
  kotor). Diuji langsung di database: undian pertama menyimpan kandidat
  `pending`, mengundi ulang posisi yang sama mengembalikan kandidat **yang
  sama** (menyegarkan halaman tidak memberi bakat baru), keputusan hanya bisa
  diambil sekali, dan baris ujinya sudah dihapus kembali.
- Alur perkenalan lengkap belum pernah dijalankan di peramban karena butuh akun
  yang belum kenalan; yang diuji adalah logikanya (uji Go) dan buildnya.
- Halaman Pengaturan, Kotak Surat, dan Pendamping hanya bisa dibuka dengan akun
  yang sudah masuk, jadi ketiganya diperiksa lewat
  `app/pratinjau-pengaturan/page.tsx` (404 di produksi).



---

## Tahap 10 — Konsol admin

Acuan gambar dari Stitch disimpan di `design-preview/admin/`:
`konsol-admin-desktop.png` (324×512), `konsol-admin-hp.png`,
`desktop-besar.png`, `hp-besar.png`.

**Yang diikuti:** struktur versi desktop — ringkasan di atas, lalu daftar, lalu
tindakan. **Yang tidak diikuti:** versi HP dari Stitch memakai tema terang,
sedangkan Arutha memakai palet "ink" gelap; dari gambar HP hanya diambil
susunan vertikalnya, warnanya tetap token yang sudah ada.

### Aturan yang dipakai di konsol ini

- **Satu lapisan permukaan per kelompok.** Pemisahnya garis rambut
  (`divide-y divide-line`), bukan kartu di dalam kartu. Konsol ini paling rawan
  melanggar aturan itu karena isinya bertingkat: daftar akun → akun → tindakan.
  Jawabannya lipatan (`ui/lipat.tsx`): membuka sebuah baris **tidak** memunculkan
  panel kedua, isinya langsung mengalir di bawah judulnya.
- **Konsol dibagi jadi tab, bukan satu gulungan panjang.** Kalau semuanya satu
  halaman, tombol "Hapus akun" hanya berjarak satu gulir dari tombol yang
  dipakai sehari-hari. Tab memisahkan yang rutin dari yang merusak.
- **Ringkasan sengaja TIDAK seragam grid** (PRD §16.1 #54). "Total pengguna"
  dicetak lebih besar; empat kotak sama besar membuat semua angka terlihat sama
  pentingnya.
- **Violet `#8B5CF6` hanya untuk tindakan.** Keadaan (menunggu · disetujui ·
  ditolak) memakai warna dimensi dan `mist`, supaya mata langsung tahu mana yang
  bisa ditekan dan mana yang cuma keterangan.
- **Semua angka `tabular-nums`** — daftar XP dan level jadi rata kolomnya, tidak
  bergoyang saat nilainya berubah.
- **Ukuran sentuh ≥ 44 px di ponsel.** Chip XP cepat (`+10` … `+500`),
  tombol Setujui/Tolak, dan tombol kirim bukti dinaikkan ke `h-11`. Tombol
  keputusan juga dibuat selebar barisnya di ponsel (`flex-1`) karena itu
  tindakan yang paling sering salah tekan.
- **Tindakan merusak menuntut admin mengetik ulang username sasaran.** Kesalahan
  termahal di layar ini adalah mengklik baris yang salah; mengetik ulang memaksa
  mata berhenti sejenak di nama yang benar.
- **Jejak tindakan ditampilkan apa adanya.** Kalau sasaran sebuah tindakan sudah
  tidak ada, riwayat menulis "(akun dihapus)" — bukan mengosongkan barisnya.

### Misi spesial: diputus manusia

Misi spesial **dibuat admin dan diperiksa admin** — tidak ada jalur AI yang
menyetujui. Karena itu sisi pengguna (`misi-spesial-pengguna.tsx`) tidak pernah
menjanjikan "selesai otomatis"; yang dijanjikan hanya "menunggu tinjauan".
Keempat keadaannya dibedakan tegas:

| Keadaan | Yang terlihat |
| --- | --- |
| belum diajukan | formulir bukti |
| menunggu | lencana "menunggu tinjauan", tanpa formulir |
| disetujui | "hadiahnya sudah masuk ke akunmu", **tanpa** formulir |
| ditolak | catatan admin + formulir lagi (boleh kirim ulang) |

Misi yang sudah disetujui **tidak** menampilkan formulir: hadiahnya sudah
dibayar, tidak ada lagi yang perlu diajukan.

**Diuji.** `npx tsc --noEmit` dan `npx next build` lolos (29 halaman). Diperiksa
di peramban sungguhan pada 390 px dan 1280 px: luber **0 px** di kedua lebar,
tidak ada elemen yang tingginya di bawah 36 px, dan formulir hanya muncul pada
dua keadaan yang memang boleh mengirim.
