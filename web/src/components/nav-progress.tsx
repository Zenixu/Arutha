"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Garis penanda pemuatan halaman di paling atas layar (Top Progress Bar).
 *
 * Memberi umpan balik instan (0 ms) begitu pengguna menyentuh/mengklik menu
 * navigasi (Dasbor, Misi, Karakter, dll.), sehingga antarmuka terasa hidup
 * dan interaktif saat Next.js menyiapkan halaman di latar belakang.
 */
export function NavProgress() {
  const pathname = usePathname();
  const [memuat, setMemuat] = useState(false);
  const [progres, setProgres] = useState(0);
  const [ruteTerakhir, setRuteTerakhir] = useState(pathname);

  // Selesaikan animasi ketika rute tujuan sudah aktif: sesuaikan state
  // saat render (pola resmi React), bukan setState sinkron di effect.
  if (pathname !== ruteTerakhir) {
    setRuteTerakhir(pathname);
    if (memuat) setProgres(100);
  }

  // Sembunyikan garis sesaat setelah mencapai 100%.
  useEffect(() => {
    if (!memuat || progres !== 100) return;
    const timer = setTimeout(() => {
      setMemuat(false);
      setProgres(0);
    }, 220);
    return () => clearTimeout(timer);
  }, [memuat, progres]);

  // Pantau ketukan/klik pada tautan internal
  useEffect(() => {
    const tanganiKlik = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = (e.target as HTMLElement)?.closest("a");
      if (!target || !(target instanceof HTMLAnchorElement)) return;

      const href = target.getAttribute("href");
      if (!href) return;

      // Hanya tautan internal aplikasi yang berbeda dari halaman saat ini
      if (
        href.startsWith("/") &&
        !href.startsWith("//") &&
        !href.startsWith("/#") &&
        target.target !== "_blank" &&
        href !== pathname
      ) {
        setMemuat(true);
        setProgres(25);
        const t1 = setTimeout(() => setProgres(65), 140);
        const t2 = setTimeout(() => setProgres(85), 350);
        return () => {
          clearTimeout(t1);
          clearTimeout(t2);
        };
      }
    };

    document.addEventListener("click", tanganiKlik, { capture: true });
    return () => document.removeEventListener("click", tanganiKlik, { capture: true });
  }, [pathname]);

  if (!memuat && progres === 0) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 right-0 z-[9999] h-1 overflow-hidden bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-r from-arcana via-indigo-400 to-aurum shadow-[0_0_10px_rgba(139,92,246,0.7)] transition-all ease-out"
        style={{
          width: `${progres}%`,
          transitionDuration: progres === 100 ? "180ms" : "280ms",
        }}
      />
    </div>
  );
}
