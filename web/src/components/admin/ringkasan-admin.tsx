"use client";

import { useQuery } from "@tanstack/react-query";
import { Inbox } from "lucide-react";
import { api } from "@/lib/api-client";
import type { AdminDashboard, AdminPengajuan } from "@/lib/types";
import { formatNumber } from "@/lib/utils";
import { BarisPengajuan, pengajuanSaringKey } from "./antrean-pengajuan";
import { Angka, Baris, Kelompok, Kosong, Kotak } from "./bagian";

/**
 * Tab "Ringkasan": keadaan hari ini dalam sekali pandang.
 *
 * Susunannya sengaja TIDAK seragam. Metrik "Total pengguna" dibuat lebih besar
 * dari tiga lainnya supaya ada satu titik masuk, lalu kelompoknya menurun:
 * angka pokok, hal yang menunggu tindakan, keadaan misi, aktivitas lain.
 * Grid empat kartu sama besar membuat semua angka terlihat sama penting — dan
 * kalau semuanya penting, tidak ada yang penting.
 */
export function RingkasanAdmin({
  data,
  keMisi,
}: {
  data: AdminDashboard;
  keMisi: () => void;
}) {
  const r = data.ringkasan;

  // Antrean yang benar-benar menunggu keputusan admin.
  const { data: antrean } = useQuery({
    queryKey: pengajuanSaringKey("pending"),
    queryFn: () => api.adminDaftarPengajuan("pending"),
    staleTime: 30_000,
  });
  const menunggu: AdminPengajuan[] = antrean?.pengajuan ?? [];

  // Empat keadaan misi. Jumlahnya sama dengan total misi, jadi bilah bertumpuk
  // di bawahnya bisa dibaca sebagai satu kesatuan, bukan empat angka lepas.
  const segmen = [
    { label: "Berjalan", nilai: r.misi_berjalan, warna: "bg-ilmu" },
    { label: "Menunggu klaim", nilai: r.misi_selesai, warna: "bg-arcana" },
    { label: "Diklaim", nilai: r.misi_diklaim, warna: "bg-karma" },
    { label: "Terlewat", nilai: r.misi_terlewat, warna: "bg-bahaya" },
  ];
  const jumlahSegmen = segmen.reduce((n, s) => n + s.nilai, 0) || 1;

  return (
    <div className="space-y-6">
      <Kelompok judul="Peserta">
        {/* Satu permukaan, dipisah garis rambut — bukan empat kartu terpisah. */}
        <Kotak className="divide-y divide-line lg:grid lg:grid-cols-[1.7fr_1fr_1fr_1fr] lg:divide-x lg:divide-y-0">
          <Angka
            besar
            label="Total pengguna"
            nilai={formatNumber(r.total_pengguna)}
            bar={{ nilai: r.sudah_perkenalan, dari: r.total_pengguna }}
            keterangan={`${formatNumber(r.sudah_perkenalan)} sudah perkenalan`}
          />
          <Angka
            label="Aktif 7 hari"
            nilai={formatNumber(r.aktif_7_hari)}
            bar={{ nilai: r.aktif_7_hari, dari: r.total_pengguna }}
            barClass="bg-karma"
            keterangan={`dari ${formatNumber(r.total_pengguna)}`}
          />
          <Angka
            label="Daftar 7 hari"
            nilai={formatNumber(r.baru_7_hari)}
            keterangan="akun baru masuk"
          />
          <Angka
            label="Rata-rata level"
            nilai={formatNumber(r.rata_level)}
            keterangan={`${formatNumber(r.jumlah_admin)} akun admin`}
          />
        </Kotak>
      </Kelompok>

      <Kelompok
        judul="Perlu tindakan"
        keterangan="Pengajuan misi spesial hanya berubah status kalau kamu yang memutuskan — tidak ada AI yang menyetujuinya."
        aksi={
          menunggu.length > 0 ? (
            <button
              type="button"
              onClick={keMisi}
              className="font-semibold text-arcana underline-offset-4 hover:underline"
            >
              Buka antrean ({menunggu.length})
            </button>
          ) : null
        }
      >
        <Kotak className="divide-y divide-line">
          {menunggu.length === 0 ? (
            <Kosong>Tidak ada pengajuan yang menunggu. Antrean bersih.</Kosong>
          ) : (
            menunggu.slice(0, 3).map((p) => <BarisPengajuan key={p.id} p={p} />)
          )}
        </Kotak>
        {menunggu.length > 3 ? (
          <p className="mt-2 flex items-center gap-1.5 text-xs text-mist">
            <Inbox className="h-3.5 w-3.5" />
            {menunggu.length - 3} pengajuan lain menunggu di tab Misi spesial.
          </p>
        ) : null}
      </Kelompok>

      <Kelompok judul="Perjalanan misi">
        <Kotak className="p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <p className="text-xs text-mist">Seluruh misi yang pernah dibuat</p>
            <p className="text-2xl leading-none font-bold text-white tabular-nums">
              {formatNumber(r.total_misi)}
            </p>
          </div>

          <div className="mt-3 flex h-1 w-full overflow-hidden bg-void2" aria-hidden="true">
            {segmen.map((s) =>
              s.nilai > 0 ? (
                <span
                  key={s.label}
                  style={{ width: `${(s.nilai / jumlahSegmen) * 100}%` }}
                  className={s.warna}
                />
              ) : null,
            )}
          </div>

          <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">
            {segmen.map((s) => (
              <div key={s.label}>
                <dt className="flex items-center gap-1.5 text-[11px] text-mist">
                  <span className={`h-2 w-2 shrink-0 ${s.warna}`} />
                  {s.label}
                </dt>
                <dd className="mt-0.5 text-lg leading-none font-bold text-white tabular-nums">
                  {formatNumber(s.nilai)}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-4 border-t border-line pt-3 text-[11px] leading-relaxed text-mist">
            <span className="font-semibold text-white tabular-nums">
              {formatNumber(r.total_laporan)}
            </span>{" "}
            laporan harian tercatat — catatan kemajuan yang jadi syarat membuka misi mingguan dan
            bulanan.
          </p>
        </Kotak>
      </Kelompok>

      <Kelompok judul="Aktivitas lain">
        <Kotak className="divide-y divide-line">
          <Baris className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="text-sm text-mist">Kartu tarot dibuka</span>
            <span className="text-base font-bold text-white tabular-nums">
              {formatNumber(r.tarot_dibuka)}
            </span>
          </Baris>
          <Baris className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="text-sm text-mist">
              Ganti nama <span className="text-[11px]">(jatah 3× per 7 hari)</span>
            </span>
            <span className="text-base font-bold text-white tabular-nums">
              {formatNumber(r.ganti_nama)}
            </span>
          </Baris>
          <Baris className="flex flex-wrap items-baseline justify-between gap-x-4">
            <span className="text-sm text-mist">Surat belum dibaca</span>
            <span className="text-base font-bold text-white tabular-nums">
              {formatNumber(r.surat_belum_dibaca)}
            </span>
          </Baris>
        </Kotak>
      </Kelompok>
    </div>
  );
}
