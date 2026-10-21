"use client";

import { BookOpen, LayoutDashboard, Sparkles, Swords, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayarKecil } from "@/lib/use-layar-kecil";
import { NATIVE } from "@/lib/platform";
import { cn } from "@/lib/utils";

/**
 * Bilah menu bawah — dipasang di aplikasi Android DAN di ponsel (web).
 *
 * Di ponsel ibu jari bekerja di setengah bawah layar, jadi lima halaman yang
 * paling sering dibuka turun ke sini, dan tombol laci di bilah atas dilepas
 * (`app-shell.tsx`) supaya satu halaman tidak punya dua jalan. Di layar lebar
 * menu tetap di bilah atas: di sana pengguna memakai papan ketik dan lebar
 * layarnya lega.
 *
 * "Peringkat" tidak ikut jadi tab: papannya sudah menempel di Dasbor. Halaman
 * itu dulu punya butir menu sendiri, dan akibatnya terasa seperti halaman
 * terpisah yang harus dibuka hanya untuk melihat posisi sendiri.
 */
const TAB = [
  { href: "/dashboard", label: "Dasbor", icon: LayoutDashboard },
  { href: "/quests", label: "Misi", icon: Swords },
  { href: "/companion", label: "Pendamping", icon: Sparkles },
  { href: "/codex", label: "Codex", icon: BookOpen },
  { href: "/profile", label: "Karakter", icon: UserRound },
];

export function NavBawah() {
  const pathname = usePathname();
  const layarKecil = useLayarKecil();
  if (!NATIVE && !layarKecil) return null;

  return (
    <nav
      aria-label="Navigasi utama"
      data-tour="nav"
      // `pb-[env(safe-area-inset-bottom)]` menjaga tombol tidak menempel pada
      // garis gestur bawah Android.
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto flex w-full max-w-md">
        {TAB.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  // `h-14` = 56 px: di atas ambang 44 px, jadi tetap nyaman
                  // disentuh dan labelnya tidak perlu disembunyikan.
                  "flex h-14 flex-col items-center justify-center gap-1 transition-all duration-150 active:scale-90",
                  active ? "text-arcana" : "text-mist hover:text-white",
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10.5px] leading-none font-medium">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
