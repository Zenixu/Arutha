"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

/**
 * Runway scroll (khusus HP): section tinggi dengan stage sticky; scroll
 * vertikal di dalam runway dipetakan ke posisi track horizontal, dengan
 * jeda diam di tiap kartu supaya kartu selalu berhenti rapi di tengah.
 * Desktop: tidak ada transform, semua kartu terlihat seperti biasa.
 * Port dari preview artifact `arutha-landing-redesign`.
 */
export function RunwaySection({
  id,
  runway,
  onActive,
  children,
}: {
  id: string;
  /** Tinggi runway, mis. "196svh". */
  runway: string;
  /** Dipanggil saat kartu aktif berubah (scroll HP), mis. untuk memilih dimensi. */
  onActive?: (index: number) => void;
  children: ReactNode;
}) {
  const sectionRef = useRef<HTMLElement>(null);
  const onActiveRef = useRef(onActive);
  useEffect(() => {
    onActiveRef.current = onActive;
  });

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const track = section.querySelector<HTMLElement>("[data-track]");
    if (!track) return;
    const mqMobile = window.matchMedia("(max-width: 680px)");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dotsBox = section.querySelector<HTMLElement>(`[data-dots-for="${track.id}"]`);

    const n = track.children.length;
    let pos = 0;
    let active = -1;
    let step = 0;
    let raf = 0;
    const marks: HTMLSpanElement[] = [];

    /* Titik snap (penanda posisi kartu di sepanjang runway). */
    for (let m = 0; m < n; m++) {
      const mark = document.createElement("span");
      mark.className = "snap-point";
      mark.setAttribute("aria-hidden", "true");
      section.appendChild(mark);
      marks.push(mark);
    }

    /* Dots navigasi. */
    if (dotsBox) {
      for (let i = 0; i < n; i++) {
        const b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "Ke kartu " + (i + 1));
        b.innerHTML = "<i></i>";
        b.addEventListener("click", () => scrollToCard(i));
        dotsBox.appendChild(b);
      }
    }

    const measure = () => {
      if (n > 1) step = (track.children[1] as HTMLElement).offsetLeft - (track.children[0] as HTMLElement).offsetLeft;
      if (marks.length) {
        const seg = n - 1;
        const unit = (section.offsetHeight - window.innerHeight) / (seg + 0.6);
        marks.forEach((mark, idx) => {
          mark.style.top = (idx >= seg ? seg + 0.3 : idx + 0.22) * unit + "px";
        });
      }
    };
    measure();
    window.addEventListener("resize", measure);
    if (document.fonts?.ready) document.fonts.ready.then(measure);

    const runwayProgress = () => {
      const r = section.getBoundingClientRect();
      const total = r.height - window.innerHeight;
      if (total <= 0) return 0;
      return Math.min(1, Math.max(0, -r.top / total));
    };
    const targetPos = () => {
      const seg = n - 1;
      if (seg <= 0) return 0;
      const x = runwayProgress() * (seg + 0.6);
      if (x >= seg) return seg;
      const i = Math.floor(x);
      const f = x - i;
      const t = Math.min(1, Math.max(0, (f - 0.45) / 0.55));
      return i + t * t * (3 - 2 * t);
    };
    function scrollToCard(idx: number) {
      if (!mqMobile.matches || reduced) return;
      const seg = n - 1;
      const x = idx >= seg ? seg + 0.3 : idx + 0.22;
      const top = section!.getBoundingClientRect().top + window.scrollY;
      const total = section!.offsetHeight - window.innerHeight;
      window.scrollTo({ top: top + (x / (seg + 0.6)) * total, behavior: "smooth" });
    }
    const setCardAccess = (act: number | null) => {
      Array.prototype.forEach.call(track.children, (card: Element, j: number) => {
        const off = act !== null && j !== act;
        const el = card as HTMLElement;
        if ("inert" in el) (el as HTMLElement & { inert: boolean }).inert = off;
        if (off) el.setAttribute("aria-hidden", "true");
        else el.removeAttribute("aria-hidden");
      });
    };

    const update = () => {
      raf = requestAnimationFrame(update);
      if (!mqMobile.matches || reduced) {
        track.style.transform = "";
        if (active !== -2) {
          active = -2;
          setCardAccess(null);
        }
        return;
      }
      if (!step) measure();
      const target = targetPos();
      pos += (target - pos) * 0.22;
      if (Math.abs(target - pos) < 0.001) pos = target;
      track.style.transform = `translate3d(${(-pos * step).toFixed(1)}px,0,0)`;
      const next = Math.round(pos);
      if (next !== active) {
        active = next;
        if (dotsBox) {
          Array.prototype.forEach.call(dotsBox.children, (d: Element, j: number) => {
            d.classList.toggle("on", j === active);
          });
        }
        onActiveRef.current?.(active);
        setCardAccess(active);
      }
    };
    raf = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", measure);
    };
  }, []);

  return (
    <section
      id={id}
      className="scroll-runway"
      data-runway
      style={{ "--runway": runway } as CSSProperties}
      ref={sectionRef}
    >
      {children}
    </section>
  );
}
