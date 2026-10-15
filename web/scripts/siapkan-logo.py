#!/usr/bin/env python3
"""Menyiapkan berkas logo Arutha untuk dipakai aplikasi web.

Sumbernya dua berkas JPEG 2048x2048: satu versi gelap (huruf A krem dengan
ornamen ungu dan bintang emas di atas latar biru malam berbutir) dan satu versi
terang (huruf A hitam di atas latar putih). Keduanya membawa latarnya menempel
di gambarnya, sedangkan kanvas Arutha hampir hitam (#0a0b0e) — kalau latar itu
dibiarkan, logo akan tampak sebagai kotak biru di atas kanvas hitam.

Membuang latar di sini ternyata tidak sesederhana "buang satu warna". Ada tiga
hal yang membuat pendekatan naif gagal, dan semuanya sudah diukur:

1. Latar bergradasi. Sudut atas sekitar (29,29,65) dan sudut bawah sekitar
   (19,18,52). Selisih nyaris 15 tingkat. Kalau latar dianggap satu warna
   tunggal, sisa gradasinya tertinggal sebagai kabut tipis di sekitar logo.
   Karena itu latar ditaksir sebagai bidang halus: rata-rata per blok 4x4 yang
   hanya menghitung piksel berlatar, lubangnya diisi difusi, lalu dibesarkan.

2. Latar berbutir seperti kertas. Sisa terhadap bidang halus mencapai 19 tingkat
   di luar isi logo. Artinya ambang alfa harus di atas 19 — ambang 10-26 yang
   biasa dipakai justru berada di dalam rentang butiran itu, dan itulah sebabnya
   percobaan pertama meninggalkan bercak. Ambang di sini 44.

3. Ada dering JPEG yang membuat sebagian piksel lebih GELAP daripada latar.
   Selisih mutlak akan menjadikannya bercak gelap, padahal latar di sekeliling
   logo hanya lebih gelap, tidak lebih terang. Karena itu alfa dihitung dari
   "seberapa lebih terang dari latar", bukan dari selisih mutlak.

Warna pada piksel tepi adalah campuran logo dengan latar. Kalau alfa dipasang
begitu saja tanpa membatalkan campurannya, tepinya tampak gelap seperti
bayangan. Karena itu warnanya dihitung ulang (un-premultiply) terhadap latar.

Skrip ini memeriksa hasilnya sendiri: tidak boleh ada satu pun piksel di luar
kotak isi logo yang memperoleh alfa. Kalau ada, skrip berhenti dengan galat
alih-alih diam-diam menghasilkan logo berkabut.

Jalankan:
    /usr/bin/python3 web/scripts/siapkan-logo.py

Memakai numpy dan Pillow dari python sistem (/usr/bin/python3), bukan venv
proyek — venv proyek tidak memasang keduanya.
"""

from __future__ import annotations

import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

AKAR = Path(__file__).resolve().parents[2]
UNDUHAN = Path.home() / "Downloads"
KELUARAN = AKAR / "web" / "public" / "logo"
IKON = AKAR / "web" / "src" / "app" / "icon.png"

BLOK = 4             # sisi blok saat menaksir latar halus
AMBANG_TOPI = 20     # ambang topeng kasar (hanya menandai mana yang bukan latar)
AMBANG_BAWAH = 44    # di bawah ini pasti latar (butiran latar maksimum 19)
AMBANG_ATAS = 88     # di atas ini logo penuh
AMBANG_PERIKSA = 0.02  # toleransi alfa yang dianggap "tidak ada" saat memeriksa
TINGGI_MARK = 384    # tampilan terbesar 80 px; 384 px sudah lebih dari cukup
SISI_IKON = 256  # ikon tab paling besar dipakai 64 px (retina); 256 sudah 4x-nya
WARNA_IKON = (25, 25, 61)  # latar asli logo, supaya ikon senada


def muat(nama: str) -> np.ndarray:
    jalur = UNDUHAN / nama
    if not jalur.exists():
        sys.exit(f"Berkas sumber tidak ditemukan: {jalur}")
    return np.asarray(Image.open(jalur).convert("RGB")).astype(np.float64)


