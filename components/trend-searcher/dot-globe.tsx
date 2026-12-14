"use client";

import * as React from "react";
import { useReducedMotion } from "framer-motion";

/**
 * World land on a 2° grid (180 × 90 cells, row 0 at 89°N, column 0 at 179°W),
 * one bit per cell, base64. Rasterised from Natural Earth 110m land via
 * world-atlas (ISC licence; Natural Earth is public domain).
 */
const LAND =
  "AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf4AP/AAAAAAAAAAAAAAAAAAAAAAAAX/z///+AAAAAAAABAAAAAAAAAAAAAYd8P///wAA+AAAAAA8AAAAAAAAAAAwAnw////4AAIAAAAAAGAAAAAAAAAAADivwAf//wAAAAADAAf/wAHYAAAAAADoi3sAP//gAAAAAMAD///sAAAAgBgACfwz/AD/+gAAAwAEHf///////+AP//////////////4A//EgAAAAAAAgH///////////////gAFAAgAAAAAAAAz///////////////BhQAAAAAAAAAAAAP/////4A0B4AAAD5/////////////Af3////gHgA4AAAH5///////////LwAHgH///gHkAAAAAH4/////////+CIAABAB///4D+AAAAGCx/////////4A8AAIAAf///n/gAAAOCD/////////wA4AAAAAf///n/wAAAbP///////////AgAAAAAP/////wAAADf//////////9AAAAAAAF////0YAAAB///////////9AAAAAAAD////8EAAAB///////////5AAAAAAAD////2AAAAB/f5fP//////wAAAAAAAD////gAAAAfxnwPP//////jAAAAAAAD////AAAAAPCb3/n/////+CAAAAAAAD///8AAAAAfALf/n////+ECAAAAAAAB///8AAAAAGHQP/n/////mMAAAAAAAA///8AAAAAH+Ai///////E8AAAAAAAAf//wAAAAAP/AA///////BgAAAAAAAAP//gAAAAAf/73///////gAAAAAAAAAD/AQAAAAAf////f/////gAAAAAAAAAF+AQAAAAB///+/n/////AAAAAAAAAAC+AAAAAAB///+f0H////AAAAAAAAAAAeAwAAAAD////f/B///8gAAAAAAAAAAeGEAAAAH////v+B/z/AAAAAAAAAAAAPMAgAAAD////n+A/B+gAAAAAAAAAAAD8AAAAAD////n4AeB/AgAAAAAAAAAAAPAAAAAH////3gAcAfAgAAAAAAAAAAADAAAAAD////6AAcAfggAAAAAAAAAAABDwAAAD////8wAMATAIAAAAAAAAAAAAr/AAAB/////gAKASAAAAAAAAAAAAAAH/gAAA/////gACAAAIAAAAAAAAAAAAH/8AAAaH///AAAAsGAAAAAAAAAAAAAH/+AAAAB//+AAAAUOAAAAAAAAAAAAAP/+AAAAB//8AAAAYegAAAAAAAAAAAAP//gAAAD//4AAAAMeBgAAAAAAAAAAAP//8AAAB//wAAAAGdiuAAAAAAAAAAAf///AAAA//wAAAACAQHgAAAAAAAAAAP///gAAA//wAAAABwAHwgAAAAAAAAAH///AAAA//wAAAAACIDQIAAAAAAAAAH//+AAAAf/wAAAAAAAAAAAAAAAAAAAD//+AAAA//wgAAAAABxAAAAAAAAAAAD//+AAAA//wgAAAAAPxgBAAAAAAAAAA//8AAAA//jgAAAAAf5gAAAAAAAAAAAf/8AAAA//DgAAAAAf/gAAAAAAAAAAAf/8AAAAf/DAAAAAD//4CAAAAAAAAAAf/wAAAAf/DAAAAAH//4AAAAAAAAAAAf/AAAAAf+CAAAAAH//8AAAAAAAAAAAf/AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAP8AAAAAAH//+AAAAAAAAAAA/+AAAAAH4AAAAAAD//+AAAAAAAAAAA/8AAAAAHwAAAAAADwf8AAAAAAAAAAA/gAAAAAAAAAAAAACAH4AIAAAAAAAAB/wAAAAAAAAAAAAAAAD4AEAAAAAAAAB+AAAAAAAAAAAAAAAAAAAGAAAAAAAAB6AAAAAAAAAAAAAAAAAwAMAAAAAAAAA8AAAAAAAAAAAAAAAAAQAYAAAAAAAAB4AAAAAAAAAAAAAAAAAAAwAAAAAAAAB4AAAAAAAAAAAAAAAAAAAAAAAAAAAADwAAAAAAAAAACAAAAAAAAAAAAAAAAADgAAAAAAAAAAAAAAAAAAAAAAAAAAAABwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAACAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAeAAIP+f/gAAAAAAAAAAAMAAAAAAABP/+H//////AAAAAAAAAAA+AAAAAf////8////////AAAAAAAOEAPAAAB///////////////gAAAP//T//8AAAH//////////////+AAAH/////4AAAH///////////////8AAE//////4ABw////////////////8AAAD//////gCA////////////////wAAAf/////////////////////////+AAH/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

