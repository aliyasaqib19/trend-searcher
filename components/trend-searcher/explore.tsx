"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ExternalLink,
  Info,
  Loader2,
  Search,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { isCountryCode, type CountryCode, type TrendLabel, type TrendReport, type TrendingTopic } from "@/lib/trend-searcher";
import { CountryNote, CountrySelect, countryName } from "@/components/trend-searcher/country-select";
import { ViralSection } from "@/components/trend-searcher/viral";
import { CountUp, DrawPath } from "@/components/trend-searcher/motion";
import { GlowHeader } from "@/components/trend-searcher/glow-header";

type ApiResult = { report?: TrendReport; trending?: TrendingTopic[]; full?: boolean; error?: string };

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });
const monthName = (ym: string, year = false) =>
  new Date(`${ym}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", ...(year ? { year: "2-digit" } : {}), timeZone: "UTC" });

const LABEL_STYLE: Record<TrendLabel, { cls: string }> = {
  "Rising fast": { cls: "text-success" },
  Rising: { cls: "text-success" },
  Steady: { cls: "text-muted-foreground" },
  Cooling: { cls: "text-destructive" },
};

const PART_INFO: { key: keyof Extract<TrendReport, { status: "ok" }>["parts"]; label: string; weight: string; hint: string }[] = [
  { key: "growth", label: "Growth", weight: "35%", hint: "Last 3 months vs the same months a year ago" },
  { key: "momentum", label: "Momentum", weight: "20%", hint: "Last month vs the 3 months before" },
  { key: "buzz", label: "Buzz", weight: "20%", hint: "Hacker News stories, last 90 days" },
  { key: "stability", label: "Staying power", weight: "15%", hint: "How steadily interest has climbed" },
  { key: "level", label: "Reach", weight: "10%", hint: "How many people read about it each month" },
];

/* --------------------------------- chart ---------------------------------- */

function InterestChart({ series }: { series: { month: string; views: number }[] }) {
  const [hover, setHover] = React.useState<number | null>(null);
  // Draw at the real pixel width so labels stay 11px on phones instead of shrinking.
  const box = React.useRef<HTMLDivElement>(null);
  const [w, setW] = React.useState(640);
  React.useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const h = w < 480 ? 180 : 220, padL = 44, padR = 12, padT = 12, padB = 28;
  const labelEvery = w < 480 ? 12 : 6;
  const max = Math.max(1, ...series.map((s) => s.views));
  const x = (i: number) => padL + (i / (series.length - 1)) * (w - padL - padR);
  const y = (v: number) => padT + (1 - v / max) * (h - padT - padB);
  const line = series.map((s, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(s.views).toFixed(1)}`).join(" ");
  const ticks = [0, 0.5, 1].map((f) => Math.round(max * f));
  const active = hover ?? series.length - 1;

  return (
    <div ref={box} className="relative">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="h-auto w-full touch-none select-none"
        role="img"
        aria-label={`Monthly readers over ${series.length} months, from ${compact.format(series[0].views)} to ${compact.format(series[series.length - 1].views)}`}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * w;
          setHover(Math.round(Math.min(1, Math.max(0, (px - padL) / (w - padL - padR))) * (series.length - 1)));
        }}
        onPointerLeave={() => setHover(null)}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={padL} x2={w - padR} y1={y(t)} y2={y(t)} stroke={t ? "var(--border)" : "var(--foreground)"} strokeOpacity={t ? 1 : 0.5} />
            <text x={padL - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted-foreground)">
              {compact.format(t)}
            </text>
          </g>
        ))}
        {series.map((s, i) =>
          i % labelEvery === 0 || i === series.length - 1 ? (
            <text key={s.month} x={x(i)} y={h - 8} textAnchor={i === 0 ? "start" : i === series.length - 1 ? "end" : "middle"} fontSize="11" fill="var(--muted-foreground)">
              {monthName(s.month, true)}
            </text>
          ) : null
        )}
        <DrawPath d={line} fill="none" stroke="var(--brand-secondary)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        <line x1={x(active)} x2={x(active)} y1={padT} y2={y(0)} stroke="var(--border)" />
        <circle cx={x(active)} cy={y(series[active].views)} r="4" fill="var(--brand-secondary)" stroke="var(--background)" strokeWidth="2" />
      </svg>
      <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
        <span className="font-medium text-foreground">{monthName(series[active].month, true)}</span>:{" "}
        {series[active].views.toLocaleString("en-US")} readers
      </p>
    </div>
  );
}

