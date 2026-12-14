"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Loader2, Search } from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CountUp, DrawPath, TrendingTicker } from "@/components/trend-searcher/motion";
import { CategoryRing } from "@/components/trend-searcher/category-ring";
import { CountrySelect } from "@/components/trend-searcher/country-select";
import { ArcHero } from "@/components/trend-searcher/arc-hero";
import { ScrollStory } from "@/components/trend-searcher/scroll-story";
import {
  TREND_CATEGORIES,
  type TrendCategoryKey,
  type TrendLabel,
  type TrendReport,
  type CountryCode,
} from "@/lib/trend-searcher";

const EXAMPLES = [
  "BS Data Science in Pakistan",
  "padel",
  "cloud kitchens",
  "AI agents",
  "oversized blazers",
  "solar panels",
];

/**
 * The hero card shows a real report. This snapshot (public data to Nov 2026)
 * renders on the server and is swapped for the live report once it loads, so
 * the landing page and /explore never disagree for long.
 */
const SAMPLE_TOPIC = "AI agent";
type SampleData = {
  title: string;
  score: number;
  label: TrendLabel;
  growthPct: number;
  outlook: string;
  confidence: string;
  sources: number;
  points: number[];
  asOf: string;
};
const SAMPLE_SNAPSHOT: SampleData = {
  title: "AI agent",
  score: 78,
  label: "Rising fast",
  growthPct: 5567,
  outlook: "Likely to keep growing",
  confidence: "High",
  sources: 3,
  points: [9040, 20179, 31493, 27800, 19562, 20091, 17063, 13369, 16067, 36160, 30680, 20873],
  asOf: "2026-11",
};

function useFadeUp() {
  const reduce = useReducedMotion();
  return (delay = 0) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 18 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true, margin: "-60px" },
          transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const, delay },
        };
}

/** 12 months of readers as a plain line chart with a baseline and end label. */
function Sparkline({ points, asOf }: { points: readonly number[]; asOf: string }) {
  const w = 320, h = 110, max = Math.max(...points), min = Math.min(...points);
  const x = (i: number) => (i / (points.length - 1)) * w;
  const y = (v: number) => h - 14 - ((v - min) / (max - min || 1)) * (h - 28);
  const line = points.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  const last = points[points.length - 1];
  return (
    <figure>
      <svg viewBox={`0 0 ${w} ${h}`} className="h-auto w-full overflow-visible" role="img" aria-label="Monthly readers over the last 12 months">
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={w} y1={h * f} y2={h * f} stroke="var(--border)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        ))}
        <line x1="0" x2={w} y1={h - 1} y2={h - 1} stroke="var(--foreground)" strokeOpacity="0.5" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <DrawPath d={line} fill="none" stroke="var(--brand-secondary)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <circle cx={x(points.length - 1)} cy={y(last)} r="3.5" fill="var(--brand-secondary)" />
      </svg>
      <figcaption className="mt-2 flex justify-between text-xs text-muted-foreground">
        <span>12 months to {asOf}</span>
        <span className="tabular-nums">{new Intl.NumberFormat("en", { notation: "compact" }).format(last)} readers last month</span>
      </figcaption>
    </figure>
  );
}

