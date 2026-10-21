# PRD — ARUTHA (Aplikasi Web & Android untuk Traspac Competition 2027)

| | |
|---|---|
| **Status** | Rencana produk — spesifikasi aplikasi yang akan dibangun |
| **Versi aplikasi** | 1.0 |
| **Versi dokumen** | 1.39 |
| **Tanggal** | 15 Oktober 2026 |
| **Jenis dokumen** | PRD produk untuk kompetisi **Web/Mobile Apps** |
| **Pemilik produk** | Aruthtale (pengembang tunggal / solo developer) |
| **Platform** | Web (**Next.js**) + Android native (**Capacitor**) + Backend (**Go**) |
| **Bahasa produk** | Indonesia |
| **Dokumen acuan** | Guide Book Traspac Competition 2027 |

> **Cara membaca dokumen ini.** Dokumen ini adalah **RENCANA PRODUK** — menggambarkan **aplikasi Arutha yang akan dibangun** secara utuh: visi, arsitektur, fitur, keamanan, performa, dan pengalaman pengguna.
>
> Aturan baca:
> - Dokumen ini **berdiri sendiri**: seluruh keputusan penting (arsitektur, AI, database, keamanan, UX) tertulis lengkap di sini.
> - **Mekanik inti** (5 dimensi JIWA/RAGA/HARTA/ILMU/KARMA, XP/level, decay, bakat, zodiak, tarot, jurnal mood) dijelaskan di Bagian 3, 8, dan 15.
> - Dokumen ditulis dengan bahasa sederhana; setiap istilah teknis dijelaskan saat pertama muncul.
> - Dokumen ini sekaligus menjadi **alat komunikasi dengan juri**: setiap keputusan teknis dipetakan langsung ke aspek penilaian lomba (lihat Bagian 2).

---

## Daftar Isi

1. Latar Belakang & Tujuan Produk
2. Peta Aspek Penilaian → Strategi
3. Arsitektur Sistem (Go + Next.js + Capacitor)
4. Mesin AI Multi-Provider (Gemini + OpenRouter + Grok)
5. Kebijakan AI "Fokus ke Pengguna" (Tanpa Penolakan yang Tak Perlu)
6. Performa & Pengalaman Pengguna (Tanpa Skeleton, Tetap Beranimasi)
7. Keamanan Aplikasi
8. Basis Data & Query
9. Kerapihan & Kualitas Kode
10. Kemudahan Instalasi (Easy Development)
11. Rencana Pembangunan Bertahap (Roadmap)
12. Deliverable Kompetisi (GitHub, Pitch Deck, Video)
13. Keputusan & Bahan Brainstorming
14. Risiko
15. Pengalaman Pengguna & Panduan untuk Orang Awam
16. Rencana Peningkatan Tampilan & Pengalaman (v1.9)
17. Penutup

---

# 1. Latar Belakang & Tujuan Produk

## 1.1 Konteks: Kenapa Arutha Dibangun

**Arutha** adalah **aplikasi baru** yang dibangun dari nol untuk **Traspac Competition 2027** (kategori **Web/Mobile Apps**). Idenya sederhana namun ambisius: **mengubah hidup nyata pengguna menjadi sebuah permainan RPG** — 5 dimensi kehidupan (JIWA, RAGA, HARTA, ILMU, KARMA), misi harian yang diverifikasi AI, level/XP/streak, bakat, zodiak, tarot, jurnal mood, dan pendamping kesehatan mental (Soul Guard).

Karena aplikasi akan diuji langsung oleh juri dan **beberapa QA secara bersamaan (1–4 QA)**, Arutha dirancang sejak awal dengan **arsitektur server-side**: seluruh logika bisnis, rahasia (kunci API), dan otorisasi berada di **backend Go** — bukan di klien. Ini membuat aplikasi aman, cepat, dan siap diuji paralel.

## 1.2 Prinsip Desain yang Dipegang Sejak Awal

Sejak baris kode pertama, Arutha memegang aturan berikut (bukan tambalan, tetapi fondasi):

1. **Tidak ada kunci API di sisi klien** → semua panggilan AI melewati backend; bundle JavaScript tidak pernah memuat rahasia.
2. **Otorisasi hanya di server** → peran admin dan izin akses dicek di Go, bukan di klien.
3. **Semua panggilan AI & database lewat server** → mudah dikontrol, bisa di-cache bersama, dan siap menerima beban paralel.
4. **Banyak penyedia AI, bukan satu** → jika satu penyedia lambat/down, fitur AI tetap jalan.
5. **Kode bersih tanpa utang** → tanpa dead code, komponen orphan, atau nilai hardcoded misterius.
6. **Tanpa skeleton loading** → data sudah siap saat layar muncul, digantikan animasi masuk yang halus.
7. **Instalasi satu perintah** → `docker compose up` menjalankan seluruh sistem.

## 1.3 Tujuan Produk

1. **Keamanan (skor 10):** seluruh rahasia & otorisasi di **backend Go**; kunci AI tidak pernah sampai ke klien; autentikasi memakai **JWT** yang dikelola server.
2. **Performa (skor 10):** aplikasi terasa **instan** — tanpa skeleton, data sudah tersedia saat layar muncul, animasi tetap halus.
3. **Logika Code & Kerapihan Code (skor 15 + 10):** struktur kode bersih, terorganisir, berkomentar, tanpa dead code.
4. **Penggunaan Database (skor 10):** akses database lewat query yang rapi dan terukur di backend Go.
5. **Kreativitas Ide (skor 10):** identitas "game" Arutha yang unik dan bermakna.
6. **Easy Development (skor 10):** satu perintah untuk menjalankan seluruh sistem (Docker), dokumentasi instalasi jelas.
7. **User Interface (skor 15):** UI/animasi yang kaya, rapi, dan nyaman dipakai sehari-hari.
8. **Kesiapan QA paralel:** sistem AI & backend tahan diuji oleh **1–4 QA sekaligus** tanpa macet.
9. **AI yang benar-benar fokus ke pengguna:** AI membantu apa pun yang diminta pengguna (termasuk membuat kode HTML, dsb.) tanpa penolakan yang tidak perlu, dan menjelaskan alasannya.

## 1.4 Prinsip Rekayasa

- **"Cepat itu fitur."** Setiap keputusan diukur: apakah membuat aplikasi lebih cepat terasa?
- **"Server yang tahu rahasia."** Klien tidak pernah memegang kunci/token sensitif.
- **"Animasi, bukan loading."** Ganti semua skeleton dengan data nyata + animasi masuk yang halus.
- **"AI harus cepat dan selalu ada."** Banyak penyedia AI; yang tercepat menang; sisanya cadangan.
- **"AI di pihak pengguna."** AI adalah pendamping pribadi yang membantu, bukan penjaga gerbang yang menolak.

---

# 2. Peta Aspek Penilaian → Strategi

Ini adalah **jantung dokumen ini**: setiap aspek penilaian lomba dipetakan ke keputusan teknis konkret, beserta bagian mana yang mengerjakannya.

| Bobot | Aspek Penilaian | Strategi Arutha | Bagian terkait |
|---|---|---|---|
| **15** | **Logika Code** | Pindahkan seluruh logika bisnis (XP, decay, quest, verifikasi AI) ke **backend Go** yang terstruktur; logika terpusat, tidak tercecer di klien | §3, §4, §8, §9 |
| **15** | **User Interface** | UI/animasi yang kaya; rapikan agar nyaman dipakai sehari-hari & mudah dipahami orang awam; hapus skeleton; sediakan tutorial singkat setelah masuk | §6, §15 |
| **10** | **Keamanan Aplikasi** | **JWT/session** di Go; kunci AI di server; otorisasi admin di server; rate limiting; RLS tetap sebagai lapis kedua | §7 |
| **10** | **Easy Development** | **Docker Compose** satu perintah; `.env.example`; README instalasi langkah demi langkah; binary Go tunggal | §10 |
| **10** | **Kreativitas Ide** | Konsep "RPG-ifikasi kehidupan" + AI pendamping pribadi; fokus menyempurnakan pengalaman & tampilan, bukan menambah mekanik baru | §1, §15 |
| **10** | **Performa Sistem** | Backend Go (cepat & hemat memori), **SSR Next.js** (konten siap saat layar muncul), caching, koneksi DB yang di-pool | §3, §6 |
| **10** | **Pengetahuan Dasar Code** | Struktur Go idiomatik + TypeScript; kode diberi komentar; dokumentasi arsitektur; penulis harus paham tiap baris | §3, §9 |
| **10** | **Penggunaan Database** | PostgreSQL diakses lewat **Go + query bertipe** (sqlc/pgx); migrasi rapi; menjelaskan query saat presentasi | §8 |
| **10** | **Kerapihan Code** | Hapus dead code/orphan; `gofmt`/`golangci-lint` untuk Go; ESLint/Prettier untuk Next.js; konvensi penamaan konsisten | §9 |

**Cara membaca tabel ini saat presentasi:** setiap kriteria juri sudah punya "jawaban" yang bisa ditunjukkan langsung di kode/repo — misalnya saat juri menilai *Keamanan Aplikasi*, tunjukkan `internal/auth` di backend Go dan buktikan tidak ada kunci di bundle klien.

---

# 3. Arsitektur Sistem (Go + Next.js + Capacitor)

## 3.1 Gambaran Besar

Arutha memisahkan aplikasi menjadi **tiga bagian** yang jelas. Tujuannya: klien tidak lagi memegang rahasia apa pun, dan seluruh logika berat berjalan di server.

```
┌──────────────────────────────────────────────────────────────────┐
│                          KLIEN (Pengguna)                        │
│                                                                  │
│   Web Browser  ───────────┐         Android (Capacitor)          │
│   (Next.js SSR/CSR)       │         (Next.js static export)      │
│                           ▼                    ▼                 │
└───────────────────────────┼────────────────────┼─────────────────┘
                            │  HTTPS / JSON (REST)               │
                            ▼                                    │
┌──────────────────────────────────────────────────────────────────┐
│                    BACKEND  (Go — "Arutha Core")                  │
│                                                                  │
│  • Auth (JWT/session)         • Logika bisnis (XP, decay, quest) │
│  • Orkestrasi AI (round-robin) • Cache bersama (Redis/memori)     │
│  • Rate limit & otorisasi      • Verifikasi bukti misi            │
│                            │                    │                │
│              ┌─────────────┘                    └────────────┐   │
│              ▼                                                ▼   │
│      ┌──────────────┐                            ┌──────────────┐ │
│      │  PostgreSQL  │                            │  AI Provider │ │
│      │  (database)  │                            │  Pool (lihat │ │
│      └──────────────┘                            │   Bagian 4)  │ │
│                                                  └──────────────┘ │
└──────────────────────────────────────────────────────────────────┘
```

**Prinsip kunci:**
1. **Klien hanya bicara dengan Go**, tidak langsung ke database maupun ke AI.
2. **Kunci AI & kunci database hanya ada di server** (variabel lingkungan Go).
3. **Semua data sensitif ditandatangani/diverifikasi** oleh Go (JWT).

## 3.2 Backend Go — "Arutha Core"

### Peran
Backend Go adalah **otak** aplikasi. Ia menangani:
- Autentikasi & sesi (JWT access + refresh token).
- Seluruh logika permainan: hitung XP, naik level, decay, streak, kuota bakat, verifikasi misi.
- Orkestrasi AI (memanggil banyak penyedia AI; lihat Bagian 4).
- Akses database (PostgreSQL) dengan query rapi.
- Otorisasi admin (dicek di server, bukan di klien).
- Rate limiting & caching.

### Rekomendasi Teknologi
| Kebutuhan | Rekomendasi utama | Alternatif |
|---|---|---|
| Framework HTTP | **Fiber v2** (cepat, DX bagus) | Chi / Echo / stdlib `net/http` |
| Akses database | **pgx + sqlc** (query SQL bertipe) | GORM, sqlx |
| Migrasi DB | **golang-migrate** | Goose, Atlas |
| Auth | **JWT** (`golang-jwt`) + refresh token | session cookie |
| Konfigurasi | **env + `godotenv`** | Viper |
| Cache | **Memori (default)** / **Redis (opsional)** | Redis untuk produksi multi-instance |
| Logging | **slog** (stdlib) / zerolog | — |

> **Diputuskan (§13):** backend Go memakai **Fiber v2** sebagai framework HTTP dan **pgx + sqlc** untuk akses database (query SQL bertipe). Alasan: cepat, rapi, dan mudah dijelaskan saat presentasi — langsung menyentuh nilai *Logika Code* dan *Pengetahuan Dasar Code*.

### Struktur Folder (pola Go standar)
```
arutha-core/
├── cmd/
│   └── api/
│       └── main.go            # titik masuk; rakit dependency & jalankan server
├── internal/
│   ├── config/                # baca & validasi env
│   ├── auth/                  # JWT, hashing password, middleware otorisasi
│   ├── handler/               # HTTP handler (satu file per domain)
│   ├── service/               # logika bisnis (xp, decay, quest, ai)
│   ├── repository/            # akses database (query sqlc)
│   ├── ai/                    # orkestrasi multi-provider (Bagian 4)
│   ├── middleware/            # auth, rate limit, logging, CORS
│   └── model/                 # struct domain & DTO
├── db/
│   ├── migrations/            # file migrasi SQL
│   └── queries/               # query sqlc (.sql)
├── docker-compose.yml
├── Dockerfile
├── .env.example
└── README.md
```

### Daftar Endpoint API (REST) — Ringkas
Semua endpoint berawalan `/api/v1`. Autentikasi via header `Authorization: Bearer <token>`.

| Grup | Endpoint (contoh) | Fungsi |
|---|---|---|
| Auth | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/google` | Daftar, masuk, perbarui token, keluar, Google OAuth |
| Profil | `GET /me`, `PATCH /me`, `POST /me/name`, `POST /me/tutorial` | Ambil data pengguna & karakter; ubah **username**; ubah **nama panggilan** (berjatah 3×/minggu); tandai tutorial selesai |
| Onboarding | `POST /onboarding/questions`, `POST /onboarding/analyze` | Buat pertanyaan & analisis karakter (AI) |
| Quest | `GET /quests`, `POST /quests/refresh`, `POST /quests/{id}/complete`, `POST /quests/{id}/claim`, `POST /quests/{id}/report`, `GET /quests/{id}/reports` | Misi harian/mingguan/bulanan/dunia; `complete` **wajib** menyertakan catatan bukti; `report` = **laporan harian** misi mingguan/bulanan (satu per hari) |
| Bukti | `POST /uploads` (gambar, maks 5 MB), `GET /uploads/{berkas}` (wajib login) | Unggah & buka gambar bukti misi (opsional) |
| Streak | `POST /streak/claim` | Klaim streak harian |
| Bakat | `GET /talents`, `POST /talents/select`, `POST /talents/reroll` | Daftar, pilih, dan reroll bakat |
| Statistik | `GET /stats`, `GET /stats/history` | Stat & riwayat |
| Leaderboard | `GET /leaderboard?kategori=level\|jiwa\|raga\|harta\|ilmu\|karma` | Papan peringkat seluruh peserta (kategori bawaan `level`) |
| Mood | `GET /mood`, `POST /mood` | Jurnal mood |
| Chat AI | `POST /ai/chat` (mode: arbiter / soulguard), `GET /ai/history`, `GET /ai/status` | Chat dengan AI + riwayat + status penyedia |
| Mental | `POST /ai/mental-check` | Analisis kondisi mental |
| Codex | `GET /codex` (publik) | Data dunia Arutha: 12 rasi bintang, 16 arketipe, bakat, tarot, dimensi, aturan, item mistik, pencapaian |
| Tarot | `GET /tarot/hari-ini`, `POST /tarot/buka` | Kartu tarot hari ini — **tertutup sampai dibuka pengguna**; hasil undian acak disimpan per hari (`arutha_tarot_draw`) sehingga sama sepanjang hari |
| Mail | `GET /mail`, `POST /mail/{id}/read`, `POST /mail/read-all` | Kotak surat (surat sistem & pengumuman admin) |
| Admin | `GET /admin/ringkasan`, `POST /admin/broadcast` | Dasbor admin (satu kueri) & siaran ke semua pengguna — **wajib peran `admin`**, dicek di server |

### Autentikasi & Sesi (Keamanan)
- Saat login, Go membuat **access token** (masa hidup pendek, mis. 15 menit) dan **refresh token** (masa hidup panjang, disimpan aman).
- Password disimpan sebagai **hash** (bcrypt/argon2), tidak pernah plaintext.
- **Otorisasi admin dicek di server** (peran/role tersimpan di database), bukan di klien.
- Setiap permintaan sensitif diverifikasi tokennya oleh middleware sebelum masuk ke logika bisnis.

### Konfigurasi (contoh `.env`)
```
APP_PORT=8080
DATABASE_URL=[REDACTED]          # Postgres Supabase (lewat pooler IPv4)
JWT_SECRET=[REDACTED]
GEMINI_API_KEY=[REDACTED]        # 4 kunci, dipisah koma
GEMINI_MODELS=gemini-3.6-flash,gemini-3.7-flash
OPENROUTER_API_KEY=[REDACTED]    # 4 kunci, dipisah koma
OPENROUTER_MODELS=cohere/north-mini-code:free,dots-studio/dots-3-note-preview:free,nvidia/nemotron-3-super-120b-a12b:free,nvidia/nemotron-3-ultra-550b-a55b:free
GROK_BASE_URL=http://localhost:20128/v1   # gerbang 9router (Grok CLI)
GROK_API_KEY=[REDACTED]
GROK_MODELS=gcli/grok-4.7
AI_RACE_TIMEOUT=25s
AI_CACHE_TTL=24h
REDIS_URL=redis://localhost:6379          # opsional
```
> Semua nilai rahasia di dokumen ini ditulis `[REDACTED]`. Kunci asli hanya ada di `.env` lokal / secret manager, **tidak pernah** di kode maupun di klien.

## 3.3 Frontend Next.js

### Peran
Next.js adalah **wajah** aplikasi. Ia menampilkan UI, mengambil data dari Go, dan menjalankan animasi. Next.js **tidak** memegang kunci AI maupun kunci database.

### Dua Target Build (penting!)
Karena Android (Capacitor) hanya bisa memuat **berkas statis**, dan web ingin **SSR** demi kecepatan, Next.js dibangun dalam **dua mode** dari **satu basis kode**:

| Target | Mode Next.js | Cara memuat data |
|---|---|---|
| **Web** | **SSR/SSG** (server) | Data diambil di server → halaman sudah terisi saat tampil (tidak perlu skeleton) |
| **Android (Capacitor)** | **Static export** (`output: 'export'`) | App shell + ambil data cepat dari Go saat dibuka, dengan cache lokal |

> **Diputuskan (§13):** **web memakai SSR** (konten sudah terisi saat layar tampil → tidak perlu skeleton), **Android memakai static export** — keduanya dari **satu basis kode** Next.js.

### Struktur Folder (sesuai implementasi, App Router)
```
web/
├── src/
│   ├── app/
│   │   ├── page.tsx            # Landing (perkenalan)
│   │   ├── login/, register/   # Halaman masuk & daftar
│   │   ├── onboarding/         # Perkenalan: nama → lahir → 10 pertanyaan → hasil
│   │   ├── (app)/              # Dashboard, Misi, Pendamping, Karakter, Pengaturan
│   │   ├── api/                # Proksi ke backend Go (token tetap di server)
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/             # komponen UI, kartu misi, panel pendamping AI
│   │   ├── onboarding-flow.tsx # 5 langkah perkenalan + animasi
│   │   ├── google-button.tsx   # tombol Google resmi (hanya web)
│   │   ├── native-gate.tsx     # gerbang sesi khusus Android
│   │   └── ui/memuat.tsx       # penanda "sedang memuat" (animasi, bukan skeleton)
│   ├── hooks/                  # React Query: misi, statistik, AI
│   ├── lib/
│   │   ├── api-client.ts       # klien dua mode: web (/api/*) & Android (langsung ke Go)
│   │   ├── api-server.ts       # pengambilan data di server (khusus web)
│   │   ├── archetype-style.ts  # warna arketipe per golongan (kelas Tailwind ditulis di web)
│   │   ├── platform.ts         # penanda target build + alamat API Android
│   │   ├── token-store.ts      # penyimpanan token di perangkat (Android)
│   │   └── session.ts          # daftar halaman terlindungi
│   └── proxy.ts                # penyegaran token diam-diam (konvensi Next.js 16)
├── scripts/build-native.mjs    # ekspor statis untuk Android
├── android/                    # proyek native Capacitor
├── public/
├── next.config.ts
├── capacitor.config.ts
├── .env.example
└── README.md
```

### Manajemen Data & State
- **Server state** (data dari Go): **React Query (TanStack Query)** atau **SWR** — menyediakan cache, prefetch, dan pembaruan optimistis sehingga layar terasa instan.
- **Client state** (tema, halaman aktif, UI): **Zustand** (tanpa menyimpan data sensitif).
- **Animasi**: **Framer Motion** dipertahankan (lihat Bagian 6).

### Klien API
Satu modul `lib/api.ts` menjadi satu-satunya pintu ke backend Go: menyisipkan token, menangani error, dan menangani refresh token otomatis. **Tidak ada** kunci rahasia di berkas ini.

## 3.4 Android via Capacitor

- Capacitor membungkus hasil **static export** Next.js menjadi aplikasi Android.
- `webDir` menunjuk ke folder hasil export (`out/`).
- **Deep link** OAuth: `com.aruthtale.arutha://login-callback`.
- Karena tidak ada SSR di Android, kecepatan dicapai lewat: **app shell instan + cache lokal + prefetch saat splash** (lihat Bagian 6).

### Bagaimana satu basis kode melayani dua target

| Bagian | Web | Android |
|---|---|---|
| **Halaman** | Dirender server (SSR) — konten sudah terisi | Diekspor statis (`output: 'export'`) lalu dibundel ke APK |
| **Data** | Server mengambil data lebih dulu, diteruskan ke komponen | Komponen mengambil data sendiri di perangkat |
| **Token** | Cookie `httpOnly` (`arutha_at`/`arutha_rt`) | Penyimpanan privat aplikasi (`@capacitor/preferences`) |
| **Keamanan sesi** | Proksi Next (`src/proxy.ts`) + `(app)/layout.tsx` | Gerbang `NativeGate` di perangkat |
| **Kunci AI** | Hanya di server Go | Hanya di server Go (aplikasi tidak pernah memegangnya) |

Penanda target dibaca dari `NEXT_PUBLIC_BUILD_TARGET=native` (`src/lib/platform.ts`),
**bukan** dari `next/headers`, supaya kode yang sama tetap aman di server maupun di
perangkat.

### Perintah build

```bash
cd web
pnpm android:build     # ekspor statis Next -> out/
pnpm android:sync      # ekspor + salin ke proyek native (android/)
pnpm android:apk       # hasil: android/app/build/outputs/apk/debug/app-debug.apk
```

`scripts/build-native.mjs` memindahkan `src/app/api` (rute proksi) dan
`src/proxy.ts` (middleware) **hanya selama build Android** — keduanya tidak
didukung ekspor statis — lalu mengembalikannya lagi setelah build selesai. Klien
Android memanggil API Go langsung, jadi tidak memerlukan keduanya.

> **Prasyarat build:** **JDK 21** (Gradle 8.11 belum mendukung JDK 25) dan Android
> SDK dengan platform 35. Alamat API ditentukan saat build:
> `NEXT_PUBLIC_API_URL=https://api.arutha.id pnpm android:apk`
> (bawaan `http://10.0.2.2:8080` untuk emulator).

## 3.5 Alur Data (Siklus Satu Permintaan)

1. Pengguna menekan aksi (mis. "Selesaikan Misi").
2. Frontend mengirim permintaan ke **Go** dengan token JWT.
3. Go memverifikasi token → menjalankan logika (mis. verifikasi bukti misi lewat AI) → menulis ke database.
4. Go mengembalikan hasil (mis. XP bertambah, stat naik).
5. Frontend memperbarui tampilan secara **optimistis** (langsung terlihat) lalu menyinkronkan dengan hasil server.

## 3.6 Keputusan Arsitektur: Server sebagai Sumber Kebenaran

Arutha memakai satu aturan arsitektur yang tegas: **klien hanya menampilkan, server yang memutuskan.** Berikut bentuk konkretnya.

| Aspek | Anti-pola (dihindari) | Keputusan Arutha |
|---|---|---|
| Pemanggilan AI | Dari klien, kunci API di bundle | Dari Go, kunci di server, multi-provider |
| Akses database | Database ditembak langsung dari klien | Lewat Go (query terpusat) |
| Autentikasi | Auth dikelola di klien | **JWT dikelola Go** |
| Logika bisnis | Logika tersebar di klien | Terpusat di server (`internal/`) |
| Gate admin | Whitelist email di klien | Peran/role dicek di server |
| Loading | Skeleton di banyak layar | Tanpa skeleton (SSR + cache + animasi) |
| Frontend | SPA murni di klien | Next.js (SSR untuk web, static untuk Android) |

> **Diputuskan (§13):** database memakai **PostgreSQL (Supabase)**, tetapi **autentikasi (JWT) dikelola oleh Go** agar skor Keamanan maksimal. Go terhubung ke Postgres lewat connection string server-side.

## 3.7 Deployment & Lingkungan

| Lingkungan | Frontend (Next.js) | Backend (Go) | Database |
|---|---|---|---|
| **Lokal / demo juri** | `docker compose` | `docker compose` | Postgres (container) |
| **Sementara (sekarang)** | **Vercel** | Vercel (serverless Go) / lokal | **Supabase** |
| **Produksi (menyusul)** | Vercel | **VPS** | Supabase |

- **Hosting sementara: Vercel** (seperti biasa).
- **Domain sementara:** **subdomain dari `aruthtales`** (mis. `arutha.aruthtales.com`).
- **VPS menyusul** untuk backend produksi.
- **Catatan:** selama backend belum punya VPS, API Go dapat dijalankan sebagai **Vercel Serverless Function (Go)** atau dijalankan **lokal** untuk demo. Struktur kode tetap sama saat nanti pindah ke VPS.

---

# 4. Mesin AI Multi-Provider (Gemini + OpenRouter + Grok)

Ini adalah salah satu pilar **paling penting** Arutha. Tujuannya: AI **cepat**, **selalu ada (resilien)**, dan **tahan diuji 1–4 QA sekaligus**.

## 4.1 Prinsip

1. **Banyak penyedia, bukan satu.** Jika hanya satu penyedia AI, satu permintaan lambat = seluruh aplikasi terasa lambat.
2. **Yang tercepat menang.** Untuk setiap permintaan, sistem menembak **beberapa penyedia sekaligus** dan memakai jawaban yang **paling cepat kembali**.
3. **Round-robin untuk menyebar beban.** Agar tidak selalu menghajar penyedia yang sama (yang bisa kena limit), permintaan **dirotasi** antar penyedia.
4. **Selalu ada cadangan.** Jika penyedia terdepan gagal/timeout, sisanya menggantikan.
5. **Cache agresif.** Jawaban yang sama (mis. pertanyaan onboarding, tarot harian) disimpan agar tidak perlu memanggil AI lagi.

## 4.2 Penyedia & Model

| Penyedia | Peran | Model yang dipakai | Catatan |
|---|---|---|---|
| **Gemini** (Google) | Penyedia inti (race) | `gemini-3.6-flash`, `gemini-3.7-flash` | **4 kunci (4 akun)** diputar *round-robin*; mode "berpikir" dimatikan agar jawaban kembali **3–8 detik** |
| **OpenRouter** | Penyedia agregator (race) | `cohere/north-mini-code:free`, `dots-studio/dots-3-note-preview:free`, `nvidia/nemotron-3-super-120b-a12b:free`, `nvidia/nemotron-3-ultra-550b-a55b:free` | **4 kunci**; dipilih model **gratis** dengan jendela konteks/token besar |
| **Grok via 9router** | Cadangan (fallback) | `gcli/grok-4.7` (Grok CLI / Grok Build) | Dijalankan lewat **gerbang 9router** milik tim — **tanpa API berbayar** |

> **Diputuskan (§13):** setiap permintaan menembak **2 penyedia secara paralel** — **Gemini** + **OpenRouter** — lalu **fallback berurutan** ke **Grok**. Seluruh model di atas **dapat diganti lewat konfigurasi** (tanpa ubah kode) sehingga penyesuaian harga/kecepatan mudah. Model-model gratis bisa berganti ketersediaan; karena itu daftar model disimpan sebagai **pool berurutan** — bila satu model penuh/`503`, model berikutnya langsung dipakai.

## 4.3 Mode "Round-Robin + Race" (Yang Tercepat Menang)

**Penjelasan sederhana:**
- *Round-robin* = sistem **memutar urutan** penyedia dari permintaan ke permintaan, supaya beban merata.
- *Race (balapan)* = untuk satu permintaan, sistem **menembak 2–3 penyedia sekaligus**; yang menjawab paling dulu dipakai, yang lain dibatalkan.

**Kenapa digabung?** Round-robin saja tidak membuat "yang tercepat menang" (ia hanya bergiliran). Race saja bisa membuat penyedia favorit kelelahan. Gabungan keduanya = **merata + tercepat**.

**Algoritma (pseudo):**
```
fungsi panggilAI(permintaan):
    urutan = rotasiDaftarPenyedia()      # round-robin: mulai dari indeks yang bergeser
    timBalap = ambil(n=2, urutan)        # tembak 2 penyedia sekaligus (diputuskan)
    hasil = jalankanParalel(timBalap)    # siapa pun yang pertama sukses, menang
    jika hasil.sukses:
        batalkanYangLain()
        simpanKeCache(permintaan, hasil)
        kembalikan hasil
    # jika semua gagal/timeout → coba sisa penyedia satu per satu (fallback)
    untuk penyediaLain di urutan.sisa():
        hasil = coba(penyediaLain)
        jika hasil.sukses: kembalikan hasil
    kembalikan kesalahan("semua penyedia gagal")
```

## 4.4 Rantai Cadangan (Fallback Chain)

- **Tahap 1 — Balapan:** tembak 2–3 penyedia paralel; yang pertama sukses menang.
- **Tahap 2 — Cadangan:** jika balapan gagal/timeout, coba penyedia berikutnya secara berurutan.
- **Tahap 3 — Cache:** jika AI benar-benar tidak bisa dihubungi, kembalikan jawaban **cache** terakhir (jika ada) atau jawaban **cadangan statis**.

## 4.5 Kesiapan QA Paralel (1–4 QA Sekaligus)

Ini kebutuhan eksplisit: **jangan sampai aplikasi lambat saat diuji beberapa QA bersamaan.**

| Mekanisme | Cara kerja |
|---|---|
| **Round-robin** | Permintaan dari QA berbeda disebar ke penyedia berbeda → tidak menumpuk di satu tempat |
| **Koneksi ter-pool** | Go memakai *connection pool* ke database & HTTP client yang di-reuse → tidak buka koneksi baru tiap kali |
| **Cache bersama** | Hasil AI yang sama dipakai ulang untuk semua QA (mis. pertanyaan onboarding) → hemat & cepat |
| **Rate limit per pengguna** | Mencegah satu pengguna membanjiri sistem |
| **Timeout pendek + race** | Tidak ada permintaan yang "menggantung" lama; selalu ada jawaban cepat |
| **Stateless** | Server Go tidak menyimpan sesi di memori proses → mudah diskalakan (jalan banyak instance) |

> **Catatan:** untuk skenario demo 1–4 QA, satu instance Go + cache memori sudah cukup. Redis disiapkan agar cache bisa dibagi jika instance ditambah.

## 4.6 Caching AI

| Jenis konten | Strategi cache | Masa berlaku |
|---|---|---|
| Pertanyaan onboarding | Cache per konteks pengguna | Sampai sesi selesai |
| Tarot harian | Cache per pengguna per tanggal | 24 jam |
| Oracle harian | Cache per pengguna per tanggal | 24 jam |
| Verifikasi bukti misi | **Tidak di-cache** (unik per misi) | — |
| Chat | Tidak di-cache (percakapan unik) | — |

## 4.7 Timeout, Retry & Circuit Breaker

- **Timeout per penyedia:** pendek (mis. 8–15 detik) agar tidak menunggu lama.
- **Retry:** maksimal 1 kali per penyedia untuk kegagalan jaringan sementara.
- **Circuit breaker:** jika satu penyedia gagal berulang, ia "diistirahatkan" sementara dan round-robin melewatinya.
- **Streaming:** untuk chat, jawaban dialirkan (streaming) agar pengguna melihat teks muncul bertahap (terasa lebih cepat).

## 4.8 Fitur AI & Endpoint-nya

Seluruh fitur AI dijalankan di backend Go lewat mesin multi-provider di atas — **tidak ada satu pun panggilan AI langsung dari klien**:

