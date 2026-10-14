package handlers

import (
	"bytes"
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"regexp"
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

// maksUkuranGambar adalah batas ukuran satu gambar bukti misi.
const maksUkuranGambar = 5 << 20 // 5 MB

// polaNamaGambar memastikan nama berkas yang diminta benar-benar keluaran
// Arutha: UUID ditambah ekstensi gambar yang diizinkan. Pola ini menutup upaya
// keluar dari folder unggahan (path traversal).
var polaNamaGambar = regexp.MustCompile(
	`^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp)$`)

// jenisGambar memetakan tipe MIME ke ekstensi yang dipakai saat menyimpan.
var jenisGambar = map[string]string{
	"image/jpeg": ".jpg",
	"image/png":  ".png",
	"image/webp": ".webp",
}

// UnggahGambar — simpan satu gambar bukti misi.
//
// Gambar bersifat opsional: pengguna boleh menyelesaikan misi hanya dengan
// catatan. Berkas diperiksa dari isinya (bukan dari nama atau header yang
// dikirim klien, karena keduanya bisa dipalsukan), lalu disimpan dengan nama
// acak supaya tidak bisa ditebak.
func (h *Handler) UnggahGambar(c *fiber.Ctx) error {
	if _, err := currentUserID(c); err != nil {
		return err
	}

	berkas, err := c.FormFile("file")
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "tidak ada berkas gambar yang dikirim")
	}
	if berkas.Size <= 0 {
		return fiber.NewError(fiber.StatusBadRequest, "berkas gambar kosong")
	}
	if berkas.Size > maksUkuranGambar {
		return fiber.NewError(fiber.StatusBadRequest, "ukuran gambar maksimal 5 MB")
	}

	sumber, err := berkas.Open()
	if err != nil {
		return fiber.NewError(fiber.StatusBadRequest, "berkas gambar tidak bisa dibaca")
	}
	defer sumber.Close()

	kepala := make([]byte, 512)
	n, err := io.ReadFull(sumber, kepala)
	if err != nil && !errors.Is(err, io.ErrUnexpectedEOF) && !errors.Is(err, io.EOF) {
		return fiber.NewError(fiber.StatusBadRequest, "berkas gambar tidak bisa dibaca")
	}
	tipe := http.DetectContentType(kepala[:n])
	ekstensi, ok := jenisGambar[tipe]
	if !ok {
		return fiber.NewError(fiber.StatusBadRequest, "format gambar harus JPG, PNG, atau WebP")
	}

	nama := uuid.NewString() + ekstensi
	if err := os.MkdirAll(h.Cfg.UploadDir, 0o755); err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "folder unggahan tidak siap")
	}
	jalur := filepath.Join(h.Cfg.UploadDir, nama)

	tujuan, err := os.Create(jalur)
	if err != nil {
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan gambar")
	}
	defer tujuan.Close()

	// Tulis ulang 512 huruf pertama yang sudah dibaca untuk mendeteksi tipe,
	// lalu lanjutkan sisa berkasnya.
	if _, err := io.Copy(tujuan, io.MultiReader(bytes.NewReader(kepala[:n]), sumber)); err != nil {
		_ = os.Remove(jalur)
		return fiber.NewError(fiber.StatusInternalServerError, "gagal menyimpan gambar")
	}

	return c.JSON(fiber.Map{
		"url":  "/uploads/" + nama,
		"nama": nama,
		"tipe": tipe,
		"byte": berkas.Size,
	})
}

// AmbilGambar — sajikan gambar bukti kepada pengguna yang sudah masuk.
//
// Gambar tidak disajikan sebagai folder publik: bukti pribadi pengguna tidak
// seharusnya bisa dibuka siapa pun yang menebak alamatnya. Nama berkas juga
// diperiksa ketat sebelum disentuh, sehingga permintaan seperti
// "../../.env" langsung ditolak.
func (h *Handler) AmbilGambar(c *fiber.Ctx) error {
	if _, err := currentUserID(c); err != nil {
		return err
	}
	nama := strings.TrimSpace(c.Params("file"))
	if !polaNamaGambar.MatchString(nama) {
		return fiber.NewError(fiber.StatusBadRequest, "nama berkas tidak valid")
	}

	jalur := filepath.Join(h.Cfg.UploadDir, nama)
	if _, err := os.Stat(jalur); err != nil {
		return fiber.NewError(fiber.StatusNotFound, "gambar tidak ditemukan")
	}

	c.Set(fiber.HeaderCacheControl, "private, max-age=3600")
	return c.SendFile(jalur, false)
}
