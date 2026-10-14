"use client";

import { useState } from "react";
import Image from "next/image";
import {
  BookOpen,
  Compass,
  Gem,
  Layers,
  ScrollText,
  Sparkles,
  Star,
  Trophy,
} from "lucide-react";
import { useCodex } from "@/hooks/use-codex";
import type { Codex, CodexEntry } from "@/lib/types";

/** Tab Codex — satu tab untuk satu bagian ensiklopedia. */
const TAB = [
  { id: "zodiacs", label: "Rasi bintang", icon: Star },
  { id: "archetypes", label: "Arketipe", icon: Compass },
  { id: "talents", label: "Bakat", icon: Sparkles },
  { id: "tarot", label: "Tarot", icon: Layers },
  { id: "dimensions", label: "Lima dimensi", icon: Gem },
  { id: "rules", label: "Aturan", icon: ScrollText },
  { id: "mystic_items", label: "Benda mistis", icon: BookOpen },
  { id: "achievements", label: "Pencapaian", icon: Trophy },
] as const;

type TabId = (typeof TAB)[number]["id"];

/** Warna label tingkat kelangkaan (bawaan: kelabu). */
const RARITY_TONE: Record<string, string> = {
  common: "bg-white/5 text-mist ring-white/10",
  uncommon: "bg-ilmu/10 text-ilmu ring-ilmu/20",
  rare: "bg-arcana/10 text-arcana ring-arcana/20",
  epic: "bg-arcana/20 text-arcana ring-arcana/30",
  legendary: "bg-aurum/10 text-aurum ring-aurum/20",
  mythic: "bg-karma/10 text-karma ring-karma/20",
};

function Lencana({ teks, tone }: { teks: string; tone?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ${
        tone ?? "bg-white/5 text-mist ring-white/10"
      }`}
    >
      {teks}
    </span>
  );
}

/** Satu kartu penjelasan (dipakai untuk dimensi, aturan, benda mistis, pencapaian). */
function KartuEntri({ entri }: { entri: CodexEntry }) {
  const judul = entri.title ?? entri.name ?? "Tanpa judul";
  return (
    <article className="panel p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold text-white">{judul}</h3>
        {entri.rarity ? (
          <Lencana teks={entri.rarity} tone={RARITY_TONE[entri.rarity.toLowerCase()]} />
        ) : null}
      </div>
      {entri.desc ? (
        <p className="mt-1.5 text-sm leading-relaxed text-mist">{entri.desc}</p>
      ) : null}
      {entri.examples ? (
        <p className="mt-2 text-xs leading-relaxed text-mist/70">Contoh: {entri.examples}</p>
      ) : null}
    </article>
  );
}

/** Isi Codex — ensiklopedia dunia Arutha. Datanya datang dari satu endpoint. */
export function CodexView({ initial }: { initial?: Codex | null }) {
  const { data } = useCodex(initial);
  const [tab, setTab] = useState<TabId>("zodiacs");

  if (!data) {
    return (
      <div className="panel p-6 text-sm text-mist">
        Codex belum bisa dimuat. Periksa koneksi lalu muat ulang halaman.
      </div>
    );
  }

  const jumlah: Record<TabId, number> = {
    zodiacs: data.zodiacs.length,
    archetypes: data.archetypes.length,
    talents: data.talents.length,
    tarot: data.tarot.length,
    dimensions: data.dimensions.length,
    rules: data.rules.length,
    mystic_items: data.mystic_items.length,
    achievements: data.achievements.length,
  };

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Codex <span className="gold-text">Arutha</span>
        </h1>
        <p className="mt-1 text-sm text-mist">
          Ensiklopedia dunia Arutha: rasi bintang, arketipe, bakat, tarot, lima dimensi, aturan,
          benda mistis, dan daftar pencapaian.
        </p>
      </header>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Bagian Codex">
        {TAB.map((item) => {
          const Icon = item.icon;
          const aktif = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aktif}
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                aktif
                  ? "bg-aurum text-ink shadow-[0_0_0_1px_rgba(255,255,255,0.06)]"
                  : "bg-white/5 text-mist hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
              <span className={aktif ? "text-ink/60" : "text-mist/60"}>{jumlah[item.id]}</span>
            </button>
          );
        })}
      </div>

      {tab === "zodiacs" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.zodiacs.map((z) => (
            <article key={z.id} className="panel anim-rise p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/5 text-2xl">
                  {z.icon}
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-white">{z.name}</h3>
                  <p className="text-[11px] text-mist">Unsur {z.element}</p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-mist">{z.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                <Lencana teks={`+${Math.round(z.xpBoost * 100)}% ${z.dimension}`} tone={RARITY_TONE.legendary} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-mist/70">{z.buff}</p>
            </article>
          ))}
        </div>
      ) : null}

      {tab === "archetypes" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.archetypes.map((a) => (
            <article key={a.id} className="panel anim-rise p-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-white">{a.title}</h3>
                <Lencana teks={a.group} />
              </div>
              <p className="mt-2 text-sm leading-relaxed text-mist">{a.desc}</p>
            </article>
          ))}
        </div>
      ) : null}

      {tab === "talents" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.talents.map((t) => (
            <article key={t.id} className="panel anim-rise p-4">
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-sm font-semibold text-white">{t.name}</h3>
                <Lencana teks={t.rarity} tone={RARITY_TONE[t.rarity.toLowerCase()]} />
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-mist">{t.desc}</p>
              <p className="mt-2 text-xs leading-relaxed text-mist/70">
                {t.xpBoost.condition} · tambahan {Math.round(t.xpBoost.value * 100)}% XP
              </p>
            </article>
          ))}
        </div>
      ) : null}

      {tab === "tarot" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.tarot.map((k, i) => (
            <article key={k.id} className="panel anim-rise flex gap-4 p-4">
              <Image
                src={k.image}
                alt={k.name}
                width={72}
                height={96}
                className="h-24 w-[4.5rem] shrink-0 rounded-xl object-cover ring-1 ring-white/10"
              />
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-white">{k.name}</h3>
                <p className="mt-1 text-xs leading-relaxed text-mist">{k.meaning}</p>
                <p className="mt-2 text-[11px] text-mist/60">Kartu ke-{i + 1} dari 22</p>
              </div>
            </article>
          ))}
        </div>
      ) : null}

      {tab === "dimensions" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.dimensions.map((e, i) => (
            <KartuEntri key={e.id ?? i} entri={e} />
          ))}
        </div>
      ) : null}

      {tab === "rules" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.rules.map((e, i) => (
            <KartuEntri key={e.id ?? i} entri={e} />
          ))}
        </div>
      ) : null}

      {tab === "mystic_items" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.mystic_items.map((e, i) => (
            <KartuEntri key={e.id ?? i} entri={e} />
          ))}
        </div>
      ) : null}

      {tab === "achievements" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.achievements.map((e, i) => (
            <KartuEntri key={e.id ?? i} entri={e} />
          ))}
        </div>
      ) : null}
    </div>
  );
}
