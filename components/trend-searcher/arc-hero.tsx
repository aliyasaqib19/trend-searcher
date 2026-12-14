"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

import { cn } from "@/lib/utils";
import styles from "./hero-arc.module.css";

const WORD = "TRENDS";
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Landing hero stage: a glowing horizon dome rising over the spaced-out word,
 * always on the dark palette (`ts-night` re-points the tokens). It tilts
 * towards the pointer; all motion stops under prefers-reduced-motion.
 */
export function ArcHero({ children }: { children: React.ReactNode }) {
  const reduce = useReducedMotion();
  const sectionRef = React.useRef<HTMLElement>(null);
  const tiltRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const section = sectionRef.current;
    const tilt = tiltRef.current;
    if (reduce || !section || !tilt || window.matchMedia("(pointer: coarse)").matches) return;
    let raf = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = section.getBoundingClientRect();
        tilt.style.setProperty("--tilt-y", `${(((e.clientX - r.left) / r.width - 0.5) * 10).toFixed(2)}deg`);
        tilt.style.setProperty("--tilt-x", `${(((e.clientY - r.top) / r.height - 0.5) * -6).toFixed(2)}deg`);
      });
    };
    const onLeave = () => {
      tilt.style.setProperty("--tilt-x", "0deg");
      tilt.style.setProperty("--tilt-y", "0deg");
    };
    section.addEventListener("pointermove", onMove, { passive: true });
    section.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      section.removeEventListener("pointermove", onMove);
      section.removeEventListener("pointerleave", onLeave);
    };
  }, [reduce]);

  return (
    <section
      ref={sectionRef}
      className={cn("ts-night relative isolate overflow-hidden bg-background text-foreground", styles.stage)}
    >
      <div aria-hidden className={styles.floor} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_70%_55%_at_50%_34%,color-mix(in_oklab,var(--brand-secondary)_22%,transparent),transparent_70%)]"
      />

      <div className="mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl flex-col items-center justify-center px-4 py-14 text-center sm:px-6">
        <div ref={tiltRef} className={cn("relative w-full max-w-5xl [container-type:inline-size]", styles.tilt)}>
          <div aria-hidden className={cn("relative mx-auto aspect-[100/46] w-full", styles.rise)}>
            <svg viewBox="0 0 1000 460" className="absolute inset-0 size-full overflow-visible">
              <defs>
                <linearGradient id="ts-rim" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" stopColor="var(--foreground)" />
                  <stop offset="20%" stopColor="var(--brand-secondary)" />
                  <stop offset="100%" stopColor="var(--brand-secondary)" stopOpacity="0" />
                </linearGradient>
                <radialGradient id="ts-core" cx="50%" cy="0%" r="75%">
                  <stop offset="0%" stopColor="var(--brand-secondary)" stopOpacity="0.45" />
                  <stop offset="55%" stopColor="var(--brand-secondary)" stopOpacity="0.1" />
                  <stop offset="100%" stopColor="var(--brand-secondary)" stopOpacity="0" />
                </radialGradient>
                <radialGradient id="ts-flare" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="var(--foreground)" />
                  <stop offset="35%" stopColor="var(--brand-secondary)" stopOpacity="0.8" />
                  <stop offset="100%" stopColor="var(--brand-secondary)" stopOpacity="0" />
                </radialGradient>
                <filter id="ts-glow" x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="14" />
                </filter>
              </defs>
              <path d="M120 460 A380 380 0 0 1 880 460 Z" fill="url(#ts-core)" />
              <path d="M120 460 A380 380 0 0 1 880 460" fill="none" stroke="var(--brand-secondary)" strokeWidth="26" opacity="0.5" filter="url(#ts-glow)" />
              <path d="M120 460 A380 380 0 0 1 880 460" fill="none" stroke="url(#ts-rim)" strokeWidth="3" />
              <path
                d="M120 460 A380 380 0 0 1 880 460"
                fill="none"
                stroke="var(--foreground)"
                strokeWidth="3"
                strokeLinecap="round"
                className={styles.sweep}
                pathLength={1000}
              />
              <ellipse cx="500" cy="82" rx="120" ry="34" fill="url(#ts-flare)" className={styles.flare} />
            </svg>
          </div>

          <p aria-hidden className="relative -mt-[11cqw] flex justify-between px-[4cqw] font-sans text-[12cqw] leading-none font-semibold">
            {WORD.split("").map((ch, i) => (
              <motion.span
                key={`${ch}-${i}`}
                className={styles.letter}
                initial={reduce ? false : { opacity: 0, y: "0.4em", filter: "blur(10px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                transition={{ duration: 1, ease: EASE, delay: 0.35 + i * 0.09 }}
              >
                {ch}
              </motion.span>
            ))}
          </p>
        </div>

        {children}
      </div>
    </section>
  );
}
