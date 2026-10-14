"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpen,
  Flame,
  LayoutDashboard,
  LogOut,
  Mail,
  Settings,
  Sparkles,
  Swords,
  Trophy,
  UserRound,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useMe } from "@/hooks/use-me";
import { api } from "@/lib/api-client";
import { namaTampil } from "@/lib/identity";
import { cn, formatNumber, levelProgress } from "@/lib/utils";
import { useToast } from "./toast";
import { Progress } from "./ui/progress";
import { Term } from "./ui/term";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/quests", label: "Misi", icon: Swords },
  { href: "/leaderboard", label: "Peringkat", icon: Trophy },
  { href: "/codex", label: "Codex", icon: BookOpen },
  { href: "/companion", label: "Pendamping", icon: Sparkles },
  { href: "/profile", label: "Karakter", icon: UserRound },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

function LevelRing({ level }: { level: number }) {
  return (
    <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-arcana to-arcana2 text-sm font-bold text-white shadow-[0_0_0_2px_rgba(242,200,91,0.35)]">
      {level}
    </span>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const me = useMe();
  const pathname = usePathname();
  const router = useRouter();
  const push = useToast((s) => s.push);
  const [loggingOut, setLoggingOut] = useState(false);

  const { into, needed } = levelProgress(me.data.xp);
  const belumDibaca = me.data.mail_belum_dibaca ?? 0;

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await api.logout();
      router.replace("/login");
      router.refresh();
    } catch {
      push({ kind: "error", title: "Gagal keluar", desc: "Periksa koneksi lalu coba lagi." });
      setLoggingOut(false);
    }
  }

  const brand = (
    <Link href="/dashboard" className="flex items-center gap-3">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-aurum to-aurum2 text-base font-black text-void">
        A
      </span>
      <span className="leading-tight">
        <span className="block text-sm font-bold tracking-wide text-white">ARUTHA</span>
        <span className="block text-[11px] text-mist">Pengembangan diri</span>
      </span>
    </Link>
  );

  return (
    <div className="min-h-dvh">
      {/* Sidebar — layar besar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-line bg-void2/70 px-4 py-5 backdrop-blur lg:flex">
        {brand}

        <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Navigasi utama" data-tour="nav">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                data-tour={`nav-${item.href.replace("/", "")}`}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition",
                  active
                    ? "bg-arcana/15 text-white shadow-[inset_0_0_0_1px_rgba(139,92,246,0.35)]"
                    : "text-mist hover:bg-white/5 hover:text-white",
                )}
              >
                <Icon className={cn("h-5 w-5", active && "text-aurum")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="panel mt-4 p-3" data-tour="kartu-level">
          <div className="flex items-center gap-3">
            <LevelRing level={me.data.level} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-white">{namaTampil(me.data)}</p>
              <p className="text-[11px] text-mist">
                <Term name="level" /> {me.data.level}
              </p>
            </div>
          </div>
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-[11px] text-mist">
              <span>
                <Term name="xp" /> {formatNumber(into)}/{formatNumber(needed)}
              </span>
              <span className="text-aurum">{me.data.xp} XP</span>
            </div>
            <Progress value={(into / needed) * 100} label="Kemajuan XP" />
          </div>
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-3 flex w-full items-center gap-2 rounded-lg px-2 py-2 text-xs font-medium text-mist transition hover:bg-white/5 hover:text-white disabled:opacity-50"
          >
            <LogOut className="h-4 w-4" />
            {loggingOut ? "Keluar…" : "Keluar"}
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        {/* Bilah atas */}
        <header className="sticky top-0 z-30 border-b border-line bg-void/85 backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="lg:hidden">{brand}</div>

            <div className="hidden flex-1 items-center gap-4 lg:flex">
              <span className="text-sm text-mist">
                Selamat kembali, <span className="font-semibold text-white">{namaTampil(me.data)}</span>
              </span>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Kotak surat — penanda angka hanya muncul bila ada surat baru. */}
              <Link
                href="/mail"
                aria-label={
                  belumDibaca > 0 ? `Kotak surat, ${belumDibaca} belum dibaca` : "Kotak surat"
                }
                data-tour="kotak-surat"
                className="relative grid h-9 w-9 place-items-center rounded-full border border-line text-mist transition hover:bg-white/5 hover:text-white"
              >
                <Mail className="h-4 w-4" />
                {belumDibaca > 0 ? (
                  <span className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-aurum px-1 text-[10px] font-bold text-void">
                    {belumDibaca > 9 ? "9+" : belumDibaca}
                  </span>
                ) : null}
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-harta/40 bg-harta/10 px-2.5 py-1 text-xs font-semibold text-harta">
                <Flame className="h-3.5 w-3.5" />
                {me.data.streak}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-aurum/40 bg-aurum/10 px-2.5 py-1 text-xs font-semibold text-aurum">
                <Term name="level" /> {me.data.level}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                disabled={loggingOut}
                aria-label="Keluar"
                className="grid h-9 w-9 place-items-center rounded-full border border-line text-mist transition hover:bg-white/5 hover:text-white lg:hidden"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 sm:px-6 lg:pb-12">{children}</main>
      </div>

      {/* Navigasi bawah — ponsel & tablet */}
      <nav
        aria-label="Navigasi bawah"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-void2/95 backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-stretch justify-between px-2 py-1.5">
          {NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex flex-1 flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] font-medium whitespace-nowrap transition",
                  active ? "text-aurum" : "text-mist hover:text-white",
                )}
              >
                <Icon className="h-5 w-5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
