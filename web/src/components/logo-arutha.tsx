import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * Nisbah lambang, sama persis dengan berkas di web/public/logo/arutha-gelap.png.
 * Dipakai next/image untuk menyediakan nisbah sebelum berkasnya termuat,
 * sehingga tata letak tidak bergeser saat logo muncul.
 */
const LEBAR = 265;
const TINGGI = 384;

/**
 * Lambang Arutha — huruf A dengan bunga dan sulur, dipakai di seluruh aplikasi.
 *
 * Berkasnya PNG berkanal alfa. Latar biru berbutir pada berkas asli dari
 * desainer sudah dibuang supaya logo menyatu dengan kanvas Arutha yang hampir
 * hitam, bukan tampak sebagai kotak biru di atasnya. Cara membuangnya — dan
 * alasan tiap langkahnya — ada di web/scripts/siapkan-logo.py.
 *
 * Tinggi diatur lewat `className` (mis. "h-9"); lebarnya selalu mengikuti
 * nisbah asli supaya lambang tidak pernah gepeng. Karena lambangnya tegak,
 * tinggi yang sama dengan kotak lama akan terasa lebih kecil — pakai tinggi
 * sedikit lebih besar daripada sisi kotak yang digantikannya.
 */
export function LogoArutha({
  className,
  alt = "",
  prioritas = false,
}: {
  className?: string;
  /** Biarkan kosong bila logo berdampingan dengan tulisan "ARUTHA" — supaya
   *  pembaca layar tidak membacanya dua kali. Isi "Arutha" bila logo berdiri
   *  sendiri. */
  alt?: string;
  /** Muat lebih dulu; pakai hanya untuk logo di bilah atas. */
  prioritas?: boolean;
}) {
  return (
    <Image
      src="/logo/arutha-gelap.png"
      alt={alt}
      width={LEBAR}
      height={TINGGI}
      priority={prioritas}
      className={cn("w-auto shrink-0", className)}
    />
  );
}