function useSampleData() {
  const [d, setD] = React.useState<SampleData>(SAMPLE_SNAPSHOT);
  React.useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/trend-searcher/report?q=${encodeURIComponent(SAMPLE_TOPIC)}`, { signal: ctrl.signal })
      .then((res) => (res.ok ? (res.json() as Promise<{ report?: TrendReport }>) : null))
      .then((body) => {
        const r = body?.report;
        if (r?.status !== "ok") return;
        setD({
          title: r.title,
          score: r.score,
          label: r.label,
          growthPct: r.growthPct,
          outlook: r.outlook.replace(/ over the next few months| at a moderate pace|, at a moderate pace/, ""),
          confidence: r.confidence,
          sources: r.sources.length,
          points: r.series.slice(-12).map((m) => m.views),
          asOf: r.series[r.series.length - 1].month,
        });
      })
      .catch(() => {}); // Keep the snapshot if the sources are unreachable.
    return () => ctrl.abort();
  }, []);

  return d;
}

function SampleReport({ d }: { d: SampleData }) {
  const rising = d.label === "Rising fast" || d.label === "Rising";
  const change = d.growthPct > 999 ? ">+999%" : `${d.growthPct > 0 ? "+" : ""}${d.growthPct}%`;
  const asOf = new Date(`${d.asOf}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "short", year: "numeric", timeZone: "UTC" });

  return (
    <article className="border-t-2 border-foreground pt-4">
      <p className="text-xs tracking-wide text-muted-foreground uppercase">Tech &amp; AI · Worldwide</p>
      <h3 className="mt-2 font-heading text-3xl leading-tight font-medium">{d.title}</h3>

      <dl className="mt-5 grid grid-cols-3 border-y py-4">
        <div>
          <dt className="text-xs text-muted-foreground">Trend Score</dt>
          <dd className="mt-1 text-3xl tabular-nums">
            <CountUp value={d.score} />
          </dd>
        </div>
        <div className="border-l pl-4">
          <dt className="text-xs text-muted-foreground">Signal</dt>
          <dd className={cn("mt-1 text-lg font-medium", rising ? "text-success" : "text-destructive")}>{d.label}</dd>
        </div>
        <div className="border-l pl-4">
          <dt className="text-xs text-muted-foreground">vs a year ago</dt>
          <dd className={cn("mt-1 text-lg tabular-nums", d.growthPct >= 0 ? "text-success" : "text-destructive")}>{change}</dd>
        </div>
      </dl>

      <div className="mt-5">
        <Sparkline points={d.points} asOf={asOf} />
      </div>

      <p className="mt-5 text-sm leading-relaxed">
        <span className="font-medium">Outlook:</span> {d.outlook.toLowerCase().replace(/^./, (c) => c.toUpperCase())}.{" "}
        <span className="text-muted-foreground">
          Confidence {d.confidence.toLowerCase()}, from {d.sources} public sources.
        </span>
      </p>
      <p className="mt-4 text-sm">
        <Link href={`/explore?q=${encodeURIComponent(SAMPLE_TOPIC)}`} className="inline-flex items-center gap-1 font-medium text-brand-secondary hover:underline">
          Read the full report <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      </p>
    </article>
  );
}

function SearchTeaser({ onSearch }: { onSearch: (q: string) => void }) {
  const [q, setQ] = React.useState("");
  const [i, setI] = React.useState(0);
  const reduce = useReducedMotion();
  React.useEffect(() => {
    if (reduce) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % EXAMPLES.length), 2600);
    return () => window.clearInterval(t);
  }, [reduce]);

  return (
    <form
      className="mt-8 flex w-full max-w-xl items-center gap-2 rounded-full border border-input bg-card p-1.5 pl-2 focus-within:border-foreground/40 focus-within:ring-3 focus-within:ring-ring/20"
      onSubmit={(e) => {
        e.preventDefault();
        onSearch(q.trim() || EXAMPLES[i]);
      }}
    >
      <Search className="ml-2 size-5 shrink-0 text-muted-foreground" aria-hidden />
      <label htmlFor="ts-search" className="sr-only">Search any trend</label>
      <input
        id="ts-search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={`Try "${EXAMPLES[i]}"`}
        className="h-10 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground"
        maxLength={80}
      />
      <Button type="submit" className="h-10 rounded-full px-5">
        Search
      </Button>
    </form>
  );
}

