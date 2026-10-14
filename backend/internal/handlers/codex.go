package handlers

import (
	"github.com/gofiber/fiber/v2"

	"github.com/aruthtale/arutha/backend/internal/content"
)

// Codex — ensiklopedia dunia Arutha: rasi bintang, arketipe, bakat, tarot,
// lima dimensi, aturan, benda mistis, dan daftar pencapaian.
//
// Ikut dikirim dua bagian bantu supaya halaman ini mudah dipakai orang awam:
// `cara_pakai` (langkah singkat memakai halaman) dan `glosarium` (arti istilah
// yang sering muncul di Arutha).
//
// Endpoint ini publik karena isinya murni data dunia (tidak ada data pribadi),
// dan menjadi satu-satunya sumber data dunia bagi web maupun aplikasi Android —
// jadi tidak ada data yang digandakan di sisi klien.
func (h *Handler) Codex(c *fiber.Ctx) error {
	w := content.All()
	return c.JSON(fiber.Map{
		"cara_pakai":   w.Codex.CaraPakai,
		"glosarium":    w.Codex.Glosarium,
		"zodiacs":      w.Zodiacs,
		"archetypes":   w.Archetypes,
		"talents":      w.Talents,
		"tarot":        w.Tarot,
		"dimensions":   w.Codex.Dimensions,
		"rules":        w.Codex.Rules,
		"mystic_items": w.Codex.MysticItems,
		"achievements": w.Codex.Achievements,
	})
}
