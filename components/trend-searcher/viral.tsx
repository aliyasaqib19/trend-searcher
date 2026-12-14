"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ExternalLink, Loader2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { socialSearchLinks, type ViralItem, type ViralPlatform, type ViralResult } from "@/lib/trend-searcher";

const compact = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 });

const PLATFORM: Record<ViralPlatform, string> = {
  youtube: "YouTube",
  dailymotion: "Dailymotion",
  bluesky: "Bluesky",
  hackernews: "Hacker News",
};

const GROUPS: { key: "video" | "post" | "story"; title: string; hint: string }[] = [
  { key: "video", title: "Most-watched videos", hint: "Ranked by total views" },
  { key: "post", title: "Posts people are sharing", hint: "Top posts by likes" },
  { key: "story", title: "Stories that took off", hint: "Top stories by points" },
];

const year = (iso: string) => new Date(iso).getUTCFullYear();

function ViralCard({ item, index }: { item: ViralItem; index: number }) {
  const reduce = useReducedMotion();
  const platform = PLATFORM[item.platform];
  return (
    <motion.li
      initial={reduce ? false : { opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.4, delay: Math.min(index, 6) * 0.05, ease: [0.22, 1, 0.36, 1] }}
    >
      <a href={item.url} target="_blank" rel="noopener noreferrer" className="group block h-full rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
        <div className="flex h-full gap-4 border-b py-4">
          {item.thumbnail ? (
            // Remote thumbnails from the platform itself; not optimised through next/image.
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.thumbnail}
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              className="aspect-video w-32 shrink-0 rounded-sm bg-muted object-cover"
            />
          ) : null}
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 text-sm font-medium group-hover:text-brand-secondary">{item.title}</span>
            <span className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-semibold text-foreground tabular-nums">
                {compact.format(item.metric)} {item.metricLabel}
              </span>
              <span>·</span>
              <span className="truncate">{platform}</span>
              <span>·</span>
              <span className="truncate">{item.author}</span>
              <span>·</span>
              <span>{year(item.date)}</span>
            </span>
          </span>
          <ExternalLink className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" aria-hidden />
        </div>
      </a>
    </motion.li>
  );
}

/** Popular videos, posts and stories about the topic, plus search links for platforms we can't read. */
export function ViralSection({ query }: { query: string }) {
  const [state, setState] = React.useState<{ q: string; data: ViralResult | null; failed: boolean } | null>(null);
  const loading = state?.q !== query;

  React.useEffect(() => {
    const ctrl = new AbortController();
    fetch(`/api/trend-searcher/viral?q=${encodeURIComponent(query)}`, { signal: ctrl.signal })
      .then(async (res) => {
        const body = (await res.json().catch(() => ({}))) as { viral?: ViralResult };
        setState({ q: query, data: res.ok ? (body.viral ?? null) : null, failed: !res.ok });
      })
      .catch((err: unknown) => {
        if ((err as Error).name !== "AbortError") setState({ q: query, data: null, failed: true });
      });
    return () => ctrl.abort();
  }, [query]);

  const items = loading ? [] : (state?.data?.items ?? []);
  const links = socialSearchLinks(query);

  return (
    <section aria-labelledby="viral-heading" className="border-t-2 border-foreground pt-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wider text-brand-secondary uppercase">Viral &amp; talked about</p>
          <h2 id="viral-heading" className="mt-2 text-3xl leading-tight">
            What made “{query}” famous online
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            The most-watched videos and most-shared posts that mention it. Each one opens on its own platform.
          </p>
        </div>
      </div>

      {loading ? (
        <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="size-4 animate-spin" /> Looking across video and social platforms…
        </p>
      ) : (
        <div className="mt-6 grid gap-8">
          {GROUPS.map((g) => {
            const group = items.filter((i) => i.kind === g.key).sort((a, b) => b.metric - a.metric);
            if (group.length === 0) return null;
            return (
              <div key={g.key}>
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="font-semibold">{g.title}</h3>
                  <span className="text-xs text-muted-foreground">{g.hint}</span>
                </div>
                <ol className="mt-2 grid border-t md:grid-cols-2 md:gap-x-8">
                  {group.map((item, i) => (
                    <ViralCard key={item.url} item={item} index={i} />
                  ))}
                </ol>
              </div>
            );
          })}
          {items.length === 0 && (
            <p className="text-sm text-muted-foreground">
              {state?.failed
                ? "Couldn't reach the video and social sources just now."
                : `Nothing popular mentions “${query}” on the open platforms we read yet.`}{" "}
              Try the platforms below — that&apos;s where reels and clips usually are.
            </p>
          )}
        </div>
      )}

      <div className="mt-8 border-t pt-5">
        <h3 className="text-sm font-semibold">Find the reels, clips and dialogues</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          TikTok, Instagram, X and Facebook don&apos;t share their data openly{state?.data?.youtubeEnabled ? "" : ", and YouTube comes at launch"}
          {" "}— these open their own search for “{query}”.
        </p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {links.map((l) => (
            <li key={l.name}>
              <a
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm transition-colors",
                  "hover:border-brand-secondary/50 hover:text-brand-secondary focus-visible:ring-3 focus-visible:ring-ring/40 focus-visible:outline-none"
                )}
              >
                {l.name}
                <ExternalLink className="size-3.5" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