def topeng_kasar(a: np.ndarray) -> np.ndarray:
    """Perkiraan kasar daerah logo: selisih dari bidang datar.

    Bidang datar saja tidak cukup akurat untuk memotong (latar bergradasi),
    tetapi cukup untuk memberi tahu penaksir latar mana yang BUKAN latar.
    """
    tinggi, lebar, _ = a.shape
    ys, xs = np.mgrid[0:tinggi, 0:lebar]
    desain = np.stack(
        [np.ones_like(xs), xs, ys, xs * ys, xs * xs, ys * ys], -1
    ).reshape(-1, 6)
    koef, *_ = np.linalg.lstsq(desain, a.reshape(-1, 3), rcond=None)
    sisa = np.abs(a.reshape(-1, 3) - desain @ koef).max(axis=1)
    return sisa.reshape(tinggi, lebar) > AMBANG_TOPI


def latar_mulus(a: np.ndarray, topeng: np.ndarray) -> np.ndarray:
    """Menaksir latar sebagai bidang halus.

    Tiap blok BLOKxBLOK dirata-ratakan hanya dari piksel yang bukan topeng.
    Blok yang seluruhnya tertutup logo tidak punya data, jadi isinya diisi
    difusi berulang dari blok sekitarnya — skala besar dulu supaya bentuk
    gradasi kasarnya terbentuk sebelum detail halusnya.
    """
    tinggi, lebar, _ = a.shape
    tb, lb = tinggi // BLOK, lebar // BLOK
    ikut = 1.0 - topeng.astype(np.float64)

    jumlah = (a * ikut[..., None]).reshape(tb, BLOK, lb, BLOK, 3).sum(axis=(1, 3))
    bobot = ikut.reshape(tb, BLOK, lb, BLOK).sum(axis=(1, 3))

    nilai = np.zeros((tb, lb, 3))
    ada = bobot > 0.25 * BLOK * BLOK
    nilai[ada] = jumlah[ada] / bobot[ada][:, None]

    lubang = ~ada
    if lubang.any():
        nilai[lubang] = nilai[ada].mean(axis=0) if ada.any() else a.mean(axis=(0, 1))
        for sigma in (16, 8, 4, 2):
            for _ in range(60):
                halus = np.asarray(
                    Image.fromarray(np.clip(nilai, 0, 255).astype(np.uint8)).filter(
                        ImageFilter.GaussianBlur(sigma)
                    )
                ).astype(np.float64)
                nilai[lubang] = halus[lubang]

    kecil = Image.fromarray(np.clip(nilai, 0, 255).astype(np.uint8))
    return np.asarray(
        kecil.resize((lebar, tinggi), Image.Resampling.BICUBIC)
    ).astype(np.float64)


def potong(
    a: np.ndarray, latar: np.ndarray, terang: bool, topeng: np.ndarray
) -> tuple[Image.Image, np.ndarray]:
    """Membuang latar dan mengembalikan (gambar RGBA, kotak isi).

    `terang` menyatakan arah logo terhadap latarnya: True bila logo lebih terang
    daripada latar (versi gelap), False bila lebih gelap (versi terang).
    """
    selisih = (a - latar) if terang else (latar - a)
    lebih = selisih.max(axis=2)
    alfa = np.clip((lebih - AMBANG_BAWAH) / (AMBANG_ATAS - AMBANG_BAWAH), 0.0, 1.0)

    periksa_bersih(alfa, topeng)

    # Batalkan campuran warna dengan latar pada piksel yang belum penuh.
    alfa3 = alfa[..., None]
    warna = np.clip((a - (1.0 - alfa3) * latar) / np.maximum(alfa3, 1e-6), 0, 255)

    rgba = np.concatenate([warna, (alfa * 255)[..., None]], axis=2).astype(np.uint8)
    gambar = Image.fromarray(rgba, "RGBA")

    kotak = Image.fromarray((alfa > 0.5).astype(np.uint8) * 255).getbbox()
    if kotak is None:
        sys.exit("Tidak ada isi logo yang terdeteksi — periksa ambang alfa.")
    return gambar.crop(kotak), kotak


