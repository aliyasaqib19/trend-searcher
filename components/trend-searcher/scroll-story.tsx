"use client";

import * as React from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { CountUp, DrawPath } from "@/components/trend-searcher/motion";
import { DotGlobe } from "@/components/trend-searcher/dot-globe";
import glow from "./glow-header.module.css";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Fades and lifts a piece in when it scrolls into view; `i` staggers siblings. */
function Reveal({ i = 0, className, children, as = "div" }: { i?: number; className?: string; children: React.ReactNode; as?: "div" | "li" | "span" }) {
  const reduce = useReducedMotion();
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      initial={reduce ? false : { opacity: 0, y: 18, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: false, amount: 0.4 }}
      transition={{ duration: 0.7, ease: EASE, delay: 0.12 * i }}
    >
      {children}
    </Tag>
  );
}

/** A headline whose words rise in one after another. */
function Words({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((w, i) => (
        <Reveal key={`${w}-${i}`} as="span" i={i} className="inline-block whitespace-pre">
          {w}{" "}
        </Reveal>
      ))}
    </>
  );
}

export type PhoneData = { title: string; score: number; label: string; change: string; rising: boolean; points: readonly number[] };

/** Scroll progress of a tall section whose stage stays pinned while it plays. */
function useStage() {
  const ref = React.useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  return { ref, p: scrollYProgress };
}

/**
 * One scene of the story: the stage pins to the screen and zooms in from a
 * tilt as you scroll into it, then drifts on and fades as you leave.
 */
function Scene({ children, className, label }: { children: (p: MotionValue<number>) => React.ReactNode; className?: string; label: string }) {
  const reduce = useReducedMotion();
  const { ref, p } = useStage();
  const scale = useTransform(p, [0, 0.42, 0.62, 1], [0.82, 1, 1, 1.12]);
  const opacity = useTransform(p, [0.08, 0.32, 0.7, 0.92], [0, 1, 1, 0]);
  const rotateX = useTransform(p, [0, 0.42], [22, 0]);
  return (
    <section ref={ref} aria-label={label} className={cn("relative h-[170svh]", className)} style={{ perspective: 1200 }}>
      <motion.div
        style={reduce ? undefined : { scale, opacity, rotateX }}
        className="sticky top-0 flex h-svh items-center justify-center overflow-hidden px-4 sm:px-6"
      >
        {children(p)}
      </motion.div>
    </section>
  );
}

/** A phone showing a Trend Searcher report, drawn in the page's own tokens. */
export function Phone({ data, className }: { data: PhoneData; className?: string }) {
  const w = 200, h = 64, max = Math.max(...data.points), min = Math.min(...data.points);
  const line = data.points
    .map((v, i) => `${i ? "L" : "M"}${((i / (data.points.length - 1)) * w).toFixed(1)} ${(h - 6 - ((v - min) / (max - min || 1)) * (h - 12)).toFixed(1)}`)
    .join(" ");
  return (
    <div
      className={cn(
        "relative aspect-[9/19] w-[180px] rounded-[2.6rem] border-[7px] border-foreground/15 bg-background p-4 text-left shadow-[0_40px_140px_-30px_color-mix(in_oklab,var(--brand-secondary)_70%,transparent)] sm:w-[260px]",
        className
      )}
    >
      <div aria-hidden className="absolute top-2 left-1/2 h-5 w-20 -translate-x-1/2 rounded-full bg-black" />
      <div className="mt-6 flex items-center justify-between text-[10px] tracking-[0.2em] text-muted-foreground uppercase sm:text-[11px]">
        <span className="font-semibold text-foreground">Trend Searcher</span>
        <span className="flex items-center gap-1">
          <span className="relative flex size-1.5">
            <span className="absolute inset-0 animate-ping rounded-full bg-success motion-reduce:animate-none" />
            <span className="relative size-1.5 rounded-full bg-success" />
          </span>{" "}
          Live
        </span>
      </div>
      <p className="mt-5 text-[10px] text-muted-foreground uppercase sm:text-xs">{data.title} · Trend Score</p>
      <p className="mt-1 text-5xl tabular-nums sm:text-6xl">
        <CountUp value={data.score} duration={1.6} />
      </p>
      <p className={cn("mt-1 text-xs font-medium sm:text-sm", data.rising ? "text-success" : "text-destructive")}>
        {data.label} · <span className="tabular-nums">{data.change}</span>
      </p>
      <svg viewBox={`0 0 ${w} ${h}`} className="mt-4 h-auto w-full overflow-visible" aria-hidden>
        <DrawPath d={line} fill="none" stroke="var(--brand-secondary)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <p className="mt-4 text-[10px] tracking-wide text-muted-foreground uppercase sm:text-xs">Trending in Pakistan</p>
      <ul className="mt-2 space-y-1.5 text-xs sm:text-sm">
        {["Babar Azam", "Hania Aamir", "Pakistan Super League"].map((t, i) => (
          <Reveal as="li" i={i + 1} key={t} className={cn("flex gap-2 border-b border-foreground/10 pb-1.5", i === 2 && "max-sm:hidden")}>
            <span className="text-muted-foreground tabular-nums">0{i + 1}</span>
            <span className="truncate">{t}</span>
          </Reveal>
        ))}
      </ul>
      <div aria-hidden className="absolute inset-x-4 bottom-3 flex h-[15%] items-center justify-center overflow-hidden rounded-[1.6rem] bg-[radial-gradient(ellipse_at_50%_110%,color-mix(in_oklab,var(--brand-secondary)_65%,transparent),transparent_70%)]">
        <span className="flex size-11 animate-[ts-breathe_3.2s_ease-in-out_infinite] items-center justify-center rounded-full border border-foreground/40 font-heading text-lg shadow-[0_0_30px_color-mix(in_oklab,var(--brand-secondary)_70%,transparent)] motion-reduce:animate-none sm:size-14">
          T
        </span>
      </div>
    </div>
  );
}