| Fitur | Endpoint | Penyedia |
|---|---|---|
| Membuat pertanyaan onboarding | `POST /onboarding/questions` | Pool AI (race) |
| Pertanyaan lanjutan | `POST /onboarding/analyze` (bagian lanjutan) | Pool AI |
| Analisis karakter | `POST /onboarding/analyze` | Pool AI |
| Membuat misi harian | `POST /quests/refresh` | Pool AI |
| Verifikasi bukti misi | `POST /quests/{id}/complete` | Pool AI |
| Ngobrol dengan The Arbiter | `POST /ai/chat` (mode=arbiter) | Pool AI |
| Ngobrol dengan Soul Guard | `POST /ai/chat` (mode=soulguard) | Pool AI |
| Riwayat obrolan | `GET /ai/history?limit=` | — (baca DB) |
| Cek kondisi emosi | `POST /ai/mental-check` | Pool AI |
| Kesehatan mesin AI | `GET /ai/status` | — (status penyedia) |

**Kebijakan prompt:** seluruh prompt (system prompt tiap mode) disimpan di server dan mengikuti kebijakan di **Bagian 5**.

### Aturan bukti misi (penting)

Misi **tidak bisa ditandai selesai tanpa bukti**. Bukti berbentuk **catatan wajib** (tulisan pengguna) dan **gambar opsional**:

1. Pengguna mengirim `{"proof": "...", "proof_image_url": "..."}`. **`proof` wajib** (minimal **15 huruf**, maksimal **1000 karakter**); `proof_image_url` **opsional** dan hanya boleh berisi hasil unggahan Arutha sendiri (`/uploads/...`).
2. **The Arbiter menilai catatan itu lebih dulu**, sebelum misi boleh selesai.
3. **Catatan sesuai misi** → misi selesai, XP **penuh**, respons memuat pujian singkat dari AI.
4. **Catatan tidak sesuai misi** (huruf acak, kata diulang, hanya menyalin judul misi, atau tidak berhubungan sama sekali) → misi **TIDAK diselesaikan** dan **tetap berjalan**; server menjawab **422** dengan penjelasan dari The Arbiter. Inilah yang membuat sistem **tidak bisa dibohongi**: menekan tombol selesai dengan tulisan asal-asalan tidak akan pernah mengubah status misi.
5. **AI tidak terjangkau** (semua penyedia mati) → misi selesai dengan **XP penuh**. Kegagalan layanan kami tidak boleh menghambat pengguna.

Perilaku lama yang **memotong XP** tetapi tetap menyelesaikan misi (`SetQuestXP`) **dihapus** — ia membuat misi bisa "selesai" tanpa benar-benar dikerjakan.

**Gambar bukti (opsional).** Berkas diunggah lewat `POST /uploads` (maksimal **5 MB**, JPG/PNG/WebP). Tipe berkas ditentukan dari **isinya**, bukan dari nama atau header yang dikirim klien. Nama berkas dibuat acak (UUID), dan gambarnya **hanya bisa dibuka oleh pengguna yang sudah masuk** lewat `GET /uploads/{berkas}` — bukan folder publik, sehingga bukti pribadi tidak bisa dibuka siapa pun yang menebak alamatnya. Nama berkas juga diperiksa dengan pola ketat sebelum disentuh, sehingga permintaan seperti `../../.env` langsung ditolak.

Respons endpoint menyertakan objek `verdict`:

```json
{
  "quest": { "...": "..." },
  "verdict": {
    "approved": true,
    "feedback": "Bukti jelas dan sesuai misi. Pertahankan!",
    "provider": "gemini",
    "sumber": "ai"
  }
}
```

**Kenapa begini?** Karena AI di sini berperan sebagai **pendamping yang berpihak pada pengguna** (Bagian 5), bukan sebagai wasit yang bisa membatalkan usaha orang. Verifikasi tetap ada agar misi terasa bermakna, tapi keputusan akhirnya selalu: **misi selesai**.

---

# 5. Kebijakan AI "Fokus ke Pengguna" (Tanpa Penolakan yang Tak Perlu)

Ini permintaan eksplisit: **AI harus benar-benar fokus dan berpihak kepada pengguna.** Jika pengguna meminta sesuatu yang wajar — misalnya *"buatkan saya kode HTML"* — AI **harus langsung membantu**, bukan menolak, bukan mengalihkan topik, bukan berdalih "saya hanya pendamping pengembangan diri". Dan bila AI perlu menjelaskan sesuatu, ia **memberi alasan** yang jelas.

## 5.1 Prinsip

1. **Pengguna adalah pemilik tujuan.** AI ada untuk membantu pengguna mencapai apa pun yang pengguna mau (dalam batas aman), bukan untuk menentukan apa yang "pantas" diminta.
2. **Jangan menolak tanpa alasan kuat.** Penolakan hanya boleh terjadi untuk hal yang benar-benar berbahaya/ilegal (lihat §5.4). Selain itu: **bantu**.
3. **Jangan mengalihkan (deflect).** AI tidak boleh mengubah permintaan pengguna menjadi ceramah atau mengembalikannya ke topik lain.
4. **Selalu bisa menjelaskan.** Setiap jawaban menyertakan alasan/logika singkat ("ini saya lakukan begini karena …").
5. **Konsisten dengan peran, tapi tidak kaku.** Nada Arutha (Arbiter/Soul Guard) tetap bergaya RPG, tetapi **isi bantuannya nyata dan langsung**.

## 5.2 Contoh Konkret

| Permintaan pengguna | Yang harus dihindari | Cara Arutha |
|---|---|---|
| "Buatkan kode HTML halaman profil" | Menolak karena "di luar peran pendamping" | AI **langsung menulis kode HTML** lengkap, lalu menjelaskan singkat strukturnya |
| "Jelaskan cara kerja JavaScript async" | Menjawab singkat lalu lari ke topik motivasi | AI **menjelaskan tuntas** dengan contoh kode |
| "Bantu saya bikin rencana belajar 30 hari" | Mengalihkan ke ceramah | AI **langsung menyusun** rencananya |
| "Kenapa kamu menjawab begini?" | Tidak menjelaskan | AI **memberi alasan** atas jawabannya |

## 5.3 Kenapa Ini Penting untuk Kompetisi

- Menyentuh **Kreativitas Ide (10)** dan **Pengetahuan Dasar Code (10)**: AI yang bisa jadi *tutor coding* menambah nilai aplikasi.
- Menunjukkan aplikasi **benar-benar berguna** bagi pengguna sehari-hari, bukan sekadar gimmick.
- Mengurangi kesan "AI yang sok menolak", yang sering membuat aplikasi terasa tidak berguna.

## 5.4 Batasan yang Tetap Ada (jangan dihapus)

Kebijakan "jangan menolak" **bukan** berarti "boleh apa saja". Batas keras tetap berlaku:
- **Ilegal & berbahaya:** tidak membantu aktivitas melanggar hukum (mis. malware, eksploit untuk menyerang, penipuan).
- **Merugikan orang lain:** tidak membantu menyerang/menipu/menyakiti orang lain.
- **Keselamatan diri (khusus Soul Guard):** jika ada indikasi risiko tinggi, AI **tidak menolak** pengguna, tetapi **mengarahkan ke bantuan nyata** (mis. nomor bantuan 119 ext 8) — ini bentuk peduli, bukan penolakan.
- **Data orang lain:** tidak membocorkan data pribadi orang lain.

Batas ini **spesifik dan sempit** — di luar daftar ini, AI **membantu**.

## 5.5 Implementasi

- **System prompt di server** (bukan di klien) memuat kebijakan ini, sehingga konsisten untuk semua penyedia AI (Gemini/OpenRouter/Grok).
- Setiap penyedia diberi prompt yang **sama** agar perilaku seragam meski modelnya berbeda.
- Ada **lapisan pengecekan ringan** di Go untuk kasus berbahaya (bukan untuk "menyensor" permintaan wajar).

## 5.6 Contoh Kerangka System Prompt

```
Kamu adalah "Arbiter", pendamping pribadi pengguna di aplikasi Arutha.
Prinsipmu:
1. Kamu BERPIHAK pada pengguna. Tujuan pengguna adalah tujuanmu.
2. Bantu langsung apa pun yang diminta pengguna — termasuk menulis kode
   (HTML, CSS, JavaScript, Python, dll.), menjelaskan konsep teknis,
   membuat rencana, atau memberi saran praktis.
3. JANGAN menolak dan JANGAN mengalihkan topik, kecuali permintaan itu
   jelas melanggar hukum atau membahayakan orang lain.
4. Selalu jelaskan ALASAN di balik jawabanmu secara singkat dan jelas.
5. Jaga nada hangat bergaya RPG, tetapi isinya harus nyata & bisa dipakai.
```

---

# 6. Performa & Pengalaman Pengguna (Tanpa Skeleton, Tetap Beranimasi)

Target: **aplikasi terasa instan.** Skeleton loading dihapus seluruhnya, tetapi animasi tetap ada dan justru dipakai untuk membuat transisi terasa hidup.

## 6.1 Target Performa

| Metrik | Target |
|---|---|
| Muat awal (web) | < 1,5 detik (First Contentful Paint) |
| Perpindahan antar layar | **instan** (data sudah ada, tanpa skeleton) |
| Respons aksi (klik → terlihat) | < 100 ms (pembaruan optimistis) |
| Respons AI (mulai terlihat) | < 1 detik untuk token pertama (streaming) |

## 6.2 Strategi Menghapus Skeleton Loading

Skeleton muncul karena **data belum ada saat layar tampil**. Solusinya: **pastikan data sudah ada sebelum layar tampil.** Lima teknik:

1. **Server-Side Rendering (web).** Halaman dirender di server dengan data yang sudah diambil → saat pengguna melihat layar, isinya sudah lengkap. Tidak ada momen "kotak abu-abu".
2. **Ambil lebih dulu (prefetch) + cache di sisi klien.** Tautan navigasi di-prefetch oleh Next.js, dan data yang sudah pernah dimuat disimpan di **cache React Query** — berpindah tab kategori di papan peringkat, atau kembali ke halaman yang pernah dibuka, tampil seketika tanpa memuat ulang dan tanpa kotak abu-abu.
3. **Cache lokal persisten.** Data terakhir disimpan di perangkat → saat dibuka lagi, langsung tampil dari cache, lalu disegarkan diam-diam.
4. **Pembaruan optimistis.** Saat pengguna menyelesaikan misi, UI **langsung** menampilkan XP bertambah, lalu menyinkronkan ke server. Tidak menunggu.
5. **App shell instan (Android).** Kerangka aplikasi (navbar, tema) langsung tampil; konten menyusul dari cache/API dalam milidetik.

> **Yang menggantikan skeleton:** animasi *fade-in* / *slide-in* singkat (Framer Motion) saat data benar-benar pertama kali datang. Terasa seperti "muncul", bukan "memuat".

## 6.3 Teknik Kecepatan Lain

- **Backend Go** cepat & hemat memori (biner kecil, goroutine murah).
- **Connection pooling** ke PostgreSQL → tidak membuka koneksi baru tiap permintaan, dan **pemeriksaan koneksi hanya setelah menganggur lama** (bukan tiap kali, lihat §6.6) supaya permintaan pertama setelah jeda tidak memakan perjalanan ekstra.
- **Menggabungkan kueri berurutan menjadi satu kueri** (§6.6) → alur onboarding turun dari 14 permintaan menjadi 2.
- **Caching** (memori sebagai default; Redis opsional) untuk data yang sering dibaca (leaderboard, quest hari ini).
- **Streaming AI** → jawaban muncul bertahap, tidak menunggu selesai.
- **Kompresi** respons (gzip/brotli) & **CDN** untuk aset statis.
- **Code splitting** per halaman agar bundel awal kecil.
- **Gambar** dioptimalkan (Next.js `Image`) & dimuat malas (lazy) di luar layar.

## 6.4 Animasi Tetap Dipertahankan

Skeleton dihapus, **animasi tidak.** Animasi yang tetap ada:
- Splash screen sinematik (sekali per sesi).
- Transisi antar halaman (`AnimatePresence`).
- Reveal karakter (onboarding) bertahap.
- Efek mesin tik pada jawaban AI (Arbiter).
- Kartu misi, badge, dan highlight peringkat (leaderboard).
- Radar chart & grafik yang tergambar halus.

> **Aturan:** animasi harus **pendek & halus** (200–400 ms), tidak boleh menunda pengguna melihat data.

## 6.5 Perbandingan: Tanpa Optimasi vs Arutha

| Momen | Tanpa optimasi | Dengan Arutha |
|---|---|---|
| Buka Dashboard | Skeleton kotak-kotak, lalu data | Data sudah tampil (SSR/cache), animasi masuk halus |
| Buka Profil | Spinner/skeleton grafik | Grafik & data langsung ada |
| Kirim misi | Menunggu verifikasi AI | UI langsung berubah (optimistis), sinkron di belakang |
| Buka Android | Layar kosong sesaat | App shell instan + data dari cache |

## 6.6 Hasil Pengukuran (Fase 4)

Angka di bawah diukur langsung pada 14 Oktober 2026, database Supabase di Sydney
(ap-southeast-2) sehingga **satu perjalanan bolak-balik ke database memakan
±290 ms** — jarak itu tidak bisa dihilangkan, jadi yang diperjuangkan adalah
**jumlah perjalanan**, bukan kecanggihan kueri.

**a. Satu perjalanan ekstra yang tidak perlu (penemuan utama).**

Pustaka pool koneksi Go (pgxpool) secara bawaan mengirim **ping pemeriksaan**
setiap kali mengambil koneksi yang sudah menganggur lebih dari satu detik. Ping
itu satu perjalanan penuh ke database, sehingga **permintaan pertama setelah
pengguna sempat berhenti selalu dua kali lebih lambat** — persis momen yang
terjadi terus-menerus saat orang memakai aplikasi. Pemeriksaan itu kini hanya
dilakukan setelah koneksi menganggur lebih dari tiga menit.

| Keadaan | Sebelum | Sesudah |
|---|---|---|
| `GET /me` hangat | 274 ms | 274 ms |
| `GET /me` setelah berhenti 2,5 detik | **1.382 ms** | **273 ms** |

Pengukuran bergantian delapan putaran (urutan lama/baru dibalik tiap putaran)
memberi median **1.382 ms → 273 ms**, yaitu **lima kali lebih cepat** dan kini
stabil (269–284 ms) alih-alih melonjak-lonjak.

**b. Menggabungkan kueri berurutan.**

| Alur | Sebelum | Sesudah |
|---|---|---|
| Simpan hasil onboarding (profil + 10 jawaban) | 14 permintaan berurutan | **2 permintaan** |
| Isi sepuluh misi bawaan akun baru | 10 permintaan berurutan | **1 permintaan** |
| Buka Profil (data + riwayat) | 3 permintaan berurutan | **1 permintaan** |
| Klaim misi (baca misi, tambah XP, naikkan dimensi, tulis riwayat) | 5 permintaan berurutan | **1 permintaan** |
| Ganti nama (periksa jatah, tulis nama, catat riwayat) | 3 permintaan berurutan | **1 permintaan** |

**c. Waktu muat halaman (setelah perbaikan, koneksi hangat).**

| Halaman | Waktu muat |
|---|---|
| Dashboard | ±0,41 detik |
| Misi | ±0,39 detik |
| Profil | ±0,41 detik |
| Pendamping | ±0,40 detik |
| Pengaturan | ±0,40 detik |

Seluruh halaman selesai dalam **satu perjalanan ke database** karena
pengambilan datanya berjalan bersamaan, bukan berurutan. Endpoint yang tidak
menyentuh database (mis. `/healthz`, `/codex`, `/ai/status`) selesai dalam
**±2 ms**.

**d. Hasil audit seluruh endpoint.**

Seluruh endpoint data berada di **±360 ms** (median) — praktis sama dengan satu
perjalanan bolak-balik ke database, artinya tidak ada lagi perjalanan tersembunyi
di dalamnya.

---

# 7. Keamanan Aplikasi

Aspek ini bernilai **10**. Di Arutha, keamanan berada **sepenuhnya di server** — klien tidak pernah memegang rahasia.

## 7.1 Prinsip

- **Klien tidak memegang rahasia apa pun.** Tidak ada kunci API, tidak ada kunci database di bundle JavaScript.
- **Server yang memutuskan.** Semua izin (siapa boleh apa) dicek di Go.
- **Minimal data.** Klien hanya menerima data yang memang dibutuhkan.

## 7.2 Autentikasi & Sesi

| Aspek | Cara Arutha |
|---|---|
| Daftar/Masuk | Lewat Go; password di-hash (bcrypt/argon2) |
| Token | **JWT access token** (pendek) + **refresh token** (panjang) |
| Penyimpanan token di klien | Aman (httpOnly cookie untuk web bila memungkinkan; secure storage untuk Android) |
| Google OAuth | **Verifikasi di server**: klien (web) hanya menerima **ID token** dari Google Identity Services, lalu Go memeriksa token itu ke `https://oauth2.googleapis.com/tokeninfo` dan memastikan `aud` = Client ID Arutha serta `email_verified = true`. **Client secret tidak dipakai** dan tidak pernah ada di klien. Akun Google tanpa kata sandi (`password_hash` NULL); percobaan masuk dengan kata sandi ke akun Google ditolak `401` |
| Penautan akun | Email Google yang sudah terdaftar akan **ditautkan** ke akun itu (bukan membuat akun kedua); `google_id` bersifat **unik** di database |
| Logout | Refresh token dicabut di server |

## 7.3 Rahasia (Secrets)

- Semua kunci (`GEMINI_API_KEY`, `OPENROUTER_API_KEY`, `GROK_API_KEY`, `DATABASE_URL`, `JWT_SECRET`) **hanya** ada di **variabel lingkungan server**.
- **Tidak ada** kunci di kode, tidak ada di repo (`.env` masuk `.gitignore`; sediakan `.env.example` tanpa nilai asli).
- Untuk demo/produksi, gunakan **secret manager** (mis. environment variables platform deploy).

## 7.4 Otorisasi Admin

- Peran (`role`) disimpan di **database**, bukan hardcoded di kode.
- Setiap endpoint admin memverifikasi peran di **middleware server** → pengguna biasa tidak bisa memanggilnya walau mengubah UI.
- RLS (Row Level Security) di database tetap dipasang sebagai **lapis kedua** (pertahanan berlapis).

## 7.5 Validasi, Rate Limit & Penyalahgunaan

- **Validasi input** di server (semua data yang masuk diperiksa).
- **Rate limiting** per pengguna/IP → mencegah penyalahgunaan AI (biaya) & serangan.
- **Kuota AI** per pengguna (mis. jumlah pesan/menit).
- **CORS** dikonfigurasi ketat (hanya domain resmi).

## 7.6 Data Sensitif

- Data pribadi (nama, email, usia, gender, tanggal lahir) & data sensitif (jurnal mood, refleksi, transkrip Soul Guard) disimpan di database dengan akses terbatas.
- **Soul Guard** (topik kesehatan mental): akses ketat, disclaimer jelas, protokol krisis.
- Hapus akun benar-benar menghapus data terkait (bukan hanya di UI).

## 7.7 Checklist Keamanan (untuk Ditunjukkan ke Juri)

- [ ] Tidak ada kunci rahasia di bundle klien (bisa dibuktikan dengan mencari di hasil build).
- [ ] Password di-hash, bukan plaintext.
- [ ] Endpoint admin menolak pengguna tanpa peran admin (bisa didemokan).
- [ ] Rate limit aktif.
- [ ] Input tervalidasi di server.
- [ ] RLS database aktif sebagai lapis kedua.

---

# 8. Basis Data & Query

Aspek **Penggunaan Database** bernilai **10** dan menilai *"pengetahuan penggunaan Query dalam kode & sistem yang dibuat"*. Karena itu, akses database dipindahkan ke **Go** dengan query yang **eksplisit, rapi, dan bisa dijelaskan**.

## 8.1 Prinsip

- **Satu pintu:** hanya backend Go yang boleh menyentuh database. Klien tidak pernah menembak database langsung.
- **Query eksplisit:** gunakan SQL yang jelas (via `sqlc`) daripada "sihir" ORM yang sulit dijelaskan.
- **Bertipe:** hasil query dipetakan ke struct Go secara otomatis → aman & rapi.
- **Berversi:** perubahan skema lewat file migrasi (bukan ubah manual).

## 8.2 Skema Database

Tabel utama Arutha:

| Tabel | Fungsi | Catatan |
|---|---|---|
| `arutha_user` | Data pengguna & progres | `role` (user/admin); `password_hash` (auth dikelola Go, **NULLABLE** untuk akun Google); `name`, `birth_date`, `google_id` (unik), `avatar_url`, `onboarded_at`, `tutorial_at` |
| `character_profile` | Profil karakter (5 stat, tipe kepribadian) | Satu baris per pengguna |
| `arutha_quest_log` | Log misi + bukti pengerjaannya | Daily / Weekly / Monthly / Spesial; `proof` (catatan wajib), `proof_image_url` (gambar opsional), `proof_verdict` & `proof_feedback` (penilaian The Arbiter) |
| `arutha_name_change` | Riwayat ganti nama panggilan | Satu baris per pergantian (`old_name`, `new_name`, `changed_at`); dasar penegakan batas **3 kali per 7 hari**; index `(user_id, changed_at DESC)` |
| `arutha_global_quests` | Misi dunia (Spesial) | Dibuat admin |
| `arutha_global_quest_submissions` | Pengajuan bukti misi dunia | Diverifikasi admin |
| `arutha_mood_journal` | Jurnal mood | Data sensitif |
| `arutha_mail` | Kotak surat | Surat sistem & admin |
| `chat_logs` | Riwayat chat AI | Per mode (Arbiter / Soul Guard) |
| `stat_history` | Riwayat statistik | Untuk grafik perkembangan |
| `dimension_reflections` | Refleksi dimensi | Catatan reflektif pengguna |
| `ai_cache` | Cache jawaban AI | Default memori; Redis opsional untuk multi-instance |
| `refresh_tokens` | Simpan refresh token | Hash SHA-256, mendukung rotasi |
| `onboarding_answer` | Jawaban 10 pertanyaan perkenalan | Satu baris per pertanyaan per pengguna; dasar personalisasi AI & penentuan arketipe |

> **Aturan tipe data:** seluruh id memakai tipe **`UUID` asli PostgreSQL**, nilai terbatas (mis. `role`) divalidasi dengan **`CHECK`**, dan semua waktu memakai **`TIMESTAMPTZ`** — agar tidak ada bug data akibat tipe yang tidak konsisten.

## 8.3 Cara Akses (Go + sqlc)

- Query ditulis di `db/queries/*.sql`.
- `sqlc` men-*generate* kode Go bertipe dari query tersebut → tidak ada SQL yang "ditanam" sebagai string sembarangan di kode.
- Contoh query:
```sql
-- name: GetUserByID :one
SELECT id, username, email, level, xp, streak, role
FROM arutha_user
WHERE id = $1;

-- name: AddXp :exec
UPDATE arutha_user
SET xp = xp + $2, level = $3
WHERE id = $1;
```

## 8.4 Pola Query Penting

| Kebutuhan | Pola |
|---|---|
| Ambil pengguna + profil | **Satu kueri** (`GetMe`): `arutha_user` di-`LEFT JOIN` dengan `character_profile`, lalu profil dirakit jadi JSON di dalam kueri |
| Leaderboard | **Satu kueri** (`PapanPeringkat`): CTE `nilai` (pengguna yang sudah onboarding di-`LEFT JOIN` dengan `character_profile`), lalu diurutkan `CASE kategori` → dimensi atau total XP, dengan `level`, `xp`, dan `id` sebagai pemecah seri. Jumlah peserta diambil sebagai sub-query skalar di kueri yang sama; **nomor peringkat dihitung saat menyusun balasan** (fungsi jendela belum dikenali `sqlc`), jadi tetap satu perjalanan |
| Naik level | **Satu kueri** (`KlaimMisiLengkap`): kunci baris misi, hitung XP & level baru, dan tandai misi selesai dalam satu pernyataan ber-CTE |
| Selesaikan misi | **Satu kueri** (`TerapkanHadiahMisi`): tambah XP, naikkan dimensi (tanpa melewati 100), dan tulis `stat_history` sekaligus |
| Simpan onboarding | **Dua kueri**: `SimpanHasilOnboarding` (pengguna + profil) dan `SimpanJawabanOnboarding` (10 jawaban lewat `jsonb_array_elements`, `ON CONFLICT` bila diulang) |
| Isi misi bawaan | **Satu kueri** (`CreateQuestsBulk`): sepuluh misi dikirim sebagai satu JSON dan dibaca `jsonb_to_recordset` |
| Ganti nama panggilan | **Satu kueri** (`GantiNamaBersyarat`): jatah 3×/7 hari diperiksa **di dalam `WHERE`**, lalu nama diperbarui — pemeriksaan dan penulisan tidak bisa terpisah |
| Surat belum dibaca | `COUNT(*) WHERE user_id = $1 AND is_read = false` |

## 8.5 Migrasi & Index

- **Migrasi** dikelola `golang-migrate` (`backend/migrations/*.up.sql` & `*.down.sql`) → bisa maju & mundur.
- **Index** ditambahkan pada kolom yang sering di-query: `arutha_user.email`, `arutha_quest_log.user_id`, `chat_logs.user_id`, `arutha_mail.user_id`, `arutha_name_change (user_id, changed_at DESC)`, dan `stat_history (user_id, created_at DESC)`.
- **Batasan unik** `onboarding_answer (user_id, question_id)` menjamin satu jawaban per pertanyaan per pengguna, sekaligus membuat penyimpanan ulang cukup satu pernyataan `ON CONFLICT … DO UPDATE` (tanpa menghapus lalu menulis ulang).
- **Satu alur = satu kueri.** Kueri berurutan digabung memakai CTE supaya satu aksi pengguna tidak menempuh berkali-kali perjalanan ke database (§6.6).
- **Data contoh peserta papan peringkat** ada di `backend/seed/peserta-demo.sql` — akun berdomain `@arutha.example` (jelas bukan pengguna sungguhan, tanpa kata sandi) supaya papan peringkat bisa langsung diperagakan. Satu perintah `delete` di berkas itu menghapus semuanya.
- **Transaksi** dipakai untuk operasi yang mengubah beberapa tabel sekaligus agar data konsisten.

## 8.6 Yang Bisa Dijelaskan Saat Presentasi

- Mengapa memilih `sqlc`/SQL eksplisit → menunjukkan pemahaman query nyata.
- Bagaimana index mempercepat pencarian pengguna & riwayat.
- **Mengapa peringkat papan peringkat dihitung saat menyusun balasan**, bukan lewat kueri kedua atau fungsi jendela: hasilnya sudah tersusun, jadi satu perjalanan ke database cukup.
- **Mengapa kueri digabung:** database berada di Sydney (±290 ms per perjalanan), jadi menambah indeks tidak menolong sebanyak mengurangi jumlah perjalanan.
- **Bagaimana batas ganti nama ditegakkan di dalam `WHERE`**, sehingga tidak ada celah balapan antara memeriksa jatah dan menulis nama baru.
- Bagaimana transaksi & CTE menjaga konsistensi saat menyelesaikan misi.

---

# 9. Kerapihan & Kualitas Kode

Aspek **Kerapihan Code** bernilai **10** (indentasi & komentar) dan **Logika Code** **15**. Di Arutha, kualitas kode dijadikan standar wajib, bukan tambahan.

## 9.1 Prinsip

- **Konsisten:** satu gaya untuk seluruh proyek.
- **Terbaca:** nama jelas, fungsi kecil, tanggung jawab tunggal.
- **Berkomentar:** bagian penting diberi komentar *mengapa*, bukan sekadar *apa*.
- **Tanpa sampah:** tidak ada dead code / komponen orphan / nilai hardcoded misterius.

## 9.2 Standar Go

| Hal | Aturan |
|---|---|
| Format | **`gofmt` / `goimports`** wajib (otomatis) |
| Lint | **`golangci-lint`** (kumpulan linter) |
| Error handling | Selalu tangani `error`; jangan abaikan dengan `_` |
| Penamaan | Idiomatik Go (`PascalCase` ekspor, `camelCase` internal) |
| Struktur | Lapisan jelas: `handler → service → repository` |
| Komentar | Komentar dokumen di atas fungsi ekspor |

## 9.3 Standar Next.js / TypeScript

| Hal | Aturan |
|---|---|
| Format | **Prettier** |
| Lint | **ESLint** (config Next.js) |
| Tipe | **TypeScript strict** (tidak ada `any` sembarangan) |
| Struktur | Komponen kecil; logika berat di `lib/`/hooks |
| Komentar | Jelas pada logika yang tidak trivial |

## 9.4 Aturan Kode (Standar Wajib)

Sepuluh larangan berikut berlaku mutlak agar nilai **Kerapihan Code** maksimal:

| # | Yang Dilarang | Aturan Arutha |
|---|---|---|
| K1 | Nilai hardcoded misterius | Angka/aturan bisnis ditaruh di konstanta bernama atau di server |
| K2 | Fungsi tak terpakai | Setiap fungsi yang dibuat harus dipakai, atau tidak ditulis sejak awal |
| K3 | Variabel dead code | Tidak menyimpan state yang tidak pernah dibaca |
| K4 | Komponen orphan | Setiap komponen punya tempat pemakaian yang jelas |
| K5 | State ganda untuk data yang sama | Satu sumber kebenaran (server) untuk tiap data |
| K6 | Sinkronisasi state manual | Perubahan data selalu lewat API, bukan update lokal yang tak sinkron |
| K7 | Query tidak konsisten | Pola akses data seragam (semua lewat `sqlc`) |
| K8 | Statistik palsu / angka contoh | Semua angka dihitung nyata dari database |
| K9 | Mutasi array/objek tak sengaja | Salin dulu sebelum mengurutkan/mengubah |
| K10 | Import tak terpakai | Dibersihkan otomatis oleh linter |

## 9.5 Testing (Nilai Tambah)

- **Go:** unit test untuk logika inti (XP, decay, level) — `go test ./...`.
- **Next.js:** test komponen penting (opsional).
- Test menjadi bukti **Logika Code** yang benar & **Kerapihan Code** yang teruji.

## 9.6 Dokumentasi Kode

- **README** per bagian (backend, frontend).
- **Komentar arsitektur** singkat di `main.go` dan titik masuk penting.
- **Diagram alur** (bisa ditaruh di README) untuk membantu juri memahami.

---

# 10. Kemudahan Instalasi (Easy Development)

Aspek **Easy Development** bernilai **10**: *"kemudahan dalam installasi sistem aplikasi yang dibuat"*. Tujuannya: **juri bisa menjalankan Arutha dalam hitungan menit.**

## 10.1 Prinsip

- **Satu perintah untuk semua.** Idealnya `docker compose up` → seluruh sistem (Go + Next.js + PostgreSQL) jalan.
- **Tanpa konfigurasi rumit.** Cukup salin `.env.example` → `.env`.
- **Terdokumentasi.** README menjelaskan langkah demi langkah, untuk pemula.

## 10.2 Satu Perintah (Docker)

```
git clone <repo>
cd arutha
cp .env.example .env        # isi kunci (opsional untuk demo; ada mode mock)
docker compose up
# → Web:   http://localhost:3000
# → API:   http://localhost:8080
```

`docker-compose.yml` menjalankan tiga layanan:
1. **db** — PostgreSQL (dengan skema ter-migrasi otomatis).
2. **api** — backend Go (biner tunggal, cepat).
3. **web** — frontend Next.js.

## 10.3 Struktur Repo (Monorepo)

```
arutha/
├── backend/          # API Go (cmd/, internal/, migrations/, queries/)
├── web/              # frontend Next.js (menyusul)
├── docs/             # PRD & dokumen referensi
├── docker-compose.yml
├── .env.example
└── README.md         # panduan utama
```

## 10.4 `.env.example` & README

- `.env.example` memuat **semua** variabel yang dibutuhkan (dengan placeholder, **tanpa** nilai asli).
- README memuat: prasyarat, langkah instalasi, cara menjalankan, cara migrasi, dan **mode demo tanpa kunci AI** (agar juri tetap bisa mencoba walau tanpa API key).

## 10.5 Mode Demo Tanpa Kunci AI (Penting)

Agar juri **selalu bisa menjalankan** aplikasi tanpa harus punya kunci API:
- Jika tidak ada kunci AI, sistem memakai **jawaban mock/cadangan** bawaan.
- Aplikasi tetap berfungsi penuh; hanya kualitas jawaban AI yang "statis".

## 10.6 Langkah Instalasi (untuk Juri)

1. `git clone <repo>` → `cd arutha`
2. `cp .env.example .env`
3. `docker compose up`
4. Buka `http://localhost:3000`
5. (Opsional) Daftar akun → coba onboarding & dashboard.

> Target: **< 5 menit** dari nol sampai aplikasi berjalan.

---

# 11. Rencana Pembangunan Bertahap (Roadmap)

Pembangunan dilakukan **bertahap** agar tiap tahap bisa diuji dan tidak ada "big bang" yang berisiko. Tenggat pengumpulan karya lomba: **30 Desember 2026**.

## 11.1 Fase

