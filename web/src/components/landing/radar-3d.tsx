"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { DIMS } from "./landing-data";

/**
 * Radar pentagon Three.js di kartu karakter: kipas nilai 5 dimensi,
 * cincin orbit emas/violet, 5 kartu mini dimensi yang mengorbit, debu
 * bintang. Nilai berubah -> kipas ikut berubah. Fallback canvas 2D bila
 * WebGL tidak tersedia. Port dari preview artifact `arutha-landing-redesign`.
 */

const LABELS = [
  { key: "JIWA", color: "var(--jiwa)", left: "50%", top: "3%" },
  { key: "RAGA", color: "var(--raga)", left: "83%", top: "36%" },
  { key: "HARTA", color: "var(--harta)", left: "72%", top: "95%" },
  { key: "ILMU", color: "var(--ilmu)", left: "28%", top: "95%" },
  { key: "KARMA", color: "var(--karma)", left: "17%", top: "36%" },
];

function glowTexture(T: typeof THREE): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const g = c.getContext("2d");
  if (g) {
    const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(0.35, "rgba(255,255,255,.5)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 64, 64);
  }
  return new T.CanvasTexture(c);
}

function cardTexture(T: typeof THREE, key: string, color: string): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 192;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = "#191b36";
    g.beginPath();
    g.roundRect(2, 2, 124, 188, 14);
    g.fill();
    g.strokeStyle = color;
    g.lineWidth = 3;
    g.beginPath();
    g.roundRect(7, 7, 114, 178, 11);
    g.stroke();
    g.strokeStyle = "rgba(198,164,99,.5)";
    g.lineWidth = 1.4;
    g.beginPath();
    g.roundRect(14, 14, 100, 164, 8);
    g.stroke();
    g.fillStyle = color;
    g.font = "800 44px Georgia, serif";
    g.textAlign = "center";
    g.fillText(key.charAt(0), 64, 96);
    g.font = "800 17px sans-serif";
    g.fillStyle = "#e6e0cf";
    g.fillText(key, 64, 140);
    g.fillStyle = "#c6a463";
    g.beginPath();
    g.moveTo(64, 148);
    g.lineTo(67, 157);
    g.lineTo(76, 160);
    g.lineTo(67, 163);
    g.lineTo(64, 172);
    g.lineTo(61, 163);
    g.lineTo(52, 160);
    g.lineTo(61, 157);
    g.closePath();
    g.fill();
  }
  const texture = new T.CanvasTexture(c);
  texture.anisotropy = 4;
  return texture;
}

