"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { videoFor, type CategoryVideo } from "@/components/trend-searcher/category-videos";
import { CountryNote, CountrySelect, countryName } from "@/components/trend-searcher/country-select";
import { TREND_CATEGORIES, isFullCountry, topicsFor, type CountryCode, type TrendCategoryKey } from "@/lib/trend-searcher";

/** Short display names for the topic lists on the cards ("Swat", not "Swat District"). */
const short = (t: string) => t.replace(/\s*\(.*\)$/, "");

/** A muted looping clip that only downloads and plays while `active`; otherwise its poster. */
function CardVideo({ video, active, className }: { video: CategoryVideo | null; active: boolean; className?: string }) {
  const ref = React.useRef<HTMLVideoElement>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (active) el.play().catch(() => {});
    else el.pause();
  }, [active, video?.src]);
  if (!video) return <div className={cn("bg-muted", className)} />;
  const start = video.start ?? 0;
  // Loop only the chosen part of a longer clip.
  const keepInRange = (el: HTMLVideoElement) => {
    if (video.end !== undefined && el.currentTime >= video.end) el.currentTime = start;
  };
  return (
    <video
      ref={ref}
      key={video.src}
      src={start ? `${video.src}#t=${start}` : video.src}
      poster={video.poster}
      muted
      loop={!start}
      playsInline
      preload={active ? "auto" : "none"}
      aria-hidden
      onTimeUpdate={(e) => keepInRange(e.currentTarget)}
      onEnded={(e) => {
        e.currentTarget.currentTime = start;
        e.currentTarget.play().catch(() => {});
      }}
      className={cn("bg-muted object-cover", className)}
    />
  );
}

