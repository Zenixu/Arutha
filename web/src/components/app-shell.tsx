"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  BookOpen,
  Flame,
  LayoutDashboard,
  Mail,
  Menu,
  Settings,
  ShieldCheck,
  Sparkles,
  Swords,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMe } from "@/hooks/use-me";
import { usePantauAdmin } from "@/hooks/use-pantau-admin";
import { useLayarKecil } from "@/lib/use-layar-kecil";
import { NATIVE } from "@/lib/platform";
import { namaTampil } from "@/lib/identity";
import { cn, formatNumber, levelProgress } from "@/lib/utils";
import { LogoArutha } from "./logo-arutha";
import { NavBawah } from "./nav-bawah";
import { Progress } from "./ui/progress";
import { Term } from "./ui/term";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/quests", label: "Misi", icon: Swords },
  { href: "/codex", label: "Codex", icon: BookOpen },
  { href: "/companion", label: "Pendamping", icon: Sparkles },
  { href: "/profile", label: "Karakter", icon: UserRound },
];
// "Pengaturan" sengaja TIDAK ada di daftar ini: pintunya ikon gerigi di kanan
// bilah atas. Dulu ia muncul dua kali — sebagai butir menu dan sebagai lencana
// level — sehingga satu halaman punya dua jalan yang bersaing.

/** Menu tambahan yang hanya muncul untuk akun berperan admin. */
const NAV_ADMIN = [{ href: "/admin", label: "Dasbor admin", icon: ShieldCheck }];

function LevelRing({ level }: { level: number }) {
  return (
    <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-arcana text-sm font-bold text-white shadow-[0_0_0_2px_rgba(242,200,91,0.35)]">
      {level}
    </span>
  );
}

