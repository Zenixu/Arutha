import Link from "next/link";

import { CharacterCard } from "@/components/landing/character-card";
import { LandingBackground } from "@/components/landing/landing-background";
import {
  DimensionsSection,
  QuestSection,
  StepsSection,
} from "@/components/landing/landing-sections";
import { LogoArutha } from "@/components/logo-arutha";
import { ArahkanKeDashboard } from "@/components/native-gate";
import { SiteFooter } from "@/components/site-footer";
import { fetchMe } from "@/lib/api-server";
import { NATIVE } from "@/lib/platform";
import "@/components/landing/landing.css";

/**
 * Halaman perkenalan Arutha — port desain preview artifact
 * `arutha-landing-redesign`: latar bintang Three.js, kartu karakter dengan
 * radar pentagon Three.js, 5 dimensi, tarot CSS/SVG, dan runway scroll
 * otomatis di HP. Logika lama dipertahankan: status login, gerbang native,
 * SiteFooter, dan tautan navigasi.
 */
export default async function Beranda() {
  // Di Android tidak ada render server: halaman ini selalu tampil sebagai
  // halaman perkenalan, lalu `ArahkanKeDashboard` memindahkan pengguna yang
  // sudah punya sesi langsung ke dalam aplikasi.
  const me = NATIVE ? null : await fetchMe();
  const mulai = me ? "/dashboard" : "/register";
  const masuk = me ? "/dashboard" : "/login";

  return (
    <>
      {NATIVE && <ArahkanKeDashboard />}
      <div className="arutha-landing">
        <LandingBackground />
        <div className="wrap">
          <nav className="glass" aria-label="Utama">
            <Link className="brand" href="#atas">
              <LogoArutha className="h-[38px]" alt="Arutha" prioritas />
              <span>
                <b>Arutha</b>
                <small>Life RPG</small>
              </span>
            </Link>
            <div className="nav-links">
              <a href="#dimensi">5 Dimensi</a>
              <a href="#cara">Cara Kerja</a>
              <a href="#quest">Quest Harian</a>
              <Link href="/codex">Codex</Link>
            </div>
            <Link className="btn btn-primary btn-sm" href={mulai} style={{ marginLeft: "auto" }}>
              Mulai Bermain
            </Link>
          </nav>

          <header className="hero" id="atas">
            <div className="hero-copy reveal in">
              <h1>
                Hidupmu, naik level di <em>lima dimensi</em> sekaligus.
              </h1>
              <p className="lede">
                Ubah kebiasaan harian jadi quest. Kumpulkan XP, naik level, dan seimbangkan{" "}
                <b>jiwa, raga, harta, ilmu, karma</b>.
              </p>
              <div className="cta-row">
                <Link className="btn btn-primary" href={mulai}>
                  Buat Karakter Baru
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14M13 6l6 6-6 6" />
                  </svg>
                </Link>
                <a className="btn btn-ghost" href="#dimensi">
                  Lihat 5 Dimensi
                </a>
              </div>
            </div>

            <CharacterCard />
          </header>

          <DimensionsSection />
          <StepsSection />
          <QuestSection />

          <section>
            <div className="glass final reveal">
              <LogoArutha className="h-[68px]" alt="Arutha" />
              <h2>Karaktermu sudah menunggu.</h2>
              <p>Satu quest kecil hari ini, satu level lebih dekat.</p>
              <div className="cta-row">
                <Link className="btn btn-primary" href={mulai}>
                  Buat Karakter Baru
                </Link>
                <a className="btn btn-ghost" href="#dimensi">
                  Lihat 5 Dimensi
                </a>
              </div>
            </div>
          </section>

          <footer>
            <span>© 2026 Arutha · Life RPG lima dimensi</span>
            <span>
              <a href="#dimensi">5 Dimensi</a>
              <a href="#cara">Cara Kerja</a>
              <Link href={masuk}>Masuk</Link>
            </span>
          </footer>
        </div>

        <div className="mobile-cta">
          <Link href={mulai}>
            Mulai Bermain
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </Link>
        </div>
      </div>
      <SiteFooter />
    </>
  );
}