def periksa_bersih(alfa: np.ndarray, topeng: np.ndarray) -> None:
    """Memastikan tidak ada kabut latar yang lolos di luar daerah logo.

    Kotak acuannya diambil dari topeng KASAR, bukan dari kotak alfa itu sendiri.
    Kalau memakai kotak alfa, setiap bercak kabut akan memperlebar kotaknya
    sendiri sehingga pemeriksaannya selalu lolos tanpa arti.
    """
    ys, xs = np.where(topeng)
    tepi = 8
    y0, y1 = max(0, ys.min() - tepi), ys.max() + tepi
    x0, x1 = max(0, xs.min() - tepi), xs.max() + tepi
    luar = np.ones_like(alfa, dtype=bool)
    luar[y0:y1, x0:x1] = False

    bocor = (alfa > AMBANG_PERIKSA) & luar
    if bocor.any():
        by, bx = np.where(bocor)
        sys.exit(
            f"GAGAL: {bocor.sum()} piksel latar masih beralfa di luar daerah logo "
            f"(x {bx.min()}-{bx.max()}, y {by.min()}-{by.max()}). "
            f"Naikkan AMBANG_BAWAH (kini {AMBANG_BAWAH})."
        )
    print("    bersih: tidak ada kabut latar di luar daerah logo")


def simpan_mark(gambar: Image.Image, nama: str) -> None:
    skala = TINGGI_MARK / gambar.height
    kecil = gambar.resize(
        (max(1, round(gambar.width * skala)), TINGGI_MARK), Image.Resampling.LANCZOS
    )
    jalur = KELUARAN / nama
    kecil.save(jalur, optimize=True)
    print(
        f"  {jalur.relative_to(AKAR)}  {kecil.size[0]}x{kecil.size[1]}  "
        f"{jalur.stat().st_size / 1024:.0f} KB"
    )


def simpan_ikon(gambar: Image.Image) -> None:
    """Ikon tab memakai potongan INTI logo, bukan logo penuh.

    Logo penuh terlalu rumit untuk 32 px: akar dan sulur halusnya hilang menjadi
    gumpalan dan huruf A tidak lagi terbaca. Inti yang dipakai adalah bagian
    yang paling lebar — bunga beserta huruf A — dan akar di bawahnya dibuang.

    Batasnya dicari otomatis dari profil lebar isi, bukan ditulis tangan, supaya
    tetap benar kalau berkas sumbernya kelak diganti.
    """
    alfa = np.asarray(gambar)[..., 3] > 128
    ada = alfa.any(axis=1)
    kiri = np.argmax(alfa, axis=1)
    kanan = alfa.shape[1] - 1 - np.argmax(alfa[:, ::-1], axis=1)
    lebar_baris = np.where(ada, kanan - kiri + 1, 0)

    baris = np.where(lebar_baris >= lebar_baris.max() * 0.4)[0]
    atas, bawah = int(baris.min()), int(baris.max())
    inti = gambar.crop((0, atas, gambar.width, bawah + 1))

    kotak = Image.new("RGBA", (SISI_IKON, SISI_IKON), WARNA_IKON + (255,))
    skala = (SISI_IKON * 0.88) / inti.height
    isi = inti.resize(
        (max(1, round(inti.width * skala)), round(inti.height * skala)),
        Image.Resampling.LANCZOS,
    )
    kotak.alpha_composite(isi, ((SISI_IKON - isi.width) // 2, (SISI_IKON - isi.height) // 2))
    kotak.convert("RGB").save(IKON, optimize=True)
    print(
        f"  {IKON.relative_to(AKAR)}  {SISI_IKON}x{SISI_IKON}  "
        f"inti {inti.width}x{inti.height}  {IKON.stat().st_size / 1024:.0f} KB"
    )


def olah(nama: str, keluar: str, terang: bool) -> Image.Image:
    a = muat(nama)
    topeng = topeng_kasar(a)
    latar = latar_mulus(a, topeng)
    # Selisih mutlak dipakai untuk laporan saja; arah pemotongan ditentukan
    # oleh `terang`, jadi angka ini tetap bermakna untuk kedua versi logo.
    sisa = np.abs(a - latar).max(axis=2)
    print(
        f"    sisa terhadap latar halus: p50={np.percentile(sisa, 50):.0f} "
        f"p99={np.percentile(sisa, 99):.0f} maks={sisa.max():.0f}"
    )
    gambar, _ = potong(a, latar, terang, topeng)
    simpan_mark(gambar, keluar)
    return gambar


def main() -> None:
    KELUARAN.mkdir(parents=True, exist_ok=True)

    print("Logo gelap (dipakai antarmuka):")
    gelap = olah("Arutha_Dark_Logo.jpg", "arutha-gelap.png", terang=True)
    simpan_ikon(gelap)

    print("Logo terang (disimpan, belum dipakai):")
    olah("Arutha_White_logo.jpg", "arutha-terang.png", terang=False)

    print("\nSelesai.")


if __name__ == "__main__":
    main()
