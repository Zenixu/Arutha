import Link from "next/link";
import { BookOpen, ShieldCheck } from "lucide-react";

const JELAJAHI = [
  { href: "/#dimensi", label: "Lima dimensi" },
  { href: "/#fitur", label: "Fitur" },
  { href: "/#cara", label: "Cara kerja" },
  { href: "/codex", label: "Codex" },
];

const MASUK = [
  { href: "/login", label: "Masuk" },
  { href: "/register", label: "Buat akun" },
  { href: "/dashboard", label: "Dashboard" },
];

/**
 * Footer halaman publik.
 *
 * Di layar sempit kolomnya sengaja tetap dua — bukan satu — supaya lebar layar
 * terpakai penuh dan tidak menyisakan ruang kosong di sebelah kanan. Di layar
 * lebar susunannya melebar menjadi empat kolom.
 */
export function SiteFooter() {
  const tahun = new Date().getFullYear();

  return (
    <footer className="border-t border-line/60 bg-void2/40">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4 lg:gap-x-8">
          <div className="col-span-2 lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-aurum text-base font-black text-void">
                A
              </span>
              <span className="text-sm font-bold tracking-wide text-white">ARUTHA</span>
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-mist">
              Arutha mengubah target hidupmu menjadi misi kecil yang jelas. Kerjakan sedikit setiap
              hari, lihat lima dimensi kehidupanmu tumbuh.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full border border-line/70 px-3 py-1 text-[11px] text-mist">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-aurum" />
              Data pribadimu tidak pernah dipakai untuk iklan
            </p>
          </div>

          <nav aria-labelledby="footer-jelajahi">
            <h2
              id="footer-jelajahi"
              className="text-xs font-semibold tracking-wider text-white uppercase"
            >
              Jelajahi
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {JELAJAHI.map((t) => (
                <li key={t.href}>
                  <Link href={t.href} className="text-mist transition hover:text-white">
                    {t.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/*
            Kolom kedua dibuat rata kanan di layar sempit saja: dengan begitu
            kedua sisi footer terisi dan tidak ada ruang kosong menganggur di
            kanan. Di layar lebar keduanya rata kiri seperti biasa.
          */}
          <nav aria-labelledby="footer-masuk" className="max-lg:text-right">
            <h2
              id="footer-masuk"
              className="text-xs font-semibold tracking-wider text-white uppercase"
            >
              Mulai
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {MASUK.map((t) => (
                <li key={t.href}>
                  <Link href={t.href} className="text-mist transition hover:text-white">
                    {t.label}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 inline-flex items-center gap-1.5 text-[11px] text-mist">
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              Bahasa Indonesia
            </p>
          </nav>
        </div>

        <div className="mt-10 flex flex-row items-center justify-between gap-3 border-t border-line/60 pt-6 text-xs text-mist">
          <p>© {tahun} Arutha</p>
          <p>Dibuat oleh aruthtale</p>
        </div>
      </div>
    </footer>
  );
}
