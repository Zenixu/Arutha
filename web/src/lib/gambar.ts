/**
 * Alat bantu gambar untuk berkas yang diunggah pengguna.
 *
 * Setiap gambar yang dipilih pengguna (foto profil maupun bukti misi) diubah ke
 * WebP sebelum meninggalkan peramban. Dua hal sekaligus diselesaikan:
 *
 *   1. Berkas WebP jauh lebih kecil daripada JPEG/PNG pada mutu yang setara,
 *      jadi unggahannya ringan walau jaringannya lambat dan ruang simpannya
 *      hemat.
 *   2. Sisi terpanjangnya dipotong lebih dulu. Foto dari kamera ponsel hari ini
 *      bisa melewati 4000 piksel — jauh lebih besar daripada yang mampu
 *      ditampilkan layar mana pun, jadi sisanya cuma memberatkan.
 *
 * Pengubahan dikerjakan di peramban, bukan di server, karena server Go Arutha
 * tidak punya penyandi WebP (butuh pustaka C libwebp) sedangkan peramban sudah
 * membawa penyandinya sejak lama.
 */

import { NATIVE, NATIVE_API_URL } from "./platform";

/**
 * Alamat gambar unggahan yang bisa dipakai peramban.
 *
 * Gambar tidak disajikan sebagai berkas publik — backend memeriksa sesi lebih
 * dulu. Di web karena itu harus lewat proksi `/api/...` supaya cookie sesinya
 * ikut terkirim; di Android backend diakses langsung.
 */
export function alamatGambar(path: string) {
  return NATIVE ? `${NATIVE_API_URL}${path}` : `/api${path}`;
}

/** Sisi terpanjang gambar setelah diperkecil, dalam piksel. */
const SISI_MAKS = 1600;

/** Mutu WebP pada skala 0–1. 0,82 sudah menyusut jauh tanpa beda yang terlihat. */
const MUTU = 0.82;

/** Perkecil nisbah sisi supaya sisi terpanjangnya tidak melewati SISI_MAKS. */
function hitungUkuran(lebar: number, tinggi: number) {
  const terpanjang = Math.max(lebar, tinggi);
  if (terpanjang <= SISI_MAKS) return { lebar, tinggi };

  const skala = SISI_MAKS / terpanjang;
  return { lebar: Math.round(lebar * skala), tinggi: Math.round(tinggi * skala) };
}

/** Muat berkas gambar menjadi sesuatu yang bisa digambar ke kanvas. */
async function muatGambar(file: File): Promise<ImageBitmap | HTMLImageElement> {
  if (typeof createImageBitmap === "function") {
    try {
      return await createImageBitmap(file);
    } catch {
      // Sebagian peramban menolak createImageBitmap untuk berkas tertentu;
      // jalur <img> di bawah selalu bisa dipakai.
    }
  }

  const alamat = URL.createObjectURL(file);
  try {
    const gambar = new Image();
    await new Promise<void>((selesai, gagal) => {
      gambar.onload = () => selesai();
      gambar.onerror = () => gagal(new Error("gambar tidak bisa dibaca"));
      gambar.src = alamat;
    });
    return gambar;
  } finally {
    URL.revokeObjectURL(alamat);
  }
}

/** Nama berkas dengan ekstensi .webp. */
function namaWebp(nama: string) {
  const titik = nama.lastIndexOf(".");
  const pokok = titik > 0 ? nama.slice(0, titik) : nama;
  return `${pokok || "gambar"}.webp`;
}

/**
 * Ubah berkas gambar menjadi WebP yang sudah diperkecil.
 *
 * Berkas aslinya dikembalikan apa adanya bila gambarnya tidak bisa dibaca atau
 * peramban tidak sanggup menyandi WebP — server tetap menerima JPG dan PNG, dan
 * lebih baik unggahannya berhasil daripada gagal demi format. GIF dan SVG
 * dilewatkan tanpa disentuh: yang pertama bisa beranimasi dan yang kedua bukan
 * gambar raster, keduanya rusak bila dipaksa lewat kanvas.
 */
export async function keWebp(file: File): Promise<File> {
  if (file.type === "image/gif" || file.type === "image/svg+xml") return file;
  if (typeof document === "undefined") return file;

  try {
    const sumber = await muatGambar(file);
    const asli = { lebar: sumber.width, tinggi: sumber.height };
    const { lebar, tinggi } = hitungUkuran(asli.lebar, asli.tinggi);

    const kanvas = document.createElement("canvas");
    kanvas.width = lebar;
    kanvas.height = tinggi;

    const konteks = kanvas.getContext("2d");
    if (!konteks) return file;
    // Latar putih dulu: PNG dengan bagian tembus pandang akan jadi hitam kalau
    // WebP-nya disimpan tanpa kanal alfa.
    konteks.fillStyle = "#ffffff";
    konteks.fillRect(0, 0, lebar, tinggi);
    konteks.drawImage(sumber, 0, 0, lebar, tinggi);
    if ("close" in sumber) sumber.close();

    const blob = await new Promise<Blob | null>((selesai) =>
      kanvas.toBlob(selesai, "image/webp", MUTU),
    );
    // Peramban lama bisa mengembalikan PNG walau diminta WebP; kalau begitu,
    // berkas aslinya sama saja.
    if (!blob || blob.type !== "image/webp") return file;

    return new File([blob], namaWebp(file.name), { type: "image/webp" });
  } catch {
    // Gambar yang gagal dibaca tetap diteruskan supaya server yang menilai.
    return file;
  }
}