function PhoneScene({ data }: { data: PhoneData }) {
  return (
    <Scene label="Fast. Real. Free.">
      {(p) => <PhoneStage p={p} data={data} />}
    </Scene>
  );
}
function PhoneStage({ p, data }: { p: MotionValue<number>; data: PhoneData }) {
  const reduce = useReducedMotion();
  const rotateY = useTransform(p, [0.1, 0.5], [-28, -8]);
  const y = useTransform(p, [0.1, 0.5, 1], [120, 0, -60]);
  return (
    <div className="mx-auto grid w-full max-w-5xl items-center gap-6 pt-14 sm:grid-cols-2 sm:gap-12 sm:pt-0">
      <div className="text-center sm:text-left">
        <h2 className="text-4xl leading-[1.02] sm:text-7xl">
          {["Fast.", "Real.", "Free."].map((w, i) => (
            <Reveal key={w} as="span" i={i} className="block">
              {w}
            </Reveal>
          ))}
        </h2>
        <Reveal i={3}>
          <p className="mt-4 max-w-sm text-sm text-muted-foreground max-sm:mx-auto sm:mt-5 sm:text-base">
            Type any trend and get a Trend Score, a year of history and every source behind it, in seconds.
          </p>
        </Reveal>
        <Reveal i={4}>
          <Link href="/explore" className={cn(buttonVariants({ size: "lg" }), "mt-5 rounded-full px-6 transition-transform hover:scale-105 sm:mt-6")}>
            Try a search
          </Link>
        </Reveal>
      </div>
      <motion.div style={reduce ? undefined : { rotateY, y }} className="flex justify-center [transform-style:preserve-3d]">
        <Phone data={data} />
      </motion.div>
    </div>
  );
}

function CenterScene({
  label,
  object,
  title,
  text,
  children,
}: {
  label: string;
  object: "eclipse";
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <Scene label={label}>
      {() => (
        <div className="relative flex h-full w-full max-w-5xl flex-col items-center justify-center text-center">
          <div aria-hidden className={cn(glow.object, glow[object], "top-[38%]")} />
          <h2 className={cn("mt-[38vh] text-4xl leading-tight sm:text-6xl", glow.title)}>
            <Words text={title} />
          </h2>
          <Reveal i={3}>
            <p className="mt-4 max-w-xl text-muted-foreground">{text}</p>
          </Reveal>
          {children}
        </div>
      )}
    </Scene>
  );
}

/**
 * The landing's scroll story, after the hero: a phone with a live report, then
 * a glowing object per idea, each zooming in as it scrolls into view.
 */
