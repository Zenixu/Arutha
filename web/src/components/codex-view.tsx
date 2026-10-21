"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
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
 * Tab Codex — satu tab untuk satu bagian ensiklopedia.
 * `hint` menjelaskan isi tab dengan satu kalimat sederhana, supaya pengguna
 * baru langsung tahu bagian ini berisi apa.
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
    hint: "22 kartu renungan. Satu kartu bisa kamu buka setiap hari, dan hasilnya berbeda untuk tiap orang.",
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
    hint: "Cara kerja Arutha ditulis apa adanya — apa yang menambah nilai dan apa yang menguranginya.",
  },
  {
    id: "achievements",
    label: "Pencapaian",
    icon: Trophy,
    hint: "Tanda yang kamu dapat setelah mencapai sesuatu.",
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

/** Warna label tingkat kelangkaan (bawaan: kelabu). */
const RARITY_TONE: Record<string, string> = {
  common: "bg-white/5 text-mist ring-white/10",
  uncommon: "bg-ilmu/10 text-ilmu ring-ilmu/20",
  rare: "bg-arcana/10 text-arcana ring-arcana/20",
  epic: "bg-arcana/20 text-arcana ring-arcana/30",
  legendary: "bg-arcana/10 text-arcana ring-arcana/20",
  mythic: "bg-karma/10 text-karma ring-karma/20",
};

/** Arti kode syarat bonus bakat, supaya tidak perlu memahami istilah teknis. */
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
      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ${
        tone ?? "bg-white/5 text-mist ring-white/10"
      }`}
    >
      {teks}
    </span>
  );
}

/** Baris "Artinya untukmu" — penjelasan sehari-hari di dalam sebuah kartu. */
function Arti({ teks }: { teks?: string }) {
  if (!teks) return null;
  return (
    <p className="mt-3 flex gap-2 rounded-xl border border-arcana/20 bg-arcana/5 p-3 text-xs leading-relaxed text-mist">
      <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-arcana" />
      <span>{teks}</span>
    </p>
  );
}

/**
 * Kartu Codex yang menampilkan ringkasan dulu, detailnya dibuka oleh pembaca.
 *
 * Sebelumnya setiap kartu langsung memuat seluruh isinya — judul, deskripsi,
 * kotak "artinya untukmu", contoh, dan efek. Dengan 43 bakat dan 18 istilah,
 * halaman ini jadi dinding teks: tidak ada yang bisa dipindai, dan yang dicari
 * justru tenggelam. Sekarang yang tampil hanya judul + dua baris ringkasan;
 * sisanya muncul setelah kartunya diketuk.
 *
 * `paksaBuka` dipakai saat kotak pencarian berisi sesuatu: kalau pembaca sedang
 * mencari kata tertentu, menyembunyikan bagian yang cocok justru menyesatkan.
 */
function Kartu({
  judul,
  lencana,
  ikon,
  ringkas,
  paksaBuka = false,
  bisaBuka = true,
  children,
}: {
  judul: string;
  lencana?: React.ReactNode;
  ikon?: React.ReactNode;
  ringkas?: string;
  paksaBuka?: boolean;
  bisaBuka?: boolean;
  children?: React.ReactNode;
}) {
  const [buka, setBuka] = useState(false);

  // Tanpa isi tambahan, kartu tidak perlu bisa dibuka — tombol yang tidak
  // memunculkan apa pun hanya membingungkan.
  if (!bisaBuka) {
    return (
      <article className="panel anim-rise flex flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-sm font-semibold text-white">{judul}</h3>
          {lencana}
        </div>
        {ringkas ? <p className="mt-1.5 text-sm leading-relaxed text-mist">{ringkas}</p> : null}
      </article>
    );
  }

  const tampil = buka || paksaBuka;

  return (
    <article className="panel anim-rise flex flex-col overflow-hidden">
      <button
        type="button"
        onClick={() => setBuka((v) => !v)}
        aria-expanded={tampil}
        className="flex w-full items-start gap-3 p-4 text-left transition hover:bg-white/5"
      >
        {ikon}
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-3">
            <span className="text-sm font-semibold text-white">{judul}</span>
            {lencana}
          </span>
          {ringkas ? (
            <span
              className={`mt-1 block text-xs leading-relaxed text-mist ${tampil ? "" : "line-clamp-2"}`}
            >
              {ringkas}
            </span>
          ) : null}
        </span>
        <ChevronDown
          aria-hidden
          className={`mt-0.5 h-4 w-4 shrink-0 text-mist transition ${tampil ? "rotate-180" : ""}`}
        />
      </button>

      {tampil ? <div className="border-t border-line px-4 pt-3 pb-4">{children}</div> : null}
    </article>
  );
}

/** Satu kartu penjelasan (dipakai untuk dimensi, aturan, istilah, benda, pencapaian). */
function KartuEntri({ entri, paksaBuka }: { entri: CodexEntry; paksaBuka?: boolean }) {
  const judul = entri.title ?? entri.name ?? "Tanpa judul";
  return (
    <Kartu
      judul={judul}
      paksaBuka={paksaBuka}
      ringkas={entri.desc}
      // Entri tanpa arti dan tanpa contoh (mis. istilah) tidak punya isi
      // tambahan apa pun — kartunya dibiarkan terbuka sejak awal.
      bisaBuka={Boolean(entri.arti || entri.examples)}
      lencana={
        entri.rarity ? (
          <Lencana
            teks={RARITY_LABEL[entri.rarity.toLowerCase()] ?? entri.rarity}
            tone={RARITY_TONE[entri.rarity.toLowerCase()]}
          />
        ) : null
      }
    >
      <Arti teks={entri.arti} />
      {entri.examples ? (
        <p className="mt-2 text-xs leading-relaxed text-mist">Contoh: {entri.examples}</p>
      ) : null}
    </Kartu>
  );
}

/** Kisi kartu dengan pesan kosong bila hasil pencarian tidak menemukan apa pun. */
function Kisi({ children, kosong }: { children: React.ReactNode; kosong: boolean }) {
  if (kosong) {
    return (
      <div className="panel px-6 py-10 text-center">
        <p className="text-sm font-semibold text-white">Tidak ada yang cocok</p>
        <p className="mt-1 text-sm text-mist">
          Coba kata lain, atau hapus dulu isi kotak pencariannya.
        </p>
      </div>
    );
  }
  return (
    <div className="grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-3" data-tour="codex-daftar">
      {children}
    </div>
  );
}

/** Isi Codex — ensiklopedia Arutha. Datanya datang dari satu endpoint. */
export function CodexView({ initial, bagian }: { initial?: Codex | null; bagian?: string }) {
  const { data } = useCodex(initial);
  // `?bagian=` dipakai tautan dari halaman lain supaya pembaca langsung
  // mendarat di bagian yang dimaksud (mis. Kamus Istilah dari Pengaturan).
  // Nama bagian yang tidak dikenal diabaikan, jadi tautan lama tetap aman.
  const [tab, setTab] = useState<TabId>(() =>
    TAB.some((t) => t.id === bagian) ? (bagian as TabId) : "zodiacs",
  );
  const [cari, setCari] = useState("");
  const [panduan, setPanduan] = useState(false);

  // Di Android tidak ada render server, jadi `?bagian=` belum terbaca saat
  // halaman dicetak — dibaca dari alamat halaman begitu komponen hidup.
  useEffect(() => {
    if (bagian) return;
    const q = new URLSearchParams(window.location.search).get("bagian");
    // Membaca alamat halaman memang harus sesudah komponen hidup: saat halaman
    // dicetak (di server maupun saat ekspor statis) alamatnya belum ada.
    // eslint-disable-next-line react-hooks/set-state-in-effect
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

  // Pencarian bekerja pada bagian yang sedang dibuka saja, supaya hasilnya
  // tetap mudah dibaca dan tidak mencampur delapan daftar sekaligus.
  const kunci = cari.trim().toLowerCase();
  // Saat mencari, semua kartu dibuka: menyembunyikan bagian yang cocok
  // membuat hasil pencarian terlihat seperti tidak ketemu.
  const cariAktif = kunci !== "";
  const cocok = (...teks: (string | undefined)[]) =>
    kunci === "" || teks.filter(Boolean).join(" ").toLowerCase().includes(kunci);

  const zodiacs = data.zodiacs.filter((z) =>
    cocok(z.name, z.description, z.arti, z.buff, z.element),
  );
  const archetypes = data.archetypes.filter((a) => cocok(a.title, a.desc, a.arti, a.group));
  const talents = data.talents.filter((t) => cocok(t.name, t.desc, t.rarity));
  const tarot = data.tarot.filter((k) => cocok(k.name, k.meaning));
  const dimensions = data.dimensions.filter((e) => cocok(e.name, e.title, e.desc, e.arti, e.examples));
  const glosarium = data.glosarium.filter((e) => cocok(e.title, e.name, e.desc));
  const rules = data.rules.filter((e) => cocok(e.title, e.desc, e.arti));
  const achievements = data.achievements.filter((e) => cocok(e.title, e.desc, e.arti));
  const benda = data.mystic_items.filter((e) => cocok(e.title, e.desc, e.arti));

  const aktif = TAB.find((t) => t.id === tab) ?? TAB[0];

  return (
    <div className="space-y-5">
      <header className="anim-rise">
        <h1 className="text-2xl font-bold text-white sm:text-3xl">
          Codex Arutha
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-mist">
          Buku penjelasan Arutha. Semua istilah dijelaskan dengan bahasa sehari-hari, jadi kamu bisa
          membacanya tanpa harus paham istilah permainan lebih dulu.
        </p>
      </header>

      {/* Cara pakai: dilipat secara bawaan, tapi bisa dibuka kapan saja. */}
      <section className="panel anim-rise overflow-hidden">
        <button
          type="button"
          onClick={() => setPanduan((v) => !v)}
          aria-expanded={panduan}
          className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition hover:bg-white/5 sm:px-5"
        >
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-arcana/10 text-arcana">
            <Lightbulb className="h-4 w-4" />
          </span>
          <span className="mr-auto min-w-0">
            <span className="block text-sm font-semibold text-white">Cara pakai halaman ini</span>
            <span className="block text-xs text-mist">
              Lima langkah singkat, cukup sekali baca.
            </span>
          </span>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-mist transition ${panduan ? "rotate-180" : ""}`}
          />
        </button>
        {panduan ? (
          <ol className="space-y-2 border-t border-line px-4 py-4 sm:px-5">
            {data.cara_pakai.map((langkah, i) => (
              <li key={i} className="flex gap-3 text-sm leading-relaxed text-mist">
                <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-arcana/20 text-[11px] font-bold text-white">
                  {i + 1}
                </span>
                {langkah}
              </li>
            ))}
          </ol>
        ) : null}
      </section>

      {/* Pencarian — bekerja pada bagian yang sedang dibuka. */}
      <div className="relative" data-tour="codex-cari">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-mist" />
        <input
          type="search"
          value={cari}
          onChange={(e) => setCari(e.target.value)}
          placeholder={`Cari di bagian “${aktif.label}”…`}
          aria-label={`Cari di bagian ${aktif.label}`}
          className="w-full rounded-xl border border-line bg-void2/60 py-2.5 pr-10 pl-10 text-sm text-white placeholder:text-mist focus:border-arcana/60 focus:outline-none"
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

      <div
        className="flex flex-wrap gap-2"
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
              className={`inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                aktifTab
                  ? "bg-arcana text-white shadow-[0_0_0_1px_rgba(255,255,255,0.06)]"
                  : "bg-white/5 text-mist hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {item.label}
              <span className={aktifTab ? "text-white/60" : "text-mist"}>{jumlah[item.id]}</span>
            </button>
          );
        })}
      </div>

      {/* Penjelasan singkat isi bagian yang sedang dibuka. */}
      <div className="anim-rise -mt-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-xs leading-relaxed text-mist">{aktif.hint}</p>
        {tab === "talents" ? (
          // Codex memuat SELURUH katalog bakat sebagai bacaan; yang bisa
          // diundi dan yang sudah dimiliki ada di halamannya sendiri.
          <Link
            href="/bakat"
            className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-arcana transition-all hover:gap-2.5"
          >
            Bakatmu & undiannya <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <p className="text-[11px] text-mist">Ketuk kartu untuk membaca selengkapnya.</p>
        )}
      </div>

      {tab === "zodiacs" ? (
        <Kisi kosong={zodiacs.length === 0}>
          {zodiacs.map((z) => (
            <Kartu
              key={z.id}
              judul={z.name}
              paksaBuka={cariAktif}
              ikon={
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white/5 text-2xl">
                  {z.icon}
                </span>
              }
              ringkas={z.description}
              lencana={
                <Lencana
                  teks={`+${Math.round(z.xpBoost * 100)}% XP ${DIMENSION_LABEL[z.dimension]}`}
                  tone={RARITY_TONE.legendary}
                />
              }
            >
              <div className="flex flex-wrap gap-1.5">
                <Lencana teks={`Unsur ${z.element}`} />
                <Lencana teks={`Buff: ${z.buff}`} />
              </div>
              <Arti teks={z.arti} />
              {z.rpgEffect ? (
                <p className="mt-2 text-xs leading-relaxed text-mist">{z.rpgEffect}</p>
              ) : null}
            </Kartu>
          ))}
        </Kisi>
      ) : null}

      {tab === "archetypes" ? (
        <Kisi kosong={archetypes.length === 0}>
          {archetypes.map((a) => (
            <Kartu
              key={a.id}
              judul={a.title}
              paksaBuka={cariAktif}
              ringkas={a.desc}
              lencana={<Lencana teks={`Golongan ${a.group}`} />}
            >
              <Arti teks={a.arti} />
            </Kartu>
          ))}
        </Kisi>
      ) : null}

      {tab === "talents" ? (
        <Kisi kosong={talents.length === 0}>
          {talents.map((t) => (
            <Kartu
              key={t.id}
              judul={t.name}
              paksaBuka={cariAktif}
              ringkas={t.desc}
              lencana={
                <Lencana
                  teks={RARITY_LABEL[t.rarity.toLowerCase()] ?? t.rarity}
                  tone={RARITY_TONE[t.rarity.toLowerCase()]}
                />
              }
            >
              <p className="text-xs leading-relaxed text-mist">
                {t.xpBoost
                  ? `Bonus +${Math.round(t.xpBoost.value * 100)}% XP ${
                      SYARAT[t.xpBoost.condition] ?? "saat kondisi tertentu terpenuhi"
                    }.`
                  : "Bonus mempercepat kenaikan dimensi terkait."}
              </p>
            </Kartu>
          ))}
        </Kisi>
      ) : null}

      {tab === "tarot" ? (
        <Kisi kosong={tarot.length === 0}>
          {tarot.map((k) => (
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
                <p className="mt-2 text-[11px] text-mist">
                  Kartu ke-{data.tarot.indexOf(k) + 1} dari 22
                </p>
              </div>
            </article>
          ))}
        </Kisi>
      ) : null}

      {tab === "dimensions" ? (
        <Kisi kosong={dimensions.length === 0}>
          {dimensions.map((e, i) => (
            <KartuEntri key={`${tab}-${e.id ?? i}`} entri={e} paksaBuka={cariAktif} />
          ))}
        </Kisi>
      ) : null}

      {tab === "glosarium" ? (
        <Kisi kosong={glosarium.length === 0}>
          {glosarium.map((e, i) => (
            <KartuEntri key={`${tab}-${e.id ?? i}`} entri={e} paksaBuka={cariAktif} />
          ))}
        </Kisi>
      ) : null}

      {tab === "rules" ? (
        <Kisi kosong={rules.length === 0}>
          {rules.map((e, i) => (
            <KartuEntri key={`${tab}-${e.id ?? i}`} entri={e} paksaBuka={cariAktif} />
          ))}
        </Kisi>
      ) : null}

      {tab === "achievements" ? (
        <Kisi kosong={achievements.length === 0}>
          {achievements.map((e, i) => (
            <KartuEntri key={`${tab}-${e.id ?? i}`} entri={e} paksaBuka={cariAktif} />
          ))}
        </Kisi>
      ) : null}

      {/* Benda mistis tetap ada di halaman, ditampilkan di bawah tab Aturan
          supaya informasinya tidak hilang saat tab baru ditambahkan. */}
      {tab === "rules" && benda.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-sm font-semibold text-white">Fitur pendukung</h2>
          <Kisi kosong={false}>
            {benda.map((e, i) => (
              <KartuEntri key={`${tab}-${e.id ?? i}`} entri={e} paksaBuka={cariAktif} />
            ))}
          </Kisi>
        </section>
      ) : null}
    </div>
  );
}
