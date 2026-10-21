"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  Gem,
  Layers,
  Lightbulb,
  ListChecks,
  Search,
  Sparkles,
  Star,
  Trophy,
  X,
} from "lucide-react";
import { useCodex } from "@/hooks/use-codex";
import { DIMENSION_LABEL, type Codex, type CodexEntry } from "@/lib/types";

/**
 * Tab Codex — ensiklopedia panduan Arutha.
 */
const TAB = [
  {
    id: "zodiacs",
    label: "Rasi bintang",
    icon: Star,
    hint: "Rasi bintang ditentukan dari tanggal lahirmu. Setiap rasi memberi tambahan XP pada satu dimensi.",
  },
  {
    id: "archetypes",
    label: "Arketipe",
    icon: Compass,
    hint: "Arketipe adalah gambaran tipe kepribadianmu, ditentukan saat perkenalan.",
  },
  {
    id: "talents",
    label: "Bakat",
    icon: Sparkles,
    hint: "Bakat adalah bonus tambahan yang kamu miliki. Makin langka bakatnya, makin besar bonusnya.",
  },
  {
    id: "tarot",
    label: "Tarot",
    icon: Layers,
    hint: "22 kartu renungan harian. Buka satu kartu setiap hari untuk panduan pengembangan diri.",
  },
  {
    id: "dimensions",
    label: "Lima dimensi",
    icon: Gem,
    hint: "Lima sisi kehidupan yang dinilai Arutha: Jiwa, Raga, Harta, Ilmu, dan Karma.",
  },
  {
    id: "glosarium",
    label: "Istilah",
    icon: BookOpen,
    hint: "Arti kata-kata yang sering muncul di Arutha, seperti XP, dimensi, dan rentetan hari.",
  },
  {
    id: "rules",
    label: "Aturan",
    icon: ListChecks,
    hint: "Aturan main Arutha — apa yang menambah nilai dan apa yang memicu penalti.",
  },
  {
    id: "achievements",
    label: "Pencapaian",
    icon: Trophy,
    hint: "Lencana dan penghargaan yang didapat setelah mencapai tonggak tertentu.",
  },
] as const;

type TabId = (typeof TAB)[number]["id"];

/** Nama tingkat kelangkaan dalam bahasa Indonesia. */
const RARITY_LABEL: Record<string, string> = {
  common: "Umum",
  uncommon: "Agak langka",
  rare: "Langka",
  epic: "Epik",
  legendary: "Legendaris",
  mythic: "Mistis",
};

/** Warna label tingkat kelangkaan. */
const RARITY_TONE: Record<string, string> = {
  common: "bg-white/5 text-mist ring-white/10",
  uncommon: "bg-ilmu/15 text-ilmu ring-ilmu/25",
  rare: "bg-arcana/15 text-arcana ring-arcana/25",
  epic: "bg-arcana/25 text-arcana ring-arcana/35",
  legendary: "bg-aurum/15 text-aurum ring-aurum/25",
  mythic: "bg-karma/15 text-karma ring-karma/25",
};

/** Syarat bonus bakat. */
const SYARAT: Record<string, string> = {
  ALWAYS: "setiap saat",
  MORNING: "kalau dikerjakan pagi",
  NIGHT: "kalau dikerjakan malam",
  STREAK_3: "kalau rentetanmu sudah 3 hari",
  STREAK_7: "kalau rentetanmu sudah 7 hari",
};

