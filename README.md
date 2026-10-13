# Arutha — RPG Pengembangan Diri dengan Pendamping AI

Aplikasi **Web + Android** yang mengubah pengembangan diri menjadi permainan RPG:
5 dimensi kehidupan (JIWA, RAGA, HARTA, ILMU, KARMA), misi (Daily/Weekly/Monthly/Spesial)
yang dibuat & diverifikasi AI, level/XP/streak, dan pendamping AI pribadi.

Dibangun untuk **Traspac Competition 2027** (bidang **Web/Mobile Apps**).

## Arsitektur
| Lapisan | Teknologi | Fase |
|---|---|---|
| Backend API | **Go** (Fiber v2) + **PostgreSQL** + **sqlc** | 1 |
| Web | **Next.js** (SSR) | 2 |
| Android | **Capacitor** (static export) | 5 |
| AI | **Gemini + OpenRouter + Grok** (round-robin + race) | 3 |

## Struktur
```
arutha/
├── backend/     # API Go (cmd, internal, migrations, queries)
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

## Pengembangan backend
```bash
cd backend
go run ./cmd/api               # jalankan API
make sqlc                      # generate kode dari query SQL
make migrate                   # terapkan migrasi (golang-migrate)
```

## Status Pengembangan
- [x] **Fase 0 — Fondasi**: monorepo, Docker Compose, Makefile, CI (GitHub Actions).
- [x] **Fase 1 — Backend Go + Database**: autentikasi JWT (register/login/refresh/logout),
      profil & 5 dimensi (JIWA/RAGA/HARTA/ILMU/KARMA), misi (Daily/Weekly/Monthly/Spesial),
      streak, statistik + riwayat. **12 tabel** + data awal. Lolos `gofmt`, `go vet`, `go test`,
      dan uji end-to-end lewat HTTP.
- [ ] Fase 2 — Web Next.js (SSR)
- [ ] Fase 3 — AI multi-penyedia (Gemini + OpenRouter + Grok)
- [ ] Fase 4 — PWA / mode offline
- [ ] Fase 5 — Android (Capacitor)

### Endpoint Fase 1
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

## Dokumen
- **PRD produk**: [`docs/prd-arutha.md`](docs/prd-arutha.md)
- **Data referensi** (archetype, talent, tarot, zodiak, codex): [`docs/reference-data/`](docs/reference-data/)