export function ScrollStory({ data }: { data: PhoneData }) {
  return (
    <div className="ts-night overflow-x-clip bg-background text-foreground">
      <PhoneScene data={data} />
      <EarthScene />
      <CenterScene
        label="Every number sourced"
        object="eclipse"
        title="Every number, sourced"
        text="No guesses. Each report links to where its numbers came from, and says how sure we are."
      >
        <ul className="mt-8 flex flex-wrap justify-center gap-x-8 gap-y-3 text-sm text-muted-foreground">
          {["Search", "Readership", "News", "Video and posts"].map((s, i) => (
            <Reveal as="li" key={s} i={4 + i} className="flex items-center gap-2">
              <span className="size-1.5 animate-pulse rounded-full bg-brand-secondary motion-reduce:animate-none" />
              {s}
            </Reveal>
          ))}
        </ul>
      </CenterScene>
      <FinalScene data={data} />
    </div>
  );
}

/** One side of the globe: a big number, its label, and a line reaching in. */
function Callout({ value, label, side, i }: { value: number; label: string; side: "left" | "right"; i: number }) {
  const left = side === "left";
  return (
    <Reveal
      i={i}
      className={cn(
        "absolute hidden items-center gap-3 sm:flex",
        left ? "top-[36%] right-[62%] flex-row text-right sm:right-[64%]" : "top-[50%] left-[62%] flex-row-reverse text-left sm:left-[64%]"
      )}
    >
      <div>
        <p className="font-sans text-4xl font-light tabular-nums sm:text-6xl">
          <CountUp value={value} duration={1.4} />
        </p>
        <p className="mt-1 max-w-[9rem] text-xs leading-snug text-muted-foreground">{label}</p>
      </div>
      <span className="hidden items-center sm:flex">
        {left ? (
          <>
            <span className="h-px w-20 bg-foreground/50 lg:w-32" />
            <span className="size-2.5 rounded-full border border-foreground/70 bg-background" />
          </>
        ) : (
          <>
            <span className="size-2.5 rounded-full border border-foreground/70 bg-background" />
            <span className="h-px w-20 bg-foreground/50 lg:w-32" />
          </>
        )}
      </span>
    </Reveal>
  );
}

/** The world in glowing dots, with the numbers on either side, as one scene. */
function EarthScene() {
  return (
    <Scene label="Trends across 41 countries">
      {() => (
        <div className="relative flex h-full w-full max-w-6xl flex-col items-center justify-center text-center">
          <DotGlobe className="pointer-events-none absolute inset-x-0 top-[6%] -z-10 mx-auto h-[66%] max-w-[760px]" />
          <Callout value={41} label="countries tracked, worldwide" side="left" i={1} />
          <Callout value={3} label="with live Google searches: Pakistan, UK, USA" side="right" i={2} />
          <h2 className={cn("mt-[44vh] text-4xl leading-tight sm:text-6xl", glow.title)}>
            <Words text="Trends across the world" />
          </h2>
          <Reveal i={4}>
            <p className="mt-4 max-w-xl text-muted-foreground">
              Today&apos;s Google searches in Pakistan, the UK and the USA, and two years of Wikipedia readership for any topic.
            </p>
          </Reveal>
          <Reveal i={5} className="mt-6 grid grid-cols-2 gap-8 sm:hidden">
            <div>
              <p className="text-4xl font-light tabular-nums">41</p>
              <p className="mt-1 text-xs text-muted-foreground">countries tracked</p>
            </div>
            <div>
              <p className="text-4xl font-light tabular-nums">3</p>
              <p className="mt-1 text-xs text-muted-foreground">with live Google searches</p>
            </div>
          </Reveal>
        </div>
      )}
    </Scene>
  );
}

function FinalScene({ data }: { data: PhoneData }) {
  return (
    <Scene label="Find the next big thing">
      {(p) => <FinalStage p={p} data={data} />}
    </Scene>
  );
}
function FinalStage({ p, data }: { p: MotionValue<number>; data: PhoneData }) {
  const reduce = useReducedMotion();
  const y = useTransform(p, [0.15, 0.5], [260, 40]);
  return (
    <div className="flex h-full flex-col items-center pt-[14vh] text-center">
      <h2 className={cn("max-w-2xl text-4xl leading-tight sm:text-6xl", glow.title)}>
        <Words text="Looking for the next big thing?" />
      </h2>
      <Reveal i={6}>
        <Link href="#waitlist" className={cn(buttonVariants({ size: "lg" }), "group mt-6 gap-2 rounded-full px-6 transition-transform hover:scale-105")}>
          Join the waitlist <ArrowRight aria-hidden className="transition-transform group-hover:translate-x-1" />
        </Link>
      </Reveal>
      <motion.div style={reduce ? undefined : { y }} className="mt-10">
        <Phone data={data} />
      </motion.div>
    </div>
  );
}
