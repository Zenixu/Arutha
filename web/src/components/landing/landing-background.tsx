"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { TAROT } from "./landing-data";

/**
 * Latar landing: kanvas bintang Three.js (awan emas/violet/gading,
 * garis rasi, nebula, parallax mouse), bulan, grain, dan 22 kartu tarot
 * CSS/SVG yang melayang di tepi mengikuti progres scroll.
 * Juga memasang kelas `js` di <html> dan observer reveal/stagger.
 * Port dari preview artifact `arutha-landing-redesign`.
 */
export function LandingBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const tarotEls = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    document.documentElement.classList.add("js");
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /* --- Reveal / stagger: tambah .in saat masuk viewport --- */
    document.querySelectorAll(".arutha-landing .stagger").forEach((box) => {
      Array.prototype.forEach.call(box.children, (el: Element, i: number) => {
        (el as HTMLElement).style.setProperty("--i", String(i));
      });
    });
    const revealEls = document.querySelectorAll(
      ".arutha-landing .reveal:not(.in), .arutha-landing .stagger",
    );
    let io: IntersectionObserver | null = null;
    if ("IntersectionObserver" in window && !reduced) {
      io = new IntersectionObserver(
        (entries) => {
          entries.forEach((en) => {
            if (en.isIntersecting) {
              en.target.classList.add("in");
              io?.unobserve(en.target);
            }
          });
        },
        { threshold: 0.14, rootMargin: "0px 0px -6% 0px" },
      );
      revealEls.forEach((el) => io?.observe(el));
    } else {
      revealEls.forEach((el) => el.classList.add("in"));
    }

    /* --- Progres scroll (diperhalus) untuk tarot + parallax bintang --- */
    let scrollProg = 0;
    let progSmooth = 0;
    const measureScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      scrollProg = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };
    window.addEventListener("scroll", measureScroll, { passive: true });
    window.addEventListener("resize", measureScroll);
    measureScroll();

    /* --- Kartu tarot: posisi + opasitas mengikuti progres scroll --- */
    const paintTarot = (t: number) => {
      const els = tarotEls.current;
      if (!els.length) return;
      const vh = window.innerHeight;
      const mobile = window.innerWidth <= 680;
      const maxOp = mobile ? 0.4 : 0.92;
      for (let i = 0; i < els.length; i++) {
        const el = els[i];
        if (!el) continue;
        const p = i / (els.length - 1);
        const rel = p - progSmooth;
        const y = vh * 0.5 + rel * vh * 1.5 - (mobile ? 48 : 76);
        const bob = reduced ? 0 : Math.sin(t * 0.0007 + i * 1.7) * 9;
        const sway = reduced ? 0 : Math.cos(t * 0.0005 + i * 2.3) * 6;
        const rot = (i % 2 === 0 ? -1 : 1) * (6 + (i % 3) * 2.5) + rel * 26;
        const dist = Math.abs(rel);
        const op = Math.max(0, 1 - dist * 3.4) * maxOp;
        el.style.transform = `translate(${sway.toFixed(1)}px,${(y + bob).toFixed(1)}px) rotate(${rot.toFixed(2)}deg)`;
        el.style.opacity = op.toFixed(3);
        el.style.visibility = op <= 0.01 ? "hidden" : "visible";
      }
    };

    /* --- Langit bintang Three.js --- */
    let renderer: THREE.WebGLRenderer | null = null;
    let bgRender: ((t: number) => void) | null = null;
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        const texC = document.createElement("canvas");
        texC.width = texC.height = 64;
        const g = texC.getContext("2d");
        if (g) {
          const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
          grad.addColorStop(0, "rgba(255,255,255,1)");
          grad.addColorStop(0.35, "rgba(255,255,255,.5)");
          grad.addColorStop(1, "rgba(255,255,255,0)");
          g.fillStyle = grad;
          g.fillRect(0, 0, 64, 64);
        }
        const tex = new THREE.CanvasTexture(texC);
        renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(58, 1, 0.1, 120);
        camera.position.z = 16;

        const cloud = (count: number, color: number, size: number, opacity: number, spread: number) => {
          const pos = new Float32Array(count * 3);
          for (let i = 0; i < count; i++) {
            pos[i * 3] = (Math.random() - 0.5) * spread;
            pos[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.66;
            pos[i * 3 + 2] = (Math.random() - 0.5) * 12 - 3;
          }
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
          const mat = new THREE.PointsMaterial({
            color,
            size,
            map: tex,
            transparent: true,
            opacity,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            sizeAttenuation: true,
          });
          const points = new THREE.Points(geo, mat);
          scene.add(points);
          return points;
        };
        const gold = cloud(420, 0xc6a463, 0.09, 0.6, 38);
        const violet = cloud(300, 0x8d7fc4, 0.12, 0.38, 42);
        const ivory = cloud(220, 0xe8e2d2, 0.06, 0.55, 34);

        let lines: THREE.LineSegments | null = null;
        {
          const pts: THREE.Vector3[] = [];
          for (let i = 0; i < 46; i++) {
            pts.push(
              new THREE.Vector3((Math.random() - 0.5) * 40, (Math.random() - 0.5) * 24, -6 - Math.random() * 4),
            );
          }
          const verts: number[] = [];
          pts.forEach((a, i) => {
            let best: THREE.Vector3 | null = null;
            let bd = 1e9;
            for (let j = 0; j < pts.length; j++) {
              if (i === j) continue;
              const d = a.distanceTo(pts[j]);
              if (d < bd) {
                bd = d;
                best = pts[j];
              }
            }
            if (best && bd < 7.5) verts.push(a.x, a.y, a.z, best.x, best.y, best.z);
          });
          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(verts), 3));
          lines = new THREE.LineSegments(
            geo,
            new THREE.LineBasicMaterial({ color: 0xa99bc9, transparent: true, opacity: 0.13 }),
          );
          scene.add(lines);
        }

        const nebulas: THREE.Sprite[] = [];
        (
          [
            [0x6a5bb5, -11, 5, -14, 26, 0.1],
            [0xc6a463, 12, -6, -15, 20, 0.06],
            [0x4a3f8a, 9, 8, -16, 30, 0.09],
            [0x8d7fc4, -13, -8, -13, 18, 0.07],
          ] as const
        ).forEach((n) => {
          const sp = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: tex,
              color: n[0],
              transparent: true,
              opacity: n[5],
              depthWrite: false,
              blending: THREE.AdditiveBlending,
            }),
          );
          sp.position.set(n[1], n[2], n[3]);
          sp.scale.set(n[4], n[4] * 0.72, 1);
          scene.add(sp);
          nebulas.push(sp);
        });

        let mx = 0;
        let my = 0;
        let tx = 0;
        let ty = 0;
        const onPointer = (e: PointerEvent) => {
          tx = e.clientX / window.innerWidth - 0.5;
          ty = e.clientY / window.innerHeight - 0.5;
        };
        window.addEventListener("pointermove", onPointer, { passive: true });

        const resizeBg = () => {
          renderer?.setSize(window.innerWidth, window.innerHeight, false);
          camera.aspect = window.innerWidth / window.innerHeight;
          camera.updateProjectionMatrix();
        };
        resizeBg();
        window.addEventListener("resize", resizeBg);

        bgRender = (t: number) => {
          if (!reduced) {
            gold.rotation.z = t * 0.000006;
            violet.rotation.z = -t * 0.000004;
            ivory.rotation.z = t * 0.000003;
            gold.position.y = Math.sin(t * 0.00012) * 0.4 - progSmooth * 2.2;
            violet.position.y = Math.cos(t * 0.00009) * 0.35 - progSmooth * 3.2;
            ivory.position.y = -progSmooth * 1.4;
            if (lines) lines.position.y = -progSmooth * 2.6;
            mx += (tx - mx) * 0.03;
            my += (ty - my) * 0.03;
            camera.position.x = mx * 1.2;
            camera.position.y = -my * 0.85;
            camera.lookAt(0, 0, 0);
          }
          renderer?.render(scene, camera);
        };
      } catch {
        renderer = null;
        bgRender = null;
      }
    }

    /* --- Loop utama komponen ini --- */
    let raf = 0;
    const loop = (t: number) => {
      raf = requestAnimationFrame(loop);
      progSmooth += (scrollProg - progSmooth) * (reduced ? 1 : 0.07);
      paintTarot(t);
      if (!document.hidden && bgRender) bgRender(t);
    };
    raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      io?.disconnect();
      window.removeEventListener("scroll", measureScroll);
      window.removeEventListener("resize", measureScroll);
      renderer?.dispose();
    };
  }, []);

  return (
    <>
      <canvas id="stars" ref={canvasRef} aria-hidden="true" />
      <div className="moon" aria-hidden="true" />
      <div id="tarotLayer" ref={layerRef} aria-hidden="true">
        {TAROT.map((t, i) => (
          <article
            key={t.num}
            className={`tarot ${i % 2 === 0 ? "left" : "right"}`}
            style={{ "--a": t.accent } as React.CSSProperties}
            ref={(el) => {
              tarotEls.current[i] = el;
            }}
          >
            <div className="t-frame">
              <span className="t-num">{t.num}</span>
              <span className="t-rule" />
              <span className="t-art">
                <svg
                  viewBox="0 0 64 64"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                  dangerouslySetInnerHTML={{ __html: t.motif }}
                />
              </span>
              <span className="t-rule" />
              <span className="t-name">{t.name}</span>
            </div>
          </article>
        ))}
      </div>
      <div className="grain" aria-hidden="true" />
    </>
  );
}
