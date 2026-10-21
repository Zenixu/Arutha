"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Dices, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";

import { api } from "@/lib/api-client";
import type { TalentCard, TalentState } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "../ui/button";
import { Memuat } from "../ui/memuat";

/** Nama tingkat kelangkaan dalam bahasa Indonesia. */
export const NAMA_LANGKA: Record<string, string> = {
  common: "Umum",
  uncommon: "Agak langka",
  rare: "Langka",
  epic: "Epik",
  legendary: "Legendaris",
};

/**
 * Warna tiap tingkat kelangkaan.
 *
 * Semuanya tetap di dalam palet: yang membedakan hanyalah kepekatan violet dan
 * terangnya putih. Emas sengaja tidak dipakai — di aplikasi ini emas hanya
 * untuk lambang merek dan medali peringkat 1, dan bakat legendaris tidak boleh
 * mengaburkan arti itu.
 */
const NADA_LANGKA: Record<string, { lencana: string; garis: string; nama: string }> = {
  common: {
    lencana: "bg-white/5 text-mist ring-white/10",
    garis: "bg-white/25",
    nama: "text-white",
  },
  uncommon: {
    lencana: "bg-ilmu/10 text-ilmu ring-ilmu/25",
    garis: "bg-ilmu/60",
    nama: "text-white",
  },
  rare: {
    lencana: "bg-arcana/10 text-arcana ring-arcana/25",
    garis: "bg-arcana/60",
    nama: "text-white",
  },
  epic: {
    lencana: "bg-arcana/20 text-arcana ring-arcana/45",
    garis: "bg-arcana",
    nama: "text-white",
  },
  legendary: {
    lencana: "bg-white/10 text-white ring-white/35",
    garis: "bg-white",
    nama: "text-white",
  },
};

function nada(rarity: string) {
  return NADA_LANGKA[(rarity ?? "").toLowerCase()] ?? NADA_LANGKA.common;
}

function LencanaLangka({ rarity }: { rarity: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase ring-1",
        nada(rarity).lencana,
      )}
    >
      {NAMA_LANGKA[(rarity ?? "").toLowerCase()] ?? rarity}
    </span>
  );
}

/** Label kecil huruf kapital berspasi — sama dengan panel lain di aplikasi. */
function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-[11px] font-semibold tracking-wide text-mist uppercase">{children}</span>
  );
}

/** Semua tindakan yang bisa dikirim ke server dari halaman ini. */
type Aksi =
  | { jenis: "roll" }
  | { jenis: "tukar"; slot: number }
  | { jenis: "reroll" }
  | { jenis: "pilih"; slot: number; lepas: string[] }
  | { jenis: "lewati" }
  | { jenis: "lepas"; talentId: string };

/**
 * Satu kartu undian.
 *
 * Sengaja BUKAN kotak di dalam kotak: penandanya hanya garis warna tingkat di
 * atas nama, dan batas antarkartu dibuat oleh garis rambut grid-nya. Halaman
 * ini sudah punya satu lapisan permukaan (panel), dan menambah lapisan kedua
 * membuat tiga kartu berdampingan terasa sesak.
 */
function Kartu({
  kartu,
  sibuk,
  disorotTutorial,
  menungguDiganti,
  onAmbil,
  onTukar,
}: {
  kartu: TalentCard;
  sibuk: boolean;
  /** Kartu pertama memasang jangkar tutorial untuk tombolnya. */
  disorotTutorial: boolean;
  menungguDiganti: boolean;
  onAmbil: () => void;
  onTukar: () => void;
}) {
  const n = nada(kartu.bakat.rarity);

  return (
    // Kartu tidak dianimasikan masuk: isinya harus langsung terlihat, bukan
    // menunggu requestAnimationFrame yang berhenti saat tabnya tidak aktif.
    <div aria-live="polite" className="flex flex-col px-5 py-5 lg:px-6">
      <span className={cn("block h-0.5 w-10 rounded-full", n.garis)} aria-hidden />

      <div className="mt-3.5 flex flex-wrap items-center gap-2">
        <LencanaLangka rarity={kartu.bakat.rarity} />
        <span className="text-[11px] font-medium tracking-wide text-mist uppercase">
          Kartu {kartu.slot}
        </span>
      </div>

      <h3 className={cn("mt-3 text-lg font-bold tracking-tight", n.nama)}>{kartu.bakat.name}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-mist">{kartu.bakat.desc}</p>

      {menungguDiganti ? (
        <p className="mt-3 text-[11px] font-medium tracking-wide text-arcana uppercase">
          Kartu ini yang akan diambil
        </p>
      ) : null}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <Button onClick={onAmbil} disabled={sibuk} data-tour={disorotTutorial ? "bakat-pilih" : undefined}>
          <Check className="h-4 w-4" />
          Ambil
        </Button>
        {kartu.boleh_tukar ? (
          <Button
            variant="outline"
            onClick={onTukar}
            disabled={sibuk}
            data-tour={disorotTutorial ? "bakat-tukar" : undefined}
          >
            <RefreshCw className="h-4 w-4" />
            Tukar
          </Button>
        ) : (
          // Tingginya disamakan dengan tombol (h-11) supaya keterangan ini
          // tetap sebaris dengan tombol "Ambil" di kartu sebelahnya.
          <span className="inline-flex h-11 items-center text-xs text-mist">Sudah ditukar</span>
        )}
      </div>
    </div>
  );
}