type Dot = { lat: number; lon: number };
let DOTS: Dot[] | null = null;
function landDots(): Dot[] {
  if (DOTS) return DOTS;
  const bin = atob(LAND);
  const out: Dot[] = [];
  for (let j = 0; j < 90; j++) {
    const lat = 89 - j * 2;
    // Thin the columns towards the poles so dots stay evenly spaced on the sphere.
    const step = Math.max(1, Math.round(1 / Math.cos((lat * Math.PI) / 180)));
    for (let i = 0; i < 180; i += step) {
      const k = j * 180 + i;
      if ((bin.charCodeAt(k >> 3) >> (7 - (k & 7))) & 1) out.push({ lat, lon: -179 + i * 2 });
    }
  }
  DOTS = out;
  return out;
}

/** Pakistan, the UK and the USA: the three countries with full data. */
const MARKERS: Dot[] = [
  { lat: 30, lon: 70 },
  { lat: 54, lon: -2 },
  { lat: 39, lon: -98 },
];

const RAD = Math.PI / 180;
const TILT = 0.38;

/**
 * A glowing, slowly turning globe of land dots. Pakistan, the UK and the USA
 * pulse. Pauses off-screen; holds still under prefers-reduced-motion.
 */
export function DotGlobe({ className }: { className?: string }) {
  const host = React.useRef<HTMLDivElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();

  React.useEffect(() => {
    const canvas = canvasRef.current;
    const el = host.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !el || !ctx) return;
    const dots = landDots();
    const color = getComputedStyle(el).getPropertyValue("--brand-secondary").trim() || "currentColor";
    const ink = getComputedStyle(el).getPropertyValue("--foreground").trim() || "currentColor";
    let w = 0, h = 0, dpr = 1, raf = 0, visible = true;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = el.clientWidth;
      h = el.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };

    const project = (d: Dot, spin: number) => {
      const phi = d.lat * RAD, lam = d.lon * RAD + spin;
      const x = Math.cos(phi) * Math.sin(lam);
      const y = Math.sin(phi);
      const z = Math.cos(phi) * Math.cos(lam);
      return { x, y: y * Math.cos(TILT) - z * Math.sin(TILT), z: y * Math.sin(TILT) + z * Math.cos(TILT) };
    };

    const draw = (t: number) => {
      const spin = -70 * RAD + (reduce ? 0 : t * 0.00009);
      const r = Math.min(w, h) * 0.44;
      const cx = w / 2, cy = h / 2;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      // Atmosphere: a soft halo and a faint body behind the dots.
      const halo = ctx.createRadialGradient(cx, cy, r * 0.75, cx, cy, r * 1.35);
      halo.addColorStop(0, "transparent");
      halo.addColorStop(0.25, color);
      halo.addColorStop(1, "transparent");
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, w, h);
      const body = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.35, 0, cx, cy, r);
      body.addColorStop(0, color);
      body.addColorStop(1, "transparent");
      ctx.globalAlpha = 0.12;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fillStyle = body;
      ctx.fill();

      ctx.fillStyle = color;
      for (const d of dots) {
        const p = project(d, spin);
        if (p.z <= 0.02) continue;
        ctx.globalAlpha = 0.18 + 0.82 * p.z;
        const s = Math.max(1.1, (0.6 + 1.3 * p.z) * (r / 260));
        ctx.fillRect(cx + p.x * r - s / 2, cy - p.y * r - s / 2, s, s);
      }

      const pulse = reduce ? 0.5 : (Math.sin(t / 420) + 1) / 2;
      for (const m of MARKERS) {
        const p = project(m, spin);
        if (p.z <= 0.05) continue;
        const px = cx + p.x * r, py = cy - p.y * r;
        ctx.globalAlpha = (1 - pulse) * 0.8 * p.z;
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, 4 + pulse * 14, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = p.z;
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = color;
      }
      ctx.globalAlpha = 1;
    };

    const loop = (t: number) => {
      draw(t);
      if (!reduce && visible) raf = requestAnimationFrame(loop);
    };

    resize();
    draw(performance.now());
    const ro = new ResizeObserver(() => {
      resize();
      draw(performance.now());
    });
    ro.observe(el);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting && !document.hidden;
      cancelAnimationFrame(raf);
      if (visible && !reduce) raf = requestAnimationFrame(loop);
    });
    io.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
    };
  }, [reduce]);

  return (
    <div ref={host} aria-hidden className={className}>
      <canvas ref={canvasRef} className="size-full [filter:drop-shadow(0_0_18px_color-mix(in_oklab,var(--brand-secondary)_55%,transparent))]" />
    </div>
  );
}