/* --------------------------------- report --------------------------------- */

function Change({ pct, label }: { pct: number; label: string }) {
  const up = pct > 0, flat = pct === 0;
  return (
    <div className="py-4 sm:px-5 sm:first:pl-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("mt-1 text-2xl tabular-nums", up ? "text-success" : flat ? "" : "text-destructive")}>
        {pct > 999 ? ">+999%" : `${up ? "+" : ""}${pct}%`}
      </p>
    </div>
  );
}

function ReportCard({ report, onSearch }: { report: Extract<TrendReport, { status: "ok" }>; onSearch: (q: string) => void }) {
  const style = LABEL_STYLE[report.label];
  const sameTopic = report.title.toLowerCase() === report.query.toLowerCase();

  return (
    <div className="grid gap-6">
      <article className="border-t-2 border-foreground pt-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs tracking-wide text-muted-foreground uppercase">
              Live report{!sameTopic && <> · matched from &ldquo;{report.query}&rdquo;</>}
            </p>
            <h2 className="mt-2 text-4xl leading-tight sm:text-5xl">{report.title}</h2>
            {report.summary && <p className="mt-3 line-clamp-2 max-w-2xl leading-relaxed text-muted-foreground">{report.summary}…</p>}
          </div>
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Trend Score</p>
            <p className="text-5xl tabular-nums">
              <CountUp value={report.score} />
            </p>
            <p className={cn("mt-1 text-sm font-medium", style.cls)}>{report.label}</p>
          </div>
        </div>

        <div className="mt-6">
          <p className="mb-2 text-xs tracking-wide text-muted-foreground uppercase">Monthly readers, last 24 months</p>
          <InterestChart series={report.series} />
        </div>

        <div className="mt-6 grid divide-y border-y sm:grid-cols-4 sm:divide-x sm:divide-y-0">
          <Change pct={report.growthPct} label="vs a year ago" />
          <Change pct={report.momentumPct} label="Last month" />
          <div className="py-4 sm:col-span-2 sm:px-5">
            <p className="text-xs text-muted-foreground">Outlook · {report.confidence.toLowerCase()} confidence</p>
            <p className="mt-1 font-medium">{report.outlook}</p>
          </div>
        </div>
        {report.baselineGrowthPct !== null && report.baselineGrowthPct !== undefined && (
          <p className="mt-3 text-xs text-muted-foreground">
            Changes are measured against all of English Wikipedia, whose readership moved {report.baselineGrowthPct > 0 ? "+" : ""}
            {report.baselineGrowthPct}% over the same year — so a topic only counts as rising if it beats that.
          </p>
        )}
      </article>

      <div className="grid gap-10 lg:grid-cols-2">
        <section className="border-t pt-5">
          <h3 className="font-medium">How the score was built</h3>
          <ul className="mt-4 grid gap-3">
            {PART_INFO.map((p) => (
              <li key={p.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 text-sm">
                <span>
                  {p.label} <span className="text-muted-foreground">· {p.weight}</span>
                </span>
                <span className="text-right font-medium tabular-nums">{report.parts[p.key]}</span>
                <span className="col-span-2 h-1 overflow-hidden bg-muted">
                  <span className="block h-full bg-foreground/70" style={{ width: `${report.parts[p.key]}%` }} />
                </span>
                <span className="col-span-2 text-xs text-muted-foreground">{p.hint}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="grid content-start gap-6 border-t pt-5">
          <div>
            <h3 className="font-medium">Sources</h3>
            <ul className="mt-3 grid gap-2.5 text-sm">
              {report.sources.map((s) => (
                <li key={s.name}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium hover:underline">
                    {s.name} <ExternalLink className="size-3" />
                  </a>
                  <span className="block text-muted-foreground">{s.detail}</span>
                </li>
              ))}
            </ul>
          </div>
          {report.headlines.length > 0 && (
            <div>
              <h3 className="font-medium">Recent discussion</h3>
              <ul className="mt-3 grid gap-2 text-sm">
                {report.headlines.map((hl) => (
                  <li key={hl.url}>
                    <a href={hl.url} target="_blank" rel="noopener noreferrer" className="line-clamp-2 hover:underline">
                      {hl.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {report.related.length > 0 && (
            <div>
              <h3 className="font-medium">Related searches</h3>
              <Chips items={report.related} onPick={onSearch} />
            </div>
          )}
        </section>
      </div>

      <ViralSection query={report.title} />

      <AlertsCta query={report.title} />
    </div>
  );
}

function Chips({ items, onPick }: { items: string[]; onPick: (q: string) => void }) {
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {items.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onPick(t)}
          className="rounded-md border px-3 py-1.5 text-sm transition-colors hover:border-foreground/40 hover:text-brand-secondary"
        >
          {t}
        </button>
      ))}
    </div>
  );
}

function AlertsCta({ query }: { query: string }) {
  return (
    <div className="flex flex-col items-start justify-between gap-4 border-y py-6 sm:flex-row sm:items-center">
      <div>
        <p className="font-medium">Get alerts when &ldquo;{query}&rdquo; moves</p>
        <p className="text-sm text-muted-foreground">Full reports, Pakistan data and weekly alerts come with the launch.</p>
      </div>
      <Link href={`/?topic=${encodeURIComponent(query)}#waitlist`} className={cn(buttonVariants(), "shrink-0")}>
        Join the waitlist <ArrowRight />
      </Link>
    </div>
  );
}

function NotFound({
  query,
  suggestions,
  trending,
  onSearch,
}: {
  query: string;
  suggestions: string[];
  trending: string[];
  onSearch: (q: string) => void;
}) {
  return (
    <div className="grid gap-6">
      <div className="border-t-2 border-foreground pt-6">
        <h2 className="text-3xl leading-tight">No public data on &ldquo;{query}&rdquo; yet</h2>
        <p className="mt-2 max-w-xl text-muted-foreground">
          The preview reads English Wikipedia and Hacker News, so very new, local or misspelled topics can come up empty.
          {suggestions.length ? " Did you mean one of these?" : " Try a broader or English name for it."}
        </p>
        {suggestions.length > 0 && <Chips items={suggestions} onPick={onSearch} />}
        {trending.length > 0 && (
          <div className="mt-6 border-t pt-5">
            <p className="text-sm font-medium">Or explore what&apos;s trending today</p>
            <Chips items={trending} onPick={onSearch} />
          </div>
        )}
      </div>
      <AlertsCta query={query} />
    </div>
  );
}

/* ---------------------------------- page ---------------------------------- */

export function TrendExplorer() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const q = (params.get("q") ?? "").trim().slice(0, 80);
  const reduce = useReducedMotion();

  const [input, setInput] = React.useState(q);
  const [shownQ, setShownQ] = React.useState(q);
  if (shownQ !== q) {
    // The URL changed (search, chip, back button): show the new query in the box.
    setShownQ(q);
    setInput(q);
  }

  const rawCountry = (params.get("country") ?? "PK").toUpperCase();
  const country: CountryCode = isCountryCode(rawCountry) ? rawCountry : "PK";
  const setCountry = (c: CountryCode) => router.replace(c === "PK" ? pathname : `${pathname}?country=${c}`, { scroll: false });

  const [attempt, setAttempt] = React.useState(0);
  const key = `${q}|${q ? "" : country}|${attempt}`;
  const [result, setResult] = React.useState<{ key: string; data: ApiResult } | null>(null);
  const loading = result?.key !== key;
  const data = loading ? null : result.data;

  React.useEffect(() => {
    const ctrl = new AbortController();
    const qs = q ? `?q=${encodeURIComponent(q)}` : `?country=${country}`;
    fetch(`/api/trend-searcher/report${qs}`, { signal: ctrl.signal })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as ApiResult;
        setResult({ key, data: res.ok ? body : { error: body.error ?? "Something went wrong. Try again in a moment." } });
      })
      .catch((err: unknown) => {
        if ((err as Error).name !== "AbortError") setResult({ key, data: { error: "Could not reach the data sources. Try again in a moment." } });
      });
    return () => ctrl.abort();
  }, [q, country, key]);

  const search = (term: string) => {
    const t = term.trim().slice(0, 80);
    router.push(t ? `${pathname}?q=${encodeURIComponent(t)}` : pathname);
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  const fade = reduce
    ? {}
    : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 }, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const } };

  return (
    <>

      <div className="relative isolate">
      <GlowHeader object="globe" eyebrow="Explore" title="Search any trend" className="pb-6 sm:pb-8" />
      <main className="mx-auto max-w-5xl px-4 pb-10 sm:px-6">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            search(input);
          }}
          className="flex items-center gap-2 rounded-lg border border-input bg-card p-1.5 focus-within:border-foreground/40 focus-within:ring-3 focus-within:ring-ring/20"
        >
          <Search className="ml-2 size-5 shrink-0 text-muted-foreground" aria-hidden />
          <label htmlFor="ex-search" className="sr-only">Search any trend</label>
          <input
            id="ex-search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Search any trend — a sport, a degree, a product, a coin…"
            maxLength={80}
            className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
          />
          <Button type="submit" size="lg" className="h-10 px-4" disabled={loading && !!q}>
            {loading && q ? <Loader2 className="animate-spin" /> : null}
            Search
          </Button>
        </form>
        <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
          <Info className="mt-px size-3.5 shrink-0" />
          Preview with real public data: Google Trends (Pakistan, UK, USA), Wikipedia readership and Hacker News. Information, not financial or investment advice.
        </p>

        <div className="mt-8" aria-busy={loading}>
          <AnimatePresence mode="popLayout">
            {loading ? (
              <motion.div key="loading" {...fade} className="grid gap-4" role="status">
                <span className="sr-only">Building the report…</span>
                <div className="h-72 animate-pulse rounded-md bg-muted" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="h-48 animate-pulse rounded-md bg-muted" />
                  <div className="h-48 animate-pulse rounded-md bg-muted" />
                </div>
                {q && <p className="text-center text-sm text-muted-foreground">Checking public sources for &ldquo;{q}&rdquo;…</p>}
              </motion.div>
            ) : data?.error ? (
              <motion.div key="error" {...fade} className="border-t-2 border-foreground pt-6" role="alert">
                <p className="font-semibold">{data.error}</p>
                <Button variant="outline" className="mt-4" onClick={() => setAttempt((n) => n + 1)}>
                  Try again
                </Button>
              </motion.div>
            ) : data?.report?.status === "ok" ? (
              <motion.div key={`r-${data.report.title}`} {...fade}>
                <ReportCard report={data.report} onSearch={search} />
              </motion.div>
            ) : data?.report?.status === "not_found" ? (
              <motion.div key={`n-${data.report.query}`} {...fade}>
                <NotFound query={data.report.query} suggestions={data.report.suggestions} trending={data.report.trending ?? []} onSearch={search} />
              </motion.div>
            ) : (
              <motion.section key="trending" {...fade}>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                      Trending {country === "WW" ? "today" : <>in {countryName(country)}</>}
                    </h1>
                    <p className="mt-2 max-w-xl text-muted-foreground">
                      {country === "WW"
                        ? "The most-read topics worldwide yesterday. Pick one, or search your own."
                        : `What people in ${countryName(country)} are searching and reading. Pick one for a full report.`}
                    </p>
                    <CountryNote country={country} className="mt-2" />
                  </div>
                  <CountrySelect value={country} onChange={setCountry} />
                </div>
                {data?.trending?.length ? (
                  <ol className="mt-6 grid border-t sm:grid-cols-2 sm:gap-x-8 lg:grid-cols-3">
                    {data.trending.map((t, i) => (
                      <li key={t.title}>
                        {(() => {
                          const body = (
                            <>
                              <span className="font-heading text-lg font-semibold text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                              <span className="min-w-0 flex-1">
                                <span className="block truncate font-medium">{t.title}</span>
                                <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
                                  {t.lang && (
                                    <span className="rounded bg-muted px-1 text-[10px] font-semibold uppercase">{t.lang}</span>
                                  )}
                                  {t.source === "google" ? (
                                    <span className="truncate">
                                      {t.searches ? `${t.searches} searches today` : "Rising search"}
                                      {t.news ? ` · ${t.news.source}` : ""}
                                    </span>
                                  ) : (
                                    <>{compact.format(t.views ?? 0)} Wikipedia readers</>
                                  )}
                                </span>
                              </span>
                              {t.url ? (
                                <ExternalLink className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                              ) : (
                                <ArrowRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                              )}
                            </>
                          );
                          const cls = "group flex w-full items-center gap-4 border-b py-4 text-left transition-colors hover:text-brand-secondary";
                          return t.url ? (
                            <a href={t.url} target="_blank" rel="noopener noreferrer" className={cls}>
                              {body}
                            </a>
                          ) : (
                            <button type="button" onClick={() => search(t.title)} className={cls}>
                              {body}
                            </button>
                          );
                        })()}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-6 text-sm text-muted-foreground">Today&apos;s list isn&apos;t available right now — search any topic above.</p>
                )}
              </motion.section>
            )}
          </AnimatePresence>
        </div>
      </main>
      </div>
    </>
  );
}