function Lencana({ teks, tone }: { teks: string; tone?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide ring-1 ${
        tone ?? "bg-white/5 text-mist ring-white/10"
      }`}
    >
      {teks}
    </span>
  );
}

/** Tipe data untuk panel pop-up detail (Bottom Sheet / Modal). */
type DetailModalData = {
  judul: string;
  subjudul?: string;
  ikon?: React.ReactNode;
  lencana?: React.ReactNode;
  deskripsi?: string;
  arti?: string;
  contoh?: string;
  ekstra?: React.ReactNode;
  gambar?: string;
};

/**
 * Modal & Bottom Sheet terpadu.
 * Di layar ponsel (<640px) muncul sebagai Bottom Sheet halus dari bawah.
 * Di layar tablet & desktop (≥640px) muncul sebagai dialog terpusat yang lapang.
 */
function DetailSheet({
  data,
  onClose,
}: {
  data: DetailModalData | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!data) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [data, onClose]);

  return (
    <AnimatePresence>
      {data ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          {/* Latar belakang redup */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-void/80 backdrop-blur-sm"
          />

          {/* Konten panel detail */}
          <motion.div
            initial={{ y: "100%", opacity: 0.5 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 380, damping: 35 }}
            className="relative z-10 flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl sm:rounded-2xl"
          >
            {/* Gagang geser di ponsel */}
            <div className="flex shrink-0 justify-center pt-3 pb-1 sm:hidden">
              <span className="h-1.5 w-12 rounded-full bg-white/20" />
            </div>

            {/* Bilah atas */}
            <div className="flex shrink-0 items-start justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-3.5 pr-2">
                {data.ikon ? (
                  <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/5 text-2xl ring-1 ring-white/10">
                    {data.ikon}
                  </div>
                ) : null}
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-white sm:text-lg">{data.judul}</h2>
                    {data.lencana}
                  </div>
                  {data.subjudul ? (
                    <p className="mt-0.5 text-xs font-medium text-arcana">{data.subjudul}</p>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Tutup detail"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mist transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Isi penjelasan yang bisa digulir */}
            <div className="space-y-4 overflow-y-auto px-5 py-4 text-sm leading-relaxed text-mist">
              {data.gambar ? (
                <div className="flex justify-center py-2">
                  <Image
                    src={data.gambar}
                    alt={data.judul}
                    width={140}
                    height={190}
                    className="rounded-xl shadow-lg ring-1 ring-white/15"
                  />
                </div>
              ) : null}

              {data.deskripsi ? <p>{data.deskripsi}</p> : null}

              {data.arti ? (
                <div className="flex gap-2.5 rounded-2xl border border-arcana/30 bg-arcana/10 p-4 text-xs leading-relaxed text-white">
                  <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-arcana" />
                  <div>
                    <span className="block font-semibold text-arcana">Artinya untukmu:</span>
                    <span className="mt-1 block text-mist">{data.arti}</span>
                  </div>
                </div>
              ) : null}

              {data.contoh ? (
                <div className="rounded-xl border border-line bg-void/50 p-3.5 text-xs text-mist">
                  <span className="font-semibold text-white">Contoh:</span> {data.contoh}
                </div>
              ) : null}

              {data.ekstra}
            </div>

            {/* Tombol aksi penutup di dasar */}
            <div className="shrink-0 border-t border-line bg-surface/50 p-4">
              <button
                type="button"
                onClick={onClose}
                className="w-full rounded-xl bg-white/10 py-2.5 text-xs font-semibold text-white transition hover:bg-white/15"
              >
                Tutup
              </button>
            </div>
          </motion.div>
        </div>
      ) : null}
    </AnimatePresence>
  );
}

/**
 * Kartu Ramping Seragam (Compact Row Card).
 * Tidak memanjang sendiri; saat diklik, detail dibuka lewat Bottom Sheet / Modal.
 */
function KartuRamping({
  judul,
  subjudul,
  ringkas,
  ikon,
  lencana,
  onClick,
}: {
  judul: string;
  subjudul?: string;
  ringkas?: string;
  ikon?: React.ReactNode;
  lencana?: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="panel group flex w-full items-center gap-3.5 p-3.5 text-left transition-all duration-150 hover:border-arcana/40 hover:bg-white/[0.03] active:scale-[0.985]"
    >
      {ikon ? (
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/5 text-xl ring-1 ring-white/10 transition group-hover:ring-arcana/30">
          {ikon}
        </span>
      ) : null}

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-sm font-semibold text-white group-hover:text-arcana">
            {judul}
          </span>
          {lencana}
        </div>
        {subjudul ? (
          <p className="truncate text-xs font-medium text-arcana">{subjudul}</p>
        ) : ringkas ? (
          <p className="line-clamp-1 text-xs text-mist">{ringkas}</p>
        ) : null}
      </div>

      <ChevronRight className="h-4 w-4 shrink-0 text-mist/50 transition group-hover:translate-x-0.5 group-hover:text-white" />
    </button>
  );
}

/** Isi Codex — ensiklopedia Arutha. Datanya datang dari satu endpoint. */
export function CodexView({ initial, bagian }: { initial?: Codex | null; bagian?: string }) {
  const { data } = useCodex(initial);
  const [tab, setTab] = useState<TabId>(() =>
    TAB.some((t) => t.id === bagian) ? (bagian as TabId) : "zodiacs",
  );
  const [subFilter, setSubFilter] = useState<string>("all");
  const [cari, setCari] = useState("");
  const [panduan, setPanduan] = useState(false);
  const [detail, setDetail] = useState<DetailModalData | null>(null);

  // Reset subfilter saat berpindah tab
  useEffect(() => {
    setSubFilter("all");
    setCari("");
  }, [tab]);

  useEffect(() => {
    if (bagian) return;
    const q = new URLSearchParams(window.location.search).get("bagian");
    if (q && TAB.some((t) => t.id === q)) setTab(q as TabId);
  }, [bagian]);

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
    glosarium: data.glosarium.length,
    rules: data.rules.length,
    achievements: data.achievements.length,
  };

  const kunci = cari.trim().toLowerCase();
  const cocok = (...teks: (string | undefined)[]) =>
    kunci === "" || teks.filter(Boolean).join(" ").toLowerCase().includes(kunci);

  // Filter arketipe (dengan dukungan subFilter Golongan)
  const archetypes = data.archetypes.filter((a) => {
    const lolosGrup = subFilter === "all" || a.group.toLowerCase() === subFilter.toLowerCase();
    return lolosGrup && cocok(a.title, a.desc, a.arti, a.group);
  });

  // Filter bakat (dengan dukungan subFilter Rarity)
  const talents = data.talents.filter((t) => {
    const lolosRarity = subFilter === "all" || t.rarity.toLowerCase() === subFilter.toLowerCase();
    return lolosRarity && cocok(t.name, t.desc, t.rarity);
  });

  // Filter zodiak (dengan dukungan subFilter Element)
  const zodiacs = data.zodiacs.filter((z) => {
    const lolosUnsur = subFilter === "all" || z.element.toLowerCase() === subFilter.toLowerCase();
    return lolosUnsur && cocok(z.name, z.description, z.arti, z.buff, z.element);
  });

  const tarot = data.tarot.filter((k) => cocok(k.name, k.meaning));
  const dimensions = data.dimensions.filter((e) =>
    cocok(e.name, e.title, e.desc, e.arti, e.examples),
  );
  const glosarium = data.glosarium.filter((e) => cocok(e.title, e.name, e.desc));
  const rules = data.rules.filter((e) => cocok(e.title, e.desc, e.arti));
  const achievements = data.achievements.filter((e) => cocok(e.title, e.desc, e.arti));
  const benda = data.mystic_items.filter((e) => cocok(e.title, e.desc, e.arti));

  const aktif = TAB.find((t) => t.id === tab) ?? TAB[0];

  return (
    <div className="space-y-4">
      {/* Detail Dialog / Bottom Sheet */}
      <DetailSheet data={detail} onClose={() => setDetail(null)} />

      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Codex Arutha</h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Buku panduan ensiklopedia Arutha. Disusun secara ringkas untuk rujukan karakter, zodiak,
          dan mekanik pengembangan diri.
        </p>
      </header>

      {/* Cara pakai: dilipat secara bawaan */}
      <section className="panel anim-rise overflow-hidden">
        <button
          type="button"
          onClick={() => setPanduan((v) => !v)}
          aria-expanded={panduan}
          className="flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-white/5 sm:px-5"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-arcana/10 text-arcana">
            <Lightbulb className="h-4 w-4" />
          </span>
          <span className="mr-auto min-w-0">
            <span className="block text-xs font-semibold text-white">Cara pakai halaman ini</span>
            <span className="block text-[11px] text-mist">
              Ketuk salah satu kartu untuk membaca detail lengkapnya.
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-mist transition ${panduan ? "rotate-180" : ""}`}
          />
        </button>
        {panduan ? (
          <ol className="space-y-2 border-t border-line px-4 py-3 sm:px-5">
            {data.cara_pakai.map((langkah, i) => (
              <li key={i} className="flex gap-3 text-xs leading-relaxed text-mist">
                <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-arcana/20 text-[10px] font-bold text-white">
                  {i + 1}
                </span>
                {langkah}
              </li>
            ))}
          </ol>
        ) : null}
      </section>

      {/* Pencarian */}
      <div className="relative" data-tour="codex-cari">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-mist" />
        <input
          type="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder={`Cari di bagian “${aktif.label}”…`}
          aria-label={`Cari di bagian ${aktif.label}`}
          className="w-full rounded-xl border border-line bg-void2/60 py-2.5 pr-10 pl-10 text-xs text-white placeholder:text-mist focus:border-arcana/60 focus:outline-none sm:text-sm"
        />
        {cari ? (
          <button
            type="button"
            onClick={() => setCari("")}
            aria-label="Hapus pencarian"
            className="absolute top-1/2 right-2.5 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg text-mist transition hover:bg-white/5 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {/* Pilihan Tab Utama — strip tombol geser yang nyaman di ponsel */}
      <div
        className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0"
        role="tablist"
        aria-label="Bagian Codex"
        data-tour="codex-bagian"
      >
        {TAB.map((item) => {
          const Icon = item.icon;
          const aktifTab = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={aktifTab}
              onClick={() => setTab(item.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95 ${
                aktifTab
                  ? "bg-arcana text-white shadow-sm ring-1 ring-white/20"
                  : "bg-white/5 text-mist hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-3 w-3" />
              {item.label}
              <span className={`text-[10px] ${aktifTab ? "text-white/70" : "text-mist/70"}`}>
                {jumlah[item.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Sub-Filter Khusus Golongan/Kategori agar halaman pendek dan nyaman di-scroll */}
      {tab === "archetypes" ? (
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {[
            { id: "all", label: "Semua (16)" },
            { id: "analysts", label: "🧠 Analysts" },
            { id: "diplomats", label: "🌿 Diplomats" },
            { id: "sentinels", label: "🛡️ Sentinels" },
            { id: "explorers", label: "⚡ Explorers" },
          ].map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => setSubFilter(sub.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                subFilter === sub.id
                  ? "bg-white/15 text-white ring-1 ring-white/20"
                  : "bg-white/5 text-mist hover:text-white"
              }`}
            >
              {sub.label}
            </button>
          ))}
        </div>
      ) : null}

      {tab === "talents" ? (
        <div className="no-scrollbar -mx-4 flex items-center justify-between gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <div className="flex gap-1.5">
            {[
              { id: "all", label: "Semua" },
              { id: "common", label: "Umum" },
              { id: "uncommon", label: "Agak langka" },
              { id: "rare", label: "Langka" },
              { id: "epic", label: "Epik" },
              { id: "legendary", label: "Legendaris" },
              { id: "mythic", label: "Mistis" },
            ].map((sub) => (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSubFilter(sub.id)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                  subFilter === sub.id
                    ? "bg-white/15 text-white ring-1 ring-white/20"
                    : "bg-white/5 text-mist hover:text-white"
                }`}
              >
                {sub.label}
              </button>
            ))}
          </div>

          <Link
            href="/bakat"
            className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-arcana hover:underline"
          >
            Bakatmu & Undian <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      ) : null}

      {tab === "zodiacs" ? (
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          {[
            { id: "all", label: "Semua (12)" },
            { id: "api", label: "🔥 Unsur Api" },
            { id: "tanah", label: "🌱 Unsur Tanah" },
            { id: "udara", label: "💨 Unsur Udara" },
            { id: "air", label: "🌊 Unsur Air" },
          ].map((sub) => (
            <button
              key={sub.id}
              type="button"
              onClick={() => setSubFilter(sub.id)}
              className={`rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                subFilter === sub.id
                  ? "bg-white/15 text-white ring-1 ring-white/20"
                  : "bg-white/5 text-mist hover:text-white"
              }`}
            >
              {sub.label}
            </button>
          ))}
        </div>
      ) : null}

      {/* Petunjuk bagian */}
      <div className="flex items-center justify-between text-xs text-mist">
        <p className="line-clamp-1">{aktif.hint}</p>
        <p className="shrink-0 text-[11px]">Ketuk untuk detail</p>
      </div>

      {/* Grid Ramping 2-Kolom yang Sangat Rapi di Semua Ukuran Layar */}
      <div
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        data-tour="codex-daftar"
      >
        {/* TAB ARKETIPE */}
        {tab === "archetypes"
          ? archetypes.map((a) => {
              // Pisahkan kode singkatan (mis. INTJ) dari julukan (The Architect)
              const match = a.title.match(/^([A-Z]{4})\s*\((.*?)\)$/);
              const kode = match ? match[1] : a.title;
              const julukan = match ? match[2] : "";
              return (
                <KartuRamping
                  key={a.id}
                  judul={kode}
                  subjudul={julukan ? `The ${julukan}` : undefined}
                  ringkas={a.desc}
                  lencana={<Lencana teks={a.group} tone={RARITY_TONE.rare} />}
                  ikon={<Compass className="h-5 w-5 text-arcana" />}
                  onClick={() =>
                    setDetail({
                      judul: a.title,
                      subjudul: `Golongan ${a.group}`,
                      ikon: <Compass className="h-6 w-6 text-arcana" />,
                      lencana: <Lencana teks={a.group} tone={RARITY_TONE.rare} />,
                      deskripsi: a.desc,
                      arti: a.arti,
                    })
                  }
                />
              );
            })
          : null}

        {/* TAB BAKAT */}
        {tab === "talents"
          ? talents.map((t) => (
              <KartuRamping
                key={t.id}
                judul={t.name}
                ringkas={t.desc}
                ikon={<Sparkles className="h-5 w-5 text-arcana" />}
                lencana={
                  <Lencana
                    teks={RARITY_LABEL[t.rarity.toLowerCase()] ?? t.rarity}
                    tone={RARITY_TONE[t.rarity.toLowerCase()]}
                  />
                }
                onClick={() =>
                  setDetail({
                    judul: t.name,
                    subjudul: `Tingkat ${RARITY_LABEL[t.rarity.toLowerCase()] ?? t.rarity}`,
                    ikon: <Sparkles className="h-6 w-6 text-arcana" />,
                    lencana: (
                      <Lencana
                        teks={RARITY_LABEL[t.rarity.toLowerCase()] ?? t.rarity}
                        tone={RARITY_TONE[t.rarity.toLowerCase()]}
                      />
                    ),
                    deskripsi: t.desc,
                    ekstra: (
                      <div className="rounded-xl border border-line bg-void/50 p-3.5 text-xs text-mist">
                        <span className="font-semibold text-white">Efek Bonus:</span>{" "}
                        {t.xpBoost
                          ? `Bonus +${Math.round(t.xpBoost.value * 100)}% XP ${
                              SYARAT[t.xpBoost.condition] ?? "saat kondisi tertentu terpenuhi"
                            }.`
                          : "Bonus mempercepat kenaikan dimensi terkait."}
                      </div>
                    ),
                  })
                }
              />
            ))
          : null}

        {/* TAB RASI BINTANG */}
        {tab === "zodiacs"
          ? zodiacs.map((z) => (
              <KartuRamping
                key={z.id}
                judul={z.name}
                subjudul={`Unsur ${z.element} · Buff: ${z.buff}`}
                ringkas={z.description}
                ikon={<span>{z.icon}</span>}
                lencana={
                  <Lencana
                    teks={`+${Math.round(z.xpBoost * 100)}% XP ${DIMENSION_LABEL[z.dimension]}`}
                    tone={RARITY_TONE.legendary}
                  />
                }
                onClick={() =>
                  setDetail({
                    judul: z.name,
                    subjudul: `Unsur ${z.element} · Rasi Bintang`,
                    ikon: <span>{z.icon}</span>,
                    lencana: (
                      <Lencana
                        teks={`+${Math.round(z.xpBoost * 100)}% XP ${DIMENSION_LABEL[z.dimension]}`}
                        tone={RARITY_TONE.legendary}
                      />
                    ),
                    deskripsi: z.description,
                    arti: z.arti,
                    ekstra: (
                      <div className="space-y-2 rounded-xl border border-line bg-void/50 p-3.5 text-xs text-mist">
                        <p>
                          <span className="font-semibold text-white">Buff Alami:</span> {z.buff}
                        </p>
                        {z.rpgEffect ? (
                          <p>
                            <span className="font-semibold text-white">Efek RPG:</span> {z.rpgEffect}
                          </p>
                        ) : null}
                      </div>
                    ),
                  })
                }
              />
            ))
          : null}

        {/* TAB TAROT */}
        {tab === "tarot"
          ? tarot.map((k) => (
              <KartuRamping
                key={k.id}
                judul={k.name}
                ringkas={k.meaning}
                ikon={<Layers className="h-5 w-5 text-arcana" />}
                lencana={
                  <Lencana teks={`Kartu ke-${data.tarot.indexOf(k) + 1}`} tone={RARITY_TONE.rare} />
                }
                onClick={() =>
                  setDetail({
                    judul: k.name,
                    subjudul: `Kartu Major Arcana ke-${data.tarot.indexOf(k) + 1} dari 22`,
                    ikon: <Layers className="h-6 w-6 text-arcana" />,
                    deskripsi: k.meaning,
                    gambar: k.image,
                  })
                }
              />
            ))
          : null}

        {/* TAB LIMA DIMENSI */}
        {tab === "dimensions"
          ? dimensions.map((e, i) => (
              <KartuRamping
                key={`dim-${e.id ?? i}`}
                judul={e.title ?? e.name ?? "Dimensi"}
                ringkas={e.desc}
                ikon={<Gem className="h-5 w-5 text-arcana" />}
                onClick={() =>
                  setDetail({
                    judul: e.title ?? e.name ?? "Dimensi",
                    ikon: <Gem className="h-6 w-6 text-arcana" />,
                    deskripsi: e.desc,
                    arti: e.arti,
                    contoh: e.examples,
                  })
                }
              />
            ))
          : null}

        {/* TAB GLOSARIUM */}
        {tab === "glosarium"
          ? glosarium.map((e, i) => (
              <KartuRamping
                key={`glo-${e.id ?? i}`}
                judul={e.title ?? e.name ?? "Istilah"}
                ringkas={e.desc}
                ikon={<BookOpen className="h-5 w-5 text-mist" />}
                onClick={() =>
                  setDetail({
                    judul: e.title ?? e.name ?? "Istilah",
                    ikon: <BookOpen className="h-6 w-6 text-mist" />,
                    deskripsi: e.desc,
                    arti: e.arti,
                    contoh: e.examples,
                  })
                }
              />
            ))
          : null}

        {/* TAB ATURAN */}
        {tab === "rules"
          ? rules.map((e, i) => (
              <KartuRamping
                key={`rule-${e.id ?? i}`}
                judul={e.title ?? "Aturan"}
                ringkas={e.desc}
                ikon={<ListChecks className="h-5 w-5 text-mist" />}
                onClick={() =>
                  setDetail({
                    judul: e.title ?? "Aturan",
                    ikon: <ListChecks className="h-6 w-6 text-mist" />,
                    deskripsi: e.desc,
                    arti: e.arti,
                    contoh: e.examples,
                  })
                }
              />
            ))
          : null}

        {/* TAB PENCAPAIAN */}
        {tab === "achievements"
          ? achievements.map((e, i) => (
              <KartuRamping
                key={`ach-${e.id ?? i}`}
                judul={e.title ?? "Pencapaian"}
                ringkas={e.desc}
                ikon={<Trophy className="h-5 w-5 text-aurum" />}
                lencana={
                  e.rarity ? (
                    <Lencana
                      teks={RARITY_LABEL[e.rarity.toLowerCase()] ?? e.rarity}
                      tone={RARITY_TONE[e.rarity.toLowerCase()]}
                    />
                  ) : null
                }
                onClick={() =>
                  setDetail({
                    judul: e.title ?? "Pencapaian",
                    ikon: <Trophy className="h-6 w-6 text-aurum" />,
                    deskripsi: e.desc,
                    arti: e.arti,
                    contoh: e.examples,
                  })
                }
              />
            ))
          : null}
      </div>

      {/* Fitur pendukung khusus tab aturan */}
      {tab === "rules" && benda.length > 0 ? (
        <section className="space-y-2.5 pt-3">
          <h2 className="text-xs font-semibold text-white">Fitur pendukung</h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {benda.map((e, i) => (
              <KartuRamping
                key={`benda-${e.id ?? i}`}
                judul={e.title ?? "Fitur"}
                ringkas={e.desc}
                ikon={<Sparkles className="h-5 w-5 text-arcana" />}
                onClick={() =>
                  setDetail({
                    judul: e.title ?? "Fitur",
                    ikon: <Sparkles className="h-6 w-6 text-arcana" />,
                    deskripsi: e.desc,
                    arti: e.arti,
                  })
                }
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
