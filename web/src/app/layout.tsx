import type { Metadata, Viewport } from "next";
import { Black_Ops_One, Cormorant_Garamond, Plus_Jakarta_Sans, Poppins } from "next/font/google";
import type { ReactNode } from "react";
import { Providers } from "@/components/providers";
import "./globals.css";

/**
 * Tipografi Arutha — dua font, dua tugas yang jelas:
 *
 * - **Poppins** untuk seluruh antarmuka. Bentuk hurufnya bersih dan angkanya
 *   mudah dibedakan — penting karena halaman ini penuh angka (XP, level, lima
 *   dimensi).
 * - **Black Ops One** hanya untuk kalimat pembuka besar di beranda. Font ini
 *   berkarakter kuat, jadi dipakai sesedikit mungkin; kalau dipakai di banyak
 *   tempat, mata cepat lelah dan halaman terasa ramai.
 *
 * Berkasnya dihosting sendiri oleh Next.js (tidak ada permintaan ke server
 * Google saat halaman dibuka), sehingga halaman tetap cepat dan tampil sama
 * walau perangkat sedang tanpa jaringan.
 */
const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "900"],
  variable: "--font-poppins",
  display: "swap",
});

const blackOps = Black_Ops_One({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-ops",
  display: "swap",
});

/**
 * Dua font tambahan khusus landing baru (lihat
 * `components/landing/landing.css`): Cormorant Garamond untuk judul serif,
 * Plus Jakarta Sans untuk teks landing. Variabelnya dipakai lewat
 * `--font-cormorant` / `--font-jakarta` di CSS landing.
 */
const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  variable: "--font-cormorant",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Arutha — RPG Pengembangan Diri",
    template: "%s · Arutha",
  },
  description:
    "Arutha mengubah hidup nyata menjadi permainan RPG: lima dimensi kehidupan (JIWA, RAGA, HARTA, ILMU, KARMA), misi harian, level, XP, streak, dan pendamping AI pribadi.",
  applicationName: "Arutha",
  keywords: ["Arutha", "pengembangan diri", "RPG", "misi harian", "produktivitas"],
};

export const viewport: Viewport = {
  themeColor: "#0a0b0e",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // Variabel font ditempel di <html>, bukan <body>: tema Tailwind membacanya
    // dari `:root`, jadi kalau ditempel di <body> nilainya belum ada saat tema
    // dihitung dan seluruh halaman kembali ke font bawaan peramban.
    <html
      lang="id"
      className={`${poppins.variable} ${blackOps.variable} ${cormorant.variable} ${jakarta.variable}`}
    >
      <body className="min-h-dvh antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
