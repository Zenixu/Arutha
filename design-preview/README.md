# design-preview — berkas desain Arutha

Folder ini **bukan bagian dari aplikasi**. Isinya tangkapan layar dan catatan
untuk meninjau perubahan desain. Tidak ada satu pun berkas di sini yang diimpor
oleh `web/src`.

Tangkapan dibuat dari aplikasi yang benar-benar berjalan (`localhost:3000`),
bukan dari gambar karangan.

---

## Berkas di folder ini

### Catatan

| Berkas | Isi |
|---|---|
| `CATATAN-WARNA.md` | Catatan lengkap: palet, alasan tiap perubahan warna, Tahap 1–5. **Mulai dari sini.** |

### Beranda (landing page)

| Berkas | Isi |
|---|---|
| `beranda-v11-1440.png` | Beranda terbaru, 1440 px — tipografi Poppins, latar bercahaya |
| `beranda-v11-390.png` | Beranda terbaru di ponsel |
| `arutha-v8.png` / `.html` | Rancangan v8 (versi hidup) — dasar tata letak yang dipakai sekarang |
| `arutha-v8-bilah-atas.png` | Bilah atas v8 |
| `arutha-v8-hp.png`, `arutha-v8-hp-layar.png`, `arutha-v8-hp-menu.png` | v8 di ponsel: halaman, layar, laci menu |
| `arutha-asli-*.png` | Tampilan **sebelum** ada perubahan apa pun (titik pembanding) |
| `stitch-v9-beranda.png` | Rancangan Google Stitch "Obsidian Precision" — acuan tata letak |

### Dashboard

| Berkas | Isi |
|---|---|
| `dasbor-1440.png` | Dashboard terbaru, 1440 px (level 7) — panel pita ringkasan bersudut tumpul |
| `dasbor-lv1.png` | Dashboard pada **level 1 / 0 XP** — keadaan akun baru |
| `dasbor-390.png` | Dashboard di ponsel |
| `dasbor-v8-1440.png`, `dasbor-v8-angka.png` | Dashboard v8 (sebelum penggantian warna) |

### Halaman masuk & daftar

| Berkas | Isi |
|---|---|
| `masuk-1440.png` | Halaman masuk |
| `daftar-1440.png` | Halaman daftar |

### Codex

| Berkas | Isi |
|---|---|
| `codex-tertutup.png` | Kartu tertutup (bawaan) — judul + dua baris ringkasan |
| `codex-terbuka.png` | Kartu pertama dibuka, sisanya tertutup |
| `codex-bakat.png` | Tab Bakat (43 kartu) — paling terasa bedanya |
| `codex-istilah.png` | Tab Istilah — entri tanpa isi tambahan, kartunya tetap terbuka |
| `codex-bakat-390.png` | Tab Bakat di ponsel |

### Lain-lain

| Berkas | Isi |
|---|---|
| `warna-dimensi-sebelum-sesudah.png` | Perbandingan warna lima dimensi sebelum/sesudah |

---

## Aturan warna yang berlaku

Ringkasnya (lengkap di `CATATAN-WARNA.md`):

- **Tombol aksi = violet `#8B5CF6`, teks selalu putih.** Tidak ada tombol kuning.
- **Emas `#F2C85B` hanya di dua tempat**: lambang merek "A" dan medali peringkat 1.
- Teks di atas emas selalu gelap; teks di atas violet selalu putih.
- Lima dimensi memakai `DIMENSION_HEX` (satu busur warna), bukan warna karangan.
- Gaya: kanvas rata, pemisah garis rambut 1 px, banyak ruang kosong, tanpa
  gradien mencolok, tanpa glow, tanpa emoji, tanpa kartu-dalam-kartu.
- Tipografi **Poppins** untuk seluruh antarmuka (PRD #68) — tanpa monospace
  kecuali blok kode.
- Animasi latar (`.aurora-hidup`) sangat pelan — 44 detik, hanya `transform`
  dan `opacity`, dan dimatikan pada `prefers-reduced-motion`.

---

## Acuan yang sudah selesai dipakai

- **Proyek Stitch** `16876509531731597735` ("Arutha Beranda v9"), layar
  `da86d477ff5b43348b7b3978d65f67e1`, design system *Obsidian Precision* —
  tata letaknya sudah diterapkan ke `web/src/app/page.tsx`. Yang **tidak**
  diikuti: font Geist/JetBrains Mono (tetap Poppins), nama fitur karangan, dan
  warna dimensi karangan.
- Rancangan lama dari pass sebelumnya (v4–v7, `DESIGN-stitch.md`) sudah dihapus
  karena tidak dipakai lagi.
