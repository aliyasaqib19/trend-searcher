"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Search } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { CATEGORY_INFO } from "@/components/trend-searcher/categories";
import { CountUp, DrawPath } from "@/components/trend-searcher/motion";
import { GlowHeader } from "@/components/trend-searcher/glow-header";
import { CountryNote, CountrySelect, countryName } from "@/components/trend-searcher/country-select";
import {
  TREND_CATEGORIES,
  isCountryCode,
  isFullCountry,
  topicsFor,
  type CountryCode,
  type TopicSummary,
  type TrendCategoryKey,
  type TrendLabel,
} from "@/lib/trend-searcher";

const LABEL_CLS: Record<TrendLabel, string> = {
  "Rising fast": "text-success",
  Rising: "text-success",
  Steady: "text-muted-foreground",
  Cooling: "text-destructive",
};

function MiniChart({ points, down }: { points: number[]; down: boolean }) {
  if (points.length < 2) return <div className="h-10" />;
  const w = 160, h = 40, max = Math.max(...points), min = Math.min(...points);
  const x = (i: number) => (i / (points.length - 1)) * w;
  const y = (v: number) => h - 3 - ((v - min) / (max - min || 1)) * (h - 6);
  const line = points.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="h-10 w-full" aria-hidden>
      <line x1="0" x2={w} y1={h - 0.5} y2={h - 0.5} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
      <DrawPath
        d={line}
        fill="none"
        stroke={down ? "var(--destructive)" : "var(--brand-secondary)"}
        strokeWidth="1.5"
        vectorEffect="non-scaling-stroke"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const pct = (g: number) => (g > 999 ? ">+999%" : `${g > 0 ? "+" : ""}${g}%`);

const COLS = "sm:grid-cols-[2rem_minmax(0,1.4fr)_minmax(0,1fr)_4rem_7rem_6rem]";

function TopicRow({ t, rank }: { t: TopicSummary; rank: number }) {
  const name = t.title ?? t.query;
  const href = `/explore?q=${encodeURIComponent(name)}`;
  const growth = t.growthPct ?? 0;
  return (
    <Link
      href={href}
      className={cn(
        "group grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-4 gap-y-2 py-4 outline-none focus-visible:ring-3 focus-visible:ring-ring/40",
        COLS
      )}
    >
      <span className="text-sm text-muted-foreground tabular-nums">{String(rank).padStart(2, "0")}</span>
      <span className="min-w-0">
        <span className="block truncate text-lg font-medium group-hover:text-brand-secondary">{name}</span>
        {(t.score === null || !t.label) && (
          <span className="text-sm text-muted-foreground">Couldn&apos;t score this right now. Open it to try again.</span>
        )}
      </span>
      {t.score !== null && t.label ? (
        <>
          <span className="col-span-3 row-start-2 sm:col-span-1 sm:row-start-auto">
            <MiniChart points={t.points} down={t.label === "Cooling"} />
          </span>
          <CountUp value={t.score} className="col-start-3 row-start-1 text-right text-2xl tabular-nums sm:col-start-auto sm:row-start-auto" />
          <span className={cn("hidden text-sm font-medium sm:block", LABEL_CLS[t.label])}>{t.label}</span>
          <span className={cn("hidden text-right text-sm tabular-nums sm:block", growth >= 0 ? "text-success" : "text-destructive")}>
            {pct(growth)}
          </span>
        </>
      ) : (
        <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
      )}
    </Link>
  );
}

export function CategoryView({ category }: { category: TrendCategoryKey }) {
  const router = useRouter();
  const pathname = usePathname();
  const rawCountry = (useSearchParams().get("country") ?? "PK").toUpperCase();
  const country: CountryCode = isCountryCode(rawCountry) ? rawCountry : "PK";
  const setCountry = (c: CountryCode) => router.replace(c === "PK" ? pathname : `${pathname}?country=${c}`, { scroll: false });
  const meta = TREND_CATEGORIES.find((c) => c.key === category)!;
  const { intro } = CATEGORY_INFO[category];
  const reduce = useReducedMotion();

  const [attempt, setAttempt] = React.useState(0);
  const key = `${category}|${country}|${attempt}`;
  const [result, setResult] = React.useState<{ key: string; topics?: TopicSummary[]; error?: string } | null>(null);
  const loading = result?.key !== key;

  React.useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/trend-searcher/topics?category=${category}&country=${country}`, { signal: ctrl.signal })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as { topics?: TopicSummary[]; error?: string };
        setResult(res.ok ? { key, topics: body.topics ?? [] } : { key, error: body.error ?? "Something went wrong." });
      })
      .catch((err: unknown) => {
        if ((err as Error).name !== "AbortError") setResult({ key, error: "Could not reach the data sources." });
      });
    return () => ctrl.abort();
  }, [category, country, key]);

  // Highest score first; topics that couldn't be scored go last.
  const topics = React.useMemo(
    () => [...(loading ? [] : result?.topics ?? [])].sort((a, b) => (b.score ?? -1) - (a.score ?? -1)),
    [loading, result]
  );
  const [q, setQ] = React.useState("");

  return (
    <main className="relative isolate">
      <GlowHeader
        object="orb"
        eyebrow={
          <Link href="/categories" className="hover:text-foreground">
            Categories
          </Link>
        }
        title={meta.label}
        intro={intro}
      >
        <div className="flex flex-wrap items-center justify-center gap-3">
          <CountrySelect id="cat-country" value={country} onChange={setCountry} />
          <span className="text-sm text-muted-foreground">
            {isFullCountry(country) ? `Topics people in ${countryName(country)} follow` : "Topics followed worldwide"}
          </span>
        </div>
        <CountryNote country={country} />
        <p className="text-xs text-muted-foreground">Scores use each topic&apos;s worldwide Wikipedia readership.</p>
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              if (q.trim()) router.push(`/explore?q=${encodeURIComponent(q.trim().slice(0, 80))}`);
            }}
            className="flex w-full items-center gap-2 rounded-lg border border-input bg-card p-1.5 max-w-xl"
          >
            <Search className="ml-2 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <label htmlFor="cat-search" className="sr-only">
              Search another {meta.label.toLowerCase()} topic
            </label>
            <input
              id="cat-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              maxLength={80}
              placeholder="Search another topic…"
              className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <Button type="submit" size="sm" className="h-9 px-3">
              Search
            </Button>
          </form>
      </GlowHeader>
      <div className="relative mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <section aria-busy={loading} aria-label={`${meta.label} topics`}>
          <div className={cn("hidden gap-x-4 border-b-2 border-foreground pb-2 text-xs tracking-wide text-muted-foreground uppercase sm:grid", COLS)}>
            <span>#</span>
            <span>Topic</span>
            <span>Last 12 months</span>
            <span className="text-right">Score</span>
            <span>Signal</span>
            <span className="text-right">vs a year ago</span>
          </div>
          {loading ? (
            <ul className="divide-y border-t border-b sm:border-t-0" role="status">
              <span className="sr-only">Scoring topics…</span>
              {topicsFor(category, country).map((t, i) => (
                <li key={t} className="flex h-[73px] items-center gap-4 text-lg text-muted-foreground">
                  <span className="w-8 text-sm tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  {t}
                </li>
              ))}
            </ul>
          ) : result?.error ? (
            <div className="border-t py-6" role="alert">
              <p className="font-medium">{result.error}</p>
              <Button variant="outline" className="mt-4" onClick={() => setAttempt((n) => n + 1)}>
                Try again
              </Button>
            </div>
          ) : (
            <ol className="divide-y border-t border-b sm:border-t-0">
              {topics.map((t, i) => (
                <motion.li
                  key={t.query}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: i * 0.04 }}
                >
                  <TopicRow t={t} rank={i + 1} />
                </motion.li>
              ))}
            </ol>
          )}
          <p className="mt-4 text-xs text-muted-foreground">
            Live scores from public data (Wikipedia readership and Hacker News), refreshed every few hours.
            {category === "crypto" && " Public interest only — not a price signal and not investment advice."}
          </p>
        </section>

        <section className="mt-16 border-t pt-8">
          <h2 className="text-xs tracking-wide text-muted-foreground uppercase">More categories</h2>
          <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
            {TREND_CATEGORIES.filter((c) => c.key !== category).map((c) => (
              <li key={c.key}>
                <Link href={`/c/${c.key}`} className="hover:text-brand-secondary hover:underline">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
