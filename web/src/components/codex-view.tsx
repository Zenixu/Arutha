"use client";

import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  Gem,
  Layers,
  Lightbulb,
  ListChecks,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Trophy,
  X,
} from "lucide-react";
import { useCodex } from "@/hooks/use-codex";
import { DIMENSION_LABEL, type Codex, type CodexEntry } from "@/lib/types";
import { cn } from "@/lib/utils";

/**
 * Daftar kategori utama di Codex Arutha.
 */
const BAGIAN = [
  {
    id: "archetypes",
    label: "Arketipe",
    icon: Compass,
    warna: "from-arcana/20 to-arcana/5 border-arcana/30 text-arcana",
    hint: "16 Tipe kepribadian Arutha yang memetakan pola pikir dan potensi unikmu.",
  },
  {
    id: "talents",
    label: "Bakat",
    icon: Sparkles,
    warna: "from-ilmu/20 to-ilmu/5 border-ilmu/30 text-ilmu",
    hint: "43 Bakat pasif yang memberi bonus XP dan kecepatan peningkatan dimensi.",
  },
  {
    id: "zodiacs",
    label: "Rasi Bintang",
    icon: Star,
    warna: "from-aurum/20 to-aurum/5 border-aurum/30 text-aurum",
    hint: "12 Rasi zodiak penentu bonus dimensi alami dari tanggal lahirmu.",
  },
  {
    id: "tarot",
    label: "Kartu Tarot",
    icon: Layers,
    warna: "from-karma/20 to-karma/5 border-karma/30 text-karma",
    hint: "22 Kartu Major Arcana untuk renungan harian dan panduan pengembangan diri.",
  },
  {
    id: "dimensions",
    label: "Lima Dimensi",
    icon: Gem,
    warna: "from-jiwa/20 to-jiwa/5 border-jiwa/30 text-jiwa",
    hint: "5 Pilar hidup yang dinilai di Arutha: Jiwa, Raga, Harta, Ilmu, dan Karma.",
  },
  {
    id: "glosarium",
    label: "Istilah",
    icon: BookOpen,
    warna: "from-white/15 to-white/5 border-white/20 text-white",
    hint: "Kamus istilah penting yang sering digunakan dalam perjalanan RPG-mu.",
  },
  {
    id: "rules",
    label: "Aturan & Mekanik",
    icon: ListChecks,
    warna: "from-raga/20 to-raga/5 border-raga/30 text-raga",
    hint: "Mekanik sistem Arutha: cara kerja poin, streak, dan penalti dimensi.",
  },
  {
    id: "achievements",
    label: "Pencapaian",
    icon: Trophy,
    warna: "from-aurum/25 to-aurum/5 border-aurum/35 text-aurum",
    hint: "Tonggak prestasi dan medali yang bisa kamu buka sepanjang permainan.",
  },
] as const;

type BagianId = (typeof BAGIAN)[number]["id"];

/** Nama kelangkaan dalam bahasa Indonesia. */
const RARITY_LABEL: Record<string, string> = {
  common: "Umum",
  uncommon: "Agak langka",
  rare: "Langka",
  epic: "Epik",
  legendary: "Legendaris",
  mythic: "Mistis",
};

/** Palet warna kelangkaan bakat. */
const RARITY_TONE: Record<string, string> = {
  common: "bg-white/10 text-mist ring-white/15",
  uncommon: "bg-ilmu/20 text-ilmu ring-ilmu/30",
  rare: "bg-arcana/20 text-arcana ring-arcana/30",
  epic: "bg-arcana/30 text-arcana ring-arcana/40",
  legendary: "bg-aurum/20 text-aurum ring-aurum/30",
  mythic: "bg-karma/25 text-karma ring-karma/40",
};

/** Arti syarat bonus bakat. */
const SYARAT: Record<string, string> = {
  ALWAYS: "setiap saat",
  MORNING: "pengerjaan pagi hari",
  NIGHT: "pengerjaan malam hari",
  STREAK_3: "rentetan aktif minimal 3 hari",
  STREAK_7: "rentetan aktif minimal 7 hari",
};

