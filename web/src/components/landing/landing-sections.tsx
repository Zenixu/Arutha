"use client";

import { useState, type CSSProperties } from "react";
import { DIMS, LANGKAH, QUESTS } from "./landing-data";
import { RunwaySection } from "./runway";

function ArrowDownIcon({ size = 15 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12 5v14M6 13l6 6 6-6" />
    </svg>
  );
}

/** Section 5 Dimensi: kartu kaca sejajar + panel detail quest. */
export function DimensionsSection() {
  const [sel, setSel] = useState(0);
  const d = DIMS[sel];
  return (
    <RunwaySection id="dimensi" runway="196svh" onActive={setSel}>
      <div className="scroll-stage">
        <div className="sec-head reveal">
          <h2>Satu hidup, lima arah tumbuh.</h2>
          <p>
            Detail quest tiap dimensi ada di bawah kartunya.{" "}
            <span className="scroll-hint">
              Scroll ke bawah <ArrowDownIcon />
            </span>
          </p>
        </div>

        <div className="track-viewport">
          <div className="dim-grid track stagger" id="dimGrid" data-track>
            {DIMS.map((dim, i) => (
              <button
                type="button"
                key={dim.key}
                className="glass dim-card"
                aria-pressed={i === sel}
                style={{ "--c": dim.color } as CSSProperties}
                onClick={() => setSel(i)}
              >
                <span className="dim-icon">
                  <svg
                    width="21"
                    height="21"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: dim.icon }}
                  />
                </span>
                <h3>{dim.key}</h3>
                <p>{dim.desc}</p>
                <span className="dim-meta">
                  <span>Contoh level</span>
                  <b>Lv {dim.level}</b>
                </span>
                <span className="bar" style={{ display: "block", "--w": `${dim.value}%` } as CSSProperties}>
                  <i />
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="dots" data-dots-for="dimGrid" />

        <div className="glass dim-detail reveal" style={{ "--c": d.color } as CSSProperties}>
          <div className="dd-main">
            <h3>
              Dimensi <span>{d.key}</span>
            </h3>
            <p>{d.detail}</p>
          </div>
          <div className="quest-chips">
            {d.quests.map(([name, xp]) => (
              <span key={name}>
                {name} &nbsp;<b>+{xp} XP</b>
              </span>
            ))}
          </div>
        </div>
      </div>
    </RunwaySection>
  );
}

/** Section Cara Kerja: tiga langkah. */
export function StepsSection() {
  return (
    <RunwaySection id="cara" runway="104svh">
      <div className="scroll-stage">
        <div className="sec-head reveal">
          <h2>Tiga langkah. Langsung main.</h2>
          <p>
            <span className="scroll-hint">
              Scroll ke bawah <ArrowDownIcon />
            </span>
          </p>
        </div>
        <div className="track-viewport">
          <div className="steps track stagger" id="stepsRow" data-track>
            {LANGKAH.map((s) => (
              <article key={s.num} className="glass step">
                <div className="num">{s.num}</div>
                <h3>{s.title}</h3>
                <p>{s.desc}</p>
              </article>
            ))}
          </div>
        </div>
        <div className="dots" data-dots-for="stepsRow" />
      </div>
    </RunwaySection>
  );
}

/** Section Quest Harian: ketuk quest untuk menandai selesai + total XP. */
export function QuestSection() {
  const [done, setDone] = useState<Set<number>>(() => new Set());
  const total = QUESTS.reduce((sum, q, i) => sum + (done.has(i) ? q.xp : 0), 0);
  const toggle = (i: number) =>
    setDone((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });

  return (
    <RunwaySection id="quest" runway="152svh">
      <div className="scroll-stage">
        <div className="split">
          <div className="reveal">
            <div className="sec-head" style={{ display: "block" }}>
              <h2>Quest kecil, tiap hari.</h2>
              <p style={{ marginTop: 12 }}>Di bawah 30 menit. Selesai, XP masuk. Coba ketuk quest-nya.</p>
            </div>
            <div className="feature-chips stagger">
              <span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                &lt; 30 menit
              </span>
              <span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3l1.9 4.6L18.5 9l-4.6 1.4L12 15l-1.9-4.6L5.5 9l4.6-1.4z" />
                </svg>
                XP yang adil
              </span>
              <span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M4 19.5V6a2 2 0 0 1 2-2h13v13.5H6.5A2.5 2.5 0 0 0 4 20z" />
                </svg>
                Riwayat rapi
              </span>
              <span>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5z" />
                </svg>
                Tarot harian
              </span>
            </div>
          </div>

          <div className="glass quest-panel reveal">
            <header>
              <h3>Quest hari ini</h3>
              <span className="scroll-hint">
                Scroll ke bawah <ArrowDownIcon size={14} />
              </span>
            </header>
            <div className="track-viewport quest-viewport">
              <div className="quest-list track stagger" id="questList" data-track>
                {QUESTS.map((q, i) => (
                  <button
                    key={q.name}
                    type="button"
                    className={`quest-item${done.has(i) ? " done" : ""}`}
                    aria-pressed={done.has(i)}
                    onClick={() => toggle(i)}
                  >
                    <span className="quest-check">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M20 6L9 17l-5-5" />
                      </svg>
                    </span>
                    <span className="q-main">
                      <small style={{ color: q.color }}>{q.dim}</small>
                      <b>{q.name}</b>
                    </span>
                    <span className="q-xp">+{q.xp} XP</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="dots" data-dots-for="questList" />
            <div className="quest-total">
              <span>XP terkumpul hari ini</span>
              <b>{total} XP</b>
            </div>
          </div>
        </div>
      </div>
    </RunwaySection>
  );
}