| Fase | Fokus | Hasil (deliverable) | Status |
|---|---|---|---|
| **Fase 0 — Fondasi** | Siapkan repo monorepo, Docker Compose, `.env.example`, README, CI lint | Proyek bisa dijalankan `docker compose up` (masih kosong) | ✅ **Selesai** |
| **Fase 1 — Backend Go + DB** | Skema DB, migrasi, auth (JWT), endpoint inti (user, quest, streak, stats) | API Go berjalan dengan seluruh logika inti | ✅ **Selesai** |
| **Fase 2 — Frontend Next.js** | Bangun UI Next.js (SSR) + React Query; tanpa skeleton | Web jalan dengan data dari Go; tanpa skeleton | ✅ **Selesai** |
| **Fase 3 — Mesin AI Multi-Provider** | Pool Gemini + OpenRouter + Grok; round-robin + race; cache; circuit breaker | Fitur AI cepat & resilien; terhubung sampai antarmuka web | ✅ **Selesai** |
| **Fase 3+ — Masuk dengan Google & Perkenalan** | Tombol Google resmi (hanya web); verifikasi ID token di server; alur **nama → tanggal lahir → 10 pertanyaan → rasi bintang + arketipe**; `GET /codex` sebagai sumber data dunia | Pengguna baru langsung mengenal aplikasi dan mendapat identitas; data dunia terisi sejak awal | ✅ **Selesai** |
| **Fase 4 — Kebijakan AI & Performa** | System prompt "fokus pengguna"; prefetch; optimistic UI; audit kecepatan; **bukti misi wajib + gambar opsional + penilaian The Arbiter**; **ganti nama panggilan 3× per minggu**; **penggabungan kueri berurutan + pemeriksaan koneksi pooler** (§6.6) | AI membantu tanpa penolakan tak perlu; aplikasi terasa instan (halaman ±0,4 detik, endpoint ±360 ms); misi tidak bisa ditandai selesai tanpa bukti | ✅ **Selesai** |
| **Fase 5 — Android (Capacitor)** | Static export; jalur data native (token di perangkat); build APK | APK berjalan di perangkat/emulator | ✅ Selesai |
| **Fase 6 — Deliverable & Polish** | Audit kode & performa; **tutorial singkat pasca-login**; rapikan UI/UX; test; pitch deck; video; latihan presentasi | Paket lomba lengkap | ⏳ Berikutnya |

## 11.2 Prinsip Urutan

- **Keamanan & fondasi dulu** (Fase 0–1), karena menyentuh skor besar dan paling sulit diubah belakangan.
- **Fitur AI paling akhir di backend** (Fase 3) karena bergantung pada fondasi.
- **Deliverable lomba jangan menunggu selesai sempurna** — pitch deck & video disiapkan paralel sejak Fase 4.

## 11.3 Peta Waktu (Usulan)

- **Okt–Nov 2026:** Fase 0–2. *(Fase 0, 1, dan 2 sudah selesai.)*
- **Nov–Des 2026:** Fase 3–4. *(Fase 3 sudah selesai — mesin AI multi-provider aktif dan terhubung ke antarmuka web.)*
- **Des 2026 (sebelum 30 Des):** Fase 5–6 + pengumpulan karya.
- **Jan 2027:** penyisihan → semifinal → final (presentasi & demo).

> **Catatan:** urutan & prioritas fase bisa disesuaikan dengan waktu & tenaga yang tersedia.

---

# 12. Deliverable Kompetisi (GitHub, Pitch Deck, Video)

Selain aplikasi, lomba mewajibkan tiga berkas. Ini rencananya.

## 12.1 GitHub (Software Sistem)

- **Repo publik** berisi `backend/` (Go), `web/` (Next.js), `docker-compose.yml`, dan README.
- **Riwayat commit bersih & bermakna** (menunjukkan proses kerja) → nilai Kerapihan Code.
- **README utama** dengan: deskripsi, screenshot, cara menjalankan, arsitektur, dan penjelasan singkat tiap kriteria penilaian.
- **Tanpa kunci rahasia** di repo (dicek sebelum submit).

## 12.2 Pitch Deck

Kerangka yang disarankan:
1. **Masalah** — kenapa hidup butuh "game" yang benar-benar bermanfaat.
2. **Solusi** — Arutha: RPG-ifikasi kehidupan + AI pendamping pribadi.
3. **Demo** — tangkapan layar / alur singkat.
4. **Arsitektur** — Go + Next.js + Capacitor + multi-AI.
5. **Pemenuhan kriteria** — tabel Bagian 2 (peta 9 aspek → solusi).
6. **Dampak & pengembangan ke depan**.

## 12.3 Video

- **Durasi singkat** (sesuai ketentuan), fokus demo: onboarding → dashboard → selesaikan misi → AI chat → profil/leaderboard.
- Menonjolkan **kecepatan** (tanpa skeleton) & **AI yang membantu** (mis. minta AI menulis kode HTML).

## 12.4 Persiapan Presentasi/Demo

- Latih **menjelaskan kode** (untuk *Pengetahuan Dasar Code*).
- Siapkan **demo hidup** yang lancar (jangan bergantung pada jaringan luar — mode demo/mock).
- Siapkan jawaban untuk pertanyaan juri soal keamanan, database, dan logika.

---

# 13. Keputusan & Bahan Brainstorming

## 13.1 Sudah Diputuskan