/** Pakistan's Fashion and Entertainment cards show the stars (free Commons photos), not a clip. */
type Star = { name: string; src: string; page: string; license: string; artist: string };
const STARS: Partial<Record<TrendCategoryKey, { caption: string; people: Star[] }>> = {
  fashion: {
    caption: "Hania Aamir",
    people: [{ name: "Hania Aamir", src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/9/99/HYS-YH5W0AAfltY.jpg/960px-HYS-YH5W0AAfltY.jpg", page: "https://commons.wikimedia.org/wiki/File:HYS-YH5W0AAfltY.jpg", license: "CC0", artist: "Michi chaniqer" }],
  },
  entertainment: {
    caption: "Fawad Khan & Mahira Khan",
    people: [{ name: "Fawad Khan", src: "https://upload.wikimedia.org/wikipedia/commons/0/0f/Fawad_khan_at_grazia_young_faishon_awards.jpg", page: "https://commons.wikimedia.org/wiki/File:Fawad_khan_at_grazia_young_faishon_awards.jpg", license: "CC BY 3.0", artist: "Bollywood Hungama" }, { name: "Mahira Khan", src: "https://thumb.wikimedia.org/wikipedia/commons/thumb/5/56/Mahira_Khan_2024_%281%29.png/960px-Mahira_Khan_2024_%281%29.png", page: "https://commons.wikimedia.org/wiki/File:Mahira_Khan_2024_(1).png", license: "CC BY 3.0", artist: "The Citizens Foundation" }],
  },
};

function StarPhotos({ stars, compact, className }: { stars: { caption: string; people: Star[] }; compact?: boolean; className?: string }) {
  return (
    <div className={cn("relative flex overflow-hidden bg-muted", className)}>
      {stars.people.map((p) => (
        // eslint-disable-next-line @next/next/no-img-element -- remote Commons photo, sized by CSS
        <img key={p.name} src={p.src} alt={p.name} className="h-full min-w-0 flex-1 object-cover object-[50%_30%]" />
      ))}
      {!compact && (
        <span className="absolute inset-x-0 bottom-0 bg-background/85 px-3 py-1 text-xs font-medium">{stars.caption}</span>
      )}
    </div>
  );
}

type Prices = { coin: string; points: number[]; last: number; changePct: number; asOf: string };
const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Bitcoin's last 30 days, drawn instead of a clip on the Crypto narratives card. */
function useBitcoin() {
  const [data, setData] = React.useState<Prices | null>(null);
  React.useEffect(() => {
    let live = true;
    fetch("/api/trend-searcher/crypto")
      .then((r) => (r.ok ? (r.json() as Promise<Prices>) : null))
      .then((d) => live && d && setData(d))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return data;
}

function PriceChart({ data, compact, className }: { data: Prices | null; compact?: boolean; className?: string }) {
  if (!data) return <div className={cn("bg-muted", className)} aria-label="Loading Bitcoin price" />;
  const { points } = data;
  const min = Math.min(...points);
  const max = Math.max(...points);
  const W = 300;
  const H = 120;
  const path = points
    .map((v, i) => `${i ? "L" : "M"}${((i / (points.length - 1)) * W).toFixed(1)},${(H - 8 - ((v - min) / (max - min || 1)) * (H - 16)).toFixed(1)}`)
    .join(" ");
  const up = data.changePct >= 0;
  return (
    <div className={cn("relative flex flex-col bg-muted/50", compact ? "p-1.5" : "p-3", className)}>
      {!compact && (
        <div className="flex items-baseline justify-between text-xs">
          <span className="font-medium">{data.coin}, 30 days</span>
          <span className={cn("tabular-nums", up ? "text-success" : "text-destructive")}>
            {up ? "+" : ""}
            {data.changePct}%
          </span>
        </div>
      )}
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="mt-1 w-full flex-1" role="img" aria-label={`${data.coin} price over 30 days, now ${usd.format(data.last)}`}>
        <path d={path} fill="none" strokeWidth={compact ? 4 : 2} vectorEffect="non-scaling-stroke" className={up ? "stroke-success" : "stroke-destructive"} />
      </svg>
      {!compact && <span className="text-sm font-medium tabular-nums">{usd.format(data.last)}</span>}
    </div>
  );
}

/**
 * The ten categories on a 3D carousel that turns as you scroll. The section is
 * tall and its stage is sticky, so the ring turns once while it stays pinned.
 * Each card shows a clip and the topics people in the chosen country follow; the
 * card facing you plays. Small screens and reduced motion get a plain grid.
 */
export function CategoryRing() {
  const reduce = useReducedMotion();
  const section = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end end"] });
  const progress = useSpring(scrollYProgress, { stiffness: 90, damping: 24, mass: 0.4 });
  const rotate = useTransform(progress, [0, 1], [12, -348]);
  const tilt = useTransform(progress, [0, 0.5, 1], [-14, -6, -14]);
  const headingY = useTransform(progress, [0, 1], ["0%", "-30%"]);

  const [country, setCountry] = React.useState<CountryCode>("PK");
  const [hovered, setHovered] = React.useState<TrendCategoryKey | null>(null);
  const btc = useBitcoin();

  const n = TREND_CATEGORIES.length;
  const step = 360 / n;
  // The card facing the viewer is the one whose angle plus the ring's rotation is closest to 0.
  const [front, setFront] = React.useState(0);
  useMotionValueEvent(rotate, "change", (r) => {
    const i = ((Math.round(-r / step) % n) + n) % n;
    setFront((f) => (f === i ? f : i));
  });

  const href = (key: string) => `/c/${key}${country === "PK" ? "" : `?country=${country}`}`;
  const where = isFullCountry(country) ? countryName(country) : "Worldwide";

  return (
    <section ref={section} aria-labelledby="ring-title" className={cn("relative border-t", reduce ? "" : "md:h-[260vh]")}>
      <div className={cn("overflow-hidden", reduce ? "" : "md:sticky md:top-0 md:flex md:h-svh md:flex-col md:justify-center")}>
        <motion.div style={reduce ? undefined : { y: headingY }} className="mx-auto w-full max-w-6xl px-4 pt-20 sm:px-6 md:pt-0">
          <p className="text-xs tracking-wide text-brand-secondary uppercase">Ten subjects, one place</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <h2 id="ring-title" className="max-w-3xl text-4xl leading-tight sm:text-6xl">
              Whatever you follow, <span className="italic">it&apos;s here.</span>
            </h2>
            <div>
              <CountrySelect id="ring-country" value={country} onChange={setCountry} />
              <CountryNote country={country} className="mt-1.5 max-w-xs" />
              <VideoCredits country={country} className="mt-1 max-w-xs" />
            </div>
          </div>
        </motion.div>

        {/* 3D ring (md and up) */}
        {!reduce && (
          <div className="relative mx-auto mt-4 hidden h-[480px] w-full max-w-6xl md:block [perspective:1600px]">
            <motion.ul
              style={{ rotateY: rotate, rotateX: tilt }}
              className="absolute top-1/2 left-1/2 size-0 [transform-style:preserve-3d]"
            >
              {TREND_CATEGORIES.map((c, i) => (
                <li
                  key={c.key}
                  style={{ transform: `rotateY(${i * step}deg) translateZ(540px)` }}
                  className="absolute -top-[165px] -left-[125px] h-[330px] w-[250px] [backface-visibility:hidden]"
                  onPointerEnter={() => setHovered(c.key)}
                  onPointerLeave={() => setHovered((h) => (h === c.key ? null : h))}
                >
                  <Link
                    href={href(c.key)}
                    className="group flex size-full flex-col overflow-hidden rounded-md border border-foreground/15 bg-card transition-colors outline-none hover:border-foreground/50 focus-visible:ring-3 focus-visible:ring-ring/40"
                  >
                    {c.key === "crypto" ? (
                      <PriceChart data={btc} className="aspect-video w-full" />
                    ) : country === "PK" && STARS[c.key] ? (
                      <StarPhotos stars={STARS[c.key]!} className="aspect-video w-full" />
                    ) : (
                      <CardVideo video={videoFor(country, c.key)} active={front === i || hovered === c.key} className="aspect-video w-full" />
                    )}
                    <div className="flex flex-1 flex-col p-4">
                      <span className="flex items-baseline justify-between text-xs text-muted-foreground">
                        <span className="tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                        <span>{where}</span>
                      </span>
                      <h3 className="mt-1 font-heading text-xl leading-tight font-medium">{c.label}</h3>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                        {topicsFor(c.key, country).slice(0, 3).map(short).join(" · ")}
                      </p>
                      <span className="mt-auto inline-flex items-center gap-1 pt-2 text-sm font-medium text-brand-secondary">
                        See trends <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </motion.ul>
          </div>
        )}

        {/* Grid: phones, and anyone who prefers less motion */}
        <ul className={cn("mx-auto mt-10 grid w-full max-w-6xl border-t px-4 pb-16 sm:grid-cols-2 sm:gap-x-6 sm:px-6", !reduce && "md:hidden")}>
          {TREND_CATEGORIES.map((c, i) => {
            const v = videoFor(country, c.key);
            return (
              <li key={c.key} className="border-b">
                <Link href={href(c.key)} className="group flex h-full items-center gap-4 py-4">
                  {c.key === "crypto" ? (
                    <PriceChart data={btc} compact className="aspect-video w-28 shrink-0 rounded-sm" />
                  ) : country === "PK" && STARS[c.key] ? (
                    <StarPhotos stars={STARS[c.key]!} compact className="aspect-video w-28 shrink-0 rounded-sm" />
                  ) : v ? (
                    // eslint-disable-next-line @next/next/no-img-element -- remote Commons poster, sized by CSS
                    <img src={v.poster} alt="" loading="lazy" className="aspect-video w-28 shrink-0 rounded-sm bg-muted object-cover" />
                  ) : null}
                  <span className="min-w-0">
                    <span className="text-xs text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    <span className="block font-medium group-hover:text-brand-secondary">{c.label}</span>
                    <span className="mt-0.5 line-clamp-1 block text-sm text-muted-foreground">
                      {topicsFor(c.key, country).slice(0, 3).map(short).join(" · ")}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>

      </div>
    </section>
  );
}

/** Commons licences need attribution: one collapsed list of every clip on the cards. */
function VideoCredits({ country, className }: { country: CountryCode; className?: string }) {
  const used = TREND_CATEGORIES.flatMap((c) => {
    const v = videoFor(country, c.key);
    return v ? [{ label: c.label as string, v }] : [];
  });
  if (!used.length) return null;
  return (
    <details className={cn("relative z-10 text-xs text-muted-foreground", className)}>
      <summary className="cursor-pointer hover:text-foreground">Photo, video credits and data</summary>
      <ul className="mt-2 grid max-h-40 gap-1 overflow-y-auto rounded-md border bg-card p-2">
        {used.map(({ label, v }) => (
          <li key={label}>
            {label}:{" "}
            <a href={v.page} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
              {v.artist}
            </a>
            , {v.license}
          </li>
        ))}
        {country === "PK" &&
          Object.values(STARS).flatMap((g) => g!.people).map((p) => (
            <li key={p.name}>
              Photo of {p.name}:{" "}
              <a href={p.page} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
                {p.artist}
              </a>
              , {p.license}
            </li>
          ))}
        <li>
          Crypto narratives: Bitcoin price from{" "}
          <a href="https://www.coingecko.com/" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-foreground">
            CoinGecko
          </a>
        </li>
      </ul>
    </details>
  );
}
