"use client";

import { motion } from "framer-motion";
import { Loader2 } from "lucide-react";

/**
 * Penanda "sedang mengambil data" — animasi berputar, BUKAN kerangka (skeleton).
 * Dipakai hanya di aplikasi Android, tempat data diambil di perangkat.
 */
export function Memuat({ label = "Menyiapkan…" }: { label?: string }) {
  return (
    <div className="panel flex flex-col items-center justify-center gap-3 px-6 py-14">
      <motion.span
        animate={{ rotate: 360 }}
        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
        className="text-arcana"
      >
        <Loader2 className="h-5 w-5" />
      </motion.span>
      <span className="text-sm text-mist">{label}</span>
    </div>
  );
}
