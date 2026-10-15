"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import { glossary } from "@/lib/terms";

/**
 * Istilah "RPG" yang bisa dijelaskan.
 * Istilah tematik tetap dipakai, tetapi selalu ada penjelasan singkat
 * berbahasa Indonesia lewat tooltip (hover, fokus keyboard, atau sentuh).
 */
export function Term({
  name,
  children,
  className,
}: {
  name: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const entry = glossary(name);
  const [open, setOpen] = useState(false);
  const id = useId();

  if (!entry) return <>{children ?? name}</>;

  return (
    <span className={cn("relative inline-flex items-center", className)}>
      <button
        type="button"
        aria-describedby={open ? id : undefined}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((v) => !v)}
        className="cursor-help border-b border-dotted border-arcana/60 text-inherit"
      >
        {children ?? entry.term}
      </button>
      {open ? (
        <span
          id={id}
          role="tooltip"
          className="absolute bottom-full left-1/2 z-50 mb-2 w-60 -translate-x-1/2 rounded-xl border border-line bg-surface2 p-3 text-left text-xs leading-relaxed text-mist shadow-2xl"
        >
          <span className="mb-1 block font-semibold text-arcana">
            {entry.term} · {entry.label}
          </span>
          {entry.desc}
        </span>
      ) : null}
    </span>
  );
}