/**
 * Rangka halaman Arutha.
 *
 * Seluruh menu dikumpulkan di satu tombol pada bilah ATAS. Menekannya membuka
 * laci dari kiri yang memuat semua halaman — jadi tidak ada bilah menu yang
 * penuh di bagian bawah layar, dan tata letaknya tetap rapi di ponsel, tablet,
 * maupun desktop.
 *
 * Tombol Keluar sengaja tidak ada di sini: tempatnya di halaman Pengaturan,
 * supaya tidak ada tombol berbahaya yang mudah tersentuh.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  // Kabar saat admin mengubah XP atau mengirim surat — tanpa penyegaran.
  usePantauAdmin();
  const pathname = usePathname();
  const [laciUntuk, setLaciUntuk] = useState<string | null>(null);
  const tombolTutup = useRef<HTMLButtonElement | null>(null);
  // Di ponsel (web) menu turun ke bilah bawah, sama seperti di aplikasi
  // Android — laci di bilah atas dilepas supaya satu halaman tidak punya
  // dua jalan menuju tempat yang sama.
  const layarKecil = useLayarKecil();

  // Laci dianggap terbuka hanya untuk halaman saat ia dibuka. Begitu halaman
  // berpindah, nilainya tidak lagi cocok sehingga laci menutup sendiri — tanpa
  // perlu efek tambahan yang memicu render berantai.
  const terbuka = laciUntuk === pathname;
  const bukaLaci = () => setLaciUntuk(pathname);
  const tutupLaci = () => setLaciUntuk(null);

  const { into, needed } = levelProgress(me.data.xp);
  const belumDibaca = me.data.mail_belum_dibaca ?? 0;

  // Halaman yang sudah menampilkan level & rentetan hari secara besar
  // (dasbor dan Karakter) tidak perlu mengulanginya lagi di bilah atas —
  // di layar ponsel tempatnya juga tidak cukup.
  const sembunyikanPenanda = pathname === "/dashboard" || pathname === "/profile";
  // Menu admin hanya muncul untuk akun admin; server tetap memeriksa sendiri.
  const nav = me.data.role === "admin" ? [...NAV, ...NAV_ADMIN] : NAV;

  // Selama laci terbuka: halaman di belakang tidak ikut bergeser, dan tombol
  // Esc menutupnya. Fokus dipindahkan ke tombol tutup agar bisa dipakai tanpa mouse.
  useEffect(() => {
    if (!terbuka) return;

    const overflowAsli = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") tutupLaci();
    };
    window.addEventListener("keydown", onKey);
    tombolTutup.current?.focus();

    return () => {
      document.body.style.overflow = overflowAsli;
      window.removeEventListener("keydown", onKey);
    };
  }, [terbuka]);

  const brand = (
    <Link href="/dashboard" className="flex items-center gap-2.5 sm:gap-3">
      <LogoArutha className="h-8" prioritas />
      <span className="leading-tight">
        <span className="block text-sm font-bold tracking-wide text-white">ARUTHA</span>
        {/* Di ponsel subjudul ini disembunyikan supaya bilah atas tidak sesak. */}
        <span className="hidden text-[11px] text-mist sm:block">Pengembangan diri</span>
      </span>
    </Link>
  );

  return (
    <div className="min-h-dvh">
      {/* ── Bilah atas: satu bilah membulat berisi pil-pil, seperti referensi ── */}
      <header className="sticky top-0 z-40 bg-void/85 backdrop-blur-md px-3 py-2.5 sm:px-4 sm:py-3 border-b border-line/20 transition-colors">
        {/* Semua isi bilah ini sengaja disetel **setinggi 40 px** (`h-10`):
            pil merek, butir menu, lencana rentetan, dan tombol ikon. Sebelumnya
            tingginya campur — pil merek 52 px, butir menu 32 px, tombol ikon
            36 px — sehingga garis tengahnya tidak sejajar dan bilahnya terlihat
            berantakan walau isinya benar. */}
        <div className="relative mx-auto flex w-full max-w-6xl items-center gap-2 rounded-full border border-line bg-surface px-2 py-2 sm:px-2.5">
          {/* Di Android menu ada di bilah bawah, jadi tombol laci tidak
              dipasang — satu halaman cukup satu jalan menuju halaman lain.
              Di ponsel (web) bilahnya juga dilepas, dan lima halaman turun ke
              bilah bawah (lihat `NavBawah`), jadi di sana pun tidak ada dua
              jalan menuju halaman yang sama. */}
          {NATIVE || layarKecil ? null : (
          <button
            type="button"
            onClick={() => bukaLaci()}
            aria-label="Buka menu"
            aria-expanded={terbuka}
            aria-controls="laci-menu"
            data-tour="nav"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-line text-mist transition hover:border-arcana/50 hover:bg-white/5 hover:text-white lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          )}

          {/* Merek duduk di dalam pilnya sendiri, sama seperti butir menu lain. */}
          <div className="flex h-10 min-w-0 shrink-0 items-center rounded-full border border-line px-2.5 sm:px-3">
            {brand}
          </div>

          {/* Menu diletakkan **di tengah bilah**, bukan menempel pada merek.
              Sebelumnya ia ikut arus flex sesudah pil merek, dan terukur titik
              tengahnya meleset 98 px ke kiri dari titik tengah bilah (617 vs
              715 pada bilah 1152 px) — jadi butir pertama, Dashboard, terlihat
              tidak di tengah. Dengan `absolute left-1/2` titik tengahnya sama
              persis dengan titik tengah bilah, dan jarak dari merek ikut lega
              sendiri.

              Aman dari tumpang tindih pada 1024 px: bilahnya ketika itu ±992 px,
              menunya 558 px (jadi 217..775), pil merek berakhir di ±198 px, dan
              tombol aksi mulai di ±840 px — masih ada sisa di kiri dan kanan.

              Di layar sempit menu ini disembunyikan dan semuanya lewat laci. */}
          {NATIVE ? null : (
          <nav
            className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 lg:flex"
            aria-label="Navigasi utama"
          >
            {nav.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex h-10 items-center rounded-full px-3.5 text-sm font-medium transition duration-150 active:scale-95",
                    active ? "bg-white/10 text-white" : "text-mist hover:bg-white/5 hover:text-white",
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          )}

          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Kotak surat — penanda angka hanya muncul bila ada surat baru. */}
            <Link
              href="/mail"
              aria-label={belumDibaca > 0 ? `Kotak surat, ${belumDibaca} belum dibaca` : "Kotak surat"}
              data-tour="kotak-surat"
              className="relative grid h-10 w-10 place-items-center rounded-full border border-line text-mist transition hover:bg-white/5 hover:text-white"
            >
              <Mail className="h-4 w-4" />
              {belumDibaca > 0 ? (
                <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-arcana px-1 text-[10px] font-bold text-white">
                  {belumDibaca > 9 ? "9+" : belumDibaca}
                </span>
              ) : null}
            </Link>

            {/* Rentetan hari tidak diulang di halaman yang sudah menampilkannya
                besar. Lencana level DIHAPUS dari sini: angkanya sudah ada di
                ringkasan, dan tempatnya dipakai pintu Pengaturan. */}
            {!sembunyikanPenanda ? (
              <span
                title={`Rentetan hari: ${me.data.streak}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-streak/40 bg-streak/10 px-2.5 text-xs font-semibold text-streak"
              >
                <Flame className="h-3.5 w-3.5" />
                {me.data.streak}
              </span>
            ) : null}

            {/* Pengaturan: ikon, bukan label. Karena butir "Pengaturan" sudah
                dilepas dari menu, ini satu-satunya pintunya — jadi ia selalu
                ada, termasuk di halaman yang menyembunyikan lencana. */}
            <Link
              href="/settings"
              aria-label="Pengaturan"
              title="Pengaturan"
              className="grid h-10 w-10 place-items-center rounded-full border border-line text-mist transition hover:bg-white/5 hover:text-white"
            >
              <Settings className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      {/* Di Android isinya diberi ruang lebih di bawah supaya baris terakhir
          tidak tertutup bilah menu. */}
      <main className={cn("mx-auto w-full max-w-6xl px-4 pt-5 sm:px-6", NATIVE || layarKecil ? "pb-28" : "pb-16")}>
        {children}
      </main>

      <NavBawah />

      {/* ── Laci menu dari kiri (web saja) ──
          Di ponsel laci dilepas: lima halaman sudah ada di bilah bawah. */}
      {NATIVE || layarKecil ? null : (
      <AnimatePresence>
        {terbuka ? (
          <div key="laci-lapisan">
            <motion.div
              className="fixed inset-0 z-[70] bg-black/60 backdrop-blur-sm"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => tutupLaci()}
              aria-hidden
            />

            <motion.aside
              id="laci-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Menu utama"
              className="fixed inset-y-0 left-0 z-[75] flex w-[19rem] max-w-[86vw] flex-col overflow-y-auto border-r border-line bg-surface px-4 py-5 shadow-[24px_0_60px_-30px_rgba(0,0,0,0.9)]"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "spring", stiffness: 320, damping: 34 }}
            >
              <div className="flex items-center justify-between gap-3">
                {brand}
                <button
                  ref={tombolTutup}
                  type="button"
                  onClick={() => tutupLaci()}
                  aria-label="Tutup menu"
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-line text-mist transition hover:bg-white/5 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <nav className="mt-6 flex flex-1 flex-col gap-1" aria-label="Navigasi utama">
                {nav.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      data-tour={`nav-${item.href.replace("/", "")}`}
                      className={cn(
                        // `py-3` (bukan `py-2.5`) supaya tiap butir setinggi
                        // 44px — ambang sasaran sentuh yang nyaman untuk ibu jari.
                        "flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition",
                        active
                          ? "bg-arcana/15 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.35)]"
                          : "text-mist hover:bg-white/5 hover:text-white",
                      )}
                    >
                      <Icon className={cn("h-5 w-5", active && "text-arcana")} />
                      {item.label}
                    </Link>
                  );
                })}
              </nav>

              {/* Kartu ringkas di laci: nama, level, XP, lalu bilah kemajuan.
                  Tidak ada angka yang diulang, dan catatan soal tombol keluar
                  dihapus karena tombolnya sudah ada di halaman Pengaturan. */}
              <div className="panel mt-6 p-3" data-tour="kartu-level">
                <div className="flex items-center gap-3">
                  <LevelRing level={me.data.level} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-white">{namaTampil(me.data)}</p>
                    <p className="text-[11px] text-mist">
                      <Term name="level">Level {me.data.level}</Term> ·{" "}
                      <span className="font-semibold text-arcana">{formatNumber(me.data.xp)} XP</span>
                    </p>
                  </div>
                </div>
                <div className="mt-2.5">
                  <Progress value={(into / needed) * 100} label="Kemajuan XP" />
                  <p className="mt-1 text-[11px] text-mist">
                    {formatNumber(into)}/{formatNumber(needed)} XP menuju level {me.data.level + 1}
                  </p>
                </div>
              </div>
            </motion.aside>
          </div>
        ) : null}
      </AnimatePresence>
      )}
    </div>
  );
}
