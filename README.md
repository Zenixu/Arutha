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
├── backend/     # API Go (cmd, internal, migrations, queries)
├── web/         # Aplikasi web Next.js (App Router, src/)
├── docs/        # PRD & data referensi
├── docker-compose.yml
└── Makefile
```

## Menjalankan (lokal)
```bash
cp .env.example .env
docker compose up --build      # atau: make up
curl http://localhost:8080/healthz
```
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
      misi oleh AI**, serta **verifikasi bukti misi** (AI menilai, tapi misi tetap selesai —
      hanya XP yang disesuaikan). Sudah terhubung sampai antarmuka web di halaman
      **`/companion`**. Lolos `gofmt`, `go vet`, `go test`, dan uji end-to-end (HTTP + peramban).
- [ ] Fase 4 — Kebijakan AI & performa (audit kecepatan, prefetch)
- [ ] Fase 5 — Android (Capacitor)

### Halaman web
| Path | Isi |
|---|---|
| `/` | Beranda: penjelasan lima dimensi, fitur, cara kerja |
| `/login`, `/register` | Masuk & daftar akun |
| `/dashboard` | Ringkasan: level, XP, streak, peta dimensi, misi untukmu |
| `/quests` | Semua misi dengan tab Daily/Weekly/Monthly/Spesial + tombol "Buat misi dengan AI" |
| `/companion` | Pendamping AI: obrolan The Arbiter / Soul Guard, cek kondisi emosi, keadaan mesin AI |
| `/profile` | Karakter: radar lima dimensi + grafik perkembangan |
| `/settings` | Ubah profil, informasi akun, kamus istilah |

### Endpoint API
| Method | Path | Auth |
|---|---|---|
| GET | `/healthz` | — |
| POST | `/auth/register` | — |
| POST | `/auth/login` | — |
| POST | `/auth/refresh` | — |
| POST | `/auth/logout` | Bearer |
| GET | `/me` | Bearer |
| PATCH | `/me` | Bearer |
| GET | `/quests?type=daily\|weekly\|monthly\|special` | Bearer |
| POST | `/quests/{id}/complete` | Bearer |
| POST | `/quests/{id}/claim` | Bearer |
| POST | `/streak/claim` | Bearer |
| GET | `/stats` | Bearer |
| GET | `/stats/history?limit=20` | Bearer |
| POST | `/quests/refresh` | Bearer |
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