/**
 * Halaman Bakat: undian (gacha) dan daftar bakat yang sudah dimiliki.
 *
 * Aturan mainnya ada di server (handlers/bakat.go) — halaman ini hanya
 * menampilkan keadaannya. Satu undian menampilkan TIGA kartu sekaligus supaya
 * ada pembanding, tiap kartu boleh ditukar sekali, dan pilihan yang diambil
 * hanya satu. Hasil undiannya disimpan server, jadi menutup lalu membuka
 * kembali halaman tidak menghasilkan kartu baru.
 */
export function TalentView({ initial }: { initial?: TalentState | null }) {
  const qc = useQueryClient();
  const [galat, setGalat] = useState<string | null>(null);
  // Terisi hanya saat bakat sudah penuh dan pengguna harus menunjuk sendiri
  // bakat mana yang dilepas untuk memberi tempat bagi kartu yang diambil.
  const [ganti, setGanti] = useState<{ slot: number; wajib: number } | null>(null);
  const [lepas, setLepas] = useState<string[]>([]);

  const { data, isLoading } = useQuery({
    queryKey: ["talents"],
    queryFn: () => api.talents(),
    initialData: initial ?? undefined,
  });

  const aksi = useMutation({
    mutationFn: (m: Aksi) => {
      switch (m.jenis) {
        case "roll":
          return api.rollTalent();
        case "tukar":
          return api.swapTalent(m.slot);
        case "reroll":
          return api.rerollTalents();
        case "pilih":
          return api.selectTalent(m.slot, m.lepas);
        case "lewati":
          return api.skipTalent();
        case "lepas":
          return api.releaseTalent(m.talentId);
      }
    },
    onSuccess: (hasil) => {
      setGalat(null);
      setGanti(null);
      setLepas([]);
      qc.setQueryData(["talents"], hasil);
    },
    onError: (e) => {
      setGalat(e instanceof Error ? e.message : "Gagal menghubungi server.");
    },
  });

  if (isLoading || !data) return <Memuat label="Menyiapkan bakat…" />;

  const { batas, jatah, sesi, kartu, dimiliki, bobot, reroll } = data;
  const sibuk = aksi.isPending;
  const kartuTerbuka = kartu ?? [];
  const adaKartu = kartuTerbuka.length > 0;
  const kelebihan = Math.max(0, dimiliki.length - batas);

  /**
   * Mengambil satu kartu. Kalau bakatnya sudah penuh, jangan langsung kirim:
   * pengguna harus menunjuk sendiri bakat mana yang dilepas, jadi tampilkan
   * dulu daftar pilihannya.
   */
  function mulaiAmbil(slot: number) {
    const wajib = Math.max(0, dimiliki.length + 1 - batas);
    if (wajib === 0) {
      aksi.mutate({ jenis: "pilih", slot, lepas: [] });
      return;
    }
    setLepas([]);
    setGanti({ slot, wajib });
  }

  function putarPilih(id: string) {
    if (!ganti) return;
    setLepas((lama) =>
      lama.includes(id)
        ? lama.filter((x) => x !== id)
        : lama.length >= ganti.wajib
          ? lama
          : [...lama, id],
    );
  }

  const kartuDiganti = ganti ? kartuTerbuka.find((k) => k.slot === ganti.slot) : undefined;

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">Bakat</h1>
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-mist">
          Setiap naik level kamu mendapat {jatah.per_level} undian. Satu undian menampilkan tiga
          kartu sekaligus — ambil satu, dan tiap kartu boleh ditukar sekali sebelum kamu memutuskan.
          Bakat yang kamu miliki paling banyak {batas}.
        </p>
      </header>

      {/* ── Undian ─────────────────────────────────────────────── */}
      <section className="panel overflow-hidden" data-tour="bakat-undian">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5 lg:px-6">
          <Label>Undian bakat</Label>
          <span className="text-xs text-mist">
            {jatah.sisa > 0 ? (
              <>
                <span className="font-semibold text-white">{jatah.sisa} undian</span> tersisa
                {sesi ? ` · level ${sesi.level}` : ""}
              </>
            ) : jatah.total > 0 ? (
              <>{jatah.total} undian terpakai</>
            ) : (
              <>belum ada jatah</>
            )}
          </span>
        </div>

        {/*
          Cabang undian sengaja dirender langsung, tanpa AnimatePresence.
          Versi sebelumnya memakai `AnimatePresence mode="wait"`: cabang baru
          baru dipasang setelah animasi keluar cabang lama selesai. Animasi itu
          berjalan di atas requestAnimationFrame, dan peramban menghentikan
          requestAnimationFrame selama tabnya tidak aktif — jadi pengguna yang
          menekan "Buka undian" lalu berpindah tab melihat panel yang macet
          menampilkan keadaan lama. Menggantungnya pada animasi berarti keadaan
          di layar bisa tidak sesuai dengan keadaan di server.
        */}
        {adaKartu ? (
            <div key={`kartu-${sesi?.level ?? 0}`}>
              {/* Satu lapisan permukaan: batas antarkartu dibuat garis rambut
                  grid, bukan kotak tersendiri untuk tiap kartu. */}
              <div className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                {kartuTerbuka.map((k, i) => (
                  <Kartu
                    key={k.slot}
                    kartu={k}
                    sibuk={sibuk}
                    disorotTutorial={i === 0}
                    menungguDiganti={ganti?.slot === k.slot}
                    onAmbil={() => mulaiAmbil(k.slot)}
                    onTukar={() => aksi.mutate({ jenis: "tukar", slot: k.slot })}
                  />
                ))}
              </div>

              {ganti ? (
                <div className="border-t border-line px-5 py-5 lg:px-6">
                  <Label>Ganti bakat</Label>
                  <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist">
                    Bakatmu sudah {dimiliki.length} dari {batas}. Pilih {ganti.wajib} bakat yang
                    kamu lepas untuk memberi tempat bagi{" "}
                    <span className="font-semibold text-white">{kartuDiganti?.bakat.name}</span> —
                    yang kamu lepas hilang dari daftarmu.
                  </p>

                  <ul className="mt-4 divide-y divide-line">
                    {dimiliki.map((t) => (
                      <li key={t.id}>
                        <label className="flex cursor-pointer items-start gap-3 py-3">
                          <input
                            type="checkbox"
                            className="mt-0.5 h-4 w-4 shrink-0 accent-arcana"
                            checked={lepas.includes(t.id)}
                            onChange={() => putarPilih(t.id)}
                            disabled={sibuk}
                          />
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-white">{t.name}</span>
                              <LencanaLangka rarity={t.rarity} />
                            </span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-mist">
                              {t.desc}
                            </span>
                          </span>
                        </label>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <Button
                      onClick={() =>
                        ganti && aksi.mutate({ jenis: "pilih", slot: ganti.slot, lepas })
                      }
                      disabled={sibuk || lepas.length !== ganti.wajib}
                      loading={sibuk}
                    >
                      <Check className="h-4 w-4" />
                      Lepas dan ambil
                    </Button>
                    <Button variant="ghost" onClick={() => setGanti(null)} disabled={sibuk}>
                      Batal
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : jatah.sisa > 0 ? (
            <div key="siap" className="px-5 py-6 lg:px-6">
              <span className="block h-0.5 w-16 rounded-full bg-arcana/60" aria-hidden />
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-mist">
                Kamu punya <span className="font-semibold text-white">{jatah.sisa} undian</span>
                {sesi ? ` dari level ${sesi.level}` : ""}. Sekali membuka, tiga kartu muncul
                sekaligus dan kamu memilih satu.
              </p>
              <Button
                className="mt-5"
                onClick={() => aksi.mutate({ jenis: "roll" })}
                disabled={sibuk}
                data-tour="bakat-undi"
              >
                <Dices className="h-4 w-4" />
                Buka undian
              </Button>
            </div>
          ) : (
            <div key="habis" className="px-5 py-6 lg:px-6">
              <span className="block h-0.5 w-16 rounded-full bg-white/20" aria-hidden />
              <p className="mt-4 flex items-start gap-2.5 text-sm leading-relaxed text-mist">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-arcana" />
                <span>
                  {jatah.total === 0
                    ? `Bakat pertama terbuka saat kamu naik ke level 2.${
                        reroll > 0
                          ? " Reroll gratis dari pendaftaranmu tersimpan sampai undian itu terbuka."
                          : ""
                      }`
                    : `Jatah undianmu sudah habis. Naik satu level lagi untuk membuka ${jatah.per_level} undian baru.`}
                </span>
              </p>
            </div>
          )}

        {galat ? (
          <p
            role="alert"
            className="mx-5 mt-4 rounded-xl border border-bahaya/40 bg-bahaya/10 px-3.5 py-2.5 text-xs text-bahaya lg:mx-6"
          >
            {galat}
          </p>
        ) : null}

        {adaKartu ? (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-line px-5 py-3.5 lg:px-6">
            <p className="max-w-xl text-xs leading-relaxed text-mist">
              {sesi && sesi.sisa_tukar > 0
                ? `${sesi.sisa_tukar} kartu masih boleh ditukar. Kartu yang ditukar keluar tidak muncul lagi di undian ini.`
                : "Semua kartu sudah pernah ditukar. Ambil salah satu, atau lewati undian ini."}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {reroll > 0 ? (
                <Button
                  variant="outline"
                  onClick={() => aksi.mutate({ jenis: "reroll" })}
                  disabled={sibuk}
                  title="Ganti ketiga kartu sekaligus — hadiah setelah mendaftar, sekali seumur akun"
                >
                  <RefreshCw className="h-4 w-4" />
                  Reroll gratis
                </Button>
              ) : null}
              <Button
                variant="outline"
                onClick={() => aksi.mutate({ jenis: "lewati" })}
                disabled={sibuk}
              >
                Lewati undian ini
              </Button>
            </div>
          </div>
        ) : null}
      </section>

      {/* ── Bakat yang dimiliki ────────────────────────────────── */}
      <section className="panel overflow-hidden" data-tour="bakat-dimiliki">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5 lg:px-6">
          <Label>Bakatmu</Label>
          <span className="text-xs text-mist">
            {dimiliki.length > 0 ? (
              <>
                <span className="font-semibold text-white">{dimiliki.length}</span> dari {batas}{" "}
                bakat
              </>
            ) : (
              "belum ada"
            )}
          </span>
        </div>

        {kelebihan > 0 ? (
          <p className="border-b border-line px-5 py-3 text-xs leading-relaxed text-mist lg:px-6">
            Bakatmu {kelebihan} lebih banyak dari batas — sisa aturan lama. Lepas {kelebihan} bakat
            di bawah supaya jumlahmu kembali {batas}; kalau tidak, undian berikutnya akan meminta
            kamu memilih yang dilepas.
          </p>
        ) : null}

        {dimiliki.length === 0 ? (
          <p className="px-5 py-6 text-sm leading-relaxed text-mist lg:px-6">
            Belum ada bakat yang kamu miliki. Bakat memberi bonus tetap — bonus XP, atau laju
            kenaikan satu dimensi.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {dimiliki.map((t) => (
              <li
                key={t.id}
                className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2 px-5 py-3.5 lg:px-6"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">{t.name}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-mist">{t.desc}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <LencanaLangka rarity={t.rarity} />
                  {kelebihan > 0 ? (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => aksi.mutate({ jenis: "lepas", talentId: t.id })}
                      disabled={sibuk}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Lepas
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* ── Peluang ────────────────────────────────────────────── */}
      <section className="panel overflow-hidden">
        <div className="border-b border-line px-5 py-3.5 lg:px-6">
          <Label>Peluang undian</Label>
        </div>
        <ul className="divide-y divide-line">
          {[...bobot].reverse().map((b) => (
            <li key={b.rarity} className="flex items-center gap-4 px-5 py-3.5 lg:px-6">
              <span className={cn("h-1.5 w-1.5 shrink-0 rounded-full", nada(b.rarity).garis)} />
              <span className="flex-1 text-sm text-white">
                {NAMA_LANGKA[b.rarity.toLowerCase()] ?? b.rarity}
              </span>
              <span className="w-12 text-right text-sm font-semibold text-white tabular-nums">
                {b.persen}%
              </span>
              <span className="w-20 text-right text-xs text-mist tabular-nums">
                {b.jumlah} bakat
              </span>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-5 py-3 text-xs leading-relaxed text-mist lg:px-6">
          Peluang dihitung per tingkat: tingkat yang bakatnya sudah kamu miliki semua otomatis
          dilewati, dan peluangnya dibagi ke tingkat yang tersisa. Tiap kartu diundi sendiri-sendiri,
          jadi tiga kartu dalam satu undian bisa berbeda tingkatnya.
        </p>
      </section>
    </div>
  );
}
