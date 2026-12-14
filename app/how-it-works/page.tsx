import type { Metadata } from "next";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { GlowHeader } from "@/components/trend-searcher/glow-header";

export const metadata: Metadata = {
  title: "How it works",
  description: "Where Trend Searcher's data comes from, how the Trend Score is built, and what it can't tell you.",
};

const STEPS = [
  { t: "You search", d: "Type a degree, sport, product, business idea or coin narrative — the way you'd say it." },
  { t: "We gather signals", d: "We match it to a topic and pull its public signals live, or from a report made in the last few hours." },
  { t: "We score it", d: "Five signals become one Trend Score from 0 to 100, with an outlook and how confident we are." },
  { t: "You check it", d: "Every report links to its sources, so you can see the numbers for yourself." },
];

/** Must match the weights in lib/trend-report.ts. */
const SIGNALS = [
  { name: "Growth", weight: "35%", what: "Interest in the last 3 months against the same 3 months a year earlier, compared with Wikipedia overall" },
  { name: "Momentum", weight: "20%", what: "Last month against the 3 months before it, compared with Wikipedia overall" },
  { name: "Buzz", weight: "20%", what: "How much it's being discussed — Hacker News stories in the last 90 days" },
  { name: "Staying power", weight: "15%", what: "How steadily interest has climbed, month after month" },
  { name: "Reach", weight: "10%", what: "How many people read about it each month" },
];

const SOURCES = [
  { name: "Wikipedia readership", now: "Live", note: "Monthly readers of the topic's article, 24 months; what each country reads most" },
  { name: "Hacker News", now: "Live", note: "Tech and startup discussion" },
  { name: "Dailymotion and Bluesky", now: "Live", note: "Most-watched videos and most-liked posts about a topic" },
  { name: "Search interest", now: "At launch", note: "Search trends worldwide and in Pakistan" },
  { name: "News", now: "At launch", note: "Pakistani and international news coverage" },
  { name: "Jobs", now: "At launch", note: "Job ads, for degrees and skills" },
  { name: "Shopping", now: "At launch", note: "Bestseller lists from online stores" },
];

export default function Page() {
  return (
    <main className="relative isolate">
      <GlowHeader
        object="eclipse"
        eyebrow="How it works"
        title="Data you can check, not guesses"
        intro="Trend Searcher doesn't promise the future. It measures attention — how many people are reading, searching and talking about something — and shows you exactly where those numbers come from."
      />
      <div className="relative mx-auto max-w-4xl px-4 pb-20 sm:px-6">
        <ol className="border-t">
          {STEPS.map((s, i) => (
            <li key={s.t} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-4 border-b py-6 sm:grid-cols-[4rem_12rem_minmax(0,1fr)]">
              <span className="text-sm text-muted-foreground tabular-nums">0{i + 1}</span>
              <h2 className="font-sans text-lg font-medium">{s.t}</h2>
              <p className="col-start-2 leading-relaxed text-muted-foreground sm:col-start-auto">{s.d}</p>
            </li>
          ))}
        </ol>

        <section className="mt-16">
          <h2 className="text-3xl">The Trend Score</h2>
          <p className="mt-2 text-muted-foreground">Five signals, each scored 0–100, weighted into one number.</p>
          <div className="mt-6 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b-2 border-foreground text-xs tracking-wide text-muted-foreground uppercase">
                <tr>
                  <th className="py-2 pr-6 font-normal">Signal</th>
                  <th className="py-2 pr-6 text-right font-normal">Weight</th>
                  <th className="py-2 font-normal">What it measures</th>
                </tr>
              </thead>
              <tbody className="divide-y border-b">
                {SIGNALS.map((s) => (
                  <tr key={s.name}>
                    <td className="py-3.5 pr-6 font-medium whitespace-nowrap">{s.name}</td>
                    <td className="py-3.5 pr-6 text-right tabular-nums">{s.weight}</td>
                    <td className="py-3.5 text-muted-foreground">{s.what}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            <span className="font-medium text-foreground">Labels:</span> Rising fast, Rising, Steady or Cooling. A topic that
            has lost more than a quarter of its interest over the year is always marked Cooling, however much it&apos;s
            discussed.
          </p>
        </section>

        <section className="mt-16">
          <h2 className="text-3xl">Where the data comes from</h2>
          <table className="mt-6 w-full text-left text-sm">
            <thead className="border-b-2 border-foreground text-xs tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="py-2 pr-6 font-normal">Source</th>
                <th className="py-2 pr-6 font-normal">What it adds</th>
                <th className="py-2 text-right font-normal">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y border-b">
              {SOURCES.map((s) => (
                <tr key={s.name}>
                  <td className="py-3.5 pr-6 font-medium">{s.name}</td>
                  <td className="py-3.5 pr-6 text-muted-foreground">{s.note}</td>
                  <td className={cn("py-3.5 text-right whitespace-nowrap", s.now === "Live" ? "text-success" : "text-muted-foreground")}>
                    {s.now}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-4 text-sm text-muted-foreground">
            We use official APIs and public data first, follow each site&apos;s rules, and never collect personal information.
          </p>
        </section>

        <section className="mt-16 border-l-2 border-foreground pl-6">
          <h2 className="text-3xl">What it can&apos;t tell you</h2>
          <ul className="mt-4 grid list-disc gap-2 pl-5 leading-relaxed text-muted-foreground">
            <li>Attention isn&apos;t value. A topic can be popular and still a bad degree, business or purchase for you.</li>
            <li>Scores read English Wikipedia, so local and Urdu topics can be under-counted until launch.</li>
            <li>
              Fewer people read Wikipedia each year, so we compare every topic with Wikipedia as a whole — a topic is rising
              only if it beats that overall fall.
            </li>
            <li>New or renamed topics can show very large growth because they started from almost nothing.</li>
            <li>Crypto scores show public interest only. They are not price signals and never investment advice.</li>
          </ul>
        </section>

        <div className="mt-12 flex flex-wrap gap-3">
          <Link href="/explore" className={cn(buttonVariants(), "h-10 px-5")}>
            Try a search
          </Link>
          <Link href="/#waitlist" className={cn(buttonVariants({ variant: "outline" }), "h-10 px-5")}>
            Join the waitlist
          </Link>
        </div>
      </div>
    </main>
  );
}
