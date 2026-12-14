"use client";

import * as React from "react";
import Link from "next/link";
import { animate, useInView, useReducedMotion } from "framer-motion";

import { cn } from "@/lib/utils";
import type { TrendingTopic } from "@/lib/trend-searcher";

/** Counts from 0 to `value` the first time it scrolls into view. */
export function CountUp({ value, className, duration = 1.1 }: { value: number; className?: string; duration?: number }) {
  const ref = React.useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const reduce = useReducedMotion();

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce || !inView) {
      el.textContent = String(value);
      return;
    }
    const controls = animate(0, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => (el.textContent = String(Math.round(v))),
    });
    return () => controls.stop();
  }, [value, inView, reduce, duration]);

  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {value}
    </span>
  );
}

/**
 * An SVG line that sweeps in from the left when it comes into view. A CSS
 * clip reveal (framer-motion would write clip-path as an SVG attribute and
 * pathLength breaks with non-scaling strokes).
 */
export function DrawPath({ className, ...rest }: React.SVGProps<SVGPathElement>) {
  const ref = React.useRef<SVGPathElement>(null);
  const [inView, setInView] = React.useState(false);
  const reduce = useReducedMotion();

  // Watch the whole chart: the clipped path itself has no visible area to observe.
  React.useEffect(() => {
    const svg = ref.current?.ownerSVGElement;
    if (!svg || reduce) return;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) {
        setInView(true);
        io.disconnect();
      }
    });
    io.observe(svg);
    return () => io.disconnect();
  }, [reduce]);
  return (
    <path
      ref={ref}
      {...rest}
      className={cn(className, !reduce && (inView ? "animate-ts-draw" : "[clip-path:inset(-20%_100%_-20%_0)]"))}
    />
  );
}

/** A plain surface. Kept as one component so every card shares the same border and radius. */
export function Panel({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={className}>
      {children}
    </div>
  );
}

/** A slow strip of what people are reading about today; pauses on hover, static under reduced motion. */
export function TrendingTicker({ country = "WW" }: { country?: string }) {
  const [items, setItems] = React.useState<TrendingTopic[]>([]);

  React.useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/trend-searcher/report${country === "WW" ? "" : `?country=${country}`}`, { signal: ctrl.signal })
      .then((r) => (r.ok ? (r.json() as Promise<{ trending?: TrendingTopic[] }>) : null))
      .then((b) => setItems(b?.trending ?? []))
      .catch(() => {});
    return () => ctrl.abort();
  }, [country]);

  if (items.length === 0) return <div className="flex h-12 items-center text-sm text-muted-foreground">{country === "WW" ? "" : "No list for this country right now."}</div>;
  const compact = new Intl.NumberFormat("en", { notation: "compact" });
  const row = (hidden: boolean) =>
    items.map((t) => (
      <li key={`${hidden}-${t.title}`} aria-hidden={hidden || undefined}>
        <Link
          href={t.url ?? `/explore?q=${encodeURIComponent(t.title)}`}
          {...(t.url ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          tabIndex={hidden ? -1 : undefined}
          className="inline-flex items-baseline gap-2 border-r px-4 py-1 text-sm whitespace-nowrap transition-colors hover:text-brand-secondary"
        >
          <span className="font-medium">{t.title}</span>
          {t.lang && <span className="rounded bg-muted px-1 text-[10px] font-semibold text-muted-foreground uppercase">{t.lang}</span>}
          <span className="text-xs text-muted-foreground">
            {t.source === "google" ? `${t.searches ?? "Rising"} searches` : `${compact.format(t.views ?? 0)} reads`}
          </span>
        </Link>
      </li>
    ));

  return (
    <div className="group relative overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] motion-reduce:overflow-x-auto">
      <ul className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:animate-none">
        {row(false)}
        {row(true)}
      </ul>
    </div>
  );
}
