# Arutha — Aplikasi Web

Aplikasi web Arutha: **Next.js 16** (App Router) + **React 19** + **Tailwind CSS 4**.
Halaman dirender di server (SSR) sehingga sudah terisi penuh saat pertama dibuka,
tanpa layar kosong atau *skeleton loading*.

## Menjalankan
```bash
cp .env.example .env.local     # API_URL menunjuk ke API Go
pnpm install
pnpm dev                       # http://localhost:3000
```

Untuk versi produksi:
```bash
pnpm build
pnpm start
```

Pemeriksaan kode:
```bash
pnpm lint                      # ESLint
```

## Konfigurasi
| Variabel | Arti |
|---|---|
| `API_URL` | Alamat API Go. **Hanya dipakai di server** (tanpa awalan `NEXT_PUBLIC_`), jadi alamat backend tidak bocor ke browser. Bawaan: `http://localhost:8080`. |

## Struktur
```
src/
├── app/
│   ├── (app)/              # Halaman yang butuh masuk (dashboard, quests, profile, settings)
│   ├── api/                # Route handler: /api/auth/* dan proksi /api/[...path]
│   ├── login/, register/   # Halaman masuk & daftar
│   ├── page.tsx            # Beranda
│   └── globals.css         # Tema "dark fantasy" (warna, panel, animasi)
├── components/             # Komponen tampilan (app-shell, kartu misi, radar dimensi, dll.)
├── hooks/                  # React Query: useMe, useQuests, useStats
├── lib/                    # Tipe, util, sesi, klien API, glosarium istilah
└── proxy.ts                # Penjaga halaman + perbaruan token diam-diam
```

## Cara kerja sesi
Token JWT **tidak pernah dikirim ke browser**. Setelah masuk, route handler di
`src/app/api/auth/*` menyimpan token sebagai cookie `httpOnly`, dan setiap panggilan
data lewat `/api/*` disisipkan access token **di sisi server** sebelum diteruskan ke
API Go. Bila access token kedaluwarsa, proksi mencoba menyegarkan sekali secara
otomatis, lalu mengulang permintaan.

## Halaman
| Path | Isi |
|---|---|
| `/` | Beranda: penjelasan lima dimensi, fitur, cara kerja |
| `/login`, `/register` | Masuk & daftar akun |
| `/dashboard` | Ringkasan: level, XP, streak, peta dimensi, misi untukmu |
| `/quests` | Semua misi dengan tab Daily/Weekly/Monthly/Spesial |
| `/profile` | Karakter: radar lima dimensi + grafik perkembangan |
| `/settings` | Ubah profil, informasi akun, kamus istilah |
