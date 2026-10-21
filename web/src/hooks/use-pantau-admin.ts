"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useToast } from "@/components/toast";
import { api } from "@/lib/api-client";
import type { Me } from "@/lib/types";
import { meKey } from "./use-me";
import { mailKey } from "./use-mail";

/** SSE mengirim perubahan segera; klik manual hanya menyegarkan keadaan lokal. */
export function usePantauAdmin() {
  const queryClient = useQueryClient();
  const push = useToast((s) => s.push);
  const terakhir = useRef<number | null>(null);

  useEffect(() => {
    const perbarui = (jenis: string) => {
      if (jenis === "xp") {
        void api.me().then((me) => {
          const sebelumnya = terakhir.current;
          const selisih = sebelumnya === null ? 0 : me.xp - sebelumnya;
          if (selisih) push({
            kind: selisih > 0 ? "success" : "error",
            title: selisih > 0 ? "XP bertambah" : "XP berkurang",
            desc: `${selisih > 0 ? "+" : ""}${selisih} XP · sekarang ${me.xp} XP (tingkat ${me.level}).`,
          });
          terakhir.current = me.xp;
          queryClient.setQueryData<Me>(meKey, me);
        }).catch(() => undefined);
        void queryClient.invalidateQueries({ queryKey: meKey });
      } else if (jenis === "mail") {
        push({ kind: "info", title: "Surat baru dari admin", desc: "Surat baru sudah masuk ke kotak suratmu." });
        void queryClient.invalidateQueries({ queryKey: mailKey });
      }
    };

    void api.me().then((me) => { terakhir.current = me.xp; }).catch(() => undefined);
    let batal = false;
    let controller: AbortController | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let percobaan = 0;
    const sambung = () => {
      if (batal) return;
      controller = new AbortController();
      void api.streamNotifikasi(controller.signal, (event) => {
        percobaan = 0;
        perbarui(event.jenis);
      }).catch(() => {
        if (!batal) timer = setTimeout(sambung, Math.min(30_000, 1_000 * 2 ** percobaan++));
      });
    };
    sambung();
    return () => {
      batal = true;
      controller?.abort();
      if (timer) clearTimeout(timer);
    };
  }, [push, queryClient]);
}
