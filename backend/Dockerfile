# ---------- tahap build ----------
FROM golang:1.27-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api

# ---------- tahap jalan ----------
FROM alpine:3.20 AS run
RUN apk add --no-cache ca-certificates && adduser -D -u 10001 arutha
COPY --from=build /out/api /usr/local/bin/api
USER arutha
EXPOSE 8080
ENTRYPOINT ["api"]