export function Radar3D({ values }: { values: number[] }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [fallback2d, setFallback2d] = useState(false);
  const valuesRef = useRef(values);
  useEffect(() => {
    valuesRef.current = values;
  });

  /* Jalur Three.js; bila WebGL gagal, beralih ke canvas 2D. */
  useEffect(() => {
    const stage = stageRef.current;
    const rCanvas = canvasRef.current;
    if (!stage || !rCanvas) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let renderer: THREE.WebGLRenderer | null = null;
    let raf = 0;
    let disposed = false;
    try {
      const T = THREE;
      const tex2 = glowTexture(T);
      renderer = new T.WebGLRenderer({ canvas: rCanvas, alpha: true, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      const rScene = new T.Scene();
      const rCamera = new T.PerspectiveCamera(40, 1.8, 0.1, 60);
      rCamera.position.set(0, 0.4, 8.4);
      rCamera.lookAt(0, 0, 0);

      const group = new T.Group();
      group.rotation.x = -0.34;
      rScene.add(group);

      const R = 1.95;
      const vertex = (i: number, frac: number) => {
        const a = Math.PI / 2 - i * ((Math.PI * 2) / 5);
        return new T.Vector3(Math.cos(a) * R * frac, Math.sin(a) * R * frac, 0);
      };
      [0.25, 0.5, 0.75, 1].forEach((f) => {
        const pts: THREE.Vector3[] = [];
        for (let i = 0; i < 5; i++) pts.push(vertex(i, f));
        const geo = new T.BufferGeometry().setFromPoints(pts);
        group.add(
          new T.LineLoop(
            geo,
            new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: f === 1 ? 0.2 : 0.1 }),
          ),
        );
      });
      for (let s = 0; s < 5; s++) {
        const sGeo = new T.BufferGeometry().setFromPoints([new T.Vector3(0, 0, 0), vertex(s, 1)]);
        group.add(new T.Line(sGeo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1 })));
      }
      const ring = new T.Mesh(
        new T.TorusGeometry(2.62, 0.008, 8, 140),
        new T.MeshBasicMaterial({ color: 0xc6a463, transparent: true, opacity: 0.4 }),
      );
      ring.rotation.x = Math.PI / 2.35;
      rScene.add(ring);
      const ring2 = new T.Mesh(
        new T.TorusGeometry(2.85, 0.005, 8, 140),
        new T.MeshBasicMaterial({ color: 0x8d7fc4, transparent: true, opacity: 0.28 }),
      );
      ring2.rotation.x = Math.PI / 1.85;
      ring2.rotation.y = 0.35;
      rScene.add(ring2);

      const fanGeo = new T.BufferGeometry();
      const fanPos = new Float32Array(5 * 3 * 3);
      fanGeo.setAttribute("position", new T.BufferAttribute(fanPos, 3));
      const fan = new T.Mesh(fanGeo, new T.MeshBasicMaterial({
        color: 0x8d7fc4,
        transparent: true,
        opacity: 0.3,
        side: T.DoubleSide,
        depthWrite: false,
      }));
      group.add(fan);
      const edgeGeo = new T.BufferGeometry();
      const edgePos = new Float32Array(5 * 3);
      edgeGeo.setAttribute("position", new T.BufferAttribute(edgePos, 3));
      group.add(new T.LineLoop(edgeGeo, new T.LineBasicMaterial({ color: 0xd9cba6, transparent: true, opacity: 0.85 })));

      const dots3d = DIMS.map((d) => {
        const m = new T.Mesh(
          new T.SphereGeometry(0.075, 20, 20),
          new T.MeshBasicMaterial({ color: new T.Color(d.color) }),
        );
        group.add(m);
        const glow = new T.Sprite(
          new T.SpriteMaterial({
            map: tex2,
            color: new T.Color(d.color),
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
            blending: T.AdditiveBlending,
          }),
        );
        glow.scale.set(0.55, 0.55, 1);
        group.add(glow);
        return { mesh: m, glow };
      });

      const orbit = new T.Group();
      rScene.add(orbit);
      const miniCards = DIMS.map((d, i) => {
        const mesh = new T.Mesh(
          new T.PlaneGeometry(0.56, 0.84),
          new T.MeshBasicMaterial({ map: cardTexture(T, d.key, d.color), transparent: true, side: T.DoubleSide }),
        );
        const a = Math.PI / 2 - i * ((Math.PI * 2) / 5);
        mesh.position.set(Math.cos(a) * 2.8, Math.sin(a) * 2.08, Math.sin(a * 2) * 0.35);
        orbit.add(mesh);
        return { mesh, phase: i * 1.35, baseY: mesh.position.y };
      });

      let dust: THREE.Points | null = null;
      {
        const count = 150;
        const pos = new Float32Array(count * 3);
        for (let i = 0; i < count; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = 0.6 + Math.random() * 2.9;
          pos[i * 3] = Math.cos(a) * r;
          pos[i * 3 + 1] = Math.sin(a) * r * 0.78;
          pos[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
        }
        const geo = new T.BufferGeometry();
        geo.setAttribute("position", new T.BufferAttribute(pos, 3));
        dust = new T.Points(
          geo,
          new T.PointsMaterial({
            color: 0xc6a463,
            size: 0.05,
            map: tex2,
            transparent: true,
            opacity: 0.65,
            depthWrite: false,
            blending: T.AdditiveBlending,
          }),
        );
        rScene.add(dust);
      }

      const refreshRadar = () => {
        const vals = valuesRef.current;
        const vs = DIMS.map((d, i) => vertex(i, vals[i] / 100));
        for (let i = 0; i < 5; i++) {
          const a = vs[i];
          const b = vs[(i + 1) % 5];
          fanPos.set([0, 0, 0.02, a.x, a.y, 0.02, b.x, b.y, 0.02], i * 9);
          edgePos.set([a.x, a.y, 0.03], i * 3);
          dots3d[i].mesh.position.set(a.x, a.y, 0.05);
          dots3d[i].glow.position.set(a.x, a.y, 0.04);
        }
        fanGeo.attributes.position.needsUpdate = true;
        edgeGeo.attributes.position.needsUpdate = true;
      };
      refreshRadar();

      const resizeRadar = () => {
        const w = stage.clientWidth;
        const h = stage.clientHeight;
        if (!w || !h) return;
        renderer?.setSize(w, h, false);
        rCamera.aspect = w / h;
        rCamera.position.z = rCamera.aspect > 1.55 ? 6.9 : 8.3;
        rCamera.updateProjectionMatrix();
      };
      resizeRadar();
      window.addEventListener("resize", resizeRadar);

      let stageVisible = true;
      let radarIO: IntersectionObserver | null = null;
      if ("IntersectionObserver" in window) {
        radarIO = new IntersectionObserver((en) => {
          stageVisible = en[0].isIntersecting;
        });
        radarIO.observe(stage);
      }

      const render = (t: number) => {
        if (disposed) return;
        raf = requestAnimationFrame(render);
        if (!stageVisible || document.hidden) return;
        if (!reduced) {
          group.rotation.z = Math.sin(t * 0.00035) * 0.07;
          group.rotation.x = -0.34 + Math.sin(t * 0.00028) * 0.05;
          group.position.y = Math.sin(t * 0.0006) * 0.07;
          orbit.rotation.z = t * 0.000045;
          miniCards.forEach((mc) => {
            mc.mesh.rotation.z = -orbit.rotation.z + Math.sin(t * 0.0008 + mc.phase) * 0.09;
            mc.mesh.rotation.y = Math.sin(t * 0.0006 + mc.phase) * 0.38;
            mc.mesh.position.y = mc.baseY + Math.sin(t * 0.001 + mc.phase) * 0.09;
          });
          ring.rotation.z = t * 0.00008;
          ring2.rotation.z = -t * 0.00006;
          if (dust) dust.rotation.z = t * 0.00003;
          dots3d.forEach((d, i) => {
            const sc = 1 + Math.sin(t * 0.002 + i * 1.4) * 0.18;
            d.mesh.scale.set(sc, sc, sc);
          });
        }
        renderer?.render(rScene, rCamera);
      };
      raf = requestAnimationFrame(render);

      /* Simpan refresh agar efek nilai bisa memanggilnya. */
      (stage as HTMLElement & { __refreshRadar?: () => void }).__refreshRadar = refreshRadar;

      return () => {
        disposed = true;
        cancelAnimationFrame(raf);
        window.removeEventListener("resize", resizeRadar);
        radarIO?.disconnect();
        renderer?.dispose();
      };
    } catch {
      /* WebGL tidak tersedia: beralih ke fallback canvas 2D di render berikut. */
      queueMicrotask(() => setFallback2d(true));
      return undefined;
    }
  }, []);

  /* Nilai berubah -> bentuk kipas ikut berubah (jalur Three.js). */
  useEffect(() => {
    if (fallback2d) return;
    const stage = stageRef.current as (HTMLElement & { __refreshRadar?: () => void }) | null;
    stage?.__refreshRadar?.();
  }, [values, fallback2d]);

  /* Fallback canvas 2D: gambar ulang tiap nilai berubah / resize. */
  useEffect(() => {
    if (!fallback2d) return;
    const stage = stageRef.current;
    const c = canvasRef.current;
    if (!stage || !c) return;
    const paint = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (!w || !h) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = w * dpr;
      c.height = h * dpr;
      const g = c.getContext("2d");
      if (!g) return;
      g.scale(dpr, dpr);
      const cx = w / 2;
      const cy = h / 2;
      const R = Math.min(w, h) * 0.4;
      const vals = valuesRef.current;
      const pt = (i: number, f: number): [number, number] => {
        const a = -Math.PI / 2 + (i * Math.PI * 2) / 5;
        return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f];
      };
      [0.25, 0.5, 0.75, 1].forEach((f) => {
        g.beginPath();
        for (let i = 0; i < 5; i++) {
          const p = pt(i, f);
          if (i) g.lineTo(p[0], p[1]);
          else g.moveTo(p[0], p[1]);
        }
        g.closePath();
        g.strokeStyle = "rgba(255,255,255,.13)";
        g.stroke();
      });
      g.beginPath();
      DIMS.forEach((d, i) => {
        const p = pt(i, vals[i] / 100);
        if (i) g.lineTo(p[0], p[1]);
        else g.moveTo(p[0], p[1]);
      });
      g.closePath();
      g.fillStyle = "rgba(141,127,196,.28)";
      g.fill();
      g.strokeStyle = "#d9cba6";
      g.lineWidth = 1.6;
      g.stroke();
      DIMS.forEach((d, i) => {
        const p = pt(i, vals[i] / 100);
        g.beginPath();
        g.arc(p[0], p[1], 4, 0, Math.PI * 2);
        g.fillStyle = d.color;
        g.fill();
      });
    };
    paint();
    window.addEventListener("resize", paint);
    return () => window.removeEventListener("resize", paint);
  }, [values, fallback2d]);

  return (
    <div className="stage" id="stage" ref={stageRef}>
      <canvas id="radar3d" ref={canvasRef} role="img" aria-label="Radar 3D lima dimensi karakter" />
      {LABELS.map((l) => (
        <span key={l.key} className="lbl" style={{ "--c": l.color, left: l.left, top: l.top } as React.CSSProperties}>
          {l.key}
        </span>
      ))}
    </div>
  );
}
