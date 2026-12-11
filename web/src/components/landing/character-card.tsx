"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { LogoArutha } from "../logo-arutha";
import { DIMS } from "./landing-data";
import { Radar3D } from "./radar-3d";

/**
 * Kartu karakter di hero: level + XP, radar pentagon Three.js,
 * bar tiap dimensi, tombol quest (tambah +50 XP, naikkan nilai dimensi,
 * naik level saat XP penuh). Port dari preview artifact
 * `arutha-landing-redesign`.
 */
export function CharacterCard() {
  const cardRef = useRef<HTMLDivElement>(null);
  const [values, setValues] = useState<number[]>(DIMS.map((d) => d.value));
  const [xp, setXp] = useState(1240);
  const [xpMax, setXpMax] = useState(1500);
  const [level, setLevel] = useState(12);
  const [turn, setTurn] = useState(0);
  const [floatKey, setFloatKey] = useState(0);

  /* Miring halus mengikuti pointer (hanya pointer halus, bukan reduced motion). */
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    if (!window.matchMedia("(pointer:fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const onMove = (e: PointerEvent) => {
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5;
      const y = (e.clientY - r.top) / r.height - 0.5;
      card.style.transform = `perspective(1100px) rotateY(${(x * 3.4).toFixed(2)}deg) rotateX(${(-y * 3.4).toFixed(2)}deg)`;
    };
    const onLeave = () => {
      card.style.transform = "";
    };
    card.addEventListener("pointermove", onMove);
    card.addEventListener("pointerleave", onLeave);
    return () => {
      card.removeEventListener("pointermove", onMove);
      card.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const handleQuest = () => {
    const idx = turn % DIMS.length;
    setValues((prev) => prev.map((v, i) => (i === idx ? Math.min(100, v + 4) : v)));
    setXp((prevXp) => {
      let next = prevXp + 50;
      if (next >= xpMax) {
        next -= xpMax;
        setLevel((l) => l + 1);
        setXpMax((m) => m + 250);
      }
      return next;
    });
    setTurn((t) => t + 1);
    setFloatKey((k) => k + 1);
  };

  const xpPct = Math.round((xp / xpMax) * 100);

  return (
    <div className="glass char-card reveal in" id="charCard" ref={cardRef}>
      <div className="char-head">
        <LogoArutha className="h-[54px]" alt="" />
        <div>
          <h3>Karaktermu</h3>
          <p>Contoh profil pemain</p>
        </div>
        <div className="level-chip">
          <small>LEVEL</small>
          <b>{level}</b>
        </div>
      </div>

      <div className="xp-row">
        <span>
          XP menuju Level <b style={{ color: "var(--ink)" }}>{level + 1}</b>
        </span>
        <span>
          <b style={{ color: "var(--ink)" }}>{xp.toLocaleString("id-ID")}</b> /{" "}
          {xpMax.toLocaleString("id-ID")} XP
        </span>
      </div>
      <div className="bar in" style={{ "--w": `${xpPct}%` } as CSSProperties}>
        <i />
      </div>

      <Radar3D values={values} />

      <div className="dim-bars in" id="dimBars">
        {DIMS.map((d, i) => (
          <div
            key={d.key}
            className="dim-bar"
            style={{ "--c": d.color, "--i": i } as CSSProperties}
          >
            <span style={{ color: d.color }}>{d.key}</span>
            <div className="bar" style={{ "--w": `${values[i]}%` } as CSSProperties}>
              <i />
            </div>
            <output>Lv {d.level}</output>
          </div>
        ))}
      </div>

      <button className="quest-btn" id="questBtn" type="button" onClick={handleQuest}>
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 6L9 17l-5-5" />
        </svg>
        <span>Selesaikan quest {DIMS[turn % DIMS.length].key}</span>
        <span className="xp-tag">+50 XP</span>
      </button>
      {floatKey > 0 && (
        <span key={floatKey} className="float-xp go">
          +50 XP
        </span>
      )}
    </div>
  );
}