function Waitlist({ query }: { query: string | null }) {
  const [email, setEmail] = React.useState("");
  const [name, setName] = React.useState("");
  const [interests, setInterests] = React.useState<TrendCategoryKey[]>([]);
  const [state, setState] = React.useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = React.useState<string | null>(null);

  const toggle = (k: TrendCategoryKey) =>
    setInterests((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setState("sending");
    const params = new URLSearchParams(window.location.search);
    const source = (params.get("ref") ?? params.get("utm_source") ?? "").slice(0, 60) || undefined;
    try {
      const res = await fetch("/api/trend-searcher/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name: name.trim() || undefined, interests, source }),
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(res.status === 400 ? "Please check your email address." : body?.error ?? "Something went wrong.");
      }
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div className="py-6" role="status">
        <h3 className="font-heading text-3xl font-medium">You&apos;re on the list.</h3>
        <p className="mt-2 max-w-md text-muted-foreground">
          We&apos;ll email you when Trend Searcher opens{query ? <> — and your report on &ldquo;{query}&rdquo; will be waiting</> : null}.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-5">
      {query && (
        <p className="border-l-2 border-brand-secondary pl-4 text-sm">
          Join the waitlist for full reports and alerts on{" "}
          <span className="font-semibold">&ldquo;{query}&rdquo;</span> when Trend Searcher opens.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-1.5">
          <label htmlFor="ts-email" className="text-sm font-medium">Email</label>
          <Input id="ts-email" type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254} className="h-11" />
        </div>
        <div className="grid gap-1.5">
          <label htmlFor="ts-name" className="text-sm font-medium">
            Name <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <Input id="ts-name" autoComplete="name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} maxLength={120} className="h-11" />
        </div>
      </div>
      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">What are you curious about?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {TREND_CATEGORIES.map((c) => {
            const on = interests.includes(c.key);
            return (
              <button
                key={c.key}
                type="button"
                aria-pressed={on}
                onClick={() => toggle(c.key)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-sm transition-colors",
                  on ? "border-foreground bg-foreground text-background" : "hover:border-foreground/40"
                )}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </fieldset>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">No spam. One email when we open, and you can leave any time.</p>
        <Button type="submit" size="lg" className="h-11 px-6" disabled={state === "sending"}>
          {state === "sending" ? <Loader2 className="animate-spin" /> : null}
          Join the waitlist
        </Button>
      </div>
    </form>
  );
}

/** `topic` is set when arriving from a preview report ("/?topic=padel#waitlist"). */
export function TrendSearcherLanding({ topic = null }: { topic?: string | null }) {
  const fade = useFadeUp();
  const router = useRouter();
  const query = topic;
  const [tickerCountry, setTickerCountry] = React.useState<CountryCode>("PK");
  const sample = useSampleData();
  const phone = {
    title: sample.title,
    score: sample.score,
    label: sample.label,
    change: sample.growthPct > 999 ? ">+999%" : `${sample.growthPct > 0 ? "+" : ""}${sample.growthPct}%`,
    rising: sample.label === "Rising fast" || sample.label === "Rising",
    points: sample.points,
  };

  return (
    <main>
      {/* Hero */}
      <ArcHero>
        <motion.h1 {...fade(0.9)} className="mt-10 text-sm font-medium tracking-[0.28em] uppercase sm:text-base">
          <span className="sr-only">Trend Searcher: </span>Every trend. One search.
        </motion.h1>
        <motion.p {...fade(1)} className="mt-4 max-w-xl text-sm text-pretty text-muted-foreground sm:text-base">
          Fashion, sports, education, business, tech and crypto: what&apos;s rising now, what&apos;s likely next, and the
          numbers behind it.
        </motion.p>
        <motion.div {...fade(1.1)} className="flex w-full flex-col items-center">
          <SearchTeaser onSearch={(q) => router.push(`/explore?q=${encodeURIComponent(q)}`)} />
          <p className="mt-3 text-sm text-muted-foreground">
            Live preview, built from public data.{" "}
            <Link href="/explore" className="text-foreground underline underline-offset-4 hover:text-brand-secondary">
              See what&apos;s trending today
            </Link>
          </p>
          <p className="mt-10 text-xs tracking-[0.24em] text-muted-foreground uppercase">
            Powered by{" "}
<a href="https://axonill.com" target="_blank" rel="noopener" className="font-semibold text-foreground hover:text-brand-secondary">
              Axonill
            </a>
          </p>
        </motion.div>
      </ArcHero>

      {/* Trending today */}
      <section aria-label="Trending today" className="border-b">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2 sm:px-6">
          <span className="hidden shrink-0 text-xs tracking-wide text-muted-foreground uppercase lg:inline">Most read</span>
          <CountrySelect id="ts-ticker-country" value={tickerCountry} onChange={setTickerCountry} className="shrink-0" />
          <div className="min-w-0 flex-1">
            <TrendingTicker country={tickerCountry} />
          </div>
        </div>
      </section>

      {/* Scroll story: phone, then one glowing idea per screen */}
      <ScrollStory data={phone} />

      {/* A live report */}
      <section id="live-report" className="scroll-mt-16">
        <div className="mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <motion.div {...fade()}>
            <p className="text-xs tracking-wide text-brand-secondary uppercase">A live example</p>
            <h2 className="mt-3 text-4xl leading-tight sm:text-5xl">A report in seconds, from real data</h2>
            <p className="mt-5 text-lg leading-relaxed text-muted-foreground">
              This one is rebuilt from public data each time the page loads: a Trend Score, the year behind it, an outlook,
              and how sure we are.
            </p>
          </motion.div>
          <motion.div {...fade(0.08)}>
            <SampleReport d={sample} />
          </motion.div>
        </div>
      </section>

      {/* Categories: 3D ring that turns with scroll */}
      <CategoryRing />

      {/* How a search works */}
      <section className="border-t">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <motion.div {...fade()} className="max-w-2xl">
            <p className="text-xs tracking-wide text-brand-secondary uppercase">Nobody leaves empty-handed</p>
            <h2 className="mt-3 text-4xl leading-tight sm:text-5xl">Every search gets an answer</h2>
          </motion.div>
          <ol className="mt-12 grid border-t md:grid-cols-3">
            {[
              { title: "Search anything", text: "A degree, a sport, a product, a business idea, a coin narrative. Type it the way you'd say it." },
              { title: "Ready or live", text: "Popular topics are refreshed every week. Anything new is gathered live from search, news and social in under a minute." },
              { title: "A clear answer", text: "A Trend Score, a year of history, an outlook with its confidence, and the sources behind every number." },
            ].map((step, idx) => (
              <motion.li
                key={step.title}
                {...fade(0.06 * idx)}
                className={cn("py-6 md:px-6", idx > 0 && "border-t md:border-t-0 md:border-l", idx === 0 && "md:pl-0")}
              >
                <span className="text-sm text-muted-foreground tabular-nums">0{idx + 1}</span>
                <h3 className="mt-3 text-lg font-medium">{step.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{step.text}</p>
              </motion.li>
            ))}
          </ol>
        </div>
      </section>

      {/* Inside every report */}
      <section className="border-t bg-card">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <motion.div {...fade()}>
            <p className="text-xs tracking-wide text-brand-secondary uppercase">Inside every report</p>
            <h2 className="mt-3 text-4xl leading-tight sm:text-5xl">Data you can check, not guesses</h2>
            <p className="mt-5 leading-relaxed text-muted-foreground">
              We don&apos;t promise the future. Every report shows where its numbers come from and how sure we are, so you can
              decide for yourself.
            </p>
          </motion.div>
          <dl className="grid border-t sm:grid-cols-2">
            {[
              { t: "Trend Score, 0 to 100", d: "Growth, momentum, reach and staying power in one number." },
              { t: "A year of history", d: "The whole curve, not just a headline figure." },
              { t: "Outlook and confidence", d: "Likely to grow, hold or fade, and how sure we are." },
              { t: "Sources you can open", d: "Every number links back to where it came from." },
              { t: "Urdu and English assistant", d: "Ask in your own words; answers come from our data." },
              { t: "Worldwide and Pakistan", d: "What the world is reading, and what is happening at home." },
            ].map((f) => (
              <div key={f.t} className="border-b py-5 sm:odd:pr-6 sm:even:border-l sm:even:pl-6">
                <dt className="font-medium">{f.t}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-muted-foreground">{f.d}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Waitlist */}
      <section id="waitlist" className="scroll-mt-20 border-t">
        <div className="mx-auto grid max-w-6xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <motion.div {...fade()}>
            <h2 className="text-4xl leading-tight sm:text-5xl">Be first in line</h2>
            <p className="mt-4 leading-relaxed text-muted-foreground">
              Early members get Pro free for their first month. One email when we open, nothing else.
            </p>
          </motion.div>
          <motion.div {...fade(0.05)} className="border-t-2 border-foreground pt-6">
            <Waitlist query={query} />
          </motion.div>
        </div>
      </section>
    </main>
  );
}