/** Tipe data pop-up modal/sheet detail. */
type DetailData = {
  judul: string;
  subjudul?: string;
  nomor?: string;
  ikon?: React.ReactNode;
  tags?: { label: string; tone?: string }[];
  deskripsi?: string;
  arti?: string;
  contoh?: string;
  ekstra?: React.ReactNode;
  gambar?: string;
};

/**
 * Filter Bottom Sheet & Modal (terinspirasi dari Pokédex UI).
 * Di ponsel meluncur dari bawah sebagai bottom sheet yang nyaman untuk jempol.
 * Di tablet & desktop muncul sebagai modal elegan terpusat.
 */
function FilterSheet({
  buka,
  onClose,
  bagianAktif,
  onPilihBagian,
  subFilter,
  onPilihSubFilter,
  urutkan,
  onPilihUrutkan,
  onReset,
  totalItem,
  jumlahPerBagian,
}: {
  buka: boolean;
  onClose: () => void;
  bagianAktif: BagianId;
  onPilihBagian: (id: BagianId) => void;
  subFilter: string;
  onPilihSubFilter: (sub: string) => void;
  urutkan: "default" | "az";
  onPilihUrutkan: (u: "default" | "az") => void;
  onReset: () => void;
  totalItem: number;
  jumlahPerBagian: Record<BagianId, number>;
}) {
  if (!buka) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-void/80 backdrop-blur-sm"
      />

      {/* Sheet Konten */}
      <motion.div
        initial={{ y: "100%", opacity: 0.5 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        className="relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl sm:rounded-2xl"
      >
        {/* Gagang geser di ponsel */}
        <div className="flex shrink-0 justify-center pt-3 pb-1 sm:hidden">
          <span className="h-1.5 w-12 rounded-full bg-white/20" />
        </div>

        {/* Bilah atas filter */}
        <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-2.5">
            <SlidersHorizontal className="h-4 w-4 text-arcana" />
            <h2 className="text-base font-bold text-white">Filter & Bagian Codex</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-mist transition hover:bg-white/10 hover:text-white"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
            <button
              type="button"
              onClick={onClose}
              className="grid h-8 w-8 place-items-center rounded-full text-mist transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Isi filter yang bisa di-scroll */}
        <div className="space-y-5 overflow-y-auto p-5 text-sm">
          {/* Pilihan Bagian Utama */}
          <div>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-mist">
              Pilih Bagian (Ensiklopedia)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              {BAGIAN.map((b) => {
                const Icon = b.icon;
                const aktif = bagianAktif === b.id;
                return (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => onPilihBagian(b.id)}
                    className={cn(
                      "flex items-center justify-between rounded-xl border p-2.5 text-left transition-all active:scale-95",
                      aktif
                        ? "border-arcana bg-arcana/15 text-white shadow-sm ring-1 ring-arcana/50"
                        : "border-line bg-white/[0.02] text-mist hover:bg-white/5 hover:text-white",
                    )}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Icon className={cn("h-4 w-4 shrink-0", aktif ? "text-arcana" : "text-mist")} />
                      <span className="truncate text-xs font-semibold">{b.label}</span>
                    </div>
                    <span
                      className={cn(
                        "rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                        aktif ? "bg-arcana/30 text-white" : "bg-white/5 text-mist/80",
                      )}
                    >
                      {jumlahPerBagian[b.id]}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sub-Kategori Dinamis */}
          {bagianAktif === "archetypes" ? (
            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-mist">
                Golongan Kepribadian
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "Semua (16)" },
                  { id: "analysts", label: "🧠 Analysts" },
                  { id: "diplomats", label: "🌿 Diplomats" },
                  { id: "sentinels", label: "🛡️ Sentinels" },
                  { id: "explorers", label: "⚡ Explorers" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onPilihSubFilter(s.id)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition active:scale-95",
                      subFilter === s.id
                        ? "bg-arcana text-white shadow-sm ring-1 ring-white/20"
                        : "bg-white/5 text-mist hover:bg-white/10 hover:text-white",
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {bagianAktif === "talents" ? (
            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-mist">
                Tingkat Kelangkaan
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "Semua" },
                  { id: "common", label: "Umum" },
                  { id: "uncommon", label: "Agak Langka" },
                  { id: "rare", label: "Langka" },
                  { id: "epic", label: "Epik" },
                  { id: "legendary", label: "Legendaris" },
                  { id: "mythic", label: "Mistis" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onPilihSubFilter(s.id)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition active:scale-95",
                      subFilter === s.id
                        ? "bg-arcana text-white shadow-sm ring-1 ring-white/20"
                        : "bg-white/5 text-mist hover:bg-white/10 hover:text-white",
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {bagianAktif === "zodiacs" ? (
            <div>
              <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-mist">
                Unsur Alam
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { id: "all", label: "Semua (12)" },
                  { id: "api", label: "🔥 Api" },
                  { id: "tanah", label: "🌱 Tanah" },
                  { id: "udara", label: "💨 Udara" },
                  { id: "air", label: "🌊 Air" },
                ].map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onPilihSubFilter(s.id)}
                    className={cn(
                      "rounded-lg px-3 py-1.5 text-xs font-semibold transition active:scale-95",
                      subFilter === s.id
                        ? "bg-arcana text-white shadow-sm ring-1 ring-white/20"
                        : "bg-white/5 text-mist hover:bg-white/10 hover:text-white",
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          {/* Pengurutan */}
          <div>
            <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-mist">
              Urutkan Berdasarkan
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onPilihUrutkan("default")}
                className={cn(
                  "flex items-center justify-between rounded-xl border p-2.5 text-xs font-semibold transition",
                  urutkan === "default"
                    ? "border-arcana bg-arcana/15 text-white ring-1 ring-arcana/40"
                    : "border-line bg-white/[0.02] text-mist hover:bg-white/5",
                )}
              >
                <span>Bawaan (Nomor ID)</span>
                {urutkan === "default" ? <Check className="h-3.5 w-3.5 text-arcana" /> : null}
              </button>
              <button
                type="button"
                onClick={() => onPilihUrutkan("az")}
                className={cn(
                  "flex items-center justify-between rounded-xl border p-2.5 text-xs font-semibold transition",
                  urutkan === "az"
                    ? "border-arcana bg-arcana/15 text-white ring-1 ring-arcana/40"
                    : "border-line bg-white/[0.02] text-mist hover:bg-white/5",
                )}
              >
                <span>Alfabet (A - Z)</span>
                {urutkan === "az" ? <Check className="h-3.5 w-3.5 text-arcana" /> : null}
              </button>
            </div>
          </div>
        </div>

        {/* Tombol Terapkan */}
        <div className="shrink-0 border-t border-line bg-surface/50 p-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-xl bg-arcana py-3 text-xs font-bold text-white shadow-lg shadow-arcana/25 transition hover:bg-arcana/90 active:scale-95"
          >
            Terapkan ({totalItem} Item)
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/**
 * Kartu Item Pokédex Style (Mewah, Bersih, Seragam).
 */
function PokdexCard({
  nomor,
  judul,
  subjudul,
  ringkasan,
  tags,
  ikon,
  onClick,
}: {
  nomor?: string;
  judul: string;
  subjudul?: string;
  ringkasan?: string;
  tags?: { label: string; tone?: string }[];
  ikon?: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="panel group relative flex w-full items-center justify-between gap-3 overflow-hidden p-3.5 text-left transition-all duration-150 hover:border-arcana/50 hover:bg-white/[0.03] active:scale-[0.985]"
    >
      <div className="min-w-0 flex-1 space-y-1">
        {/* Nomor index & tipe tag */}
        <div className="flex items-center gap-2">
          {nomor ? (
            <span className="font-mono text-[10px] font-semibold tracking-wider text-mist/60">
              {nomor}
            </span>
          ) : null}
          {tags?.map((t, idx) => (
            <span
              key={idx}
              className={cn(
                "inline-flex items-center rounded-full px-2 py-0.5 text-[9.5px] font-bold tracking-wide uppercase ring-1",
                t.tone ?? "bg-white/10 text-mist ring-white/15",
              )}
            >
              {t.label}
            </span>
          ))}
        </div>

        {/* Judul & Julukan */}
        <div className="flex items-baseline gap-1.5 truncate">
          <h3 className="truncate text-sm font-bold text-white group-hover:text-arcana">
            {judul}
          </h3>
          {subjudul ? (
            <span className="truncate text-xs font-medium text-mist/80">({subjudul})</span>
          ) : null}
        </div>

        {/* Ringkasan */}
        {ringkasan ? <p className="line-clamp-1 text-xs text-mist">{ringkasan}</p> : null}
      </div>

      {/* Bagian Kanan (Emblem/Icon) */}
      <div className="flex shrink-0 items-center gap-2 pl-2">
        {ikon ? (
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/5 text-xl ring-1 ring-white/10 transition group-hover:ring-arcana/30">
            {ikon}
          </div>
        ) : null}
        <ChevronRight className="h-4 w-4 text-mist/40 transition group-hover:translate-x-0.5 group-hover:text-white" />
      </div>
    </button>
  );
}

/**
 * Modal Pop-Up Detail Item (Saat kartu disentuh).
 */
function ItemDetailSheet({
  data,
  onClose,
}: {
  data: DetailData | null;
  onClose: () => void;
}) {
  if (!data) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-void/80 backdrop-blur-sm"
      />

      <motion.div
        initial={{ y: "100%", opacity: 0.5 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: "100%", opacity: 0 }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        className="relative z-10 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-line bg-surface shadow-2xl sm:rounded-2xl"
      >
        <div className="flex shrink-0 justify-center pt-3 pb-1 sm:hidden">
          <span className="h-1.5 w-12 rounded-full bg-white/20" />
        </div>

        <div className="flex shrink-0 items-start justify-between border-b border-line px-5 py-4">
          <div className="flex items-center gap-3">
            {data.ikon ? (
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white/5 text-2xl ring-1 ring-white/10">
                {data.ikon}
              </div>
            ) : null}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {data.nomor ? (
                  <span className="font-mono text-xs font-semibold text-mist/60">{data.nomor}</span>
                ) : null}
                <h2 className="text-base font-bold text-white sm:text-lg">{data.judul}</h2>
              </div>
              {data.subjudul ? (
                <p className="text-xs font-medium text-arcana">{data.subjudul}</p>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-full text-mist transition hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto p-5 text-sm leading-relaxed text-mist">
          {data.gambar ? (
            <div className="flex justify-center py-2">
              <Image
                src={data.gambar}
                alt={data.judul}
                width={130}
                height={180}
                className="rounded-xl shadow-lg ring-1 ring-white/15"
              />
            </div>
          ) : null}

          {data.tags && data.tags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {data.tags.map((t, i) => (
                <span
                  key={i}
                  className={cn(
                    "rounded-full px-2.5 py-0.5 text-xs font-bold ring-1",
                    t.tone ?? "bg-white/10 text-mist ring-white/15",
                  )}
                >
                  {t.label}
                </span>
              ))}
            </div>
          ) : null}

          {data.deskripsi ? <p>{data.deskripsi}</p> : null}

          {data.arti ? (
            <div className="flex gap-2.5 rounded-2xl border border-arcana/30 bg-arcana/10 p-4 text-xs leading-relaxed text-white">
              <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-arcana" />
              <div>
                <span className="block font-bold text-arcana">Artinya untukmu:</span>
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
  );
}

/**
 * Pembaca `?bagian=` dari alamat halaman untuk useSyncExternalStore.
 * Alamat tidak berubah tanpa navigasi (komponen ikut remount), jadi
 * langganannya kosong; snapshot server null supaya render server dan
 * hidrasi awal sama, lalu klien menyesuaikan setelah hidrasi.
 */
function langgananKosong() {
  return () => {};
}

function bacaBagianDariUrl(): string | null {
  return new URLSearchParams(window.location.search).get("bagian");
}

function bagianDariServer(): string | null {
  return null;
}

/**
 * Tampilan Utama Codex Arutha — Pokédex Style & Terintegrasi Tutorial.
 */
export function CodexView({ initial, bagian }: { initial?: Codex | null; bagian?: string }) {
  const { data } = useCodex(initial);
  // Di Android tidak ada render server, jadi `?bagian=` dibaca dari alamat
  // halaman sebagai external store (bukan setState di dalam effect).
  const bagianUrl = useSyncExternalStore(
    langgananKosong,
    bacaBagianDariUrl,
    bagianDariServer,
  );
  const [tabDipilih, setTab] = useState<BagianId | null>(null);
  const tab: BagianId =
    tabDipilih ??
    BAGIAN.find((b) => b.id === (bagian ?? bagianUrl))?.id ??
    "archetypes";
  const [subFilter, setSubFilter] = useState<string>("all");
  const [urutkan, setUrutkan] = useState<"default" | "az">("default");
  const [cari, setCari] = useState("");
  const [filterSheetBuka, setFilterSheetBuka] = useState(false);
  const [detailItem, setDetailItem] = useState<DetailData | null>(null);

  const kunci = cari.trim().toLowerCase();
  const cocokKueri = useCallback(
    (...teks: (string | undefined)[]) =>
      kunci === "" || teks.filter(Boolean).join(" ").toLowerCase().includes(kunci),
    [kunci],
  );

  // Semua hooks di atas early return `!data` supaya selalu terpanggil
  // tanpa syarat; daftar kosong selagi data belum termuat.
  const daftarArketipe = data?.archetypes;
  const archetypes = useMemo(() => {
    let list = (daftarArketipe ?? []).filter((a) => {
      const lolosGrup = subFilter === "all" || a.group.toLowerCase() === subFilter.toLowerCase();
      return lolosGrup && cocokKueri(a.title, a.desc, a.arti, a.group);
    });
    if (urutkan === "az") {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [daftarArketipe, subFilter, cocokKueri, urutkan]);

  const daftarBakat = data?.talents;
  const talents = useMemo(() => {
    let list = (daftarBakat ?? []).filter((t) => {
      const lolosRarity = subFilter === "all" || t.rarity.toLowerCase() === subFilter.toLowerCase();
      return lolosRarity && cocokKueri(t.name, t.desc, t.rarity);
    });
    if (urutkan === "az") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [daftarBakat, subFilter, cocokKueri, urutkan]);

  const daftarZodiak = data?.zodiacs;
  const zodiacs = useMemo(() => {
    let list = (daftarZodiak ?? []).filter((z) => {
      const lolosUnsur = subFilter === "all" || z.element.toLowerCase() === subFilter.toLowerCase();
      return lolosUnsur && cocokKueri(z.name, z.description, z.arti, z.buff, z.element);
    });
    if (urutkan === "az") {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return list;
  }, [daftarZodiak, subFilter, cocokKueri, urutkan]);

  // Tab Lainnya
  const daftarTarot = data?.tarot;
  const tarot = useMemo(
    () =>
      (daftarTarot ?? [])
        .filter((k) => cocokKueri(k.name, k.meaning))
        .sort((a, b) => (urutkan === "az" ? a.name.localeCompare(b.name) : 0)),
    [daftarTarot, cocokKueri, urutkan],
  );

  const daftarDimensi = data?.dimensions;
  const dimensions = useMemo(
    () =>
      (daftarDimensi ?? []).filter((e) =>
        cocokKueri(e.name, e.title, e.desc, e.arti, e.examples),
      ),
    [daftarDimensi, cocokKueri],
  );

  const daftarGlosarium = data?.glosarium;
  const glosarium = useMemo(
    () =>
      (daftarGlosarium ?? [])
        .filter((e) => cocokKueri(e.title, e.name, e.desc))
        .sort((a, b) => (urutkan === "az" ? (a.title || "").localeCompare(b.title || "") : 0)),
    [daftarGlosarium, cocokKueri, urutkan],
  );

  const daftarAturan = data?.rules;
  const rules = useMemo(
    () => (daftarAturan ?? []).filter((e) => cocokKueri(e.title, e.desc, e.arti)),
    [daftarAturan, cocokKueri],
  );

  const daftarPencapaian = data?.achievements;
  const achievements = useMemo(
    () => (daftarPencapaian ?? []).filter((e) => cocokKueri(e.title, e.desc, e.arti)),
    [daftarPencapaian, cocokKueri],
  );

  if (!data) {
    return (
      <div className="panel p-6 text-sm text-mist">
        Codex belum bisa dimuat. Periksa koneksi lalu muat ulang halaman.
      </div>
    );
  }

  const jumlahPerBagian: Record<BagianId, number> = {
    archetypes: data.archetypes.length,
    talents: data.talents.length,
    zodiacs: data.zodiacs.length,
    tarot: data.tarot.length,
    dimensions: data.dimensions.length,
    glosarium: data.glosarium.length,
    rules: data.rules.length,
    achievements: data.achievements.length,
  };

  const aktif = BAGIAN.find((b) => b.id === tab) ?? BAGIAN[0];

  const totalItemSaatIni =
    tab === "archetypes"
      ? archetypes.length
      : tab === "talents"
        ? talents.length
        : tab === "zodiacs"
          ? zodiacs.length
          : tab === "tarot"
            ? tarot.length
            : tab === "dimensions"
              ? dimensions.length
              : tab === "glosarium"
                ? glosarium.length
                : tab === "rules"
                  ? rules.length
                  : achievements.length;

  const resetFilter = () => {
    setSubFilter("all");
    setUrutkan("default");
    setCari("");
  };

  return (
    <div className="space-y-4">
      {/* Pop-up Filter Bottom Sheet */}
      <FilterSheet
        buka={filterSheetBuka}
        onClose={() => setFilterSheetBuka(false)}
        bagianAktif={tab}
        onPilihBagian={(b) => {
          setTab(b);
          setSubFilter("all");
        }}
        subFilter={subFilter}
        onPilihSubFilter={setSubFilter}
        urutkan={urutkan}
        onPilihUrutkan={setUrutkan}
        onReset={resetFilter}
        totalItem={totalItemSaatIni}
        jumlahPerBagian={jumlahPerBagian}
      />

      {/* Pop-up Detail Kartu */}
      <ItemDetailSheet data={detailItem} onClose={() => setDetailItem(null)} />

      {/* Header Utama */}
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">Codex Arutha</h1>
        <p className="mt-1 max-w-2xl text-xs text-mist sm:text-sm">
          Ensiklopedia panduan karakter, zodiak, bakat, dan mekanik pengembangan diri.
        </p>
      </header>

      {/* BAR NAVIGASI & FILTER TUNGGAL (Clean Pokédex Navbar) */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          {/* Kotak Pencarian — target tutorial codex-cari */}
          <div className="relative min-w-0 flex-1" data-tour="codex-cari">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-mist" />
            <input
              type="search"
              value={cari}
              onChange={(e) => setCari(e.target.value)}
              placeholder={`Cari di ${aktif.label}…`}
              aria-label={`Cari di ${aktif.label}`}
              className="w-full rounded-2xl border border-line bg-void2/80 py-2.5 pr-9 pl-10 text-xs text-white placeholder:text-mist focus:border-arcana/60 focus:outline-none sm:text-sm"
            />
            {cari ? (
              <button
                type="button"
                onClick={() => setCari("")}
                aria-label="Hapus pencarian"
                className="absolute top-1/2 right-2.5 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-lg text-mist hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          {/* Tombol Filter & Bagian — target tutorial codex-bagian */}
          <button
            type="button"
            onClick={() => setFilterSheetBuka(true)}
            data-tour="codex-bagian"
            className="flex shrink-0 items-center gap-2 rounded-2xl border border-line bg-surface/90 px-3.5 py-2.5 text-xs font-semibold text-white transition hover:border-arcana/50 hover:bg-white/5 active:scale-95"
          >
            <SlidersHorizontal className="h-4 w-4 text-arcana" />
            <span className="hidden sm:inline">Kategori & Filter:</span>
            <span className="text-arcana">{aktif.label}</span>
            <span className="rounded-full bg-arcana/20 px-1.5 py-0.5 text-[10px] text-white">
              {totalItemSaatIni}
            </span>
          </button>
        </div>

        {/* Bar Informasi Status Filter yang Sedang Aktif */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-mist">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 font-medium text-white">
              <span className="h-1.5 w-1.5 rounded-full bg-arcana" />
              {aktif.label}
              {subFilter !== "all" ? (
                <span className="text-arcana">· {subFilter}</span>
              ) : null}
            </span>
            <span>({totalItemSaatIni} entri)</span>
          </div>

          {subFilter !== "all" || cari || urutkan !== "default" ? (
            <button
              type="button"
              onClick={resetFilter}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-arcana hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset filter
            </button>
          ) : (
            <span className="text-[11px] text-mist/70">Ketuk kartu untuk membaca detail</span>
          )}
        </div>
      </div>

      {/* DAFTAR KARTU POKÉDEX STYLE — target tutorial codex-daftar */}
      <div
        className="grid grid-cols-1 gap-2.5 sm:grid-cols-2"
        data-tour="codex-daftar"
      >
        {/* ARKETIPE */}
        {tab === "archetypes"
          ? archetypes.map((a, i) => {
              const match = a.title.match(/^([A-Z]{4})\s*\((.*?)\)$/);
              const kode = match ? match[1] : a.title;
              const julukan = match ? match[2] : "";
              const nomorIndex = `#${String(i + 1).padStart(2, "0")}`;

              return (
                <PokdexCard
                  key={a.id}
                  nomor={nomorIndex}
                  judul={kode}
                  subjudul={julukan ? `The ${julukan}` : undefined}
                  ringkasan={a.desc}
                  ikon={<Compass className="h-5 w-5 text-arcana" />}
                  tags={[{ label: a.group, tone: RARITY_TONE.rare }]}
                  onClick={() =>
                    setDetailItem({
                      nomor: nomorIndex,
                      judul: a.title,
                      subjudul: `Golongan ${a.group}`,
                      ikon: <Compass className="h-6 w-6 text-arcana" />,
                      tags: [{ label: a.group, tone: RARITY_TONE.rare }],
                      deskripsi: a.desc,
                      arti: a.arti,
                    })
                  }
                />
              );
            })
          : null}

        {/* BAKAT */}
        {tab === "talents"
          ? talents.map((t, i) => {
              const nomorIndex = `#${String(i + 1).padStart(2, "0")}`;
              const labelRarity = RARITY_LABEL[t.rarity.toLowerCase()] ?? t.rarity;
              return (
                <PokdexCard
                  key={t.id}
                  nomor={nomorIndex}
                  judul={t.name}
                  ringkasan={t.desc}
                  ikon={<Sparkles className="h-5 w-5 text-arcana" />}
                  tags={[
                    {
                      label: labelRarity,
                      tone: RARITY_TONE[t.rarity.toLowerCase()],
                    },
                  ]}
                  onClick={() =>
                    setDetailItem({
                      nomor: nomorIndex,
                      judul: t.name,
                      subjudul: `Tingkat ${labelRarity}`,
                      ikon: <Sparkles className="h-6 w-6 text-arcana" />,
                      tags: [
                        {
                          label: labelRarity,
                          tone: RARITY_TONE[t.rarity.toLowerCase()],
                        },
                      ],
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
              );
            })
          : null}

        {/* RASI BINTANG */}
        {tab === "zodiacs"
          ? zodiacs.map((z, i) => {
              const nomorIndex = `#${String(i + 1).padStart(2, "0")}`;
              return (
                <PokdexCard
                  key={z.id}
                  nomor={nomorIndex}
                  judul={z.name}
                  subjudul={`Unsur ${z.element}`}
                  ringkasan={z.description}
                  ikon={<span>{z.icon}</span>}
                  tags={[
                    { label: `Unsur ${z.element}`, tone: "bg-white/10 text-white" },
                    {
                      label: `+${Math.round(z.xpBoost * 100)}% ${DIMENSION_LABEL[z.dimension]}`,
                      tone: RARITY_TONE.legendary,
                    },
                  ]}
                  onClick={() =>
                    setDetailItem({
                      nomor: nomorIndex,
                      judul: z.name,
                      subjudul: `Unsur ${z.element} · Rasi Bintang`,
                      ikon: <span>{z.icon}</span>,
                      tags: [
                        { label: `Unsur ${z.element}`, tone: "bg-white/10 text-white" },
                        {
                          label: `+${Math.round(z.xpBoost * 100)}% ${DIMENSION_LABEL[z.dimension]}`,
                          tone: RARITY_TONE.legendary,
                        },
                      ],
                      deskripsi: z.description,
                      arti: z.arti,
                      ekstra: (
                        <div className="space-y-2 rounded-xl border border-line bg-void/50 p-3.5 text-xs text-mist">
                          <p>
                            <span className="font-semibold text-white">Buff Alami:</span> {z.buff}
                          </p>
                          {z.rpgEffect ? (
                            <p>
                              <span className="font-semibold text-white">Efek RPG:</span>{" "}
                              {z.rpgEffect}
                            </p>
                          ) : null}
                        </div>
                      ),
                    })
                  }
                />
              );
            })
          : null}

        {/* TAROT */}
        {tab === "tarot"
          ? tarot.map((k, i) => {
              const nomorIndex = `#${String(i + 1).padStart(2, "0")}`;
              return (
                <PokdexCard
                  key={k.id}
                  nomor={nomorIndex}
                  judul={k.name}
                  ringkasan={k.meaning}
                  ikon={<Layers className="h-5 w-5 text-arcana" />}
                  tags={[{ label: `Major Arcana #${i + 1}`, tone: RARITY_TONE.rare }]}
                  onClick={() =>
                    setDetailItem({
                      nomor: nomorIndex,
                      judul: k.name,
                      subjudul: `Kartu Major Arcana ke-${i + 1} dari 22`,
                      ikon: <Layers className="h-6 w-6 text-arcana" />,
                      deskripsi: k.meaning,
                      gambar: k.image,
                    })
                  }
                />
              );
            })
          : null}

        {/* LIMA DIMENSI */}
        {tab === "dimensions"
          ? dimensions.map((e, i) => (
              <PokdexCard
                key={`dim-${e.id ?? i}`}
                nomor={`#0${i + 1}`}
                judul={e.title ?? e.name ?? "Dimensi"}
                ringkasan={e.desc}
                ikon={<Gem className="h-5 w-5 text-arcana" />}
                onClick={() =>
                  setDetailItem({
                    nomor: `#0${i + 1}`,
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

        {/* GLOSARIUM */}
        {tab === "glosarium"
          ? glosarium.map((e, i) => (
              <PokdexCard
                key={`glo-${e.id ?? i}`}
                nomor={`#${String(i + 1).padStart(2, "0")}`}
                judul={e.title ?? e.name ?? "Istilah"}
                ringkasan={e.desc}
                ikon={<BookOpen className="h-5 w-5 text-mist" />}
                onClick={() =>
                  setDetailItem({
                    nomor: `#${String(i + 1).padStart(2, "0")}`,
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

        {/* ATURAN */}
        {tab === "rules"
          ? rules.map((e, i) => (
              <PokdexCard
                key={`rule-${e.id ?? i}`}
                nomor={`#${String(i + 1).padStart(2, "0")}`}
                judul={e.title ?? "Aturan"}
                ringkasan={e.desc}
                ikon={<ListChecks className="h-5 w-5 text-mist" />}
                onClick={() =>
                  setDetailItem({
                    nomor: `#${String(i + 1).padStart(2, "0")}`,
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

        {/* PENCAPAIAN */}
        {tab === "achievements"
          ? achievements.map((e, i) => (
              <PokdexCard
                key={`ach-${e.id ?? i}`}
                nomor={`#${String(i + 1).padStart(2, "0")}`}
                judul={e.title ?? "Pencapaian"}
                ringkasan={e.desc}
                ikon={<Trophy className="h-5 w-5 text-aurum" />}
                tags={
                  e.rarity
                    ? [
                        {
                          label: RARITY_LABEL[e.rarity.toLowerCase()] ?? e.rarity,
                          tone: RARITY_TONE[e.rarity.toLowerCase()],
                        },
                      ]
                    : undefined
                }
                onClick={() =>
                  setDetailItem({
                    nomor: `#${String(i + 1).padStart(2, "0")}`,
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

      {/* Keadaan jika pencarian atau filter kosong */}
      {totalItemSaatIni === 0 ? (
        <div className="panel px-6 py-12 text-center">
          <p className="text-sm font-semibold text-white">Tidak ada data yang cocok</p>
          <p className="mt-1 text-xs text-mist">
            Coba ganti kata kunci pencarian atau reset filter kategori.
          </p>
          <button
            type="button"
            onClick={resetFilter}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white hover:bg-white/15"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Semua Filter
          </button>
        </div>
      ) : null}
    </div>
  );
}
