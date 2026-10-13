"use client";

import { Activity, Cpu, Gauge, ShieldCheck, Zap } from "lucide-react";
import { useAiStatus } from "@/hooks/use-ai";
import type { AiStatus } from "@/lib/types";

const WARNA: Record<string, string> = {
  gemini: "text-ilmu",
  openrouter: "text-karma",
  grok: "text-aurum",
};

/** Ringkasan mesin AI: penyedia yang siap, jumlah kunci, dan keadaan cache.
 *  Ditampilkan apa adanya agar kinerja multi-penyedia bisa diperiksa langsung. */
export function AiStatusPanel({ status }: { status?: AiStatus | null }) {
  const { data } = useAiStatus(status);
  const info = data ?? status ?? null;

  if (!info) {
    return (
      <div className="panel p-4 text-sm text-mist">
        Keadaan mesin AI belum bisa dibaca saat ini.
      </div>
    );
  }

  const siap = info.penyedia.filter((p) => p.available && p.healthy);
  const totalKunci = info.penyedia.reduce((n, p) => n + p.keys, 0);

  return (
    <div className="panel space-y-4 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-arcana/20 text-arcana">
            <Cpu className="h-4.5 w-4.5" />
          </span>
          <div>
            <h2 className="text-sm font-semibold text-white">Mesin AI</h2>
            <p className="text-xs text-mist">
              {info.aktif ? `${siap.length} penyedia siap · ${totalKunci} kunci` : "mode cadangan"}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
            info.aktif ? "border-karma/40 bg-karma/10 text-karma" : "border-line text-mist"
          }`}
        >
          <Activity className="h-3 w-3" />
          {info.aktif ? "aktif" : "cadangan"}
        </span>
      </div>

      <ul className="space-y-2">
        {info.penyedia.map((p) => {
          const sehat = p.available && p.healthy;
          return (
            <li key={p.name} className="rounded-xl border border-line bg-surface2/40 p-3">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-sm font-semibold capitalize ${WARNA[p.name] ?? "text-white"}`}>
                  {p.name}
                </span>
                <span className="flex items-center gap-2 text-[11px] text-mist">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" />
                    {p.keys} kunci
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Zap className="h-3 w-3" />
                    {p.models.length} model
                  </span>
                  <span className={sehat ? "text-karma" : "text-raga"}>
                    {sehat ? "siap" : "istirahat"}
                  </span>
                </span>
              </div>
              <p className="mt-1 truncate text-[11px] text-mist/80" title={p.models.join(", ")}>
                {p.models.join(" · ") || "—"}
              </p>
            </li>
          );
        })}
      </ul>

      <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-line pt-3 text-[11px] text-mist">
        <span className="inline-flex items-center gap-1.5">
          <Gauge className="h-3 w-3" />
          balapan {info.lebar_balapan} penyedia
        </span>
        <span>batas waktu {info.batas_waktu}</span>
        {info.cache ? (
          <span>
            cache {info.cache.tepat} tepat / {info.cache.luput} luput
          </span>
        ) : null}
      </div>
    </div>
  );
}
