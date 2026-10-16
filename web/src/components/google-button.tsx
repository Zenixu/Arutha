"use client";

import { useEffect, useRef, useState } from "react";
import { NATIVE } from "@/lib/platform";

/**
 * Tombol "Lanjutkan dengan Google".
 *
 * Memakai Google Identity Services resmi (bukan popup buatan sendiri), sehingga
 * pengguna melihat layar persetujuan Google yang asli dan aplikasi hanya
 * menerima **ID token** — bukan kata sandi. Token itu lalu diverifikasi ulang
 * oleh server Go sebelum sesi Arutha diterbitkan.
 *
 * Catatan Android: Google menolak alur masuk di dalam WebView, jadi tombol ini
 * hanya tampil di web. Di Android pengguna masuk dengan email & kata sandi.
 */

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (respon: { credential?: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opsi: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const SUMBER_SKRIP = "https://accounts.google.com/gsi/client";

let janjiSkrip: Promise<void> | null = null;

/** Muat skrip Google sekali saja, lalu pakai ulang untuk tombol berikutnya. */
function muatSkripGoogle(): Promise<void> {
  if (typeof window === "undefined") return Promise.reject(new Error("bukan browser"));
  if (window.google?.accounts?.id) return Promise.resolve();
  if (janjiSkrip) return janjiSkrip;

  janjiSkrip = new Promise<void>((selesai, gagal) => {
    const adaSudah = document.querySelector<HTMLScriptElement>(`script[src="${SUMBER_SKRIP}"]`);
    const skrip = adaSudah ?? document.createElement("script");

    skrip.addEventListener("load", () => selesai(), { once: true });
    skrip.addEventListener("error", () => gagal(new Error("gagal memuat skrip Google")), {
      once: true,
    });

    if (!adaSudah) {
      skrip.src = SUMBER_SKRIP;
      skrip.async = true;
      skrip.defer = true;
      document.head.appendChild(skrip);
    }
  }).catch((error) => {
    janjiSkrip = null; // biarkan dicoba lagi pada pemuatan berikutnya
    throw error;
  });

  return janjiSkrip;
}

type Keadaan = "memuat" | "siap" | "gagal";

export function GoogleButton({
  onCredential,
  teks = "continue_with",
}: {
  onCredential: (credential: string) => void;
  teks?: "continue_with" | "signin_with" | "signup_with";
}) {
  const wadah = useRef<HTMLDivElement>(null);
  const simpanCallback = useRef(onCredential);
  const [keadaan, setKeadaan] = useState<Keadaan>("memuat");

  // Callback terbaru selalu dipakai tanpa memicu pemuatan ulang tombol.
  useEffect(() => {
    simpanCallback.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (NATIVE || !CLIENT_ID) return;

    let dibatalkan = false;
    const el = wadah.current;
    if (!el) return;

    // Lebar tombol Google harus disebut saat digambar, dan Google menolaknya di
    // bawah 200 px. Karena itu lebarnya dihitung dari lebar wadah yang tersedia
    // (dibatasi 200–400 px) dan digambar ulang setiap kali wadahnya berubah —
    // tanpa itu, tombol yang digambar selebar layar lebar akan memaksa kartu
    // tetap lebar setelah jendela dikecilkan, dan halaman jadi bisa digeser
    // mendatar di ponsel.
    let lebarTerakhir = 0;

    function gambarTombol() {
      if (dibatalkan || !el || !window.google?.accounts?.id) return;
      const lebar = Math.max(200, Math.min(400, Math.round(el.clientWidth || 320)));
      if (lebar === lebarTerakhir) return;
      lebarTerakhir = lebar;
      window.google.accounts.id.renderButton(el, {
        type: "standard",
        theme: "filled_black",
        size: "large",
        // Persegi membulat, bukan pil: seluruh antarmuka Arutha memakai sudut
        // membulat, dan tombol pil akan jadi satu-satunya bentuk bulat di sini.
        shape: "rectangular",
        text: teks,
        logo_alignment: "center",
        width: lebar,
      });
    }

    muatSkripGoogle()
      .then(() => {
        if (dibatalkan || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: (respon) => {
            if (respon.credential) simpanCallback.current(respon.credential);
          },
        });

        el.innerHTML = ""; // hindari tombol ganda saat React memasang ulang efek
        lebarTerakhir = 0;
        gambarTombol();
        setKeadaan("siap");
      })
      .catch(() => {
        if (!dibatalkan) setKeadaan("gagal");
      });

    const pengamat = new ResizeObserver(() => gambarTombol());
    pengamat.observe(el);

    return () => {
      dibatalkan = true;
      pengamat.disconnect();
    };
  }, [teks]);

  // Di Android, atau bila Client ID belum diatur, tidak ada yang ditampilkan.
  if (NATIVE || !CLIENT_ID) return null;

  return (
    <div className="space-y-2">
      <div
        ref={wadah}
        className="flex min-h-11 w-full min-w-0 justify-center overflow-hidden"
        aria-label="Lanjutkan dengan Google"
      />
      {keadaan === "memuat" ? (
        <p className="text-center text-xs text-mist">Menyiapkan tombol Google…</p>
      ) : null}
      {keadaan === "gagal" ? (
        <p className="text-center text-xs text-bahaya">
          Tombol Google gagal dimuat. Periksa koneksi internetmu, lalu muat ulang halaman.
        </p>
      ) : null}
    </div>
  );
}
