# Arutha Backend (Go)

API untuk Arutha v2 — **Fiber v2** + **PostgreSQL** + **sqlc**.

## Menjalankan
```bash
cp .env.example .env
go run ./cmd/api          # http://localhost:8080
```

## Perintah
```bash
sqlc generate             # generate kode bertipe dari queries/*.sql
migrate -path migrations -database "$DATABASE_URL" up
go test ./...
```

## Struktur
```
cmd/api/          # entrypoint
internal/config/  # konfigurasi env
internal/database/# pool pgx
internal/auth/    # bcrypt + JWT
internal/middleware/
internal/handlers/# endpoint HTTP
internal/db/      # (dibuat oleh sqlc)
migrations/       # skema & seed
queries/          # SQL sumber untuk sqlc
```

## Endpoint (Fase 1)
| Method | Path | Auth |
|---|---|---|
| GET | `/healthz` | — |
| POST | `/auth/register` | — |
| POST | `/auth/login` | — |
| POST | `/auth/refresh` | — |
| POST | `/auth/logout` | Bearer |
| GET | `/me` | Bearer |
| PATCH | `/me` | Bearer |
| GET | `/quests` | Bearer |
| POST | `/quests/{id}/complete` | Bearer |
| POST | `/quests/{id}/claim` | Bearer |
| POST | `/streak/claim` | Bearer |
| GET | `/stats` | Bearer |
| GET | `/stats/history` | Bearer |
