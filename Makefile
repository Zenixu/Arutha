.PHONY: help up down logs ps backend-run backend-build sqlc migrate lint test fmt

help: ## Tampilkan daftar perintah
	@grep -E '^[a-zA-Z_-]+:.*?## .*$$' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

up: ## Jalankan seluruh stack (docker compose)
	docker compose up --build

down: ## Matikan stack
	docker compose down

logs: ## Lihat log berjalan
	docker compose logs -f

ps: ## Status container
	docker compose ps

backend-run: ## Jalankan backend Go lokal
	cd backend && go run ./cmd/api

backend-build: ## Build biner backend
	cd backend && go build -o bin/api ./cmd/api

sqlc: ## Generate kode Go dari query SQL
	cd backend && sqlc generate

migrate: ## Terapkan migrasi DB (butuh DATABASE_URL)
	cd backend && migrate -path migrations -database "$$DATABASE_URL" up

fmt: ## Rapikan format Go
	cd backend && gofmt -w .

lint: ## Cek format & vet
	cd backend && test -z "$$(gofmt -l .)" && go vet ./...

test: ## Jalankan test backend
	cd backend && go test ./...