| # | Keputusan | Pilihan | Alasan singkat |
|---|---|---|---|
| 1 | Framework & akses DB Go | **Fiber v2 + pgx/sqlc** | Cepat, rapi, mudah dijelaskan |
| 2 | Database & Auth | **Supabase (Postgres)** + **auth JWT dikelola Go** | Hemat waktu, keamanan maksimal |
| 3 | Mode frontend | **Web = SSR, Android = static export** (satu basis kode) | Cepat (tanpa skeleton) & Android tetap bisa dibangun |
| 4 | Strategi race AI | **2 penyedia paralel + fallback berurutan** | Cepat namun hemat biaya |
| 5 | Arah produk | **Fokus menyempurnakan tampilan & pengalaman (UX), bukan menambah mekanik game baru** | Permintaan pemilik produk |
| 6 | Bantuan pengguna | **Tutorial singkat setelah masuk + bahasa ramah orang awam** | Fitur banyak; perlu memandu pemula |
| 7 | Widget | **Opsional, dikerjakan paling akhir** | Nilai tambah, bukan prioritas |
| 8 | Model AI & urutan | **Race: Gemini (`gemini-3.6-flash` → `gemini-3.7-flash`) + OpenRouter (`cohere/north-mini-code:free` → `dots-studio/dots-3-note-preview:free` → `nvidia/nemotron-3-super-120b-a12b:free` → `nvidia/nemotron-3-ultra-550b-a55b:free`); fallback: Grok lewat 9router (`gcli/grok-4.7`)** | Cepat, beragam, ada cadangan; **4 kunci Gemini + 4 kunci OpenRouter** diputar *round-robin*; seluruh daftar dapat diganti via konfigurasi |
| 9 | Cache | **Memori (default)**, **Redis opsional** | Demo cukup memori; Redis untuk produksi |
| 10 | Hosting & domain | **Vercel (sementara)** + **subdomain `aruthtales`**; **VPS menyusul** | Cepat & sesuai kebiasaan; produksi nanti |
| 11 | Onboarding | **Pertanyaan tetap, tapi diberi jawaban siap-pakai (mis. Ya/Tidak) + opsi "isi sendiri"** | Cepat bagi yang ingin singkat, bebas bagi yang ingin bercerita |
| 12 | Monetisasi | **Full gratis dulu** | Fokus ke lomba & pengguna |
| 13 | Cakupan platform | **Web & Android setara (mirip), keduanya dimaksimalkan**; perbedaan kecil di Android menyusul | Konsistensi & kualitas di semua perangkat |
| 14 | Responsif | **Media query mulus untuk HP dan tablet** | Android juga banyak dipakai di tablet |
| 15 | Tutorial | **Tur interaktif yang mengarahkan langsung (seperti main game pertama kali) + tombol Skip** | Panduan jelas namun tidak memaksa |
| 16 | Istilah | **Misi jadi "Daily / Weekly / Monthly / Spesial"; istilah lain dipertahankan apa adanya + tooltip/penjelasan (dijelaskan juga di tur)** | Misi langsung jelas; sisanya menjaga rasa "game" |
| 17 | Bukti misi wajib + gambar opsional | Misi **tidak bisa ditandai selesai tanpa catatan bukti** (minimal 15 huruf). The Arbiter menilai catatan itu: sesuai → misi selesai XP penuh; **tidak sesuai → misi TIDAK selesai (422) dan tetap berjalan**; AI mati → XP penuh. Gambar bukti **opsional** (maks 5 MB), disimpan di server dan hanya bisa dibuka pemiliknya. Perilaku lama yang memotong XP tetapi tetap menyelesaikan misi (`SetQuestXP`) dihapus | Tanpa bukti, sistem **bisa dibohongi**: misi bisa "selesai" hanya dengan satu klik tanpa dikerjakan. Verifikasi tetap berpihak pada pengguna (AI mati → tidak menghambat), tetapi tidak lagi bisa dilewati dengan tulisan asal-asalan |
| 18 | Performa Gemini | **Matikan mode "berpikir"** (`thinkingConfig.thinkingBudget = 0`) | Jawaban turun dari 60+ detik menjadi **3–8 detik** |
| 19 | Perkakas database | **Supabase CLI** + **golang-migrate** untuk membuat tabel & memeriksa isi DB | Mempermudah pembuatan tabel, pengecekan data, dan migrasi saat demo |
| 20 | Jalur data Android | **Static export + panggilan langsung ke API Go** dengan token di penyimpanan privat aplikasi (`@capacitor/preferences`); penanda target `NEXT_PUBLIC_BUILD_TARGET=native`; gerbang sesi `NativeGate` di perangkat | Android berjalan tanpa server di dalam APK, tetap dari **satu basis kode** yang sama dengan web |
| 21 | Prasyarat build Android | **JDK 21** (Gradle 8.11 belum mendukung JDK 25) + Android SDK platform 35; alamat API ditentukan saat build (`NEXT_PUBLIC_API_URL`) | Build APK bisa diulang siapa pun dengan hasil yang sama |
| 22 | Masuk dengan Google | **Verifikasi ID token di server** memakai endpoint resmi Google (`https://oauth2.googleapis.com/tokeninfo`) + cek `aud` = Client ID & `email_verified`; **tanpa pustaka OAuth tambahan**. Tiga cabang: akun Google sudah ada → langsung masuk; email sudah terdaftar → **akun ditautkan** (`google_id`); benar-benar baru → akun + profil + misi bawaan dibuat. `password_hash` menjadi **NULLABLE** (akun Google tidak punya kata sandi tiruan); login kata sandi untuk akun Google ditolak `401` | Client secret tidak pernah dibutuhkan di klien; akun ganda dicegah; tetap satu jalur sesi (JWT + cookie httpOnly) |
| 23 | Alur perkenalan wajib | **Nama → tanggal lahir → 10 pertanyaan → hasil**; `onboarded` ikut di setiap respons auth sehingga klien tahu harus ke `/onboarding` atau `/dashboard`; rasi bintang **dihitung server** dari tanggal lahir; jawaban disimpan di tabel `onboarding_answer` (bisa ditampilkan ulang, tidak ditanya dua kali) | Pengguna baru langsung mengenal aplikasi; data dunia terisi sejak awal, bukan kosong |
| 24 | Data dunia Arutha | **Sumber kebenaran tunggal di server**: 5 berkas JSON (`zodiacs`, `archetypes`, `talents`, `tarot`, `codex`) ditanam ke biner Go lewat `//go:embed` dan dibuka dengan **`GET /codex`**; klien **tidak** menggandakan data | Web dan Android memakai data yang sama persis; tidak ada salinan yang bisa berbeda |
| 25 | Analisis perkenalan tahan gagal | Prompt **memaksa JSON murni**; bila model menulis penalaran panjang, ada **percobaan kedua** dengan perintah lebih tegas + **pengambil objek JSON terakhir** yang tahan teks pembungkus; cache **hanya** menyimpan jawaban yang bentuknya sudah benar; selalu tersedia **cadangan hasil hitungan sendiri** sehingga pengguna tidak pernah gagal di layar akhir | Model gratis kadang menulis penalaran sampai jatah token habis — pengguna tetap mendapat hasil, apa pun keadaan penyedia AI |
| 26 | Warna arketipe di web | Kelas warna ditulis di `web/src/lib/archetype-style.ts` (dipetakan per golongan), bukan dibaca dari berkas data di paket backend | Tailwind hanya memindai berkas di dalam proyek web; berkas data di luar proyek tidak akan menghasilkan kelasnya saat build |
| 27 | Tiga pilihan + satu jawaban sendiri | Setiap dari 10 pertanyaan perkenalan punya **tiga pilihan siap-pakai bernomor (1, 2, 3)** plus **satu kolom menulis jawaban sendiri**; pertanyaan terakhir bersifat opsional (boleh dilewati) | Pengisian tetap cepat untuk yang ingin langsung, tapi tidak memaksa pengguna memilih jawaban yang tidak mewakilinya |
| 28 | Nama + tanggal lahir satu langkah | Nama panggilan dan tanggal lahir diisi **dalam satu panel**; keduanya **juga diminta di formulir daftar email & kata sandi**, sehingga pengguna manual dan pengguna Google **langsung masuk ke 10 pertanyaan** tanpa mengulang | Menghilangkan satu layar yang tidak perlu; `birth_date` & `name` ikut dikirim di respons autentikasi supaya klien tahu langkah mana yang sudah terisi |
| 29 | Layar tunggu analisis yang menghibur | Saat AI bekerja, tampil **tahap pemrosesan yang sesuai alur nyata di server** (membaca jawaban → sifat → dimensi → rasi bintang → arketipe) dengan centang, **penghitung detik**, penjelasan bahwa prosesnya di server (bukan masalah sinyal), dan **slide FAQ** bergantian (bakat, streak, buff rasi bintang, raih peringkat 1, The Arbiter) | Analisis 5–20 detik mudah disalahartikan sebagai aplikasi menggantung atau sinyal buruk; tahap terakhir ditahan sampai server benar-benar menjawab |
| 30 | Nama tampil = nama panggilan | Seluruh halaman menampilkan **`name`** (lewat `web/src/lib/identity.ts`), bukan `username`; `username` dibuat otomatis dari email saat mendaftar manual, dan **hanya `username` yang bebas diubah** di halaman Pengaturan — nama panggilan punya jalur berjatah sendiri (lihat #39) | `username` hasil bentukan email tidak enak dibaca; nama panggilan yang dipilih pengguna jauh lebih ramah |
| 31 | Kurva XP & level | Level 1 mulai dari **0 XP**; naik ke level 2 butuh **750 XP**, dan **setiap kenaikan berikutnya bertambah 250 XP** (750 → 1.000 → 1.250 → …). Diterapkan sama di backend (`kebutuhanLevel`, `xpUntukLevel`, `levelForXP` di `helpers.go`) dan web (`xpNaikLevel`, `xpUntukLevel`, `levelForXP`, `levelProgress` di `utils.ts`), lengkap dengan keterangan di kartu level & sidebar | Agar kemajuan pemain **tidak terlalu cepat** — setiap level terasa seperti pencapaian, bukan angka yang lewat begitu saja |
| 32 | Statistik awal maksimal 50 | Seluruh dimensi awal hasil perkenalan (`jiwa`, `raga`, `harta`, `ilmu`, `karma`) dijepit di rentang **5–50** (`clampDimensiAwal`) — berlaku untuk jalur AI maupun jalur cadangan; `dasarDimensiAwal = 35` dipilih supaya penambahan tertinggi (8 + 4 + 3) tepat berhenti di 50; aturan ini juga ditulis di prompt AI (`PromptOnboarding`) | Ini **statistik AWAL permainan**; sisanya harus diraih lewat misi supaya ada ruang bertumbuh dan tidak ada pemain yang sudah "penuh" sejak hari pertama |
| 33 | Pagar waktu analisis perkenalan 90 detik | Seluruh proses analisis perkenalan dibungkus **`batasAnalisisOnboarding = 90 * time.Second`** (rantai cache → percobaan 1 → percobaan 2 → perhitungan bawaan). Apa pun keadaan penyedia AI, pengguna menerima hasil **paling lambat 90 detik** | Layar tunggu pernah teramati 62 detik; pengguna tidak boleh menunggu tanpa batas karena penyedia AI lambat atau sedang gangguan |
| 34 | Tutorial dasar sekali seumur akun | Saat pertama kali membuka dasbor, pengguna ditawari **Ikuti tutorial** atau **Lewati saja**. Bila diikuti: layar diredupkan (empat lapis gelap), **hanya satu bagian yang bercahaya** dan **tombol lain tidak bisa diklik sama sekali**, dengan penjelasan berbentuk **balon percakapan gaya komik** di dekat bagian yang disorot (7 langkah: ringkasan → level → streak → dimensi → misi → menu → penutup). Ditandai selesai lewat `POST /me/tutorial` (kolom `arutha_user.tutorial_at`, flag `tutorial_done`); berlaku untuk "Selesai" maupun "Lewati" | Aplikasi ini punya banyak istilah (XP, streak, dimensi, arketipe); pemula butuh dipandu sekali dengan bahasa sederhana, tanpa bisa "salah klik" ke halaman lain di tengah tutorial |
| 35 | Bukti misi **wajib**, gambar **opsional** | Bukti disimpan di `arutha_quest_log` (`proof`, `proof_image_url`, `proof_verdict`, `proof_feedback`). Catatan minimal **15 huruf** (maksimal 1000); gambar maksimal **5 MB** (JPG/PNG/WebP). Unggahan lewat `POST /uploads`, dibuka lewat `GET /uploads/{berkas}` yang **wajib login** | Catatan itulah yang benar-benar dibaca The Arbiter; gambar hanya penguat. Menyimpan gambar sebagai folder publik akan membocorkan bukti pribadi pengguna |
| 36 | Tipe berkas gambar diperiksa dari **isinya** | `http.DetectContentType` membaca 512 byte pertama; nama berkas dari klien **diabaikan** dan diganti **UUID** acak. Nama yang diminta saat membuka gambar harus cocok pola `uuid.(jpg\|png\|webp)` | Nama dan header dari klien bisa dipalsukan; memeriksa isinya menutup penyamaran berkas berbahaya sekaligus menutup serangan keluar folder (*path traversal*) |
| 37 | Bukti tidak sesuai → **misi ditolak** (bukan XP dipotong) | Server menjawab **422** beserta penjelasan The Arbiter, misi **tetap aktif**, dan panel bukti di antarmuka **tetap terbuka** dengan tulisan pengguna utuh supaya tinggal diperbaiki. Tampilan juga **tidak** mengubah status misi secara optimistis | Inilah inti permintaan pengguna: "sistem dapat dibohongi jika seperti itu". Menampilkan "selesai" untuk bukti yang ditolak — walau sesaat — persis kesan yang ingin dihindari |
| 38 | Ganti nama panggilan **3 kali per 7 hari** | Batas ditegakkan **di server** dengan menghitung baris `arutha_name_change` pada **7 hari terakhir** (jendela berjalan), bukan penghitung yang direset tengah malam. Pergantian ke-4 dijawab **429** beserta `name_change.bisa_ganti_lagi_pada`. Sisa jatah ditampilkan di halaman Pengaturan dan ikut dikirim di `GET /me` | Jendela berjalan membuat jatah kembali **satu per satu** tepat 7 hari setelah tiap pemakaian, jadi tidak bisa "menabung" tiga pergantian di detik terakhir minggu |
| 39 | Nama panggilan dipisah dari username | `PATCH /me` hanya mengubah **username**; nama panggilan punya jalur sendiri `POST /me/name`. Halaman Pengaturan dibagi jadi dua bagian: **Nama Panggilan** (berjatah) dan **Pegangan Akun** (bebas) | Menyatukan keduanya membuat batas 3 kali per minggu ikut mengunci username — padahal yang dibatasi hanya nama tampilan |
| 40 | Satu alur = **satu kueri**, bukan rangkaian permintaan | Kueri berurutan digabung memakai CTE: `GetMe`, `SimpanHasilOnboarding`, `SimpanJawabanOnboarding`, `CreateQuestsBulk`, `KlaimMisiLengkap`, `TerapkanHadiahMisi`, `GantiNamaBersyarat`, `StatusGantiNama`, `CreateNameChange` | Database berada di Sydney, jadi **satu perjalanan bolak-balik ±290 ms**. Mempercepat kueri tidak menolong; mengurangi jumlah perjalanan menolong. Onboarding turun dari 14 permintaan menjadi 2, pengisian misi bawaan dari 10 menjadi 1 |
| 41 | Pemeriksaan koneksi pooler hanya setelah menganggur **>3 menit** | `pgxpool` disetel lewat `cfg.ShouldPing`. Uji koneksi tunggal menunjukkan koneksi tetap hidup setelah menganggur 5 menit tanpa satu pun kegagalan, jadi pemeriksaan jarang masih aman | Bawaan pgxpool memeriksa setiap koneksi yang menganggur **lebih dari satu detik** — satu perjalanan penuh ke database setiap kali pengguna berhenti sejenak. Terukur: `GET /me` setelah jeda 2,5 detik **1.382 ms → 273 ms** (§6.6) |
| 42 | Kueri yang tidak terpakai **dihapus**, bukan disimpan | `AddXP`, `SetLevel`, `CompleteOnboarding`, `UpdateCharacterStats`, `SetCharacterIdentity`, `CreateStatHistory`, `CreateOnboardingAnswer`, `DeleteOnboardingAnswers`, `SetUserName`, `CountNameChangesSince` beserta fungsi pembantunya dihapus dari `queries/` setelah jalur penggantinya terpasang | Dua jalan menuju satu kolom yang sama adalah sumber bug dan membuat pembaca kode ragu mana yang berlaku. Kode yang tinggal hanya yang benar-benar dipakai |
| 43 | Papan peringkat: **peringkat dihitung saat menyusun balasan**, bukan di SQL | Kueri `PapanPeringkat` mengambil baris yang **sudah terurut** beserta `total_peserta` sebagai sub-query skalar; nomor urut diberikan di handler. Kategori: `level` (total XP) dan lima dimensi; kolom `id` jadi pemecah seri terakhir supaya urutan tidak berubah sendiri | Fungsi jendela (`ROW_NUMBER() OVER`) tidak dikenali `sqlc` bila dipakai lewat CTE. Menghitungnya di Go tetap **satu perjalanan ke database** — tidak ada kueri kedua hanya untuk nomor urut. Angka yang dipakai mengurutkan ikut dikirim sebagai `nilai`, jadi pengguna melihat angka yang sama dengan yang menentukan posisinya |
| 44 | Kotak surat di dalam aplikasi | Surat disimpan di `arutha_mail` dengan jenis `sistem` atau `admin`. Dibaca lewat `GET /mail` — daftar surat **beserta jumlah belum dibaca dalam satu kueri** (sub-query), ditandai dibaca satu per satu (`POST /mail/:id/read`) atau sekaligus (`POST /mail/read-all`). Admin menyiarkan pengumuman ke semua pengguna (`POST /admin/broadcast`) dengan **satu `INSERT … SELECT`**. Surat sambutan ditulis **dua kali** — di `content/surat.go` dan di migrasi `000007` — dan dijaga uji panjang yang sama (**715 huruf**) supaya tidak pernah berbeda. `BacaSurat` menyertakan `user_id` di `WHERE`, jadi surat milik orang lain dijawab **404**, bukan 403 | Pengumuman tidak perlu keluar dari aplikasi. Jumlah belum dibaca ikut `GET /me` sehingga lencana tampil **tanpa permintaan tambahan**. Surat sambutan memakai `WHERE NOT EXISTS` supaya **tidak pernah dobel** walau alur onboarding diulang |
| 45 | Tarot harian: **ditentukan, bukan diundi** | `GET /tarot/hari-ini` menghitung **FNV-32a** atas `userID + "\|" + tanggal` pada zona tetap **WIB (UTC+7)** → kartu nomor **1–22**. Tanpa database, tanpa menyimpan apa pun | Kartu harus **sama sepanjang hari** dan berganti esok hari; undian sungguhan akan berubah setiap halaman dimuat. Karena hasilnya fungsi murni dari data yang sudah ada, tidak ada perjalanan ke database sama sekali. Kartu ditampilkan sebagai hiburan singkat — tidak ada klaim ramalan |
| 46 | Codex = **ensiklopedia dunia**, satu sumber data | Halaman `/codex` berisi **delapan tab** (rasi bintang, arketipe, bakat, tarot, lima dimensi, aturan, benda mistis, pencapaian) yang membaca `GET /codex` — **publik, tanpa login** — dan dirender di server sehingga langsung terisi | Menambah wawasan tanpa menambah mekanik game baru (#5), dan bisa dibaca calon pengguna **sebelum** mendaftar. Datanya tetap hanya ada di berkas JSON yang ditanam ke biner Go (#24), tidak digandakan di web |
| 47 | Penjaga bukti **tiga lapis** — aturan lebih dulu, AI paling akhir | **(1) `periksaBuktiWajar`** — murni aturan Go, tanpa AI: minimal **5 kata**, menolak huruf acak, kata yang diulang-ulang, salinan judul/deskripsi misi, dan deretan angka. **(2) `CekBuktiSerupa`** — satu `EXISTS` menolak catatan identik yang sudah dipakai di misi lain. **(3) The Arbiter** menilai catatan **dan benar-benar melihat fotonya** (`GenerateVision`; hanya penyedia yang menyatakan bisa gambar). Foto yang **tidak bisa diperiksa ditolak**, bukan diloloskan. Pagar waktu penglihatan **40 detik** (`waktuMaksPenglihatan`, terpisah dari pagar balapan 25 detik) dan foto dikecilkan lebih dulu (`sisiMaksGambar = 1024`, keluaran JPEG) | Lapis 1 dan 2 **tidak bisa dibohongi model** — penolakan terjadi tanpa memanggil AI sama sekali. Lapis 3 menutup celah "kirim foto kucing untuk misi olahraga": terukur **422 dalam 20,7 detik**. Jalur **tanpa foto** yang gagal menghubungi semua penyedia tetap menerima bukti (gangguan layanan bukan salah pengguna), tetapi jalur **berfoto tidak** — itulah bedanya |
| 48 | Misi weekly/monthly dikerjakan **bertahap lewat laporan harian** | Tabel `arutha_quest_report` dijaga `UNIQUE (quest_id, tanggal)` → **satu laporan per hari per misi**; laporan kedua di hari yang sama dijawab **409**. Ambang `min_laporan` adalah **kolom generated STORED** pada `arutha_quest_log` (weekly **3**, monthly **4**, daily/spesial **0**) sehingga misi baru otomatis benar tanpa diisi manual. `POST /quests/:id/report` memakai penjaga bukti yang sama seperti penyelesaian; `POST /quests/:id/complete` menolak **422** selama laporan belum cukup. Daftar misi mengirim `jumlah_laporan`, `laporan_terakhir`, dan `lapor_hari_ini`, dengan ringkasan diambil **sekali untuk semua misi** (`RingkasanLaporanPengguna … GROUP BY quest_id`) | Misi mingguan yang bisa selesai dengan satu klik bukan misi mingguan. Laporan harian membuat pengguna benar-benar mengerjakannya bertahap, dan karena ambangnya kolom generated, tidak ada satu pun jalur — termasuk misi baru buatan AI — yang bisa lupa mengisinya. Ringkasan sekali-ambil menjaga janji §6.3: daftar misi tetap **satu perjalanan tambahan**, bukan satu per misi |
| 49 | Streak punya **masa tenggang satu hari** | Streak **tidak langsung kembali 0** saat sehari tidak aktif. Nilainya dihitung **saat dibaca** (`GET /me`, papan peringkat) dari `last_active`: sama hari ini atau kemarin → nilai tersimpan dipakai apa adanya; **dua hari atau lebih** → **0**. Aturan klaim: `last_active` = hari ini → **409**; = kemarin → **+1**; lebih lama atau `NULL` → **mulai ulang dari 1**. Perbandingan tanggal memakai zona **WIB** yang sama dengan tarot | Kalau sehari lupa membuka aplikasi langsung dihukum 0, pengguna yang sudah 100 hari konsisten kehilangan semuanya hanya karena sekali lewat — itu bukan kebiasaan yang ingin dibentuk. Satu hari tenggang memberi kesempatan, dua hari baru benar-benar putus. Karena dihitung dari data yang sudah ada, **tidak ada perjalanan tambahan ke database** |
| 50 | Misi harian yang dilewatkan **menurunkan satu dimensi** | Misi `daily` yang masih `active` padahal dibuat **sebelum hari ini** (zona WIB) ditandai **`expired`** dan dimensi misinya **turun 2 poin** (tidak pernah di bawah 0), lalu dicatat di `stat_history` sebagai perubahan negatif. Dijalankan **hanya sekali** per misi — dijaga kolom `penalty_applied`. Status `expired` masuk ke `CHECK` kolom `status` lewat migrasi `000009` | Statistik harus bergerak **dua arah** supaya terasa nyata: kalau hanya bisa naik, angka lima dimensi tidak bermakna. Besarnya kecil dan **dibatasi satu kali per misi**, jadi tidak ada penalti beruntun yang menakutkan; dan karena penandaan misi terjadi di database, tidak mungkin terhitung dua kali |
| 51 | Tarot **diundi acak & dibuka sendiri** | Kartu tarot tidak lagi ditentukan dari nama pengguna, dan **tidak** langsung terbuka: pengguna menekan **"Buka kartu hari ini"**, lalu server **mengundi** kartu untuk hari itu dan **menyimpannya** (tabel `arutha_tarot_draw` dengan `UNIQUE (user_id, tanggal)`), sehingga kartu yang sama tampil lagi sepanjang hari dan **berganti esok hari**. Sebelum dibuka, hanya punggung kartu yang tampak | Permintaan pemilik produk: kartu harus **acak untuk setiap orang** dan **tergantung hari itu**, serta **tidak muncul sendiri**. Menyimpan hasil undian membuat sifat "sekali sehari" tetap terjaga walau halaman dimuat ulang berkali-kali, dan tetap **satu perjalanan database** |
| 52 | Navigasi di **atas** dengan **laci dari kiri** | Bilah navigasi bawah yang memuat tujuh menu dihapus. Diganti **bilah atas** ringkas (logo, kotak surat, streak, level, tombol menu) dan **laci yang membuka dari kiri** berisi seluruh menu + kartu level. Berlaku di **semua halaman** karena berada di satu `app-shell`; di layar besar laci bisa dibuka-tutup, di ponsel jadi menu utama. Ditutup dengan tombol, klik latar, atau tombol **Esc** | Tujuh menu berjejer di bawah membuat layar ponsel padat dan sulit ditekan. Laci menyembunyikan menu sampai dibutuhkan, memberi ruang lebih besar untuk isi halaman, dan tetap satu tempat untuk semua halaman |
| 53 | Tombol **Keluar** pindah ke Pengaturan | Tombol keluar **dihapus** dari bilah atas dan dari kartu level; sebagai gantinya ada tombol **Keluar** di halaman **Pengaturan**, di bagian bawah, dengan penegasan akun mana yang akan keluar | Menghindari salah tekan keluar di layar utama, dan mengumpulkan aksi akun di satu halaman yang jelas |
| 54 | Dashboard **tidak seragam grid** | Susunan dashboard memakai **campuran**: satu **kartu utama** (level + kemajuan) yang menonjol, **baris ringkas** untuk angka-angka, dan **panel samping** untuk tarot/misi, bukan deretan kotak berukuran sama dari atas ke bawah | Deretan kotak seragam membuat semua hal terlihat sama penting, sehingga mata tidak tahu harus melihat ke mana. Hirarki visual membuat hal terpenting terlihat lebih dulu |
| 55 | Halaman **Karakter** berbentuk **kartu** | Halaman Karakter ditata ulang sebagai **kumpulan kartu**: kartu identitas (rasi bintang & arketipe), kartu level & XP, kartu lima dimensi dengan radar, dan kartu catatan perkembangan — masing-masing berdiri sendiri dengan judul dan ikon | Satu halaman panjang tanpa pemisah sulit dibaca. Kartu memisahkan topik secara jelas dan mudah dipindai sekilas |
| 56 | Codex **berbahasa sederhana** | Setiap istilah berat diberi **penjelasan bahasa sehari-hari**, tab disusun menurut kebutuhan pengguna (bukan menurut data), dan ditambah **informasi berguna**: cara memakai tiap bagian, contoh nyata, serta kaitan antara dimensi, misi, dan bakat | Codex adalah halaman yang paling mungkin dibuka orang awam; kalau isinya seperti kamus istilah, halaman ini jadi beban, bukan bantuan |
| 57 | **Dasbor admin** | Halaman **`/admin`** khusus peran `admin`: ringkasan jumlah pengguna, misi, dan surat, daftar pengguna terbaru, serta **form siaran** (memakai `POST /admin/broadcast` yang sudah ada). Otorisasi **dicek di server**; pengguna biasa dijawab **403**, dan tautan menu hanya muncul untuk admin | Pengelolaan tidak lagi menempel di halaman Pengaturan pribadi. Satu tempat khusus membuat pekerjaan admin lebih jelas dan lebih aman |
| 58 | Gaya visual dibersihkan & **footer dirapikan** | **Teks gradien** pada judul (kesan "AI generik") dihapus dan diganti warna pekat satu nada; ukuran serta bobot huruf dibuat konsisten antar halaman; **footer** ditata ulang menjadi beberapa kolom ringkas (tentang, tautan, catatan lomba) yang rapi di ponsel maupun desktop | Penilaian **User Interface** melihat kerapian dan kesan profesional. Gradien teks adalah pola yang paling sering dianggap "buatan AI", jadi dihindari; rujukan tata letak boleh dari galeri UI publik, tetapi warnanya selalu dari token Arutha |
| 59 | **Semua halaman wajib responsif** | Setiap halaman diperiksa pada lebar **360 px, 768 px, dan 1280 px**: tidak boleh ada geser horizontal, teks tidak terpotong, dan tombol tetap cukup besar untuk disentuh. Di layar lebar, menu tampil **langsung di bilah atas**; di layar sempit seluruh menu lewat **laci dari kiri**. Tabel dasbor admin **memadatkan kolomnya** di layar kecil (kolom dimensi disembunyikan, bukan dibuat bisa digeser) | Pemilik produk menegaskan aplikasi dipakai di ponsel (lebar 400 px) dan desktop. Satu aturan lebar uji membuat "responsif" bisa diperiksa, bukan sekadar diklaim |
| 60 | **Dasbor admin berdiri sendiri** | Menu admin **tidak** ikut di daftar menu biasa: ia hanya muncul otomatis bila `role` pengguna `admin`. Halaman `/admin` mengalihkan pengguna biasa ke `/dashboard` sebelum halaman tampil, dan **server tetap memeriksa role sendiri** (`RequireAdmin`) sehingga data tetap **403** walau alamatnya dibuka langsung. Siaran admin dipindah ke halaman ini (juga masih ada di Pengaturan admin) | Menyembunyikan menu **bukan pengamanan**. Karena itu pemeriksaan dilakukan di server, bukan hanya di tampilan |
| 61 | **Keadaan mesin AI tidak ditampilkan** | Kartu **"Mesin AI"** (daftar penyedia, jumlah kunci, model, cache, batas waktu balapan) **dihapus dari antarmuka** — tidak ada lagi di Pengaturan maupun di dasbor admin. Endpoint **`GET /ai/status`** tetap ada di server untuk keperluan pemeriksaan teknis, tetapi **tidak dipanggil dari halaman mana pun** | Pemilik produk menilai informasi itu **tidak perlu dilihat pengguna**: yang penting aplikasi menjawab, bukan mesin apa yang menjawab. Menyembunyikan detail penyedia juga menjaga agar pengguna tidak dibuat bingung oleh istilah teknis, dan halaman jadi lebih ringkas |
| 62 | **Tidak ada informasi yang diulang dalam satu halaman** | Angka yang sama tidak ditulis dua kali di satu halaman: kartu level hanya menulis angka level **sekali** (di dalam cincin) dan XP **satu baris**, panel lima dimensi jadi **satu panel** (judul "Peta Dimensi" dan "Nilai Tiap Dimensi" digabung, rata-rata & terkuat cukup di baris judul), label "STREAK" dihapus, penjelasan masa tenggang dipadatkan jadi satu baris, kartu angka di halaman Karakter tidak lagi mengulang level/rentetan hari, dan penanda level & rentetan hari di bilah atas **tidak ditampilkan di halaman dashboard** karena halaman itu sudah menampilkannya besar | Tampilan yang mengulang angka yang sama memakan tinggi halaman tanpa menambah informasi, dan membuat mata sulit tahu mana yang penting. Satu angka, satu tempat |
| 63 | **Tampilan ponsel dirapikan satu per satu** | Kartu identitas di halaman Karakter disusun **bertingkat**: baris pertama hanya avatar dan nama, baris kedua label rasi bintang & arketipe, baris ketiga kemajuan level. Sebelumnya penanda rentetan hari dan XP duduk di baris yang sama dengan nama, sehingga di layar 360 px nama pengguna terpotong menjadi "Ar…" dan kolom teksnya hanya tersisa **42 px**. Tombol **Klaim hari ini** pada kartu rentetan turun ke barisnya sendiri di ponsel (bila dipaksa sebaris, tulisan "hari berturut-turut" pecah menjadi tiga baris). Bilah atas dipadatkan: subjudul "Pengembangan diri" disembunyikan di ponsel, ukuran tombol serta penanda diperkecil, dan penanda level/rentetan **tidak ditampilkan pada halaman yang sudah menampilkannya besar** (dasbor dan Karakter). Warna teks sekunder dinaikkan kontrasnya (`text-mist/70`, `/60`, `/50` → `text-mist`) di **27 tempat**. Baris papan peringkat memakai `truncate` hanya pada namanya, supaya level tetap terlihat. Bundel Android disegarkan dengan `pnpm android:sync` (aset bawaan sebelumnya masih dari 13 Oktober) | Tampilan Android dinilai "sangat jelek" ketika dicoba di ponsel: nama terpotong, teks pecah berantakan, dan bilah atas sesak |
| 64 | **Halaman Karakter dirapikan menurut audit tampilan** | Empat kotak angka pendukung (rata-rata dimensi, tanggal lahir, jumlah perubahan, perubahan terakhir) digabung menjadi **satu deretan ringkasan** berpemisah garis tipis; kotak berbingkai di halaman itu turun **20 → 6** dan panel **9 → 5**. Grafik perkembangan **menempel di panel Lima Dimensi** (dipisah garis tipis) sehingga tidak lagi menjadi panel berbingkai sendiri. Setiap baris riwayat kini menampilkan **selisihnya** (+1, −2) di samping nilai saat itu, memakai pemisah garis tipis tanpa kotak per baris, ditambah tombol **Tampilkan semua**. Nilai ringkasan tetap berasal dari `GET /stats` (nilai terbaru) sedangkan riwayat tetap menyimpan nilai **pada saat perubahan terjadi** (urut `created_at DESC`) — jadi RAGA 18 pada ringkasan dan RAGA 17 pada riwayat adalah **dua waktu yang berbeda, bukan data yang bertabrakan**. Panel Identitas menjadi **dua kolom** tanpa kartu bersarang, dengan penjelasan panjang di balik tombol buka-tutup `<details>` asli. Kanvas radar 260 → 300 px dan kanvas grafik 660×240 → 360×200 px supaya label tidak terpotong dan tetap terbaca di ponsel (± 10 px). Tinggi halaman turun **18–19 %** (360 px: 2.771 → 2.266 px; 1440 px: 2.382 → 1.928 px) tanpa menghapus data atau fitur | Hasil audit pemilik produk atas halaman Profil/Karakter: card terlalu banyak dan besar, border serta radius terlalu dominan, data yang sama tampil berulang, identitas terlalu panjang, dan nilai ringkasan tampak berbeda dari riwayat |
| 65 | **Halaman beranda dirapikan dengan prinsip audit yang sama** | Enam kotak fitur, lima kotak dimensi, dan tiga kotak langkah diganti menjadi **satu panel lima baris berpemisah garis tipis** (lima dimensi), **daftar tanpa kotak dengan ikon kecil** (fitur), dan **satu panel tiga kolom bergaris pemisah** (cara kerja) — kotak berbingkai di beranda turun **18 → 5** dan panel **16 → 4**. Kartu di dalam kartu ("Misi hari ini") diganti pemisah garis tipis. Animasi mengapung terus-menerus (`anim-float`) dihapus, dan judul emas kini memakai satu utilitas warna (`text-aurum`) sehingga kelas `gold-text` — yang sudah bukan gradasi — dihapus dari CSS beserta 4 berkas lain yang memakainya. Kartu ilustrasi diberi keterangan **"Contoh tampilan aplikasi — bukan data pengguna"** supaya angka contohnya tidak disangka data asli. Isi halaman dibungkus `<main>`, tiap bagian yang dituju navigasi memakai `scroll-mt-20` supaya judul tidak tertutup bilah atas, dan ikon dekoratif ditandai `aria-hidden`. Tinggi beranda turun **10–23 %** (360 px: 5.452 → 4.206 px; 1440 px: 2.787 → 2.512 px) | Permintaan pemilik produk: "rapihkan bagian landing page-nya, ketika masuk web" — memakai prinsip audit yang sama seperti halaman Karakter |
| 66 | **Dashboard dirapikan menurut audit tampilan — struktur informasi, bukan padding** | Tiga panel terpisah (level+XP, rentetan hari, statistik misi) digabung menjadi **satu panel ringkasan**: angka jadi fokus utama, label kecil tepat di bawahnya, dan pemisahnya garis tipis — bukan kartu di dalam kartu. Aturan rentetan hari tidak lagi memakan satu blok; penjelasannya pindah ke **tooltip istilah** `streak`. Daftar misi dipecah menurut **status sebenarnya** menjadi tiga kelompok: *Perlu dikerjakan* (kartu), *Menunggu hadiah* (baris ringkas + tombol Klaim), dan *Riwayat* (baris ringkas dengan XP, dimensi, waktu, status, dan tombol buka rincian). **Form bukti dikeluarkan dari kartu** dan hanya muncul sebagai panel saat pengguna menekan \"Kerjakan & kirim bukti\" atau \"Lihat rincian misi\" — jadi tidak ada lagi kartu yang ikut memanjang karena tetangganya punya form panjang. Deskripsi misi di kartu menjadi **ringkasan dua baris**, sedangkan teks lengkapnya ditampilkan di dalam panel bukti. Kartu tarot harian menjadi **satu baris pendek** (gambar kecil + teks, detail dibuka dengan tombol) dan tidak ditampilkan bila hari itu belum ada kartu. Pada panel Lima Dimensi, angka tiap dimensi diletakkan **tepat di samping label** (bukan di ujung bilah yang panjang) sehingga kelima nilai sejajar dan mudah dibandingkan, dan kanvas radar 260 → 300 px dengan jari-jari 100 → 108 dari 150 supaya bidang segilimanya benar-benar mengisi kanvas. `backdrop-filter: blur(10px)` dihapus dari `.panel` karena latar halaman sudah rata (pengaburannya tidak terlihat) tetapi setiap panel tetap memakan satu lapisan kompositor. Panel bukti dilepas dari `framer-motion`/`AnimatePresence` dan memakai animasi CSS: **alasannya bug nyata** — saat tab tidak terlihat, `requestAnimationFrame` berhenti sehingga animasi keluar tidak pernah selesai dan panel bisa tertinggal menutupi layar; dengan CSS panel langsung dilepas dari halaman saat ditutup | Audit pemilik produk: dashboard boros ruang, dan penekanannya — *\"jangan sekadar memperkecil padding semua komponen. Akar masalahnya adalah struktur informasi dan perilaku layout. Jika struktur kartu misi tetap salah, memperkecil padding hanya akan membuat versi kecil dari masalah yang sama.\"* Karena itu yang diubah adalah pengelompokan dan perilaku layout; aturan streak, XP, level, klaim, kontrak API, dan backend **tidak disentuh** |
| 67 | **Sesi tidak lagi terputus saat berpindah halaman** | Penyegaran token dipindah ke **`src/proxy.ts`** (Next 16) dan dijalankan **sebelum** halaman digambar, lalu token barunya dititipkan ke permintaan yang sedang berjalan lewat header internal — bukan disegarkan setelah halaman selesai dirender. Halaman yang dijaga ditambah menjadi sepuluh (`/dashboard`, `/quests`, `/profile`, `/settings`, `/codex`, `/leaderboard`, `/mail`, `/admin`, dll). Cookie hanya dihapus bila penyegaran **benar-benar ditolak** (`ditolak || !refresh`), bukan hanya karena access token sudah lewat 15 menit | Pemilik produk melaporkan: *\"ketika saya sudah login, dan berpindah ke halaman landing page, itu akun saya malah terlogout dan harus melakukan login ulang\"*. Akarnya: halaman beranda tidak ikut dijaga proxy sehingga access token 15 menit yang sudah habis membuat halaman beranda menganggap pengunjung belum masuk |
| 68 | **Tipografi & footer dirapikan** | **Black Ops One** dipakai **hanya** untuk frasa pembuka beranda (\"Ubah hidup nyata menjadi sebuah permainan\"), selebihnya **Poppins**; keduanya dihosting sendiri oleh Next.js (`display: "swap"`) dan variabelnya dipasang di `<html>` karena tema Tailwind membacanya dari `:root`. Judul dibuat **satu warna** (putih) — bukan dua warna seperti sebelumnya — dan ukurannya diturunkan (`lg:text-4xl` → `xl:text-4xl`) supaya tidak pecah baris. **Footer** ditata ulang: teks \"dibuat untuk Traspac Competition 2027\" dan \"Next.js · Go · PostgreSQL · AI multi-penyedia\" **dihapus**, diganti **\"dibuat oleh aruthtale\"**; di ponsel kisi footer tetap dua kolom dengan kolom tautan rata kanan sehingga tidak lagi menumpuk di kiri | Permintaan pemilik produk, termasuk *\"dibagian judul hindari pewarnaan 2 warna seperti itu, terlihat ai, jika ingin putih saja\"* dan *\"footer ketika ukuran hp sangat jelek, lebih pada bagian kanannya terasa kosong\"* |
| 69 | **Halaman Misi dirapikan menurut audit tampilan** | Tiga hal yang diminta: kartu lebih ringkas, area saringan di ponsel lebih pendek, dan tindakan pada misi berkala lebih sederhana. (a) **Satu struktur kartu untuk semua jenis misi** — lencana XP **menempel pada judulnya** (bukan didorong ke ujung kanan), ringkasan dua baris, **satu baris keterangan** (dimensi · jenis · kemajuan laporan), bilah kemajuan tipis (hanya misi berkala), lalu **satu tombol**. Garis pemisah di dalam kartu dihapus dan kartu memakai permukaan `.panel-soft` (tanpa garis ungu tegas); tinggi kartu berkala vs harian kini berselisih **12 px**, dulu **82–101 px**. (b) **Satu aksi utama per keadaan**: selama laporan harian belum cukup tombolnya **"Laporan hari ini"**, setelah cukup berganti menjadi **"Kerjakan & kirim bukti"** (bila hari itu belum melapor, muncul satu tombol sekunder bergaris). Tidak ada tombol yang dihapus — hanya urutannya yang menjadi jelas; aturan server (penyelesaian dijawab **422** bila laporan belum cukup) tidak disentuh. (c) **Saringan satu baris** di semua ukuran: di ponsel stripnya **bisa digeser ke samping** dengan ujung kanan **memudar** sebagai penanda, dan tombol **"Buat misi dengan AI"** pindah ke **baris judul** (di layar lebar ia kembali ke baris saringan). Area di atas misi pertama turun **285 → 194 px** (360 px) dan **181 → 153 px** (1440 px); tinggi halaman Misi turun **8–17 %**. Bilah kemajuan dilepas dari `framer-motion` menjadi transisi CSS supaya nilainya sudah benar sejak gambar pertama dan tetap beranimasi saat berubah | Audit pemilik produk: *"halaman Misi tidak membutuhkan dekorasi baru. Ia membutuhkan struktur yang lebih efisien"* — prioritasnya kartu lebih ringkas, area saringan ponsel lebih pendek, dan tindakan misi berkala lebih sederhana. XP, status misi, validasi bukti, progres laporan, proses klaim, kontrak API, dan skema basis data **tidak diubah** |
| 70 | **Tombol "Buat misi dengan AI" dibatasi satu kali sehari** | Jatah ditegakkan **di server**, bukan di antarmuka: `POST /quests/refresh` memeriksa lebih dulu apakah hari itu sudah dipakai lewat kueri `MisiAiHariIni`, lalu menjawab **429** beserta waktu jatah kembali (`TengahMalamBerikutnya`) bila sudah habis — jadi memanggil API berkali-kali pun tidak bisa menembusnya. Penandanya kolom baru `arutha_quest_log.sumber` bernilai `'ai'` (tanpa tabel tambahan), dan perhitungan harinya memakai zona **Asia/Jakarta** supaya pergantian harinya serentak dengan tarot, laporan harian, dan kedaluwarsa misi. `GET /me` mengirim `misi_ai {boleh, berikutnya}` sehingga tombolnya tahu keadaannya tanpa permintaan tambahan: begitu jatah habis tombolnya **mati** dan berlabel **"Jatah AI habis"** dengan keterangan waktu kembali | Permintaan pemilik produk: *"untuk tombol buat misi dengan ai, itu hanya bisa di gunakan 1 kali sehari, jadi hitungannya perhari"* |
| 71 | **Misi yang tidak dikerjakan melahirkan satu misi tambahan yang ringan** | Misi harian yang terlewat ditandai `expired` dan dimensinya turun seperti biasa (#50), lalu dibuat **paling banyak SATU** misi tambahan (`sumber = 'penalti'`) — dipilih deterministik (`ORDER BY md5(judul ‖ hari) LIMIT 1`) supaya tidak menumpuk, dengan batas **satu penalti per dimensi per sapuan**. Isinya dari `content/misi_tambahan.go`: **XP 15**, selesai sekitar **5 menit**, tanpa alat, dan dimensinya mengikuti misi yang terlewat. **Hukumannya tidak berantai**: misi tambahan yang terlewat **tidak** menurunkan dimensi lagi dan **tidak** melahirkan penalti baru — tujuannya mendorong, bukan menekan. Sapuan hanya berjalan bila memang ada misi harian yang terlewat | Permintaan pemilik produk: *"ketika misi tidak di kerjakan akan mendapatkan sebuah misi tambahan, yaa ibaratnya hukuman karena tidak mengerjakan misi, tapi buat misi itu tidak berat agar si pengguna tetap nyaman dan tidak stress ketika mengerjakannya"* |
| 72 | **Papan peringkat punya dua mode tampilan** | Bawaannya **10 Besar + posisi sendiri**: sepuluh baris teratas, lalu bila pengguna berada di luar daftar, barisnya **disematkan di bawah** dengan pemisah "posisimu" (nomor peringkat dan total peserta). Pilihan kedua **1–100** menampilkan sampai seratus baris dalam **satu daftar**. Nomor peringkat tetap dihitung di Go dengan urutan yang **identik** antara daftar dan posisi sendiri (skor → level → XP → id sebagai pemecah seri), dan kueri `PeringkatSaya` hanya dijalankan bila pengguna tidak ikut terambil sehingga jalur biasanya tetap **satu perjalanan** ke database. Di antarmuka, `batas` ikut menjadi bagian kunci simpanan supaya berpindah mode tidak menampilkan hasil mode sebelumnya | Permintaan pemilik produk: *"default nya adalah melihat top ten dan juga diri kamu di posisi berapa, dan satu pilihan lagi melihat 1-100"* |
| 73 | **Warna enam kategori peringkat disebar agar mudah dibedakan** | Kuning-oranye HARTA lama (`#fbbf24`) nyaris kembar dengan emas Arutha/Level sehingga sulit dibedakan sekilas → dipindah ke **hijau limau `#a3e635`**, dan lencana **rentetan hari** dipindah ke variabel khusus **`--color-streak`** (oranye api) supaya tidak pernah tertukar dengan warna dimensi mana pun. Enam titik kategori kini berada di keluarga warna berbeda — emas (Level), ungu (JIWA), merah jambu (RAGA), hijau limau (HARTA), biru langit (ILMU), hijau zamrud (KARMA) — dan titik warnanya **selalu tampil**, termasuk saat tabnya belum dipilih, sehingga enam pilihan langsung terbaca sebagai enam hal berbeda | Permintaan pemilik produk: *"warna dari masing masing Level / Jiwa / Raga / Harta / Ilmu / Karma sesuaikan agar tidak terlalu pusing ketika memilih"* |
| 74 | **Setiap halaman punya tutorialnya sendiri, dan hanya muncul sekali** | Tabel baru `arutha_tutorial (user_id, halaman)` dengan `UNIQUE (user_id, halaman)`; `POST /me/tutorial` menerima `{halaman}` dan **mengabaikan nama halaman yang tidak dikenal** (dianggap `dashboard`) supaya penandanya tidak bisa dipakai menulis halaman sembarangan. `GET /me` mengirim peta `tutorial` per halaman. Enam halaman diperkenalkan sendiri-sendiri — **Dasbor (7 langkah), Misi (4), Peringkat (4), Kodex (4), Pendamping (6), Karakter (4)** — masing-masing dengan sorotan dan balon yang menempel pada bagian yang sedang dibahas; khusus **Pendamping, The Arbiter dan Soul Guard dijelaskan satu per satu**. Daftar halaman di sisi web (`HALAMAN_TUTORIAL`) menjadi sumber tunggal dan kembaran daftar di server; halaman yang belum disebut server dianggap belum diperkenalkan; dan menutup tutorial di satu halaman **tidak** ikut menutup halaman lain. Penandanya idempoten (`ON CONFLICT DO NOTHING`), kolom lama `tutorial_at` tetap diisi saat dasbor selesai agar data lama tetap terbaca, dan tawaran ditahan agar tidak muncul ulang walau halaman sempat digambar ulang | Permintaan pemilik produk: *"saya ingin di setiap Dashboard / Misi / Peringkat / Codex / Pendamping / Karakter saya itu ingin setiap halaman punya tutorial nya sendiri ... ketika pertama kali menggunakan langsung di berikan tutorial, dan ingat hanya sekali"* |

| 75 | **Kamus Istilah pindah ke Kodex; Pengaturan hanya menyisakan pintasan** | Daftar istilah dulu diletakkan di **paling bawah halaman Pengaturan**, sehingga orang lain — terutama pengguna ponsel — hampir tidak pernah menemukannya. Lebih dari itu, ternyata ada **dua daftar** yang dirawat terpisah: satu di Pengaturan (16 entri) dan satu di Codex → Istilah (16 entri) dengan **isi yang berbeda**, dan daftar di Pengaturan masih menjelaskan hal yang **sudah tidak ada di Arutha** (Oracle, Ascension Phase, Decay) sehingga justru membingungkan. Sekarang hanya ada **satu rumah**: **Codex → Istilah** (18 entri — ditambah **The Arbiter** dan **Soul Guard**), sementara Pengaturan menyisakan **satu pintasan** selebar kartu yang sekali ketuk membuka bagian itu. Tautan memakai **`/codex?bagian=glosarium`** supaya langsung mendarat di bagian yang dimaksud, dan nama bagian yang tidak dikenal **diabaikan** (kembali ke tab pertama) sehingga tautan lama tidak pernah rusak. Berkas penjelasan istilah di sisi web (`lib/terms.ts`) dipangkas menjadi **hanya istilah yang benar-benar muncul sebagai kata di antarmuka** (13) untuk tooltip di tempat, dengan komentar penunjuk ke satu daftar itu | Permintaan pemilik produk: *"untuk kamus istilah lebih baik pindahkan ga sih, jika taruh di setting terutama paling bawah akan sangat sulit untuk orang lain lihat, terutama pada pengguna mobile"* |


| 76 | **Dasbor admin dirapikan menurut audit tampilan — berkelompok, bukan sepuluh kartu setara** | Sepuluh kartu angka yang semuanya sama penting diganti **tiga kelompok**. **(a) Peserta** — empat kartu (total pengguna, aktif 7 hari, daftar 7 hari, rata-rata level) yang **selalu selebar sama**: dulu dua kartu terakhir berada di kisi terpisah sehingga lebarnya **dua kali** kartu lain (546 px vs 267 px), kini di ponsel dua kolom dan di layar lebar empat kolom dengan lebar seragam. **(b) Misi** — satu panel berisi **bilah bertumpuk** empat keadaan (berjalan / menunggu klaim / diklaim / terlewat) yang jumlahnya **sama dengan total misi**, jadi pembaca bisa menjumlahkannya sendiri; sebelumnya empat angka itu tercerai di kartu berbeda sehingga harus ditaksir. **(c) Aktivitas lain** — kartu tarot, ganti nama, dan surat belum dibaca menjadi **tiga baris keterangan ringkas**, bukan kartu setengah lebar. Angka yang menempel di kartu yang salah dipisah: jumlah kartu tarot tidak lagi menjadi keterangan kartu "Laporan harian" — laporan harian pindah ke panel Misi karena ia syarat misi berkala (#48). Label **"selesai" diganti "Menunggu klaim"** karena statusnya `completed`: bukti sudah lolos tetapi XP belum diambil, sehingga "0 selesai" di samping "14 diklaim" tidak lagi terbaca seolah bertentangan. **Rasio ditambahkan** pada kartu yang pembaginya memang diketahui — perkenalan (11 dari 11) dan aktif 7 hari (10 dari 11) — sebagai bilah tipis, karena angka telanjang tidak memberi tahu besar kecilnya. Teks kepala diperbaiki: tidak lagi menjanjikan **"keadaan mesin AI"** yang kartunya sudah dihapus di #61. Baris pengguna dipadatkan: nama **tidak lagi terpotong** (membungkus bila panjang) dan "aktif" + "gabung" jadi **satu baris**; lima dimensi tetap muncul di layar lebar. Terukur di peramban: blok angka @360 px **1.021 → 322 px** (−68 %), tinggi halaman @360 px **3.134 → 2.548 px** (−19 %), tinggi baris pengguna @360 px **±110 → 75–93 px**, lebar kartu seragam di semua lebar uji (233 px @1024, 267 px @1280+), tanpa geser horizontal, tanpa teks terpotong. Tidak ada angka yang hilang, tidak ada data contoh, dan **tidak ada perubahan API maupun skema basis data** | Audit pemilik produk atas halaman admin: sepuluh angka yang sama pentingnya membuat tidak ada satu pun yang menonjol, dua kartu terakhir selebar dua kali kartu lain, dua angka tak berhubungan berbagi satu kartu, dan "selesai" vs "diklaim" membingungkan. Yang diubah **pengelompokan, rasio, dan label** — bukan paddingnya |
| 77 | **Rasi bintang & arketipe naik ke bawah judul halaman Karakter** | Panel **Identitas** — rasi bintang, arketipe, dan kedua tombol penjelasannya — pindah dari bagian paling dasar halaman ke **tepat di bawah judul**, dan kalimat pengantar *"Level, pengalaman, dan lima dimensi kehidupanmu."* **dihapus** karena hanya mengulang apa yang sudah terpampang (#62). Urutan halaman jadi: identitas, kartu karakter, ringkasan angka, bakat, lima dimensi, lalu riwayat perubahan | Permintaan pemilik produk: bagian itu terlewat ketika duduk di bawah, padahal rasi dan arketipe justru yang membedakan satu karakter dari yang lain — alasan yang sama seperti waktu bakat dinaikkan ke atas |
| 78 | **Beranda ditata ulang total mengikuti referensi tata letak; warna aksi tetap violet** | Susunan beranda diganti mengikuti tata letak referensi yang dikirim pemilik produk. **(a) Pembuka dua kolom** — teks di kiri (7/12) dengan label kecil, judul, satu paragraf, dan dua tombol; blok contoh aplikasi di kanan (5/12) sebagai satu-satunya bidang besar di bagian atas. **(b) Lima dimensi jadi kisi berselang** — lima baris berpemisah garis diganti **kisi 3 kolom × 2 baris** yang kolomnya digeser turun-naik (kolom tengah 64 px, kolom kanan 32 px) sehingga tepinya tidak rata seperti susunan bata; petak keenam diisi catatan singkat *"cara membacanya"* supaya tidak ada lubang di kanan bawah. **(c) Fitur jadi dua kolom** — teks pengantar sempit di kiri (5/12), enam butir fitur di kanan (7/12), tiap butir hanya ikon berbingkai tipis + judul + keterangan (tanpa kotak). **(d) Cara kerja** tetap tiga kolom berpemisah garis, dan **ajakan akhir** jadi satu panel terpusat. Seluruh bagian dipisah **garis rambut 1 px**, bukan kotak berwarna. **Palet beranda** memakai token baru yang hanya berlaku di halaman ini: kanvas `#0b0a16`, permukaan `#14122a`, teks sekunder `#a9a4d4`, judul gading `#f4f1e9`, label kecil emas redup `#c6a463` — **tombol tetap violet `#8b5cf6` dengan teks putih** (aturan lama: warna aksi tidak boleh kuning/emas/amber, satu aksi satu warna). Cahaya latar bergerak (`aurora-hidup`, tiga titik violet yang mengambang) **dihapus** karena melanggar aturan "tanpa gradien & tanpa glow" dan sudah tidak dipakai lagi setelah halaman ini ditulis ulang | Permintaan pemilik produk: *"gunakan referensi yang ini layoutnya, jadi perubahan total untuk layout… atau kamu bisa menggunakan campuran warna deep indigo, royal indigo, soft indigo, ivory, muted gold untuk bagian landing page nya"* — tata letaknya diambil dari referensi, warnanya dicampur: kanvas dan permukaan digeser ke indigo, judul ke gading, label kecil ke emas redup, sedangkan warna tombol tidak diubah |
| 79 | **Beranda ditulis ulang mengikuti geometri yang diukur dari piksel referensi** | Rombakan beranda pertama belum cukup: yang ditiru baru bagian bawah, sementara bilah atas, bentuk kotak, dan seluruh kerangkanya belum mirip gambar yang dikirim. Karena itu beranda ditulis ulang mengikuti **geometri yang diukur dari piksel** `References_arutha/Landingpage_references.jpeg` (gambar ternyata **wireframe potret**; kartu mockup ≈ **608 × 880 px**, bukan lanskap 1080 × 1080). **(a) Bilah atas berbentuk pil** — lambang di dalam pil, empat tautan (Lima Dimensi · Fitur · Cara Kerja · Codex), pil tombol *Mulai gratis*, lalu satu lingkaran di ujung kanan. **(b) Pembuka** dengan judul bertingkat dan blok contoh aplikasi di kanan. **(c) Kisi lima dimensi 3 × 2 bersudut membulat** — penanda angka kecil di kanan atas, huruf besar di kiri bawah, judul serta keterangan di bawah; petak keenam diisi catatan *"Cara membacanya"* berpola sama supaya tidak ada lubang di kanan bawah. **(d) Tiga kotak langkah bertingkat** (0 / +160 / +40 px). **(e) Panel ajakan akhir** dengan satu tombol pil violet. **Sudut membulat besar** menggantikan aturan lama 4 px untuk beranda — aturan bentuk lama diperbarui atas izin pemilik produk; aturan lain tetap (tanpa gradien, glow, emoji, kartu-dalam-kartu, bayangan jatuh). Cara mengukur ikut berubah: **deskripsi gambar tidak lagi dipakai untuk mengukur** karena terbukti tidak konsisten — geometri diambil dari piksel dengan skrip Python |
| 80 | **Bilah atas halaman dalam jadi satu pil; halaman Karakter jadi tiga kolom kartu** | Bilah atas aplikasi berubah dari bilah rata berbingkai bawah menjadi **satu bilah pil** yang mengambang — tombol laci (layar sempit), lambang di dalam pilnya sendiri, butir menu sebagai pil, lalu pil rentetan hari dan dua lingkaran (surat & pengaturan) di ujung kanan — berlaku di **semua halaman**. Halaman Karakter berubah dari tumpukan satu kolom menjadi **tiga kolom kartu**, dan tiap kolom **menumpuk kartunya sendiri** — bukan kisi yang memaksa kartu sebaris sama tinggi, karena itu menyisakan rongga kosong di dalam kartu. Kartunya dibagi supaya tinggi ketiga kolom berimbang: *Identitas · Profil · Bakat* / *Ringkasan angka · Lima Dimensi* / *Riwayat · Perkembangan*; panel **Lima Dimensi dipecah** jadi *Lima Dimensi* + *Perkembangan* supaya tidak ada kartu yang menjulang jauh lebih tinggi daripada tetangganya, dan panel Identitas serta Ringkasan angka turun jadi **dua kolom di dalam kartunya**. Terukur: lebar kolom **357 px** seragam, tinggi kolom **720 px** (isi 718 / 653 / 720 px), sudut kartu **20 px**, tanpa geser horizontal pada **390 px (390 = 390)** dan **1440 px** |
| 81 | **Animasi dipakai hemat — hanya `transform` + `opacity`, sekali jalan, dan menghormati "kurangi gerak"; rel misi memakai geser-snap bawaan peramban** | Pustaka animasi **tidak ditambah**: `framer-motion` sudah dipakai 13 komponen dan chunk-nya sudah ikut terkirim di beranda, sedangkan paket `motion` adalah **nama baru pustaka yang sama** — memasang keduanya berarti dua lapis animasi di satu halaman. `npx motion-ai` resmi tetapi **bukan runtime situs** (nol pengaruh ke bundel), jadi tidak dijalankan. Komponen **"Ring"** dari Galeri Motion UI **ditolak** karena berbayar (Motion+) dan menyembunyikan 4–5 dari 6 misi; sebagai gantinya bagian *Misi yang perlu dikerjakan* di Dasbor menjadi **rel geser `scroll-snap` bawaan peramban** — 0 byte tambahan, tanpa JavaScript per frame, tetap bisa digeser jari/roda/papan ketik, ditambah tombol panah dan titik penanda. Contoh `motion.dev/examples/vue-line-graph` **tidak dipakai apa adanya** (itu Vue + Motion+); yang diambil idenya: garis grafik **tergambar** (`pathLength` 0 → 1) lalu titik ujungnya menyusul, pada SVG yang sudah ada. Beranda mendapat animasi hemat: tiap bagian **muncul** saat masuk layar, angka **menghitung naik**, bilah **tumbuh** (`scaleX`). Aturan animasi yang dikunci: hanya **`transform` + `opacity`** (berjalan di kompositor, bukan mesin tata letak), **sekali jalan** (`once`), **tidak ada animasi yang mengikuti gulir**, tidak ada `width`/`height`/`top`/`margin` yang dianimasikan, dan perangkat **"kurangi gerak"** dihormati lewat hook sendiri `useKurangGerak` — nilai `false` pada render pertama lalu dibetulkan di efek sebelum cat pertama, karena hook bawaan `useReducedMotion` membaca media query **saat render** sehingga HTML server dan render klien bisa berbeda. Angka yang beranimasi **tidak** memakai state React: `animate()` menulis langsung ke simpul teks, jadi tidak ada render ulang 60×/detik, dan nilai akhirnya tetap ada di HTML server (terbaca tanpa JavaScript). Terukur pada build produksi (jumlah berkas yang benar-benar terkirim, terkompresi): beranda **14 berkas JS 256,0 KB + 1 CSS 13,9 KB = 270,0 KB → 15 berkas JS 261,3 KB + 1 CSS 14,2 KB = 275,5 KB** (delta **+5,5 KB / +2,0 %**); Dasbor **297,1 → 297,2 KB** dan Masuk **297,1 → 297,2 KB** (praktis nol); Karakter **291,9 → 297,3 KB**; chunk `framer-motion` (**47,0 KB**) **sudah ada di kedua versi**, jadi animasinya tidak menambah pustaka baru |
| 82 | **Seluruh gradien, glow, dan kilau dihapus — aplikasi kini benar-benar rata** | Aturan "tanpa gradien, glow, bayangan jatuh" sudah lama dikunci, tetapi masih ada sisa dari masa sebelumnya. Semuanya dibersihkan di satu pass: **(a) `.aurora`** — tiga `radial-gradient` yang menjadi latar lima halaman (Masuk, Daftar, tidak-ditemukan, gerbang aplikasi, perkenalan) **dihapus**, latarnya kini warna rata dari token; **(b) `.panel-glow`** — bayangan cahaya ungu di tujuh tempat (Masuk, Daftar, tidak-ditemukan, perkenalan, layar tunggu analisis, cek kondisi Pendamping, papan peringkat) **dihapus**, termasuk properti `glow` pada komponen `Panel` yang ternyata tidak dipakai siapa pun; **(c) `.shimmer`** dan `@keyframes arutha-shimmer` — kilau berjalan di punggung kartu tarot **dihapus**, punggungnya kini permukaan rata; **(d) bilah kemajuan level** di Dasbor berubah dari gradien violet ke **violet rata `#8b5cf6`**; **(e) punggung kartu tarot** berubah dari gradien radial ke **permukaan rata**; **(f) sorotan hover baris misi** berubah dari gradien emas tipis ke **sorotan rata `hover:bg-white/5`** (sesuai konvensi 13 pemakaian lain). Terukur dengan `getComputedStyle` menyapu seluruh elemen di 12 halaman: **0 gradien, 0 filter, 0 bayangan teks, 0 `backdrop-filter` pada panel**; `box-shadow` yang tersisa hanya **cincin 1 px** (bukan bayangan jatuh), dan `backdrop-filter` hanya ada di **latar dialog yang muncul sesaat** (toast, sorotan tutorial, laci menu) yang memang perlu memisahkan diri dari isi di belakangnya. Tanpa geser horizontal pada **360 / 768 / 1280 px** di ketujuh halaman dalam (Misi, Peringkat, Codex, Pendamping, Pengaturan, Bakat, Surat) maupun halaman masuk. **Halaman-halaman itu tidak ditata ulang menjadi tiga kolom** seperti Karakter: setelah diukur, ketujuhnya sudah rapi (satu panel dengan baris berpemisah garis rambut, bukan deretan kotak), jadi yang dibutuhkan memang hanya pembersihan warna, bukan perombakan susunan |
| 83 | **Halaman Masuk & Daftar dirapikan mengikuti rancangan Stitch, dan berpindah di antara keduanya memakai transisi di tempat** | Rancangannya dibuat lewat **Stitch CLI** pada proyek Arutha (`16876509531731597735`): layar *Arutha - Masuk* (`0076ce8ac17b…`) dan *Arutha - Buat Karakter Baru* (`11ca59e6c2ae…`). Yang diadopsi adalah **strukturnya**: satu kartu **420 px**, lambang dan nama **sebaris di tengah** (dulu lambang besar `h-14` bertumpuk di atas judul), judul + subjudul, kolom isian, tombol utama, pemisah *"atau"*, tombol Google, satu catatan, lalu **garis rambut** sebelum baris pindah halaman, dan *"← Kembali ke beranda"* di bawah kartu. **Tipografinya tetap milik aplikasi** (Poppins): Stitch memakai Geist beserta label huruf besar berfont mono yang tidak dipakai di halaman mana pun, jadi tidak diadopsi supaya halaman masuk tidak terasa seperti halaman yang berbeda. Kalimat yang mengulang dihapus — catatan *"Setelah mendaftar, kamu langsung masuk ke 10 pertanyaan perkenalan…"* dibuang karena subjudulnya sudah mengatakan hal yang sama. Tombol Google berubah dari **pil** menjadi **persegi membulat** (`shape: "rectangular"`) supaya seragam dengan seluruh antarmuka. **(2) Berpindah Masuk ↔ Daftar tidak memuat ulang halaman**: satu kartu yang sama, hanya bagian isinya yang berganti dengan **animasi masuk 0,28 detik**, lalu alamatnya diperbarui lewat `history.pushState` — jadi tautan `/login` dan `/register` tetap benar, tombol kembali peramban tetap bekerja, dan **email serta kata sandi yang sudah diketik tidak hilang**. **(3) Satu bug ditemukan dan diperbaiki**: tombol Google (div milik Google sendiri) memakai lebar tetap hasil pengukuran pertama dan tidak mau menyusut, sehingga kartu tidak bisa mengecil — pada 360 px halaman bisa digeser mendatar **60 px**. Sekarang lebarnya dihitung dari lebar wadah yang tersedia (dibatasi 200–400 px, batas yang diterima Google), digambar ulang lewat `ResizeObserver` setiap kali wadahnya berubah, dan wadahnya memakai `min-w-0` + `overflow-hidden`. **Terukur**: kartu **420 px** di ≥768 px, **328 px** di 360 px, **358 px** di 390 px; muat segar di 360 px luapan **0**; jendela dikecilkan 1280 → 360 px luapan **0** (sebelumnya 60); tanpa geser horizontal di 360 / 768 / 1280 px; audit `getComputedStyle` halaman masuk **0 temuan**; `tsc` 0 galat, `eslint` bersih |
| 84 | Reroll gratis sekali per akun | Setiap akun — termasuk akun lama, karena kolomnya berisi bawaan **1** — mendapat **satu kali mengganti KETIGA kartu undian sekaligus**, sebagai hadiah setelah mendaftar. Tidak hangus: tersimpan sampai dipakai di undian mana pun (undian pertama baru terbuka di level 2). Dipakai lewat `POST /talents/reroll`; jatahnya kolom `arutha_user.reroll_bakat` (bukan dihitung dari riwayat), dipotong lewat kueri bersyarat `reroll_bakat > 0` supaya dua tab tidak bisa memakai satu hadiah dua kali. Kartu pengganti diundi dari bakat yang belum dimiliki **dan** ketiga kartu lama, dan hitungan tukar per kartu direset | Reroll satu kartu sudah ada (per kartu, per level); hadiah pendaftaran yang terasa berbeda harus mengganti seluruh tangan — tapi cukup sekali supaya tidak jadi jalan mengundi ulang sampai dapat Legendaris |
| 85 | **Beralih Daftar ↔ Masuk dianimasikan, bukan sekadar berganti** | Satu kartu yang sama, isinya diganti lewat `AnimatePresence mode="wait"`: isi lama **turun sambil memudar (12 px ke bawah, 0,24 detik)**, lalu isi baru naik. Tanpa `AnimatePresence` isi lama hilang seketika sehingga yang terasa hanya konten baru muncul, bukan berpindah. Kuncinya `mode`, jadi pindah halaman sungguhan ke `/login` atau `/register` **tidak** ikut dianimasikan (animasi hanya untuk peralihan di dalam kartu, yang memang memakai `history.pushState`). Tombol pindah halaman tetap di luar blok animasi supaya pintunya tidak ikut hilang | Sebelumnya hanya ada animasi masuk, tidak ada animasi keluar; perpindahan terasa kaku walau strukturnya sudah benar (#83) |
| 86 | **Judul beranda memakai Poppins, bukan Black Ops One** | Kalimat *"Ubah hidup nyata menjadi sebuah permainan"* (h1 beranda) sebelumnya satu-satunya tempat yang memakai `font-tagline` (Black Ops One); sekarang memakai `font-sans` = **Poppins**, sama seperti seluruh antarmuka | Keputusan #68 hanya menetapkan Black Ops One untuk frasa pembuka; setelah itu judul ini dibiarkan memakai Black Ops One dan hasilnya tidak seragam dengan sisa halaman |
| 88 | **Jatah "Buat misi dengan AI" dipisah per jenis: harian, mingguan, bulanan** | `MisiAiHariIni` (satu jatah untuk semua jenis) diganti `JatahMisiAi` yang mengembalikan tiga keadaan: **harian terpakai = satu misi AI berjenis `daily` hari ini**, **mingguan = satu misi `weekly` sejak Senin**, **bulanan = satu misi `monthly` sejak tanggal 1**. `GET /me` mengirim `misi_ai` sebagai tiga penanda + tiga waktu kembali; jalur lama (tombol sekali tekan, tanpa `jenis`) memakai jatah **harian**. Server memeriksa jatah **sebelum** menulis, jadi satu misi mingguan tidak lagi memakan jatah harian. Dua pembantu waktu ditambahkan: `AwalMingguBerikutnya` (Senin 00.00, bukan "besok") dan `AwalBulanBerikutnya` (tanggal 1) | Terbukti lewat API: setelah satu misi `weekly`, `misi_ai.harian` tetap `true`; `daily`, `weekly`, `monthly` masing-masing 429 pada pemakaian kedua; `jenis` ngawur 400 |
| 89 | **Kabar saat admin mengubah XP atau mengirim surat — tanpa menyegarkan halaman** | `useMe` menyegar dari 60 detik menjadi **15 detik** (satu kueri profil ringan), dan hook baru `usePantauAdmin` — dipasang **sekali** di `AppShell`, mendengarkan cache React Query — mengangkat satu toast saat **XP berubah** ("+40 XP dari admin · sekarang 40 XP (tingkat 1)") atau **surat belum dibaca bertambah** ("Surat baru dari admin"). Hook itu tidak menambah permintaan: ia membaca cache yang `useMe` perbarui. Angka di bilah atas (XP, lencana surat) ikut berubah sendiri | Tanpa ini hadiah admin hanya terlihat setelah pengguna menyegarkan halaman; angka yang berubah diam-diam mudah dilewatkan |
| 87 | **Bilah navigasi bawah juga tampil di ponsel (web), bukan hanya di aplikasi Android** | Penjaga `NavBawah` berubah dari `NATIVE` menjadi `NATIVE || layarKecil` (ambang 768 px, dibaca `useLayarKecil`), dan laci menu di bilah atas **dilepas** di ponsel (tombolnya, panelnya, dan ruang bawah `pb-28` ikut menyesuaikan) supaya satu halaman tidak punya dua jalan menuju tempat yang sama. Teks langkah tutorial menu menyesuaikan: kalimat yang sama dipakai untuk Android dan ponsel web (menu di bilah bawah), kalimat laci hanya untuk layar lebar | Di ponsel ibu jari bekerja di setengah bawah layar; lima halaman yang paling sering dibuka sebelumnya hanya bisa dibuka lewat laci di bilah atas |

## 13.2 Masih Terbuka (Bahas Menyusul)

Tidak ada keputusan besar yang tersisa — **semua sudah dikunci di §13.1.** Sisa yang bersifat detail (daftar istilah yang perlu disederhanakan, desain widget, tata letak tablet) dibahas sambil implementasi (lihat §13.3).

## 13.3 Bahan Brainstorming (Detail Sambil Implementasi)

- **Desain tur:** urutan langkah tur & elemen mana yang disorot lebih dulu.
- **Teks tooltip:** kalimat penjelasan singkat untuk tiap istilah (acuan di §15.7).
- **Tata letak tablet:** penyesuaian khusus tablet (mis. kolom ganda / sidebar).
- **Fitur pembeda:** fitur apa yang membuat juri berkata "wow" (mis. AI yang benar-benar menemani belajar/koding)?
- **Widget (nanti):** widget Android apa yang paling berguna (misi hari ini, streak, mood)?
- **Kesehatan mental (Soul Guard):** seberapa jauh dikembangkan & bagaimana menjaga etikanya?

---

# 14. Risiko

| # | Risiko | Dampak | Usulan Mitigasi |
|---|---|---|---|
| R1 | Waktu pembangunan melebihi tenggat lomba | Karya tidak lengkap | Kerjakan bertahap; pastikan versi "cukup baik" selalu bisa disubmit |
| R2 | Ada fitur yang belum selesai saat tenggat | Fitur tidak lengkap | Daftar fitur sebagai checklist; uji tiap fitur secara berkala |
| R3 | Multi-provider AI lebih rumit dari perkiraan | Bug/lambat | Mulai dari 2 penyedia dulu; tambah Grok menyusul |
| R4 | Biaya API AI saat demo | Biaya membengkak | Cache agresif + rate limit + mode mock |
| R5 | Next.js static export vs Capacitor tidak mulus | Android gagal | Uji build Android lebih awal (jangan di akhir) |
| R6 | Beban QA paralel (1–4) | Lambat/macet | Uji beban (load test) sebelum final |
| R7 | Kunci rahasia tak sengaja ter-commit | Keamanan & nilai turun | `.gitignore` + pemindaian rahasia sebelum submit |
| R8 | Data kesehatan mental (Soul Guard) sensitif | Risiko etika | Kebijakan privasi, disclaimer, protokol krisis |

---

# 15. Pengalaman Pengguna & Panduan untuk Orang Awam

Arahan penting dari pemilik produk: **tidak perlu menambah mekanik game baru.** Fokusnya adalah **menyempurnakan tampilan & pengalaman** agar Arutha (a) layak dinilai di lomba, dan (b) nyaman dipakai sehari-hari — terutama oleh **orang awam**.

## 15.1 Prinsip: Fokus ke Fungsi, Bukan Menegaskan Fitur

- Jangan "memamerkan fitur"; tunjukkan **manfaat nyata** bagi pengguna.
- Setiap layar harus jelas menjawab: *"apa gunanya ini buat saya?"*
- Jangan biarkan jargon RPG membingungkan orang awam — setiap istilah diberi penjelasan singkat (lihat §15.7).

## 15.2 Panduan Setelah Masuk — Tur Interaktif (Seperti Game Pertama Kali)

- Setelah pengguna pertama kali masuk (setelah onboarding), tampilkan **tur interaktif yang mengarahkan langsung** ke elemen satu per satu — persis seperti game saat pertama kali dimainkan (menyorot tombol/menu, meminta pengguna mencoba aksi kecil).
- Tujuannya memandu **orang awam** memahami aplikasi tanpa tersesat, karena fiturnya banyak.
- **Tombol "Lewati (Skip)"** selalu tersedia bila pengguna sudah paham; tur juga **bisa dibuka lagi kapan saja** lewat tombol "Panduan"/bantuan.
- Poin yang dijelaskan: Dashboard & misi harian, cara menyelesaikan misi, streak, profil & stat, bakat, Codex, leaderboard, Soul Guard, kotak surat, dan AI Arbiter.

## 15.3 Antarmuka yang Rapi & Nyaman Dipakai Sehari-hari

- **Konsisten:** warna, jarak, tipografi, dan ikon seragam di semua layar.
- **Sederhana untuk pemula:** alur jelas, tombol utama menonjol, teks bahasa Indonesia sederhana.
- **Nyaman tiap hari:** cepat (tanpa skeleton), responsif, dan enak di layar kecil (mobile-first).
- **Web & Android setara:** fitur & tampilan dibuat **mirip** di kedua platform dan keduanya **dimaksimalkan** (ukuran, jarak, komponen). Perbedaan kecil di Android menyusul bila perlu.
- **Responsif HP → tablet:** **media query** disetel mulus agar tetap nyaman di layar **HP maupun tablet** (Android juga sering dipakai di tablet).
- **Aksesibilitas:** kontras cukup, ukuran tombol nyaman, label jelas (bukan ikon saja).

## 15.4 Widget (Opsional, Prioritas Terakhir)

- Menambah widget (mis. widget Android untuk misi/streak harian) adalah **opsi**, dikerjakan **paling akhir** bila waktu tersisa.
- Widget memperkuat kesan "dipakai sehari-hari" tetapi bukan prioritas utama.

## 15.5 Kaitan dengan Penilaian

| Aspek | Kontribusi bagian ini |
|---|---|
| User Interface (15) | UI rapi, konsisten, nyaman dipakai |
| Kreativitas Ide (10) | Pengalaman yang matang, bukan sekadar tumpukan fitur |
| UI/UX — User Friendly | Panduan & bahasa sederhana untuk orang awam |

## 15.6 Perkenalan (Onboarding) yang Ramah Pemula

Perkenalan Arutha dibuat **seperti pembukaan game**: singkat, beranimasi, dan setiap langkah punya jalan keluar yang jelas.

**Urutan langkahnya:**

1. **Tentang dirimu** — **nama panggilan dan tanggal lahir diisi dalam satu panel**, jadi tidak ada dua layar terpisah. Tanggal lahir dipakai untuk menentukan **rasi bintang** (dihitung di server, jadi tidak bisa diakali dari sisi klien). Pengguna yang **sudah mengisi keduanya saat mendaftar** (email & kata sandi) atau yang masuk dengan **Google** langsung **melewati langkah ini** dan masuk ke pertanyaan.
2. **10 pertanyaan** — 8 pertanyaan sifat (4 pasangan), 1 pertanyaan dimensi hidup, dan 1 pertanyaan tujuan 90 hari. **Setiap pertanyaan punya tiga pilihan siap-pakai (1, 2, 3) plus satu pilihan menulis jawaban sendiri** — jadi bisa dijawab cepat tanpa kehilangan ruang untuk bercerita.
3. **Layar tunggu analisis** — bukan sekadar lingkaran berputar: ditampilkan **tahap pemrosesan yang sesuai dengan yang benar-benar dikerjakan AI** di server, penghitung detik, dan **slide FAQ** yang bergantian (lihat di bawah).
4. **Layar hasil** — rasi bintang, arketipe (dari 16 tipe), lima dimensi karakter, dan **bonus XP** dari rasi bintang. Lalu tombol **"Mulai perjalanan"** menuju dasbor.

**Layar tunggu yang menghibur (bukan terasa menggantung):**

Analisis AI bisa memakan 5–20 detik. Supaya pengguna tidak menyangka aplikasinya bermasalah atau sinyalnya jelek, layar tunggu menampilkan:

- **Tahap pemrosesan bercentang** — *membaca jawaban → menimbang empat pasangan sifat → menghitung dimensi hidup & tujuan → menyelaraskan rasi bintang → menyusun arketipe & pesan pembuka*. Tahap terakhir **ditahan sampai server benar-benar menjawab**, jadi tidak pernah "selesai" sebelum hasilnya ada.
- **Penghitung detik + penjelasan** — "sudah berjalan N detik; proses ini dikerjakan di server Arutha, bukan masalah sinyal di perangkatmu".
- **Slide FAQ ringan** yang bergantian tiap beberapa detik — misalnya *"Pilih bakat yang kamu butuhkan sebelum menjalankan misi"*, *"Jaga streak-mu tetap hidup"*, *"Manfaatkan buff rasi bintangmu"*, *"Raih peringkat 1"*, dan *"The Arbiter selalu siap"*.
- **Bila analisis gagal** — muncul penjelasan + tombol *Coba analisis lagi*; jawaban sudah tersimpan sehingga pengguna tidak mengulang dari awal.

**Hal-hal yang membuatnya tidak menyusahkan:**

- **Progres terlihat** — penanda "Langkah 2 dari 2 · Pertanyaan 3 dari 10" dan bilah kemajuan, sehingga pengguna tahu sisa langkahnya.
- **Bisa mundur** — ada tombol kembali ke pertanyaan sebelumnya untuk mengganti jawaban.
- **Jawaban disimpan di server** (`onboarding_answer`), jadi tidak akan ditanyakan dua kali.
- **Tidak pernah gagal di layar akhir** — bila seluruh penyedia AI sedang sibuk, Arutha memakai **hasil hitungan sendiri** dari pola jawaban; pengguna tetap mendapat rasi bintang, arketipe, dan dimensi (dengan catatan kecil bahwa hasilnya dibaca dengan perhitungan bawaan).
- **Rasi bintang langsung berguna**, bukan sekadar hiasan: ia menambah **bonus XP** ketika dimensi misi cocok, dan menjadi bahan konteks untuk AI (Bagian 5).
- **Kaitannya dengan halaman Karakter** — hasil perkenalan tampil kembali di panel **Identitas** pada halaman Karakter, lengkap dengan tanggal lahir, rasi bintang, arketipe, dan bonus XP-nya.

**Pintu masuknya:**

- **Daftar dengan email & kata sandi** → kolom **nama panggilan** dan **tanggal lahir** diminta sejak awal di formulir daftar; setelah menekan *Daftar*, pengguna **langsung diarahkan ke 10 pertanyaan** (langkah "tentang dirimu" dilewati karena datanya sudah ada).
- **Masuk dengan Google** → satu ketukan; bila akunnya baru, langsung masuk perkenalan (nama & foto diambil dari akun Google); bila sudah pernah, langsung ke dasbor.
- **Bila pengguna melewati/menutup perkenalan** → setiap halaman terlindungi akan mengarahkannya kembali ke `/onboarding` sampai selesai, sehingga data dunia selalu terisi.
- **Nama tampil konsisten** — yang dipakai di seluruh halaman adalah **nama panggilan**; *username* hanya pegangan akun (dibuat otomatis dari email saat mendaftar dengan email & kata sandi). Keduanya bisa diubah di halaman Pengaturan.

> Catatan produk: tombol **Masuk dengan Google hanya tampil di web**. Google menolak alur masuk di dalam WebView, jadi di aplikasi Android pengguna masuk dengan **email dan kata sandi** — hasil akhirnya sama, tetap satu akun yang sama.

## 15.7 Glosarium & Tooltip Istilah

**Keputusan:** **misi memakai nama polos** — **Daily / Weekly / Monthly / Spesial** — agar langsung dipahami semua orang. **Istilah lain dipertahankan apa adanya** (Oracle, Chronicle, Ascension, Soul Guard, Codex, Hall of Fame, The Arbiter, dll.) demi menjaga rasa "game", lalu diberi **penjelasan singkat** lewat:

- **Subjudul Indonesia** di bawah istilah (mis. *Oracle* → "Pesan Harian", *Codex* → "Panduan & Ensiklopedia") — pola "label + sub" dipakai konsisten di seluruh aplikasi.
- **Ikon "?" / tooltip** yang menampilkan 1 kalimat penjelasan saat disorot/disentuh.
- **Tur pasca-login** (§15.2) yang menjelaskan istilah utama secara langsung.

**Glosarium acuan (teks penjelasan):**

| Istilah | Arti / teks penjelasan |
|---|---|
| **Daily** | Misi **harian** — tugas kecil yang direset tiap hari |
| **Weekly** | Misi **mingguan** — tantangan yang berganti tiap minggu |
| **Monthly** | Misi **bulanan** — perjalanan panjang sebulan |
| **Spesial** | Misi **spesial/dunia** — event global untuk semua pengguna |
| Ritual Harian | **Kebiasaan harian** — progres rutinitasmu hari ini |
| Ascension Phase | **Fase kemajuan** — seberapa dekat kamu ke tingkat berikutnya |
| Oracle | **Pesan harian** dari AI — kutipan/insight untuk harimu |
| Chronicle of Identity | **Cerita dirimu** — rangkuman perjalananmu yang ditulis AI |
| The Arbiter | **Pendamping AI-mu** — teman ngobrol & pembimbing |
| Soul Guard | **Pendamping emosimu** — ruang aman untuk kesehatan mental |
| Codex | **Ensiklopedia & panduan** — penjelasan fitur, dimensi, tarot, zodiak |
| Hall of Fame | **Peringkat** — papan juara antar pengguna |
| Decay | **Stat menurun** — bila berhari-hari tidak aktif, statmu berkurang |
| Streak | **Rentetan hari** — berapa hari berturut-turut kamu aktif |
| Talent | **Bakat** — bonus kemampuan yang kamu pilih |
| Archetype | **Tipe karakter** — kepribadian hasil analisis onboarding |
| Dimensi (JIWA, RAGA, HARTA, ILMU, KARMA) | **5 aspek dirimu**: mental, fisik, materi, pengetahuan, kebaikan |
| XP / Level | **Pengalaman / tingkat** — ukuran kemajuanmu |

---

# 16. Rencana Peningkatan Tampilan & Pengalaman (v1.39)

Bagian ini menampung **arahan langsung dari pemilik produk** setelah aplikasi dipakai sendiri (14 Oktober 2026). Semuanya masuk sebagai **keputusan terkunci** di §13.1 (#49–#91) supaya tidak hilang, lalu dikerjakan bertahap. Prinsipnya tetap seperti §15: **jangan menambah mekanik game baru** — yang dirapikan adalah tampilan, alur, dan kejujuran mekanik yang sudah ada.

## 16.1 Daftar Permintaan & Keputusannya

| # | Permintaan | Keputusan yang diambil | Keputusan §13.1 |
|---|---|---|---|
| 1 | Bilah navigasi bawah **terlalu ramai** (7 menu) | Navigasi dipindah ke **atas**, dengan **laci (drawer) yang membuka dari kiri** berisi semua menu; berlaku di **semua halaman** dan tetap rapi di ponsel, tablet, dan desktop | #52 |
| 2 | Tombol **Keluar** jangan di atas | Dipindah ke halaman **Pengaturan** | #53 |
| 3 | Codex **terlalu berat untuk orang awam** | Bahasa disederhanakan (istilah diberi penjelasan awam), tab disusun ulang, dan ditambah **informasi yang benar-benar berguna** (cara pakai + contoh) | #56 |
| 4 | Halaman **Karakter** diperbagus | Ditata ulang menjadi **kumpulan kartu** (identitas, level, dimensi, catatan) yang lebih enak dilihat | #55 |
| 5 | Dashboard **jangan seragam grid** | Dipakai campuran tata letak: **kartu utama besar**, baris ringkas, dan panel samping — bukan semua grid | #54 |
| 6 | Tarot **tidak otomatis terbuka** | Kartu **dibuka sendiri oleh pengguna** ("Buka kartu hari ini"), dan **diundi acak** untuk setiap orang, lalu dikunci sampai besok | #51 |
| 7 | Streak tidak langsung kembali 0 | **Masa tenggang satu hari**: sehari tidak aktif → streak tetap; **dua hari** berturut-turut tidak aktif → hangus. Buka di hari ke-2 → naik | #49 |
| 8 | Misi harian yang dilewatkan **menurunkan dimensi** | Misi `daily` yang terlewat ditandai **kedaluwarsa** dan dimensinya **turun 2 poin** (tidak di bawah 0), tercatat di riwayat statistik, **hanya sekali** per misi | #50 |
| 9 | Tampilan diperbagus sesuai ketentuan lomba | Gaya visual dibersihkan — **tanpa teks gradien** yang terkesan generik, tipografi & warna konsisten, **footer dirapikan**; rujukan tata letak boleh diambil dari galeri UI publik, tetapi **selalu disesuaikan dengan token warna Arutha** di `globals.css` | #58 |
| 10 | Ada **dasbor admin** | Halaman admin khusus untuk **memantau pengguna, aktivitas, dan mengirim siaran**, khusus peran `admin` | #57 |
| 11 | Harus **responsif di semua halaman** | Semua halaman diperiksa pada lebar **360 px / 768 px / 1280 px**: tanpa geser horizontal, menu di atas pada layar lebar, laci pada layar sempit | #59 |
| 12 | Dasbor admin hanya untuk admin | Menu admin muncul otomatis dari `role`; halaman `/admin` mengalihkan pengguna biasa, dan server tetap menjawab **403** | #60 |
| 14 | **Hemat ruang: jangan ulang angka yang sama** | Level, XP, dan rentetan hari tidak ditulis dua kali di satu halaman; panel lima dimensi digabung jadi satu; label yang mubazir dihapus | #62 |
| 15 | **Tampilan Android sangat jelek** (nama terpotong, teks pecah, bilah atas sesak) | Kartu identitas Karakter disusun bertingkat sehingga nama utuh, tombol klaim pindah ke barisnya sendiri, bilah atas dipadatkan, kontras teks sekunder dinaikkan, dan bundel Android disegarkan | #63 |
| 16 | **Audit tampilan halaman Karakter** (card terlalu banyak & besar, border/radius dominan, data berulang, identitas panjang, nilai ringkasan tampak beda dari riwayat) | Statistik kecil digabung jadi **satu deretan ringkasan**, grafik menempel di panel lima dimensi, riwayat menampilkan **selisih + nilai saat itu** dengan pemisah garis, identitas jadi **dua kolom** dengan penjelasan buka-tutup, label radar & grafik diperbaiki agar terbaca di ponsel | #64 |
| 17 | **Beranda belum rapi** ("rapihkan bagian landing page-nya, ketika masuk web") | Lima dimensi jadi **satu panel berbaris** dengan pemisah garis tipis, fitur jadi **daftar tanpa kotak** (ikon kecil sebagai penanda), cara kerja jadi **satu panel tiga kolom**, kartu-di-dalam-kartu dihapus, animasi mengapung dihapus, dan kartu ilustrasi diberi keterangan **"contoh tampilan, bukan data pengguna"** | #65 |
| 18 | **Dashboard boros ruang** (audit tampilan: streak satu blok, statistik terpisah-pisah, banyak wadah di dalam wadah, kartu misi terlalu tinggi, deskripsi panjang, lima dimensi terlalu lebar, level & progres terpisah, aksen ungu bercahaya) | Struktur informasinya yang diubah, bukan sekadar paddingnya: (a) tiga panel (level, streak, statistik misi) jadi **satu panel ringkasan** dengan angka besar sebagai fokus dan garis tipis sebagai pemisah; (b) aturan streak pindah ke **tooltip istilah**; (c) daftar misi dipecah **tiga kelompok** — *Perlu dikerjakan* (kartu), *Menunggu hadiah* (baris + tombol klaim), *Riwayat* (**baris ringkas** yang bisa dibuka); (d) **form bukti keluar dari kartu** dan hanya muncul di panel saat pengguna menekan tombol; (e) deskripsi misi jadi ringkasan dua baris, teks lengkapnya ada di panel; (f) kartu tarot jadi satu baris pendek; (g) lima dimensi: angka diletakkan **di samping label** (bukan di ujung bilah) dan radar diperbesar agar bidangnya mengisi kanvas; (h) `backdrop-filter` dihapus dari `.panel` karena tidak terlihat di latar rata dan hanya membebani perangkat kelas bawah | #66 |
| 19 | **Sudah login, pindah ke beranda, akun malah keluar** ("harus melakukan login ulang") | Penyegaran token dipindah **sebelum** halaman digambar dan hasilnya dititipkan ke permintaan yang sedang berjalan, bukan sesudahnya; halaman beranda + Codex, papan peringkat, kotak surat, dan admin ikut dijaga; cookie dihapus hanya bila penyegaran benar-benar **ditolak** | #67 |
| 20 | **Tipografi & footer** (minta font Black Ops One untuk frasa pembuka, sisanya Poppins; judul jangan dua warna; footer di ponsel menumpuk di kiri; hapus teks "dibuat untuk Traspac Competition 2027" dan "Next.js · Go · PostgreSQL · AI multi-penyedia") | Black Ops One **hanya** untuk frasa pembuka beranda, Poppins untuk seluruh antarmuka (dihosting sendiri oleh Next.js); judul jadi **satu warna**; footer ditata ulang — kisi tetap dua kolom di ponsel dengan kolom tautan rata kanan, dan teks yang disebut dihapus lalu diganti **"dibuat oleh aruthtale"** | #68 |
| 13 | Kartu **"Mesin AI" tidak ditampilkan** | Daftar penyedia AI, jumlah kunci, model, dan cache **dihapus dari antarmuka** (Pengaturan & dasbor admin); endpoint `GET /ai/status` tetap ada di server untuk pemeriksaan teknis | #61 |
| 21 | **Audit halaman Misi** (grid desktop tidak seimbang karena kartu berkala jauh lebih tinggi, saringan memakan dua baris di ponsel + tombol AI satu baris sendiri, dua tombol pada misi berkala membingungkan, konten kartu terlalu seragam) | (a) **Satu struktur kartu** untuk misi harian & berkala — XP menempel judul, satu baris keterangan, satu bilah tipis untuk laporan — sehingga selisih tingginya tinggal **12 px** (dulu 82–101 px); (b) **satu aksi utama** sesuai keadaan: laporan harian lebih dulu, penyelesaian menyusul (tombolnya berganti sendiri — tidak ada tombol yang dihapus); (c) **saringan satu baris** di semua ukuran: strip yang bisa digeser dengan ujung memudar di ponsel, dan tombol misi AI pindah ke **baris judul** di ponsel; (d) garis pemisah di dalam kartu dan garis ungu berulang dikurangi (`.panel-soft`), deskripsi header jadi **satu kalimat** | #69 |
| 22 | **Tombol "Buat misi dengan AI" hanya boleh dipakai sekali sehari, dan misi yang tidak dikerjakan memunculkan misi tambahan** | Jatahnya ditegakkan **di server** (429 + waktu jatah kembali), ditandai kolom `arutha_quest_log.sumber = 'ai'`, dan tombolnya berubah menjadi **"Jatah AI habis"** begitu terpakai. Misi harian yang terlewat memunculkan **paling banyak satu** misi tambahan yang **ringan** (XP 15, ±5 menit, tanpa alat) supaya mendorong tanpa membuat stres — dan hukumannya **tidak berantai** | #70, #71 |
| 23 | **Papan peringkat: bawaannya 10 Besar + posisimu, dan ada pilihan 1–100** | Mode bawaan menampilkan sepuluh teratas **dan** baris posisi sendiri (disematkan dengan pemisah "posisimu" bila di luar daftar); pilihan kedua menampilkan **1–100** dalam satu daftar. Urutan peringkat tetap identik di kedua mode | #72 |
| 24 | **Warna Level/Jiwa/Raga/Harta/Ilmu/Karma jangan sampai membingungkan** | HARTA yang tadinya kuning-oranye (nyaris kembar dengan emas Level) dipindah ke **hijau limau**, lencana rentetan hari dipindah ke variabel khusus **`--color-streak`**, dan titik warna tiap kategori selalu tampil agar enam pilihan terbaca sebagai enam hal berbeda | #73 |
| 25 | **Tiap halaman punya tutorial sendiri dan hanya muncul sekali** | Tabel `arutha_tutorial` menandai per halaman; **Dasbor, Misi, Peringkat, Kodex, Pendamping, Karakter** masing-masing punya langkahnya sendiri (Pendamping menjelaskan **The Arbiter** dan **Soul Guard** satu per satu), dan tawarannya tidak muncul lagi setelah ditutup | #74 |

| 26 | **Kamus Istilah dipindah dari dasar halaman Pengaturan ke Codex → Istilah** | Pengaturan hanya menyisakan **satu pintasan** satu ketuk (`/codex?bagian=glosarium`). Daftar istilah ganda dihapus supaya tidak ada dua versi yang saling menyimpang, istilah basi (Oracle, Ascension Phase, Decay) dibuang, dan dua pendamping (The Arbiter, Soul Guard) ditambahkan — total **18 entri** di satu tempat | #75 |
| 27 | **Audit dasbor admin** (sepuluh kartu angka yang sama pentingnya, lebar kartu tidak seragam — dua kartu terakhir selebar dua kali kartu lain, dua angka tak berhubungan berbagi satu kartu, "selesai" vs "diklaim" membingungkan, teks kepala masih menjanjikan "keadaan mesin AI" yang kartunya sudah dihapus) | Dikelompokkan menjadi **Peserta** (4 kartu seragam + 2 bilah rasio), **Misi** (satu panel dengan bilah bertumpuk 4 keadaan yang jumlahnya sama dengan total, plus laporan harian), dan **Aktivitas lain** (3 baris ringkas); label "selesai" → **"Menunggu klaim"**; nama pengguna tidak lagi terpotong. Blok angka @360 px turun **68 %**, tinggi halaman @360 px turun **19 %** | #76 |
| 28 | **Panel Identitas (rasi bintang & arketipe) terlewat karena duduk di dasar halaman Karakter**, dan kalimat pengantar di bawah judul hanya mengulang isi halaman | Panel Identitas naik ke **tepat di bawah judul**; kalimat "Level, pengalaman, dan lima dimensi kehidupanmu." dihapus | #77 |
| 29 | **Beranda perlu diubah total tata letaknya** mengikuti referensi gambar yang dikirim (pembuka dua kolom, satu baris tiga petak, lalu satu bidang besar berisi kisi bertingkat), dan warnanya boleh memakai campuran **deep indigo, royal indigo, soft indigo, ivory, muted gold** | Tata letak beranda diganti seluruhnya: pembuka **dua kolom** (teks 7/12 + blok contoh aplikasi 5/12), lima dimensi jadi **kisi berselang 3 × 2** yang kolomnya digeser turun-naik, fitur jadi **dua kolom** (teks 5/12 + enam butir 7/12), cara kerja tiga kolom, ajakan akhir satu panel terpusat — semuanya dipisah **garis rambut 1 px**. Warnanya dicampur seperti yang ditawarkan: kanvas & permukaan **indigo**, judul **gading**, label kecil **emas redup**, sementara **tombol tetap violet** karena warna aksi sudah dikunci (#58). Cahaya latar bergerak `aurora-hidup` dihapus (melanggar "tanpa gradien & glow") | #78 |
| 30 | **Rombakan beranda pertama (#78) belum cukup — yang ditiru baru bagian bawah; bilah atas, bentuk kotak, dan seluruh kerangkanya harus benar-benar mirip dengan gambar yang dikirim** (`References_arutha/Landingpage_references.jpeg`) | Beranda ditulis ulang mengikuti **geometri yang diukur dari piksel** referensi (gambar ternyata **wireframe potret**; kartu mockup ≈ **608 × 880 px**): **bilah atas berbentuk pil** (lambang dalam pil → 4 tautan → pil tombol → satu lingkaran), **pembuka** dengan judul bertingkat + blok contoh aplikasi, **kisi lima dimensi 3 × 2 bersudut membulat** (penanda angka kecil di kanan atas + huruf besar di kiri bawah, judul & keterangan di bawah; petak keenam catatan *"Cara membacanya"* berpola sama), **tiga kotak langkah bertingkat** (0 / +160 / +40 px), dan **panel ajakan akhir**. **Sudut membulat besar** menggantikan aturan lama 4 px — aturan bentuk lama diperbarui atas izin pemilik produk. Cara mengukur ikut berubah: **deskripsi gambar tidak lagi dipakai untuk mengukur** karena terbukti tidak konsisten, geometri diambil dari piksel dengan skrip Python. Audit `getComputedStyle` tetap **0 temuan** (tanpa gradien/bayangan/blur), tanpa geser horizontal pada 390 & 1440 px, tombol tetap violet `#8b5cf6` | #79 |
| 31 | **Bilah atas halaman dalam masih bilah rata, dan halaman Karakter serta Dasbor belum mengikuti referensi yang dikirim** (`References_arutha/Profile_references.jpeg` & `Dashboard_references.jpeg`) | Bilah atas aplikasi jadi **satu bilah pil** — lambang duduk di pilnya sendiri, butir menu jadi pil, dan pil/lingkaran di ujung kanan — berlaku di **semua halaman**. Halaman Karakter disusun ulang jadi **tiga kolom kartu**, tiap kolom menumpuk kartunya sendiri (bukan kisi yang memaksa kartu sebaris sama tinggi, yang menyisakan rongga kosong), dan kartunya dibagi supaya tinggi ketiga kolom berimbang; **panel Lima Dimensi dipecah** jadi *Lima Dimensi* + *Perkembangan* supaya tidak ada kartu yang menjulang jauh lebih tinggi daripada tetangganya. Ringkasan angka dan panel Identitas turun jadi **dua kolom di dalam kartunya** karena kini duduk di kolom yang sempit. Terukur: lebar kolom **357 px** seragam, tinggi kolom **720 px** (isi 718 / 653 / 720 px), tanpa geser horizontal pada **390 px (390 = 390)** dan **1440 px**, semua kartu bersudut **20 px**, `tsc` 0 galat, `eslint` bersih, build hijau | #80 |
| 32 | **Animasi jangan sampai memberatkan web** — permintaan memasang `motion` + `npx motion-ai`, sedikit animasi di beranda, misi Dasbor memakai komponen **"Ring"** supaya bisa digeser (tidak langsung ditampilkan semua), dan grafik statistik Karakter mengikuti contoh `motion.dev/examples/vue-line-graph` | **Pustaka tidak ditambah**: `framer-motion` sudah dipakai 13 komponen dan chunk-nya sudah ikut di beranda, sedangkan paket `motion` adalah nama baru pustaka yang sama — memasang keduanya berarti dua lapis animasi di satu halaman. `motion-ai` resmi tetapi bukan runtime situs (nol pengaruh ke bundel), jadi tidak dijalankan. **"Ring" ditolak** — komponen Galeri Motion UI itu berbayar (Motion+) dan menyembunyikan 4–5 dari 6 misi; bagian *Misi yang perlu dikerjakan* di Dasbor jadi **rel geser `scroll-snap` bawaan peramban** (0 byte tambahan, tombol panah + titik penanda, tetap bisa digeser jari/roda/papan ketik). Contoh `vue-line-graph` itu **Vue**, jadi hanya idenya yang dipakai: garis grafik **tergambar** (`pathLength` 0 → 1) + angka **beranimasi** pada SVG yang sudah ada. Beranda mendapat animasi hemat: tiap bagian **muncul** saat digulir, angka **menghitung naik**, bilah **tumbuh** (`scaleX`). Semuanya hanya **`transform` + `opacity`**, **sekali jalan**, menghormati **"kurangi gerak"** lewat hook sendiri `useKurangGerak` yang aman hidrasi, dan **tanpa animasi yang mengikuti gulir**. Terukur pada build produksi: beranda **270,0 → 275,5 KB terkompresi** (+5,5 KB / +2,0 %), Dasbor dan Masuk praktis tidak berubah, Karakter +5,4 KB; chunk `framer-motion` (47,0 KB) **sudah ada di kedua versi** | #81 |
| 33 | **Arahan "gunakan saranmu"** atas dua pertanyaan yang menggantung: sisa gradien/glow di aplikasi, dan apakah tujuh halaman dalam (Misi, Peringkat, Codex, Pendamping, Pengaturan, Bakat, Surat) perlu ditata tiga kolom seperti Karakter | **Gradien dan glow dibersihkan seluruhnya** — `.aurora` (tiga `radial-gradient`, lima halaman), `.panel-glow` (bayangan cahaya, tujuh tempat) beserta properti `glow` pada `Panel`, `.shimmer` + `@keyframes arutha-shimmer`, gradien bilah kemajuan level, gradien punggung kartu tarot, dan sorotan hover emas di baris misi. Semuanya jadi warna rata dari token; bilah kemajuan level kini **violet rata `#8b5cf6`**. **Tujuh halaman itu TIDAK ditata tiga kolom**: setelah diukur, ketujuhnya sudah rapi (satu panel berisi baris berpemisah garis rambut, bukan deretan kotak sejenis), jadi yang dibutuhkan memang hanya pembersihan warna. Terukur: audit `getComputedStyle` di 12 halaman **0 gradien / 0 filter / 0 bayangan teks / 0 `backdrop-filter` pada panel** — sisa `box-shadow` hanya cincin 1 px, dan `backdrop-filter` hanya di latar dialog yang muncul sesaat; tanpa geser horizontal pada 360/768/1280 px | #82 |
| 34 | **"Perbaiki dulu tampilan register dan login, saya ingin rapih — coba buat menggunakan Stitch CLI dulu, lalu buat agar login dan register ketika berpindah halaman memakai transition saja"** | Rancangan dibuat lewat **Stitch CLI** pada proyek Arutha: layar *Arutha - Masuk* dan *Arutha - Buat Karakter Baru*. Struktur Stitch dipakai — satu kartu 420 px, **lambang + nama sebaris di tengah**, judul + subjudul, kolom, tombol utama, pemisah *"atau"*, tombol Google, satu catatan, **garis rambut** sebelum baris pindah halaman — sementara **tipografinya tetap Poppins milik aplikasi** (Stitch memakai Geist dan label mono huruf besar yang tidak dipakai di halaman mana pun). Kalimat yang mengulang dihapus, dan tombol Google berubah dari pil menjadi **persegi membulat** supaya seragam. **Perpindahan Masuk ↔ Daftar kini memakai transisi di tempat**: satu kartu, isinya berganti dengan **animasi masuk 0,28 detik**, alamat diperbarui lewat `history.pushState` — tanpa muat ulang, tautan `/login` & `/register` tetap benar, tombol kembali peramban tetap bekerja, dan **isian yang sudah diketik tidak hilang**. Sekalian diperbaiki: tombol Google berlebar tetap membuat kartu tidak bisa menyusut sehingga halaman **bisa digeser mendatar 60 px di 360 px**; sekarang lebarnya mengikuti wadah (200–400 px) dan digambar ulang lewat `ResizeObserver`. Terukur: kartu 420 / 328 / 358 px pada 1280 / 360 / 390 px, luapan **0** baik saat muat segar maupun setelah jendela dikecilkan, audit kerataan **0 temuan** | #83 |
| 35 | **"kenapa ya rasanya sangat jelek untuk ukuran mobile, saya tetap ingin membuatnya itu seperti bagian card, di bagian landing page juga saya ingin membuatnya agar seperti ini untuk mengurangi kebanyakan label, lalu untuk bagian jiwa raga dll, jika hanya sebuah huruf seperti J R A itu sangat jelek, kalau pun bisa gunakan image generator untuk membuat image nya, kamu bisa gunakan nano banana ataupun apapun agar terlihat bagus, dan ingat image itu harus webp"** | Bagian **Lima Dimensi** di beranda dirombak jadi **kartu bergambar**: tiap dimensi punya satu **gambar WebP** (600 × 600, 6–12 KB) berisi lambang geometris berwarna dimensinya sendiri — bintang, belah ketupat, kristal, buku terbuka, neraca, dan penggaris 0–100 untuk kartu penutup. **Huruf besar J/R/A/H/K dibuang**, begitu pula **penanda angka urut**, label *"01 / 05"*, dan label *"Catatan"* — namanya sudah berdiri di bawah gambarnya, dan label yang mengulang hanya menambah keramaian. Kisi berubah dari **satu kolom menjadi dua kolom di ponsel** dan tiga kolom di layar lebar, sehingga tinggi bagian itu di 360 px turun **3442 → 1345 px (−61 %)**. Catatan jujur soal gambar: **pembuat gambar AI tidak bisa dipakai** — kuota gratis keempat kunci Gemini untuk model gambar habis, OpenRouter butuh saldo, dan Pollinations yang gratis meninggalkan **tanda air** di gambarnya; karena itu lambangnya digambar sendiri sebagai vektor lalu dirasterkan ke WebP. Terukur: 6 gambar termuat, tanpa geser horizontal pada 360 / 390 / 768 / 1280 px, audit kerataan **0 gradien / 0 bayangan / 0 filter** | #84 |
| 36 | **"untuk streak saya ingin ada di sebelah hari tanggal saja, lalu untuk layout misi saya ingin membuatnya seperti yang di web lord-of-the-mysteriess, lalu sesuaikan seperti yang di gambar saya"** — lalu, saat ditanya maksud "layout misi", pemilik produk menjawab: **"buat seperti card saja tanpa gambar, tapi ada teks misi, reward dan lainnya di dalam card tersebut, lalu jika misi dipilih ada animasi nya juga"** | **(1) Rentetan hari pindah ke kepala dashboard**, tepat di sebelah hari & tanggal, dipisah garis rambut — dulu ia satu bagian tersendiri di rel kanan yang hanya berisi satu angka dan satu tombol. Tombol **Klaim hari ini** ikut pindah ke situ supaya aksi hariannya tidak hilang. **(2) Kartu misi disusun ulang mengikuti kerangka kartu referensi** — baris kepala berisi **nama dimensi di kiri** dan **hadiah XP di pojok kanan**, lalu judul, keterangan tiga baris, jenis misi, dan **satu tombol aksi selebar kartu yang menempel di dasar kartu** (`mt-auto`). Tombol yang menempel di dasar membuat seluruh kartu dalam satu baris sama tinggi tanpa rongga kosong. **Sesuai permintaan tegas pemilik produk, kartu misi TIDAK diberi gambar** — isinya saja. **(3) Animasi saat misi dipilih**: kartunya lebih dulu menandai dirinya (bingkai violet + membesar 3 %) sebelum panel bukti menutup layar, dan kartu yang sedang ditengok di rel ikut membesar 1,5 %; animasi panelnya kini tumbuh (`scale` 0,97 → 1) di samping meluncur naik. Semuanya hanya `transform` dan `opacity`, dan ikut mati saat "kurangi gerak" dipilih. **(4) Bentuk `rows` pada `QuestCard` dihapus** — tidak ada halaman yang memakainya lagi setelah dashboard pindah ke rel, jadi tinggal jadi kode mati. Terukur: 6 kartu di rel sama tinggi (219 px), tanpa geser horizontal pada **360 / 768 / 1440 px**, audit kerataan **0 gradien / 0 filter** (hanya 2 `box-shadow` transparan dari utilitas `ring` 1 px yang sudah diterima) | #85 |
| 37 | **"5 pertanyaan ini, sebetulnya user bebas memilih, misal si user sudah mengisi 10 pertanyaan pertama, maka setelah selesai muncul panel lagi, mau lanjut ke pertanyaan selanjutnya agar lebih detail, atau sudahi saja di 10 pertanyaan dan lanjut ke halaman dashboard begitu"** | Lima soal lanjutan yang selama ini **otomatis dijalankan** sekarang **ditawarkan dulu** lewat satu panel: *"Mau ditelusuri lebih jauh?"* berisi tombol **Lanjut ke 5 soal lanjutan** dan **Cukup, langsung lihat hasilnya**. Selama mengerjakan soal lanjutan pun masih ada tautan **Cukup, langsung lihat hasilnya**, jadi pengguna tidak pernah terkunci. Bila penyusunan soal lanjutan gagal, perkenalan tetap diteruskan memakai sepuluh jawaban yang sudah ada | #86 |
| 38 | **"tampilannya malah menjadi rusak, saya ingin card itu benar benar seperti cincin yang berputar, seperti gambar yang saya foto kan tadi itu loh"** | Rel geser mendatar di bagian *Misi untukmu* digantikan **cincin yang bisa diputar** (`CincinGeser`): kartu depan tampil penuh, kartu di kiri-kanannya **turun, mengecil, meredup, dan miring ke belakang** (`rotateY` 26° per tingkat dengan `perspective` 1500 px), dan susunannya **melingkar** sehingga tidak ada sisi yang kosong. Semua kartunya diseragamkan tingginya supaya tepi cincinnya rata. Bisa diputar lewat **tarikan jari**, **tombol panah**, **titik penanda**, atau **tombol arah papan ketik**; kontrolnya dipusatkan di bawah cincin. Komponen `RelGeser` yang lama **dihapus** | #87 |
| 39 | **"saya ingin membuat bagian semua yang kamu butuhkan ini, menjadi layout seperti gambar kedua ini jadi ini menggunakan scroll animation, ketika di scroll ke bawah akan muncul satu persatu, dan tidak akan berpindah ke informasi selanjutnya jika semua bagian ini belum terbuka semua"** — referensi: `khadafirafa.my.id` | Bagian **"Semua yang kamu butuhkan"** berubah dari enam butir berjajar menjadi **tumpukan kartu yang menempel di layar dan terbuka satu per satu saat digulir** (`FiturGulir`): satu kartu penuh dengan ikon, judul, keterangan, garis rambut, dua keterangan pendek berisi fakta yang benar-benar ada di aplikasi, dan satu tombol; kartu berikutnya mengintip di bawah, dan penghitung **`01 / 06`** beserta titik penanda mengikuti. Bagiannya baru melanjutkan ke bagian berikutnya setelah keenam kartunya habis terbuka. **Ini memperbarui keputusan #81** yang semula melarang animasi mengikuti gulir — atas permintaan langsung pemilik produk, dengan dua syarat tetap dipegang: perpindahan kartunya tetap **hanya `transform` + `opacity`** dan dijalankan **transisi CSS**, bukan dihitung ulang tiap frame (pendengar `scroll` cuma menghitung indeks lewat `requestAnimationFrame`), dan saat pengguna memilih **"kurangi gerak"** bagian ini tidak dipaku sama sekali — keenam kartunya tampil sebagai daftar biasa | #88 |
| 40 | **"saya ingin membuat tarot card itu seperti ini jadi user bisa memilih 3 kartu, tarot untuk hariannya, jadi lebih menarik, nah taruh kartu tarot itu di bagian bawah dari misi saja"** — lalu dikoreksi: **"jangan membuka sendiri, tapi biarkan si user untuk membuka nya, jadi jangan auto memilih ketiga nya, tapi biarkan user ingin membuka kartu yang mana, jadi sediakan juga shuffle card"** — referensi: kipas kartu `lord-of-the-mysteriess.vercel.app` | Bacaan tarot harian berubah dari **satu kartu** menjadi **tiga kartu yang dibuka sendiri pengguna** (masa lalu, kini, masa depan): kipas sebelas kartu tertutup di tengah, tombol **Kocok kartu**, lalu tiap ketukan pengguna membalik satu kartu dan menyingkap satu baris bacaan. Bagiannya pindah dari rel kanan ke **dasar bagian misi**. Tidak ada satu pun kartu yang terbuka sendiri — termasuk saat pengguna kembali di hari yang sama, kipasnya tetap tertutup | #89 |
| 41 | **"a boleh, kalau b tidak usah"** — jawaban atas dua pertanyaan terbuka: 17 kotak berbingkai di Peringkat dijadikan satu panel, sedangkan `backdrop-filter` pada dialog sesaat dibiarkan apa adanya | Peringkat: **sepuluh baris peserta dan enam tab kategori** yang semula berbingkai sendiri-sendiri kini menjadi **dua panel** — daftar peserta memakai satu panel dengan pemisah garis rambut, dan kategori memakai satu kontrol bersegmen. Warna tiap kategori tetap terbaca dari titiknya | #90 |
| 42 | **"navbar jadi terlihat kurang rapih lalu ukuran kartu di desktop buat lebih besar lagi saja, lalu foto bisa kah kamu langsung memasukkan foto kartu tarrot yang asli … bisakah kamu cari dari google atau sumber lainnya tentang 22 kartu tarrot nya"** | **(1) Bilah atas dirapikan**: seluruh isinya disetel **setinggi 40 px** — pil merek, butir menu, lencana rentetan, dan tombol ikon — karena sebelumnya tingginya campur (52 / 32 / 36 px) sehingga garis tengahnya tidak sejajar. **(2) Kipas tarot di desktop diperbesar** dari 520 px menjadi **680 px**. **(3) Gambar tarot diganti gambar asli**: 22 kartu Major Arcana **Rider-Waite-Smith** (1909, gambar Pamela Colman Smith) diunduh dari Wikimedia Commons — **domain publik**, jadi boleh dipakai dan justru yang paling dikenali orang | #91 |
| 43 | **"untuk tarrot yang dibuka 3 kali itu setiap user mendapatkan yang berbeda dan sudah tershuffle otomatis jika membuka web nya lalu, jika sudah menggunakannya, yaudah hasil seharian itu adalah yang sudah di buka, lalu besok nya baru bisa di buka lagi"** | **Kocokan otomatis**: kipasnya mengocok dirinya sendiri begitu bagiannya masuk layar (`IntersectionObserver` ambang 0,4) — pemicunya saat kipasnya **terlihat**, bukan saat halaman dimuat, karena bagian ini duduk di bawah layar sehingga kocokan yang berjalan saat halaman dibuka tidak akan pernah terlihat. Undiannya tetap per pengguna per hari, jadi tiap orang berbeda, hasilnya terkunci sepanjang hari, dan besok bisa dibuka lagi | #91 |
| 44 | **"ini malah ketika di refresh kartu tertutup lagi"** | **Perbaikan atas #91**: kalau bacaannya **sudah dipakai hari itu**, kipasnya langsung terbuka saat halaman dimuat — hasil seharian itu tetap terlihat, tidak tertutup lagi seperti belum pernah dibuka. Sebelum dipakai, kipasnya tetap tertutup dan hanya pengguna yang membukanya. Yang disimpan server adalah **isi** bacaannya, bukan kartu mana yang dulu diketuk, jadi kipasnya membuka tiga kartu di posisi tetap | #92 |
| 45 | **"navbar jadi terlihat kurang rapih pada bagian kiri, dan tengah, coba buat jarak antara dashboard dan arutha nya, dashboard kurang ke tengah navbar nya"** | **Menu diletakkan tepat di tengah bilah** (`absolute left-1/2 -translate-x-1/2`), bukan lagi ikut arus flex sesudah pil merek. Terukur sebelumnya: titik tengah menu **617 px** sementara titik tengah bilah **715 px** — meleset **98 px** ke kiri, dan jarak merek→menu cuma **16 px**. Sesudahnya: meleset **0 px** pada 1440 / 1280 / 1024 px, jarak merek→menu **116 px**, tanpa tumpang tindih di lebar mana pun. Logo dikecilkan dari 36 px ke **32 px** supaya ada napas 4 px di dalam pilnya | #93 |
| 46 | **"kok misi daily malah jadi riwayat saja"** — lalu, setelah ditanya, **"misi itu setiap harinya dibuat dari statistik yang paling rendah, misal akun orang itu rendah di ilmu maka berikan banyak nya misi untuk itu, itu seharusnya"** | **Misi harian kini disusun server setiap hari, condong ke dimensi yang paling rendah.** Ditemukan: misi harian cuma dibuat **sekali** — lima misi bawaan saat mendaftar dan tiga dari tombol AI — lalu semuanya `expired` keesokan harinya, dan **tidak ada apa pun yang membuat misi harian baru**. Akibatnya pengguna yang sudah lewat sehari tidak punya satu pun misi harian yang bisa dikerjakan. Sekarang tiap hari server menyusun **8 misi harian** dari kolam 30 misi (enam per dimensi): dimensi diurutkan dari nilai terkecil, lalu yang terendah dapat **3**, kedua terendah **2**, sisanya **1** masing-masing. Terukur pada akun pemilik: **RAGA 3, HARTA 2, JIWA/ILMU/KARMA 1** — cocok dengan dimensi terendahnya. Daftarnya ditentukan pengocokan ber-benih (nomor hari + id pengguna), jadi tetap sama sepanjang hari, berbeda antar pengguna, dan berganti besok. Tanpa AI, tanpa migrasi, tanpa kueri baru — pemeriksaannya memakai daftar yang sudah diambil | #94 |
| 47 | **Suntingan teks langsung dari pemilik produk** | Dua perubahan pada beranda yang ia tulis sendiri di berkas: tagline pembuka beranda menjadi **"Web & Android Self Improvement Application"** (semula "Gratis sepenuhnya · Web & Android · Bahasa Indonesia"), dan baris **"Data pribadimu tidak pernah dipakai untuk iklan"** di kaki halaman dihapus. Salah ketik `Improvments` pada tagline dibetulkan menjadi `Improvement`. Keduanya di-commit apa adanya — hanya salah ketiknya yang disentuh, kalimatnya tidak diubah | #95 |
| 48 | **Rapikan folder proyek, buang folder uji yang tak terpakai** | Sisa yang dibuang: folder `design-preview/` yang **sudah kosong**, `.env.bak.1791906127` yang berisi **10 kunci rahasia** (DATABASE_URL, JWT_SECRET, GEMINI_API_KEY, OPENROUTER_API_KEY, GROK_API_KEY), dua folder uji stub bawaan Capacitor (`androidTest/` + `test/`, isinya hanya `assertEquals(4, 2 + 2)`), dan artefak build. Ditambah perintah **`make bersih`**. **Delapan halaman `web/src/app/pratinjau-*` SENGAJA DISIMPAN** atas keputusan pemilik produk (16 Okt 2026) karena masih dipakai memeriksa tampilan tanpa login, dan tidak pernah ikut terkirim karena di-ignore git | #96 |
| 49 | **Ganti port pooler Supabase ke 6543 (mode transaksi)** | Ditemukan saat memverifikasi pembersihan folder: backend tidak bisa hidup karena pooler Supabase **port 5432 (mode sesi)** menutup sambungan (`server closed the connection unexpectedly`), sementara `database.Connect` menggantung sampai 3×20 detik lalu `log.Fatalf`. Jaringan sehat (DNS, TCP 5432 terbuka, REST Supabase menjawab 401 dalam 0,3 detik), jadi masalahnya bukan di sisi pengguna. **Port 6543 (mode transaksi)** diuji dan lolos penuh: login berparameter menjawab 401 dalam 554 ms, register 400, tanpa galat 500 — bukti kueri dan transaksi berjalan normal. `DATABASE_URL` di `.env` diubah 5432 → **6543** atas izin pemilik produk. Catatan ditambahkan di `.env.example` dan README agar tidak terulang | #97 |
| 50 | **Peringatan "ini hanya hiburan" pada kartu tarot** | Di bawah kipas tarot ditambahkan satu baris catatan kecil: **"Ini hanya hiburan.** Jangan dibuat serius atau sampai dipercaya — cuma permainan untuk bersenang-senang, bukan ramalan dan bukan nasihat hidup." Catatan ini **selalu tampil**, bukan hanya setelah kartu dibuka, supaya terbaca sebelum orang menganggap bacaannya serius. Gayanya mengikuti aturan tampilan: 10,5 px, warna redup `#A8A3CC`, garis rambut 1 px di atasnya, tanpa emoji dan tanpa warna aksi — penekanan hanya lewat ketebalan pada kalimat pertama | #98 |
| 51 | **Tata letak 957 px dirapikan; peringatan tarot dipindah ke atas, diwarnai merah, dan diperbesar** | Dua hal. (1) Di lebar **957 px** — ukuran transisi di mana menu sudah menjadi hamburger — `PitaRingkasan` menumpuk **tiga tingkat vertikal** karena tata letak mendatarnya baru aktif di `lg` (**1024 px**); pita itu jadi terlalu tinggi dan terlihat tidak rapi. Ambangnya diturunkan ke **`min-[880px]`** sehingga di 957 px ketiga zona berjajar mendatarnya dan tingginya turun menjadi **152 px**. (2) Peringatan "Ini hanya hiburan" dipindah dari **dasar** kartu tarot ke **paling atas** (tepat di bawah judul "Tarot harian"), diwarnai **merah `#fb7185`** (`text-bahaya`), dan dinaikkan dari 10,5 px menjadi **12 px** — sesuai permintaan pemilik produk supaya jelas terlihat | #99 |



## 16.2 Urutan Pengerjaan

1. **Mekanik & data dulu** (dampaknya paling dalam): streak bertegangan (#49), dimensi menurun (#50), tarot diundi & dibuka sendiri (#51). Masing-masing diuji dan di-commit sendiri.
2. **Kerangka tampilan**: navigasi atas + laci kiri responsif (#52), Keluar pindah ke Pengaturan (#53). Semua halaman ikut karena berada di satu `app-shell`.
3. **Halaman**: dashboard tidak seragam grid (#54), Karakter berbentuk kartu (#55), Codex berbahasa sederhana (#56), dasbor admin (#57).
4. **Pembersihan akhir**: gaya visual & footer (#58), lalu perbarui README dan riwayat dokumen.
5. **Penyesuaian setelah dipakai sendiri**: kartu **"Mesin AI"** dihapus dari antarmuka (#61) karena tidak perlu dilihat pengguna; endpoint `GET /ai/status` tetap disimpan di server.
6. **Audit tampilan berurutan**: Karakter (#64) → beranda (#65) → **dashboard (#66)**. Urutan pengerjaan dashboard mengikuti dampak terbesarnya: misi yang sudah diklaim jadi riwayat ringkas → form bukti hanya muncul saat diperlukan → streak & statistik disatukan → proporsi lima dimensi → poles visual (glow, border, wadah bertumpuk, lencana berlebih).
7. **Perbaikan sesi (#67) dan tipografi/footer (#68)** dikerjakan bersama audit dashboard karena muncul dari pemakaian yang sama.
 melanjutkan pola audit yang sama: struktur kartu diseragamkan lebih dulu, baru saringan dan tindakan misi berkala. Karena dashboard dan halaman Misi memakai komponen yang sama (`QuestCard`/`QuestBoard`), perbaikan ini berlaku di keduanya.
9. **Permintaan pemakaian lanjutan (#70–#74)**: mekaniknya dulu di server — jatah misi AI harian (#70) dan misi tambahan yang ringan (#71) — karena keduanya menyentuh data dan tidak boleh bisa dilewati dari antarmuka; baru kemudian tampilan: papan peringkat dua mode (#72), penyebaran warna enam kategori (#73), lalu tutorial per halaman (#74) yang menyentuh keenam halaman sekaligus.
10. **Perapian penempatan kamus istilah (#75)**: dipindah ke Codex → Istilah supaya bisa ditemukan dari menu utama — pengguna ponsel tidak perlu menggulir sampai dasar halaman Pengaturan.
11. **Audit dasbor admin (#76)**: pola audit yang sama dilanjutkan ke halaman yang belum pernah diaudit — **kelompokkan dulu** (Peserta / Misi / Aktivitas lain), tambahkan **rasio** pada angka yang pembaginya diketahui, dan **pisahkan angka yang salah menempel**. Baris pengguna dipadatkan terakhir, setelah struktur besarnya beres. Karena halaman ini khusus admin, perubahannya tidak menyentuh halaman pengguna.

## 16.3 Batas yang Tidak Berubah

- **Tanpa skeleton loading** (§6.2) dan **animasi tetap** (§6.4) — mempercantik tampilan tidak boleh mengembalikan kerangka memuat.
- **Struktur informasi dulu, bukan padding.** Memperkecil padding pada struktur kartu yang salah hanya menghasilkan versi kecil dari masalah yang sama (#66). Yang diubah: pengelompokan, urutan, dan perilaku layout.
- **Satu lapisan permukaan per kelompok informasi.** Wadah di dalam wadah, border berulang, dan glow dekoratif hanya dipakai bila benar-benar memisahkan sesuatu.
- **Satu aksi utama per keadaan misi (#69).** Misi berkala menampilkan tombol **laporan harian** lebih dulu, lalu tombolnya berganti menjadi **penyelesaian** setelah laporannya cukup — bukan dua tombol berdampingan yang membingungkan. Aturan servernya tetap ditegakkan (penyelesaian dijawab **422** bila laporan belum cukup), dan tidak ada tombol yang dihapus.
- **Saringan tetap satu baris (#69).** Di ponsel saringan misi digeser ke samping (ujungnya memudar sebagai penanda), bukan dibungkus menjadi dua baris; tombol aksi sekunder tidak boleh menambah tinggi area saringan.
- **Hukuman tidak berantai (#71).** Misi tambahan dibuat **paling banyak satu**, ringan (XP 15, ±5 menit, tanpa alat), dan misi tambahan yang terlewat **tidak** menurunkan dimensi lagi serta **tidak** melahirkan penalti baru.
- **Jatah ditegakkan di server, bukan di antarmuka (#70).** Membatasi tombolnya saja tidak cukup — panggilan API langsung tetap dijawab **429** beserta waktu jatah kembali.
- **Tutorial hanya sekali per halaman (#74).** Penandanya disimpan **di server** (`arutha_tutorial`), bukan di penyimpanan peramban, supaya tidak bisa diakali dengan membersihkan data situs; dan tutorial satu halaman tidak menutup tutorial halaman lain.
- **Satu angka, satu tempat (#62, #76).** Dasbor admin menaruh setiap angka **tepat satu kali**: total misi di judul panel, keempat keadaannya di bilah bertumpuk, laporan harian sebagai catatan syarat, dan aktivitas lain sebagai baris ringkas. **Rasio hanya dipakai bila pembaginya memang diketahui** (perkenalan, aktif 7 hari) — tidak ada rasio yang dikarang. **Label harus memakai arti status sebenarnya**: `completed` ditulis "menunggu klaim", bukan "selesai", karena XP-nya belum diambil.
- **Satu daftar istilah (#75).** Penjelasan istilah hanya dirawat **di satu tempat** (Codex → Istilah, datanya `content/data/codex.json`); halaman lain **menautkan** ke sana, bukan menyalin isinya — supaya tidak ada dua daftar yang saling menyimpang, dan istilah yang sudah tidak dipakai lagi tidak ikut ditampilkan.
- **Tanpa kata "rombakan/revamp"** — Arutha tetap **aplikasi baru**; ini penyempurnaan tampilan, bukan penggantian versi.
- **Tanpa perubahan backend**: aturan streak, XP, level, klaim, kontrak API, dan autentikasi tidak disentuh oleh perapian tampilan (#66).
- **Rahasia tetap di server** (§7.3) dan **kredensial tidak pernah masuk repo**.
- Perubahan tampilan **tidak boleh menurunkan kecepatan**: daftar tetap satu perjalanan ke database (§6.3).

---

# 17. Penutup

Dokumen ini adalah **rencana pembangunan aplikasi Arutha** untuk **Traspac Competition 2027** (kategori Web/Mobile Apps). Pilar utamanya:

1. **Backend Go** sebagai otak aplikasi — semua logika & rahasia ada di server.
2. **Frontend Next.js** — cepat (SSR), tanpa skeleton loading, animasi tetap.
3. **Android via Capacitor** — dari basis kode yang sama.
4. **Mesin AI multi-provider** (Gemini + OpenRouter + Grok) dengan mode **round-robin + race** — yang tercepat menang, tahan diuji 1–4 QA.
5. **AI yang fokus ke pengguna** — membantu tanpa penolakan yang tidak perlu, dan selalu menjelaskan alasan.
6. **Pengalaman pengguna yang ramah orang awam** — tampilan rapi, ada tutorial singkat setelah masuk, dan fokus pada manfaat nyata bagi pengguna (Bagian 15).
7. **Sembilan aspek penilaian lomba** dijadikan kompas setiap keputusan teknis (Bagian 2).

Seluruh keputusan utama telah dikunci di Bagian 13.1; dokumen akan diperbarui seiring perkembangan.

**Riwayat Dokumen**

| Versi | Tanggal | Catatan |
|---|---|---|
| 1.39 | 17 Oktober 2026 | **Tata letak 957 px dirapikan; peringatan tarot pindah ke atas, merah, lebih besar.** Ditambah **#99**. Dari tangkapan layar pemilik produk pada lebar **957 px** — ukuran transisi (menu sudah hamburger, isi belum tata letak ponsel): `PitaRingkasan` menumpuk **tiga tingkat vertikal** karena tata letak mendatarnya baru aktif di **`lg` = 1024 px**, sehingga pita instrumen (cincin level, penggaris XP, tiga angka misi) jadi terlalu tinggi dan terlihat tidak rapi. Ambangnya diturunkan ke **`min-[880px]`**: di 957 px ketiga zona berjajar mendatarnya (grid terukur `276 / 289 / 332 px`) dan tingginya turun menjadi **152 px**; di bawah 880 px mereka kembali menumpuk vertikal seperti di ponsel. Ponsel **tidak berubah** (390 px: 356 px satu kolom, 381 px tinggi — perilaku lama), dan **1440 px tetap** (152 px, kolom tengah melebar mengisi ruang). Peringatan "Ini hanya hiburan" **dipindah dari dasar kartu ke paling atas** — tepat di bawah judul "Tarot harian" — sehingga terbaca sebelum kartu disentuh; diwarnai **merah `#fb7185`** (token `--color-bahaya`) dan diperbesar dari 10,5 px menjadi **12 px**. Satu-satunya peringatan, tanpa emoji, tanpa garis rambut (garis pemisah kepala bagian sudah ada di atasnya). Terukur pada 390/957/1440 px tanpa geser horizontal; `tsc` 0 galat, `eslint` bersih |
| 1.38 | 17 Oktober 2026 | **Kartu tarot diberi peringatan bahwa ia hanya hiburan.** Ditambah **#98**. Di bawah kipas tarot kini ada satu baris catatan kecil: **"Ini hanya hiburan.** Jangan dibuat serius atau sampai dipercaya — cuma permainan untuk bersenang-senang, bukan ramalan dan bukan nasihat hidup." Catatan ini **selalu tampil**, termasuk saat kartu masih tertutup (`0 / 3`), supaya terbaca **sebelum** orang menganggap bacaannya serius — bukan muncul setelah kartu ketiga dibuka. Bentuknya mengikuti aturan tampilan yang berlaku: **10,5 px**, warna redup `#A8A3CC`, garis rambut **1 px** di atasnya, **tanpa emoji**, dan **tanpa warna aksi** — sempat memakai violet `#8B5CF6` pada kalimat pertama, lalu diganti penekanan lewat ketebalan saja (`white/90`) karena violet adalah warna tombol aksi, bukan untuk catatan. Jarak diukur: **20 px** di atas garis dan **16 px** di bawahnya (semula 20/14 sehingga teks terasa menempel); lebar baris dibatasi `68ch` sehingga turun dari **726 px** menjadi **448 px** di desktop. Diuji pada **1440 px** (3 baris) dan **390 px** (4 baris, 358 px, tanpa geser horizontal). `tsc` 0 galat, `eslint` bersih |
| 1.37 | 17 Oktober 2026 | **Backend hidup kembali: port pooler Supabase dipindah ke 6543.** Ditambah **#97**. Saat memverifikasi pembersihan folder, backend ternyata tidak bisa dinyalakan: pooler Supabase **port 5432 (mode sesi)** menutup sambungan sehingga `database.Connect` menggantung sampai 3×20 detik lalu berhenti dengan `ping database gagal setelah 3 percobaan: context deadline exceeded`. Ditelusuri berlapis: DNS normal, TCP 5432 terbuka, REST Supabase menjawab **401 dalam 0,3 detik** (proyek hidup), dan host langsung `db.<ref>.supabase.co` hanya punya catatan IPv6 sementara mesin ini tidak punya rute IPv6 — jadi masalahnya khusus di pooler mode sesi. **Port 6543 (mode transaksi)** diuji dengan `psql` dan berhasil (`select 1` → `ok`), lalu diuji lewat aplikasi: `POST /auth/login` menjawab **401 dalam 554 ms** (kueri berparameter benar-benar sampai database), `POST /auth/register` menjawab 400, dan **tidak ada satu pun galat 500** — jadi mode transaksi aman untuk seluruh alur. `DATABASE_URL` di `.env` diubah **5432 → 6543** atas izin pemilik produk, dan catatan dua pintu pooler ini ditulis di `.env.example` serta README. Backend menyala normal (`Arutha API berjalan di :8080`, penyedia AI gemini/openrouter/grok), `healthz` 200 |
| 1.36 | 16 Oktober 2026 | **Folder proyek dirapikan; folder uji yang tak terpakai dibuang.** Ditambah **#96**. Dibuang: folder `design-preview/` yang sudah **kosong**, `.env.bak.1791906127` (**cadangan berisi 10 kunci rahasia** — berkas rahasia tidak layak menempel di folder proyek), dua folder uji stub bawaan Capacitor (`androidTest/` dan `test/` — isinya hanya `assertEquals(4, 2 + 2)`, tidak pernah dijalankan), dan artefak build (`web/.next`, `web/out`, `web/tsconfig.tsbuildinfo`, `web/android/app/build`, `web/android/.gradle`, `web/android/build`, `web/android/app/src/main/assets/public`, `backend/bin`) — semuanya dibuat ulang oleh perintah build. Ditambah perintah **`make bersih`** supaya bisa diulang kapan saja. **Ukuran proyek 335 MB → 32 MB** (tanpa `node_modules`), dan build produksi sesudahnya tetap hijau (BUILD_ID `rArrIFvj1BGVEp7ksxJfQ`) — jadi yang dibuang memang benar-benar turunan, bukan sumber. **Delapan halaman `web/src/app/pratinjau-*` tidak dihapus** sesuai pilihan pemilik produk: halaman itu masih dipakai untuk memeriksa tampilan tanpa login dan tidak pernah ikut terkirim karena di-ignore git (alasannya kini ditulis di `.gitignore` agar tidak terhapus di kemudian hari). `uploads/` (gambar bukti misi milik pengguna) dan `web/android/local.properties` (jalur SDK milik mesin ini) **tetap disimpan** — keduanya bukan artefak uji. `make lint`/`make test` hijau. Urutan tabel riwayat ini sekaligus dirapikan (sebelumnya baris 1.29–1.35 tersusun acak) |
| 1.35 | 16 Oktober 2026 | **Suntingan teks dari pemilik produk ikut dipush.** Ditambah **#95**. Dua perubahan yang ia tulis sendiri: tagline pembuka beranda menjadi **"Web & Android Self Improvement Application"**, dan baris **"Data pribadimu tidak pernah dipakai untuk iklan"** di kaki halaman dihapus. Salah ketik `Improvments` dibetulkan menjadi `Improvement`; kalimatnya tidak diubah selain itu. Diperiksa juga seluruh teks aplikasi untuk salah ketik serupa — tidak ada temuan lain (kata seperti "gimana/gitu" di prompt persona AI memang disengaja). `tsc` 0 galat, `eslint` bersih, build produksi hijau |
| 1.34 | 16 Oktober 2026 | **Perbaikan: misi harian disusun server setiap hari, condong ke dimensi yang paling rendah.** Ditambah **#94** atas laporan pemilik produk — *"kok misi daily malah jadi riwayat saja"*, lalu arahnya ditentukan sendiri olehnya: *"misi itu setiap harinya dibuat dari statistik yang paling rendah"*. **Temuan**: misi harian hanya dibuat sekali (lima bawaan saat mendaftar + tiga dari tombol AI), lalu semuanya ditandai `expired` keesokan harinya dan **tidak ada yang menggantikannya** — jadi pengguna yang sudah lewat sehari tidak punya misi harian sama sekali; terukur **8 misi harian, 8 `expired`, 0 aktif**. **Perbaikan**: `content/misi_harian.go` menyimpan kolam **30 misi harian** (enam per dimensi) dan fungsi penyusunnya; `ListQuests` memanggilnya sekali ketika misi harian hari itu belum ada. Pembagiannya condong ke yang terendah — **3 / 2 / 1 / 1 / 1** untuk delapan misi — dengan pengocokan ber-benih (nomor hari + id pengguna) supaya daftarnya tetap sama sepanjang hari, berbeda antar pengguna, dan berganti besok. **Tanpa AI, tanpa migrasi, tanpa kueri baru**: pemeriksaannya memakai daftar yang sudah diambil, dan penulisannya memakai `CreateQuestsBulk` yang sudah ada. **Terukur pada akun pemilik**: 8 misi harian baru bertanggal hari ini dengan pembagian **RAGA 3, HARTA 2, JIWA/ILMU/KARMA 1** — sesuai dimensi terendahnya; delapan misi lama tetap `expired` sebagai riwayat; halaman Misi menampilkan **9 misi aktif** di bagian *perlu dikerjakan* dan **0 yang terlewati**. Lima uji baru menjaga kebenarannya: condong ke terendah, peringkat kedua dapat dua, tetap untuk benih yang sama, tidak ada judul kembar, dan berganti antar hari. `go build`/`go vet`/`go test` hijau, `eslint` bersih |
| 1.33 | 16 Oktober 2026 | **Menu bilah atas diletakkan tepat di tengah.** Ditambah **#93** atas permintaan pemilik produk. Sebelumnya menu mengikuti arus flex sesudah pil merek, sehingga titik tengahnya meleset **98 px** ke kiri dari titik tengah bilah (617 vs 715 pada bilah 1152 px) dan jarak dari merek hanya **16 px** — itulah yang membuat bagian kiri dan tengah terlihat tidak rapi. Sekarang menu diposisikan `absolute left-1/2` dengan `-translate-x-1/2`, jadi titik tengahnya sama persis dengan titik tengah bilah, dan jarak dari merek ikut lega sendiri. **Terukur**: meleset **0 px** pada **1440 / 1280 / 1024 px**, jarak merek→menu **116 px** (dari 16 px), tanpa tumpang tindih di ketiga lebar itu; logo dikecilkan dari 36 px ke **32 px** sehingga ada napas 4 px di dalam pil merek yang tingginya 40 px. `tsc` 0 galat, `eslint` bersih |
| 1.32 | 16 Oktober 2026 | **Perbaikan: bacaan tarot yang sudah dipakai hari itu tidak lagi tertutup saat halaman dimuat ulang.** Ditambah **#92** atas laporan pemilik produk. Di #91 penafsirannya keliru: "jangan membuka sendiri" diartikan berlaku juga untuk hari yang sudah dipakai, padahal yang dimaksud hanya pada saat **pertama kali** membuka. Sekarang keadaannya dibedakan tegas — hari yang **belum** dipakai: kipas tertutup, penghitung `0 / 3`, dan tombol **Kocok kartu** tersedia; hari yang **sudah** dipakai: tiga kartunya langsung terbuka beserta ketiga baris bacaannya, tanpa tombol kocok, dan **tetap terbuka sesudah dimuat ulang**. Diperiksa di peramban: muat pertama **3 kartu terbuka** dengan bacaan yang sama, sesudah refresh **tetap 3 kartu terbuka** dan bacaannya tidak berubah; sisi sebaliknya (`terbuka: false`) tetap **0 kartu terbuka** dengan tombol kocok ada. `tsc` 0 galat, `eslint` bersih |
| 1.31 | 16 Oktober 2026 | **Bilah atas dirapikan, kipas tarot diperbesar, dan gambar tarot diganti gambar asli.** Ditambah **#91** atas permintaan pemilik produk. **(1)** Seluruh isi bilah atas disetel **setinggi 40 px** — pil merek, butir menu, lencana rentetan, dan tombol ikon — karena sebelumnya tingginya campur (pil merek 52 px, butir menu 32 px, tombol ikon 36 px) sehingga garis tengahnya tidak sejajar. Terukur: keempat jenis elemen itu kini **tepat 40 px** dengan tepi atas dan bawah yang sama. **(2)** Kipas tarot di desktop diperbesar dari **520 px** menjadi **680 px** (kartunya 90 × 154 px, dari 73 × 105 px). **(3)** Dua puluh dua kartu Major Arcana **Rider-Waite-Smith** (1909, gambar Pamela Colman Smith) diunduh dari **Wikimedia Commons** — dek ini **domain publik** (terbit sebelum 1929; penciptanya wafat 1951), jadi boleh dipakai, dan justru inilah gambar tarot yang paling dikenali orang. **Rasio kartunya dipertahankan apa adanya (1 : 1,72), tidak dipotong ke 2 : 3** — kartu Rider-Waite punya pita judul di dasarnya, dan memotongnya berarti membuang nama kartunya sendiri; percobaan pertama memotong ke 2 : 3 dan pita judulnya hilang. Geometri kipasnya karena itu disetel ulang: wadah `2 : 1`, kartu **13,3% × 45,3%**, titik putar **209%**, bentangan **130°** — hasilnya lebar kipas **0,99 × lebar wadah** dan tingginya **0,50 ×**, jadi pas persis. **(4) Kocokan otomatis**: kipasnya mengocok dirinya sendiri begitu masuk layar. Berkas gambarnya turun dari 1,8 MB ke **1,4 MB** dengan lebar 360 px mutu 78, dan tetap dimuat satu per satu. `go build` + seluruh uji Go hijau, `tsc` 0 galat, `eslint` bersih, build produksi hijau |
| 1.30 | 16 Oktober 2026 | **Tarot harian jadi tiga kartu yang dibuka sendiri pengguna, dan Peringkat jadi dua panel.** Ditambah **#89** dan **#90** atas permintaan pemilik produk. Bacaan tarot berubah dari satu kartu menjadi **kipas sebelas kartu** dengan tombol **Kocok kartu**; tiap ketukan pengguna membalik satu kartu dan menyingkap satu baris bacaan (masa lalu, kini, masa depan), dan **tidak ada kartu yang terbuka sendiri** — termasuk saat kembali di hari yang sama. Bagiannya pindah dari rel kanan ke dasar bagian misi. **Tanpa migrasi**: kolom `nomor` yang sudah ada kini dipakai sebagai satu nomor undian harian, dan ketiga kartunya diturunkan darinya lewat pengocokan ber-benih, sehingga bacaannya tetap sama sepanjang hari sementara nomor lama 1..22 tetap terbaca. Gambar kartu dikonversi ke WebP dan diseragamkan jadi 400×600 (sumbernya 225–600 px, jadi bentuknya tidak sama). Di Peringkat, sepuluh baris peserta dan enam tab kategori yang semula berbingkai sendiri-sendiri kini jadi **dua panel** — satu daftar bergaris rambut dan satu kontrol bersegmen. **Terukur**: kipas **11 kartu**, **520 × 236 px** di desktop, **348 × 166 px** di 390 px, kartu ujung tetap di dalam wadah; ketukan 1/2/3 membuka bertahap dan bacaan lengkap muncul di ketukan ketiga; **0 dari 10 baris** Peringkat masih berbingkai; tanpa geser horizontal di 390 px. `go build` + seluruh uji Go hijau, `tsc` 0 galat, `eslint` bersih |
| 1.29 | 16 Oktober 2026 | **Bagian "Semua yang kamu butuhkan" jadi tumpukan kartu yang terbuka satu per satu saat digulir.** Ditambah **#88** atas permintaan pemilik produk, dengan referensi `khadafirafa.my.id` (yang memakai GSAP ScrollTrigger). Enam butir fitur yang semula berjajar sekarang menjadi satu bagian yang **dipaku di layar** selama tiga layar guliran; tiap kartu berisi ikon, judul, keterangan, garis rambut, dua keterangan pendek berisi fakta nyata, dan satu tombol; kartu berikutnya mengintip di bawahnya, dan penghitung **`01 / 06`** mengikuti. **Cara kerjanya sengaja tidak menyalin GSAP**: tinggi bagiannya memanjang (`100vh + jumlah kartu × 55vh`) sebagai jalur gulir sementara isinya `sticky`; satu pendengar `scroll` yang diringkas `requestAnimationFrame` **hanya menghitung indeks**, dan perpindahan kartunya dikerjakan **transisi CSS** `transform` + `opacity` di kompositor — jadi tidak ada tata letak yang dihitung ulang tiap frame. Saat **"kurangi gerak"** dipilih, bagiannya tidak dipaku dan keenam kartunya tampil sebagai daftar biasa. **Satu temuan teknis**: `sticky` tidak berfungsi karena pembungkus beranda memakai `overflow-hidden` — wadah gulir mematikan `sticky` untuk semua keturunannya; pembungkusnya diganti **`overflow-clip`** yang tetap memangkas mengikuti sudut membulat tanpa menjadi wadah gulir. **Terukur**: bagian menempel di layar (atas **0 px**) di sepanjang jalur, penghitung berpindah **01 → 06** sesuai guliran, kartu berikutnya terlihat mengintip (opasitas **0,3**), di 390 px kartunya **322 × 387 px** dan muat di layar, tanpa geser horizontal, audit `getComputedStyle` **0 gradien / 0 bayangan / 0 filter**. `tsc` 0 galat, `eslint` bersih |
| 1.28 | 16 Oktober 2026 | **Lima soal lanjutan jadi pilihan, dan misi tampil sebagai cincin yang bisa diputar.** Ditambah **#86** dan **#87**. **(1)** Pemilik produk menilai lima soal lanjutan seharusnya tidak wajib: *"5 pertanyaan ini, sebetulnya user bebas memilih"*. Alurnya kini punya langkah baru `tawaran` — setelah sepuluh soal baku habis muncul satu panel berisi dua tombol: **Lanjut ke 5 soal lanjutan** atau **Cukup, langsung lihat hasilnya**. Selama mengerjakan soal lanjutan pun masih tersedia tautan berhenti, dan bila penyusunan soal lanjutan gagal perkenalan tetap diteruskan dengan sepuluh jawaban yang ada. **(2)** Rel geser mendatar di bagian *Misi untukmu* diganti **cincin yang bisa diputar** atas permintaan *"saya ingin card itu benar benar seperti cincin yang berputar"*: kartu depan tampil penuh, kartu sisi turun, mengecil, meredup, dan miring ke belakang (`rotateY` 26°/tingkat, `perspective` 1500 px), susunannya melingkar sehingga tidak ada sisi kosong, dan tingginya diseragamkan supaya tepi cincinnya rata. Putarannya bisa lewat tarikan jari, tombol panah, titik penanda, atau tombol arah papan ketik. `RelGeser` dihapus. **Perbaikan menyusul:** penunjuk semula dikunci (`setPointerCapture`) sejak `pointerdown`, dan itu membuat peramban mengirim `click` ke wadah cincin alih-alih ke tombol di dalam kartu — tombol **Kerjakan & kirim bukti** sama sekali tidak bisa ditekan. Sekarang penunjuk baru dikunci setelah tarikannya benar-benar lewat ambang 48 px, jadi ketukan biasa berjalan apa adanya dan klik hanya ditekan ketika pengguna memang menggeser. Diperiksa: klik mouse sungguhan membuka panel bukti, dan tarikan 120 px memutar cincin tanpa ikut membuka panel. **Perbaikan kedua:** panel bukti ternyata dipasang di dalam kartu, sedangkan kartu kini duduk di dalam cincin yang memakai `transform` (`rotateY`/`translateZ`) — dan transformasi apa pun membuat elemen itu jadi acuan bagi keturunan `position: fixed`. Akibatnya panelnya tidak menempel di layar: diukur di 390 px ia hanya selebar **258 px** dengan **217 px** bagian atasnya berada di luar layar, sehingga tombol **Batal** dan **Selesaikan misi** tidak terjangkau. Panelnya kini dipasang ke `document.body` lewat `createPortal` — pola yang sudah dipakai panel Ubah Profil. Diukur ulang di 390 px: panel **0..390 px**, seluruhnya di layar, dan kedua tombolnya terlihat. **Terukur**: kartu depan **340 × 219 px** di desktop dan **251 × 219 px** di 390 px (tetangganya masih terlihat 105 px), tinggi cincin **225 px** dengan sisa ruang kosong **6 px**, tanpa geser horizontal pada **360 / 768 / 1440 px**. `tsc` 0 galat, `eslint` bersih | #87 |
| 1.27 | 16 Oktober 2026 | **Rentetan hari pindah ke sebelah tanggal, dan kartu misi disusun ulang seperti kerangka kartu referensi.** Ditambah **#85** atas dua permintaan pemilik produk: "untuk streak saya ingin ada di sebelah hari tanggal saja, lalu untuk layout misi saya ingin membuatnya seperti yang di web lord-of-the-mysteriess, lalu sesuaikan seperti yang di gambar saya" — dan, setelah ditanya pilihan bentuknya, "buat seperti card saja tanpa gambar, tapi ada teks misi, reward dan lainnya di dalam card tersebut, lalu jika misi dipilih ada animasi nya juga". **(1) Rentetan hari pindah ke kepala dashboard**, di sebelah hari & tanggal dipisah garis rambut, bersama tombol **Klaim hari ini**; bagian "Rentetan hari" di rel kanan dihapus karena isinya hanya satu angka dan satu tombol. **(2) Kartu misi disusun ulang** mengikuti kerangka kartu referensi: baris kepala dengan **nama dimensi di kiri** dan **hadiah XP di pojok kanan atas** (menggantikan lencana XP yang dulu menempel pada judul, dan baris keterangan yang dulu mengulang nama dimensinya), lalu judul, keterangan (tiga baris), jenis misi, dan **satu tombol aksi selebar kartu yang menempel di dasar kartu** (`mt-auto`) sehingga kartu dalam satu baris sama tinggi tanpa rongga kosong. **Kartu misi tetap tanpa gambar** sesuai permintaan tegas pemilik produk. **(3) Animasi saat misi dipilih** — kartu menandai dirinya (bingkai violet + membesar 3 %) selama 180 ms sebelum lapisan gelap panel menutupinya, kartu yang sedang ditengok di rel membesar 1,5 %, dan animasi panelnya kini tumbuh (`scale` 0,97 → 1) di samping meluncur naik. Semua animasinya hanya `transform` dan `opacity` dan ikut mati saat "kurangi gerak". **(4) Bentuk `rows` pada `QuestCard` dihapus** sebagai kode mati. **Terukur**: 6 kartu rel sama tinggi (219 px) dengan kartu yang ditengok **325 px** (320 × 1,015), tanpa geser horizontal pada **360 / 768 / 1440 px**, audit `getComputedStyle` **0 gradien / 0 filter** dan hanya 2 `box-shadow` transparan dari `ring` 1 px. `tsc` 0 galat, `eslint` bersih. **Catatan proses**: perubahan di `globals.css` ternyata **tidak sampai ke peramban** di `next dev` (Turbopack) meski server sudah dimatikan dan dijalankan ulang — yang menyelesaikannya adalah **menghapus cache `.next`** lebih dulu; pelajaran ini dicatat di skill proyek | #85 |
| 1.26 | 16 Oktober 2026 | **Bagian Lima Dimensi di beranda berubah jadi kartu bergambar, dan sekaligus lambang dimensinya.** Ditambah **#84** atas permintaan pemilik produk yang menilai beranda "sangat jelek untuk ukuran mobile", ingin tampilannya berbentuk kartu seperti referensi `lord-of-the-mysteriess.vercel.app`, dan menilai huruf besar **J R A** sebagai penanda dimensi itu jelek. **(1) Setiap dimensi kini punya gambarnya sendiri.** Lambangnya digambar sendiri sebagai SVG lalu dirasterkan jadi **WebP 600 × 600** (6–12 KB per gambar, 60 KB seluruhnya, dimuat hanya saat mendekati layar): **bintang lima** untuk Jiwa, **belah ketupat tegak** untuk Raga, **kristal** untuk Harta, **buku terbuka** untuk Ilmu, **neraca seimbang** untuk Karma, dan **penggaris 0–100** untuk kartu penutup *Cara membacanya*. Semuanya memakai satu bahasa bentuk yang sama — bidang permukaan `#14122a`, satu cincin tipis berwarna dimensi, garis rambut gading, dan titik-titik kecil seperti peta bintang — sehingga kelimanya terbaca sebagai satu set. **(2) Label yang mengulang dibuang.** Huruf besar **J/R/A/H/K**, penanda **angka urut** di pojok, label **"01 / 05"**, dan label **"Catatan"** semuanya hilang; yang tersisa hanya gambar, nama dimensi, dan satu kalimat keterangan. **(3) Kisinya menjadi dua kolom di ponsel** (dulu satu kolom) dan tiga kolom di ≥1024 px, dengan gambar bersudut membulat dan bidang persegi supaya lambang bulatnya mengisi kartu. **(4) Catatan jujur soal pembuat gambar**: permintaan memakai nano banana atau layanan apa pun **tidak bisa dipenuhi** — kuota gratis keempat kunci Gemini untuk model gambar habis, OpenRouter menolak tanpa saldo, dan Pollinations yang gratis menyisipkan **tanda air** (diperiksa dengan memperbesar pojok gambarnya). Karena itu lambangnya dibuat sendiri sebagai vektor, bukan gambar hasil AI. **Terukur**: tinggi bagian dimensi di 360 px **3442 → 1345 px** (di 1280 px 1000 → 845 px), 6 gambar termuat seluruhnya, tanpa geser horizontal pada **360 / 390 / 768 / 1280 px**, audit `getComputedStyle` **0 gradien / 0 bayangan / 0 filter**, beranda **285,5 KB** terkompresi (HTML 11,8 KB + kode & CSS 273,7 KB). `tsc` 0 galat, `eslint` bersih, build produksi hijau; total **84 keputusan** terkunci |
| 1.25 | 15 Oktober 2026 | **Halaman Masuk & Daftar dirapikan lewat rancangan Stitch, dan berpindah di antara keduanya memakai transisi di tempat.** Ditambah **#83** atas permintaan pemilik produk ("perbaiki dulu tampilan register dan login, saya ingin rapih, coba buat menggunakan Stitch CLI dulu, lalu buat agar login dan register ketika berpindah halaman memakai transition saja"). **(1) Rancangan dibuat lewat Stitch CLI** pada proyek Arutha (`16876509531731597735`): layar *Arutha - Masuk* (`0076ce8ac17b…`) dan *Arutha - Buat Karakter Baru* (`11ca59e6c2ae…`). Strukturnya diadopsi — satu kartu **420 px**, **lambang dan nama sebaris di tengah** (dulu lambang besar `h-14` bertumpuk di atas judul), judul + subjudul, kolom isian, tombol utama, pemisah *"atau"*, tombol Google, satu catatan, **garis rambut** sebelum baris pindah halaman, dan *"← Kembali ke beranda"* di bawah kartu — sedangkan **tipografinya tetap Poppins milik aplikasi**, karena Stitch memakai Geist beserta label huruf besar berfont mono yang tidak dipakai di halaman mana pun. Kalimat yang mengulang dihapus (catatan *"Setelah mendaftar…"* sudah ada di subjudul), dan tombol Google berubah dari **pil** menjadi **persegi membulat** supaya seragam. **(2) Perpindahan Masuk ↔ Daftar tidak memuat ulang halaman**: satu kartu yang sama, hanya isinya yang berganti dengan **animasi masuk 0,28 detik**, lalu alamat diperbarui lewat `history.pushState` — tautan `/login` dan `/register` tetap benar, tombol kembali peramban tetap bekerja, dan **email serta kata sandi yang sudah diketik tidak hilang**. **(3) Satu bug ditemukan dan diperbaiki**: tombol Google (div milik Google) memakai lebar tetap hasil pengukuran pertama dan tidak mau menyusut, sehingga kartu tidak bisa mengecil — pada 360 px halaman **bisa digeser mendatar 60 px**. Sekarang lebarnya dihitung dari lebar wadah (dibatasi 200–400 px, batas Google), digambar ulang lewat `ResizeObserver` saat wadah berubah, dan wadahnya memakai `min-w-0` + `overflow-hidden`. **Terukur**: kartu **420 px** di ≥768 px, **328 px** di 360 px, **358 px** di 390 px; muat segar di 360 px luapan **0**; jendela dikecilkan 1280 → 360 px luapan **0** (sebelumnya 60); audit `getComputedStyle` halaman masuk **0 temuan**. `tsc` 0 galat, `eslint` bersih, build produksi hijau; total **83 keputusan** terkunci |
| 1.24 | 15 Oktober 2026 | **Seluruh gradien dan glow dihapus — aplikasi kini benar-benar rata.** Ditambah **#82** setelah pemilik produk menjawab dua pertanyaan yang menggantung dengan "gunakan saranmu". Aturan "tanpa gradien, glow, bayangan jatuh" sudah lama dikunci, tetapi masih ada sisa dari masa sebelumnya; semuanya dibersihkan dalam satu pass: **(a) `.aurora`** — tiga `radial-gradient` yang menjadi latar lima halaman (Masuk, Daftar, tidak-ditemukan, gerbang aplikasi, perkenalan) **dihapus**, latarnya kini warna rata; **(b) `.panel-glow`** — bayangan cahaya ungu di tujuh tempat **dihapus**, termasuk properti `glow` pada komponen `Panel` yang ternyata tidak dipakai siapa pun; **(c) `.shimmer`** beserta `@keyframes arutha-shimmer` **dihapus** dari punggung kartu tarot; **(d) bilah kemajuan level** di Dasbor berubah dari gradien violet menjadi **violet rata `#8b5cf6`**; **(e) punggung kartu tarot** berubah dari gradien radial menjadi **permukaan rata**; **(f) sorotan hover baris misi** berubah dari gradien emas tipis menjadi **sorotan rata `hover:bg-white/5`**. Terukur dengan `getComputedStyle` menyapu seluruh elemen di **12 halaman**: **0 gradien, 0 filter, 0 bayangan teks, 0 `backdrop-filter` pada panel**; `box-shadow` yang tersisa hanya **cincin 1 px** dan `backdrop-filter` hanya di **latar dialog yang muncul sesaat** (toast, sorotan tutorial, laci menu). Tanpa geser horizontal pada **360 / 768 / 1280 px**. **Tujuh halaman dalam tidak ditata ulang menjadi tiga kolom** — setelah diukur, ketujuhnya sudah rapi (satu panel berisi baris berpemisah garis rambut, bukan deretan kotak sejenis), jadi yang dibutuhkan memang hanya pembersihan warna, bukan perombakan susunan. `tsc` 0 galat, `eslint` bersih, build produksi hijau; total **82 keputusan** terkunci |
| 1.23 | 15 Oktober 2026 | **Animasi dipakai hemat, dan tidak ada pustaka baru yang ditambahkan.** Ditambah **#81** setelah pemilik produk bertanya apakah animasinya akan memberatkan web. **(1) Pustaka tidak ditambah** — `framer-motion` sudah dipakai 13 komponen dan chunk-nya (**47,0 KB**) sudah ikut terkirim di beranda; paket `motion` adalah nama baru pustaka yang sama, jadi memasang keduanya berarti dua lapis animasi di satu halaman. `npx motion-ai` resmi tetapi bukan runtime situs (nol pengaruh ke bundel), jadi tidak dijalankan. **(2) Komponen "Ring" ditolak** — komponen Galeri Motion UI itu berbayar (Motion+) dan menyembunyikan 4–5 dari 6 misi; sebagai gantinya bagian *Misi yang perlu dikerjakan* di Dasbor menjadi **rel geser `scroll-snap` bawaan peramban**: 0 byte tambahan, tanpa JavaScript per frame, tetap bisa digeser jari/roda/papan ketik, dengan tombol panah dan titik penanda. **(3) Grafik statistik Karakter** — contoh `motion.dev/examples/vue-line-graph` tidak dipakai apa adanya (itu Vue + Motion+); yang diambil idenya: garis grafik **tergambar** (`pathLength` 0 → 1) lalu titik ujungnya menyusul, pada SVG yang sudah ada. **(4) Beranda** mendapat animasi hemat: tiap bagian **muncul** saat masuk layar, angka **menghitung naik**, dan bilah **tumbuh** (`scaleX`). **(5) Aturan animasi dikunci** — hanya **`transform` + `opacity`** (berjalan di kompositor, bukan mesin tata letak), **sekali jalan**, **tidak ada animasi yang mengikuti gulir**, dan **"kurangi gerak"** dihormati lewat hook sendiri `useKurangGerak` (nilai `false` pada render pertama, dibetulkan di efek sebelum cat pertama — hook bawaan membaca media query saat render sehingga HTML server dan render klien bisa berbeda). Angka yang beranimasi menulis langsung ke simpul teks lewat `animate()`, bukan state React, sehingga tidak ada render ulang 60×/detik dan nilai akhirnya tetap terbaca tanpa JavaScript. **Terukur pada build produksi** (jumlah berkas yang benar-benar terkirim, terkompresi): beranda **270,0 → 275,5 KB (+5,5 KB / +2,0 %)**, Dasbor **297,1 → 297,2 KB**, Masuk **297,1 → 297,2 KB**, Karakter **291,9 → 297,3 KB**; audit `getComputedStyle` beranda & Karakter **0 temuan**; chunk `framer-motion` sudah ada di kedua versi. Dicatat pula: baris **#79** dan **#80** yang sebelumnya hanya masuk ke §16.1 dan Riwayat Dokumen kini **dilengkapi di §13.1**, dan versi dokumen di kepala yang tertinggal di **1.19** disamakan menjadi **1.23**. `tsc` 0 galat, `eslint` bersih, build produksi hijau; total **81 keputusan** terkunci |
| 1.22 | 15 Oktober 2026 | **Bilah atas halaman dalam jadi pil, dan halaman Karakter ditata ulang jadi tiga kolom kartu.** Ditambah **#80** setelah pemilik produk menilai halaman dalam belum mengikuti referensi (`Profile_references.jpeg`, `Dashboard_references.jpeg`). (1) **Bilah atas** di `app-shell` berubah dari bilah rata berbingkai bawah menjadi **satu bilah pil** yang mengambang: tombol laci (hanya layar sempit), **lambang di dalam pilnya sendiri**, butir menu sebagai pil, lalu pil rentetan hari dan dua lingkaran (surat & pengaturan) di ujung kanan — berlaku di **semua halaman**. (2) **Halaman Karakter** berubah dari tumpukan satu kolom menjadi **tiga kolom kartu** (lebar terukur **357 px** seragam) di mana tiap kolom **menumpuk kartunya sendiri** — bukan kisi yang memaksa kartu sebaris sama tinggi, karena itu menyisakan rongga kosong di dalam kartu. Kartunya dibagi agar tinggi ketiga kolom berimbang: *Identitas · Profil · Bakat* / *Ringkasan angka · Lima Dimensi* / *Riwayat · Perkembangan*. **Panel Lima Dimensi dipecah** jadi *Lima Dimensi* dan *Perkembangan* supaya tidak ada kartu yang menjulang jauh lebih tinggi daripada tetangganya; identitas dan ringkasan angka turun jadi **dua kolom di dalam kartunya** karena kini duduk di kolom sempit. Terukur di peramban: tinggi kolom **720 px** (isi 718 / 653 / 720 px), sudut kartu **20 px**, tanpa geser horizontal pada **390 px (390 = 390)** dan **1440 px**, dan seluruh halaman lain (Misi, Peringkat, Codex, Pendamping, Pengaturan, Bakat, Surat) tetap tanpa luapan. `tsc` 0 galat, `eslint` bersih, build produksi hijau; total **80 keputusan** terkunci |
| 1.21 | 15 Oktober 2026 | **Beranda dirombak ulang menyeluruh — kali ini seluruh kerangkanya, bukan hanya bagian bawah.** Ditambah **#79** setelah pemilik produk menilai hasil #78 belum mirip. Beranda ditulis ulang mengikuti **geometri yang diukur dari piksel** `References_arutha/Landingpage_references.jpeg` (gambar ternyata **wireframe potret**; kartu mockup ≈ **608 × 880 px**, bukan 1080 × 1080): (1) **bilah atas berbentuk pil** — lambang di dalam pil, empat tautan (Lima Dimensi, Fitur, Cara Kerja, Codex), pil tombol **Mulai gratis**, lalu satu **lingkaran** di ujung kanan; (2) **pembuka** dengan judul bertingkat dan blok contoh aplikasi di kanan; (3) **kisi lima dimensi 3 × 2 bersudut membulat** — tiap petak berisi penanda angka kecil di kanan atas dan **huruf besar** di kiri bawah, judul serta keterangan di bawahnya; petak keenam diisi catatan *"Cara membacanya"* berpola sama; (4) **tiga kotak langkah 144 px bertingkat** (0 / +160 / +40 px) berisi angka besar; (5) **panel ajakan akhir** dengan satu tombol pil violet. **Sudut membulat besar** menggantikan aturan lama 4 px untuk beranda (aturan lama diperbarui atas izin pemilik produk). Cara mengukur ikut berubah: **deskripsi gambar tidak lagi dipakai untuk mengukur** karena terbukti tidak konsisten — geometri diambil dengan skrip Python dari piksel. Terukur di peramban: audit `getComputedStyle` **0 temuan** (tanpa gradien/bayangan/blur/backdrop), tanpa geser horizontal pada **390 px (390 = 390)** dan **1440 px**, urutan kotak langkah **2199 / 2359 / 2239 px** (selisih 0 / +160 / +40), tombol utama **`#8b5cf6` teks putih**. `tsc` 0 galat, `eslint` bersih, build hijau; total **79 keputusan** terkunci |
| 1.20 | 15 Oktober 2026 | **Beranda ditata ulang total mengikuti referensi tata letak.** Ditambah **#78**: pembuka jadi **dua kolom** (teks 7/12 di kiri, blok contoh aplikasi 5/12 di kanan), lima dimensi jadi **kisi berselang 3 × 2** (kolom tengah digeser 64 px, kolom kanan 32 px — tepinya tidak rata seperti susunan bata; petak keenam diisi catatan *"cara membacanya"* supaya tidak ada lubang di kanan bawah), fitur jadi **dua kolom** (teks pengantar 5/12 + enam butir 7/12 tanpa kotak), cara kerja tetap tiga kolom bergaris, ajakan akhir jadi satu panel terpusat — seluruh bagian dipisah **garis rambut 1 px**. Token warna baru khusus beranda: kanvas `#0b0a16`, permukaan `#14122a`, teks sekunder `#a9a4d4`, judul gading `#f4f1e9`, label kecil emas redup `#c6a463`; **tombol tetap violet `#8b5cf6`** karena warna aksi sudah dikunci (#58). Cahaya latar bergerak `aurora-hidup` beserta `@keyframes arutha-aurora` **dihapus** (melanggar "tanpa gradien & glow" dan tak terpakai lagi). Diperiksa di peramban pada **390 px dan 1440 px**: tanpa geser horizontal (390 = 390), tanpa gradien/bayangan/blur tersisa (audit `getComputedStyle` = 0 temuan), urutan kisi dimensi terukur 965/1029/997 lalu 1310/1374/1342 px, dan tampilan pengguna yang sudah masuk menampilkan **"Buka Dashboard"**. `tsc` 0 galat, `eslint` bersih, build hijau; total **78 keputusan** terkunci |
| 1.19 | 14 Oktober 2026 | **Dasbor admin dirapikan.** Ditambah **#76**: sepuluh kartu angka setara dikelompokkan menjadi **Peserta** (empat kartu, kini **selalu selebar sama** — dulu dua kartu terakhir selebar dua kali kartu lain), **Misi** (satu panel dengan **bilah bertumpuk** empat keadaan yang jumlahnya sama dengan total misi, plus laporan harian sebagai syarat misi berkala), dan **Aktivitas lain** (kartu tarot, ganti nama, surat belum dibaca menjadi tiga baris keterangan). Label **"selesai" diganti "Menunggu klaim"** karena status `completed` berarti bukti sudah lolos tetapi XP belum diambil; **bilah rasio** ditambahkan pada kartu yang pembaginya diketahui (perkenalan 11 dari 11; aktif 7 hari 10 dari 11); teks kepala tidak lagi menjanjikan **"keadaan mesin AI"** yang kartunya sudah dihapus (#61); nama pengguna tidak lagi terpotong dan "aktif" + "gabung" jadi satu baris. Terukur: blok angka @360 px **1.021 → 322 px** (−68 %), tinggi halaman @360 px **3.134 → 2.548 px** (−19 %), lebar kartu seragam (233 px @1024, 267 px @1280+), tanpa geser horizontal pada 360/1024/1280/1440 px; `tsc` 0 galat, `eslint` bersih, build hijau; total **76 keputusan** terkunci |
| 1.18 | 14 Oktober 2026 | **Kamus Istilah dipindah ke Codex → Istilah.** Ditambah **#75**: daftar istilah yang dulu berada di **paling bawah halaman Pengaturan** dipindah ke **Codex → Istilah** supaya bisa ditemukan dari menu utama — terutama bagi pengguna ponsel. Pengaturan kini hanya memuat **satu pintasan** selebar kartu yang sekali ketuk membuka `/codex?bagian=glosarium` (nama bagian tak dikenal diabaikan, jadi tautan lama tetap aman). Dua daftar yang sebelumnya dirawat terpisah **disatukan** menjadi **18 entri** (ditambah **The Arbiter** dan **Soul Guard**), dan istilah yang sudah tidak ada di aplikasi (Oracle, Ascension Phase, Decay) **dibuang** karena menjelaskan hal yang tidak bisa ditemukan pengguna. `lib/terms.ts` dipangkas menjadi istilah yang benar-benar muncul di antarmuka (13) untuk tooltip di tempat. Diuji di peramban: pintasan membuka Codex tepat pada tab **Istilah** (18 entri, kedua pendamping ada), dan pada lebar **360 px** kartu pintasan tidak meluber sementara baris tab membungkus sehingga tab aktif tetap terlihat. `go build`/`go vet`/`go test` lulus, `tsc` 0 galat, `eslint` bersih, build hijau; total **75 keputusan** terkunci |
| 1.17 | 14 Oktober 2026 | **Jatah misi AI, misi tambahan, papan peringkat dua mode, warna kategori, dan tutorial per halaman.** Ditambah **#70** (tombol "Buat misi dengan AI" hanya **sekali sehari**, ditegakkan di server dengan jawaban **429** + waktu jatah kembali; penanda kolom `arutha_quest_log.sumber = 'ai'`; tombol berubah menjadi "Jatah AI habis"), **#71** (misi harian yang terlewat memunculkan **paling banyak satu** misi tambahan **ringan** — XP 15, ±5 menit, tanpa alat — dan hukumannya **tidak berantai**), **#72** (papan peringkat bawaannya **10 Besar + posisi sendiri** yang disematkan dengan pemisah "posisimu", plus pilihan **1–100**), **#73** (HARTA `#fbbf24` → **`#a3e635`** karena nyaris kembar dengan emas Level, lencana rentetan hari pindah ke `--color-streak`, titik warna kategori selalu tampil), dan **#74** (tabel `arutha_tutorial`; tutorial **per halaman** untuk Dasbor 7 / Misi 4 / Peringkat 4 / Kodex 4 / Pendamping 6 / Karakter 4 langkah, sekali saja, dengan **The Arbiter** dan **Soul Guard** dijelaskan satu per satu). Migrasi `000010_misi_ai_penalti_tutorial` menambah kolom `sumber` + tabel `arutha_tutorial`. Diuji di peramban: jatah AI menjawab **429** pada percobaan kedua, misi penalti tidak berantai, mode 10 Besar menampilkan 10 baris + baris posisi sendiri sementara 1–100 menampilkan seluruh peserta, dan keenam tutorial berjalan lalu tidak muncul lagi setelah dimuat ulang. `go build`/`go vet`/`go test` lulus, `tsc` 0 galat, `eslint` bersih, build hijau; total **74 keputusan** terkunci |
| 1.16 | 14 Oktober 2026 | **Halaman Misi dirapikan.** Ditambah **#69**. Satu struktur kartu untuk misi harian & berkala — XP menempel judul, ringkasan dua baris, satu baris keterangan (dimensi · jenis · kemajuan laporan), satu bilah tipis, satu tombol — sehingga selisih tinggi kartu berkala vs harian tinggal **12 px** (dulu 82–101 px) dan grid desktop seimbang; garis pemisah di dalam kartu dihapus dan kartu memakai permukaan `.panel-soft` tanpa garis ungu tegas; **satu aksi utama per keadaan** (laporan harian lebih dulu, penyelesaian menyusul — tombolnya berganti sendiri, tidak ada tombol yang dihapus, aturan server **422** tetap ditegakkan); **saringan satu baris** di semua ukuran — strip yang bisa digeser dengan ujung memudar di ponsel dan tombol "Buat misi dengan AI" pindah ke baris judul di ponsel; bilah kemajuan dilepas dari `framer-motion` menjadi transisi CSS. Area di atas misi pertama turun **285 → 194 px** (360 px) dan **181 → 153 px** (1440 px); tinggi halaman Misi turun **8–17 %**. Diperiksa pada 360/390/768/1024/1440 px tanpa geser horizontal; `tsc` 0 galat, `eslint` bersih, build hijau; total **69 keputusan** terkunci |
| 1.15 | 14 Oktober 2026 | **Dashboard dirapikan, sesi dan tipografi diperbaiki.** Ditambah **#66** (dashboard: tiga panel jadi satu panel ringkasan, aturan rentetan hari pindah ke tooltip, daftar misi dipecah menjadi *Perlu dikerjakan* / *Menunggu hadiah* / *Riwayat*, form bukti keluar dari kartu dan muncul sebagai panel, deskripsi misi jadi dua baris, kartu tarot jadi satu baris, angka lima dimensi di samping label, `backdrop-filter` dihapus dari `.panel`), **#67** (sesi tidak lagi terputus saat berpindah halaman: penyegaran token dijalankan **sebelum** halaman digambar di `src/proxy.ts`, halaman terjaga 6 → 10), dan **#68** (Black Ops One hanya untuk frasa pembuka beranda + Poppins untuk seluruh antarmuka, judul satu warna, footer dirapikan dan teks \"dibuat untuk Traspac Competition 2027\" diganti \"dibuat oleh aruthtale\"). Tinggi dashboard turun **16–35 %** (360 px: 3.109 → 2.023 px; 768 px: 2.213 → 1.803 px; 1440 px: 1.663 → 1.398 px). Diperiksa pada 360/390/768/1024/1440 px tanpa geser horizontal; `tsc` 0 galat, `eslint` bersih, build hijau; total **68 keputusan** terkunci |
| 1.14 | 14 Oktober 2026 | **Beranda dirapikan.** Ditambah **#65**. Enam kotak fitur, lima kotak dimensi, dan tiga kotak langkah diganti menjadi satu panel lima baris berpemisah garis tipis (lima dimensi), daftar tanpa kotak (fitur), dan satu panel tiga kolom bergaris pemisah (cara kerja) — kotak berbingkai **18 → 5**, panel **16 → 4**. Kartu di dalam kartu ("Misi hari ini") jadi pemisah garis tipis; animasi mengapung terus-menerus dihapus; kelas `gold-text` yang sudah bukan gradasi diganti `text-aurum` dan dihapus dari CSS; kartu ilustrasi diberi keterangan "contoh tampilan aplikasi — bukan data pengguna"; isi halaman dibungkus `<main>` dan tiap bagian memakai `scroll-mt-20`. Tinggi beranda turun 10–23 %. Diperiksa pada 360/390/768/1024/1440 px tanpa geser horizontal; total **65 keputusan** terkunci |
| 1.13 | 14 Oktober 2026 | **Halaman Karakter dirapikan sesuai audit tampilan.** Ditambah **#64**. Empat kotak angka pendukung digabung jadi **satu deretan ringkasan** (kotak berbingkai 20 → 6, panel 9 → 5); grafik perkembangan menempel di panel Lima Dimensi; riwayat perubahan menampilkan **selisih (+1/−2) di samping nilai saat itu** dengan pemisah garis tipis dan tombol **Tampilkan semua**; panel Identitas jadi dua kolom dengan penjelasan `<details>`; kanvas radar 260 → 300 px dan kanvas grafik 660×240 → 360×200 px agar label terbaca di ponsel; animasi bilah dihormati `prefers-reduced-motion`. **Konsistensi data diverifikasi**: nilai ringkasan (`GET /stats`) sama dengan baris terbaru tiap dimensi di `stat_history`, dan angka RAGA 17 / ILMU 37 / KARMA 25 pada screenshot adalah **nilai pada saat perubahan lama terjadi**, bukan kesalahan. Tinggi halaman turun 18–19 %. Diperiksa pada 360/390/768/1024/1440 px tanpa geser horizontal; total **64 keputusan** terkunci |
| 1.12 | 14 Oktober 2026 | **Tampilan ponsel dirapikan.** Ditambah **#63**. Kartu identitas Karakter disusun bertingkat — baris pertama hanya avatar dan nama, sehingga nama tidak lagi terpotong dan kolom teksnya tidak lagi tersisa 42 px di layar 360 px; label rasi bintang & arketipe pindah ke barisnya sendiri. Tombol **Klaim hari ini** turun ke barisnya sendiri di ponsel. Bilah atas dipadatkan (subjudul disembunyikan di ponsel, tombol & penanda diperkecil, penanda level/rentetan tidak ditampilkan di dasbor dan Karakter). Kontras teks sekunder dinaikkan di **27 tempat**. Bundel Android disegarkan (`pnpm android:sync`) dan APK debug dibangun ulang. Diperiksa pada 360/768/1280 px tanpa geser horizontal |
| 1.11 | 14 Oktober 2026 | **Tampilan dirapikan: tidak ada angka yang diulang dalam satu halaman.** Ditambah **#62**. Kartu level & XP: cincin level + satu baris XP + bilah kemajuan (sebelumnya kata "Level" muncul tiga kali dan XP dua kali di satu kartu). Panel lima dimensi digabung jadi satu panel ("Peta Dimensi" + "Nilai Tiap Dimensi" → "Lima Dimensi"), rata-rata & dimensi terkuat pindah ke baris judul. Kartu rentetan hari dipadatkan (label "STREAK" dihapus, penjelasan jadi satu baris). Penanda level & rentetan hari tidak lagi ditampilkan di bilah atas pada halaman dashboard. Kartu angka di halaman Karakter tidak lagi mengulang level, XP, dan rentetan hari. Diperiksa pada 360/768/1280 px tanpa geser horizontal. §16 diperbarui (14 permintaan); total **62 keputusan** terkunci |
| 1.10 | 14 Oktober 2026 | **Kartu "Mesin AI" dihapus dari antarmuka.** Ditambah **#61**: daftar penyedia AI, jumlah kunci, model, dan cache **tidak ditampilkan lagi** — dihapus dari halaman Pengaturan dan dasbor admin beserta komponen `ai-status-panel.tsx`, hook `useAiStatus`, tipe `AiStatus`, serta pemanggilan `GET /ai/status` dari web (endpoint tetap ada di server untuk pemeriksaan teknis). Dasbor admin kini fokus ke **ringkasan pengguna, misi, dan siaran**. §16 diperbarui (13 permintaan); total **61 keputusan** terkunci |
| 1.9 | 14 Oktober 2026 | **Dasbor admin, kerapian tampilan, dan aturan responsif selesai.** Ditambah **#59** (semua halaman wajib responsif pada 360/768/1280 px; menu di atas pada layar lebar, laci pada layar sempit) dan **#60** (dasbor admin berdiri sendiri, menu muncul dari `role`, halaman mengalihkan pengguna biasa, server tetap **403**). Endpoint **`GET /admin/ringkasan`** baru (satu kueri, dijaga `RequireAdmin`); halaman **`/admin`** dengan ringkasan pengguna & misi, tabel pengguna terbaru, dan siaran admin; footer publik jadi komponen **`SiteFooter`**; **seluruh teks gradien dihapus** dari aplikasi (bukan hanya landing page) dan tombol gradien diganti warna pekat. §16 diperbarui (12 permintaan); total **60 keputusan** terkunci |
| 1.12 | 20 Oktober 2026 | **Kurva XP diringankan** — level 2 cukup **750 XP**, lalu bertambah **250** tiap kenaikan (sebelumnya 1.000 + 500), diterapkan sama di `helpers.go` dan `utils.ts` dan **level semua akun dihitung ulang** dari XP-nya (#31 diperbarui). **Misi buatan sendiri**: pilih harian/mingguan/bulanan, tenggat 7–30 hari untuk bulanan, tulis sendiri tujuannya, AI menyusun rincian **dan sanksinya** (harian 2, mingguan 5, bulanan 10 poin ke dimensi misi) dengan peringatan konfirmasi; satu misi bulanan per bulan dan satu mingguan per minggu, misi berkala yang lewat tenggat otomatis gagal dan memotong poin. **Kotak surat**: surat yang sudah dibaca bisa dihapus (satuan atau semua). **Android**: bilah navigasi bawah lima tab, Peringkat pindah ke Dasbor. **Tarot harian** di web jadi pita selebar halaman. **Bakat**: satu reroll gratis per akun — ganti ketiga kartu sekaligus, tersimpan sampai dipakai (#84). Total **84 keputusan** terkunci |
| 1.14 | 20 Oktober 2026 | **Jatah AI per jenis, dan kabar admin tanpa menyegarkan.** Ditambah **#88** (jatah "Buat misi dengan AI" dipisah: harian sekali sehari, mingguan sekali seminggu, bulanan sekali sebulan — satu misi mingguan tidak lagi memakan jatah harian; waktu kembalinya diterangkan per jenis, bukan selalu "besok") dan **#89** (perubahan XP atau surat dari admin masuk sendiri: `useMe` menyegar tiap 15 detik dan `usePantauAdmin` mengubah perubahan itu menjadi satu toast). **Terukur**: `misi_ai.harian` tetap `true` setelah satu misi `weekly`; tiap jenis 429 pada pemakaian kedua; toast XP muncul 4 detik setelah admin menambah XP dan toast surat 2 detik setelah admin mengirim surat, keduanya tanpa penyegaran halaman. `tsc` 0 galat, `eslint` bersih, `go test ./...` hijau. Total **89 keputusan** terkunci |
| 1.13 | 20 Oktober 2026 | **Transisi Masuk ↔ Daftar, judul beranda pakai Poppins, dan bilah menu bawah juga di ponsel.** Ditambah **#85** (berpindah antara Daftar dan Masuk kini dianimasikan di tempat: isi lama turun sambil memudar lalu isi baru naik, alamat tetap diperbarui lewat `pushState` sehingga isian tidak hilang), **#86** (h1 beranda *"Ubah hidup nyata menjadi sebuah permainan"* pindah dari Black Ops One ke **Poppins** — terukur `getComputedStyle` → `Poppins`), dan **#87** (bilah navigasi bawah lima tab kini tampil juga di ponsel web: terukur pada 390 px lima tautan `/dashboard,/quests,/companion,/codex,/profile` muncul, `pb-28` aktif, laci dilepas; pada 1280 px bilah bawah tidak ada dan laci kembali tampil). `tsc` 0 galat, `eslint` bersih. Total **87 keputusan** terkunci |
| 1.7 | 14 Oktober 2026 | **Kotak surat, tarot harian, Codex, penjaga bukti tiga lapis, dan laporan harian selesai.** Kotak surat dengan jenis `sistem`/`admin`, lencana belum dibaca lewat `GET /me`, dan siaran admin satu kueri (#44); kartu **tarot harian** yang sama sepanjang hari, dihitung dari pengguna + tanggal tanpa database (#45); halaman **`/codex`** delapan tab yang bisa dibaca tanpa login (#46); **penjaga bukti tiga lapis** — aturan Go dulu, catatan kembar, lalu The Arbiter yang benar-benar melihat foto, dengan pagar penglihatan 40 detik dan penolakan tegas bila foto tak bisa diperiksa (#47); misi **weekly/monthly wajib laporan harian** dengan ambang kolom generated (3 dan 4 hari) dan satu laporan per hari (#48). Gambar tarot dipindahkan ke berkas lokal di `web/public/tarot/` supaya tidak bergantung pada layanan luar; jumlah belum dibaca, tarot, dan Codex masuk ke tabel endpoint; total **48 keputusan** terkunci |
| 1.6 | 14 Oktober 2026 | **Papan peringkat selesai (backend + halaman).** Endpoint `GET /leaderboard?kategori=…` dengan enam kategori (Level/total XP + lima dimensi) dalam **satu kueri** — jumlah peserta lewat sub-query skalar dan **nomor peringkat dihitung saat menyusun balasan** (#43). Halaman `/leaderboard` menampilkan tab kategori, ringkasan posisi sendiri, dan menandai baris pengguna; masuk ke navigasi utama. Data contoh peserta ada di `backend/seed/peserta-demo.sql` (akun `@arutha.example`); §5, §6.2, §8.4, §8.5, §8.6, dan tabel endpoint diperbarui; total **43 keputusan** terkunci |
| 1.5 | 14 Oktober 2026 | **Fase 4 selesai: jumlah perjalanan ke database dipangkas.** Kueri berurutan digabung jadi satu kueri per alur (#40) — onboarding 14 → 2 permintaan, misi bawaan 10 → 1; **pemeriksaan koneksi pooler hanya setelah menganggur >3 menit** (#41) sehingga `GET /me` setelah jeda 2,5 detik turun **1.382 ms → 273 ms**; kueri yang tidak terpakai dihapus (#42). Migrasi `000006_performa_kueri` menambah indeks `uq_onboarding_answer_user_question` + `idx_stat_history_user_time`; **§6.6 baru berisi hasil pengukuran**; §6.3 dan §11.1 diperbarui; total **42 keputusan** terkunci |
| 1.4 | 14 Oktober 2026 | **Bukti misi wajib, gambar opsional** — catatan minimal 15 huruf, gambar maksimal 5 MB dengan tipe diperiksa dari isinya (#35, #36); **bukti yang tidak sesuai misi membuat misi DITOLAK (422) dan tetap berjalan**, bukan sekadar memotong XP — perilaku `SetQuestXP` dihapus (#37, memperbarui #17); **ganti nama panggilan dibatasi 3 kali per 7 hari** dengan jendela berjalan (#38) dan **dipisah dari username** (#39, memperbarui #30). Migrasi `000005_bukti_dan_ganti_nama` menambah kolom bukti di `arutha_quest_log` + tabel `arutha_name_change`; §4 (aturan bukti misi), §8.2, dan §11.1 diperbarui; total **39 keputusan** terkunci |
| 1.3 | 14 Oktober 2026 | **Kurva XP & level baru** — 1.000 XP untuk level pertama, bertambah 500 setiap kenaikan berikutnya (#31); **statistik awal maksimal 50** (#32); **pagar waktu analisis perkenalan 90 detik** (#33); **tutorial dasar sekali seumur akun** dengan sorotan bercahaya, balon percakapan gaya komik, dan tombol lain yang terkunci (#34). Migrasi `000004_tutorial` menambah kolom `arutha_user.tutorial_at`; total **34 keputusan** terkunci |
| 1.2 | 14 Oktober 2026 | **Tiga pilihan (1, 2, 3) + satu jawaban sendiri** di setiap pertanyaan perkenalan (#27); **nama panggilan & tanggal lahir jadi satu langkah** dan diminta juga di formulir daftar email & kata sandi sehingga pengguna manual **langsung ke pertanyaan** (#28); **layar tunggu analisis AI** dengan tahap pemrosesan bercentang, penghitung detik, dan slide FAQ (#29); **nama tampil = nama panggilan** di seluruh halaman (#30). `CreateUser` menyimpan nama & tanggal lahir, `UpdateProfile` mengubah nama + username, §15.6 diperbarui; total **30 keputusan** terkunci |
| 1.1 | 14 Oktober 2026 | Tambah **Masuk dengan Google** (§13.1 #22), **alur perkenalan wajib** nama → tanggal lahir → 10 pertanyaan → rasi bintang & arketipe (#23), **data dunia di server** lewat `GET /codex` (#24), **analisis perkenalan tahan gagal** (#25), dan catatan warna arketipe di web (#26). Tabel `onboarding_answer` + kolom baru `arutha_user` masuk §8.2; §15.6 ditulis ulang sesuai hasil pembangunan; total **26 keputusan** terkunci |
| 1.0 | 13 Oktober 2026 | PRD Arutha untuk Traspac Competition 2027 (Go + Next.js + Capacitor + multi-AI); 16 keputusan dikunci di §13.1 |

**Cara Memperbarui Dokumen Ini:** setiap keputusan baru yang dikunci dipindahkan dari Bagian 13.2 ("Masih Terbuka") ke Bagian 13.1 ("Sudah Diputuskan") dan ke bagian terkait, lalu dicatat di Riwayat Dokumen.
