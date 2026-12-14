import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { CATEGORY_INFO } from "@/components/trend-searcher/categories";
import { GlowHeader } from "@/components/trend-searcher/glow-header";
import { CATEGORY_TOPICS, TREND_CATEGORIES } from "@/lib/trend-searcher";

export const metadata: Metadata = {
  title: "Categories",
  description: "Ten subjects of trends — education, business, tech, fashion, sports, crypto, entertainment, travel, food and health.",
};

export default function Page() {
  return (
    <main className="relative isolate">
      <GlowHeader
        object="globe"
        eyebrow="Ten subjects, one place"
        title="Browse trends by category"
        intro={
          <>
            Each category opens with live scores for the topics people are watching. Can&apos;t see yours?{" "}
            <Link href="/explore" className="text-foreground underline underline-offset-4 hover:text-brand-secondary">
              Search for it
            </Link>
            .
          </>
        }
      />
      <div className="relative mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <ul className="grid border-t sm:grid-cols-2 lg:grid-cols-3">
          {TREND_CATEGORIES.map((c, i) => {
            const { blurb } = CATEGORY_INFO[c.key];
            return (
              <li key={c.key} className="border-b bg-background sm:[&:not(:nth-child(2n+1))]:border-l lg:[&:not(:nth-child(2n+1))]:border-l-0 lg:[&:not(:nth-child(3n+1))]:border-l">
                <Link
                  href={`/c/${c.key}`}
                  className="group flex h-full flex-col p-6 outline-none focus-visible:ring-3 focus-visible:ring-ring/40 sm:p-7"
                >
                  <span className="text-xs text-muted-foreground tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  <h2 className="mt-6 text-3xl leading-tight group-hover:text-brand-secondary">{c.label}</h2>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{blurb}</p>
                  <p className="mt-4 line-clamp-1 text-sm">{CATEGORY_TOPICS[c.key].slice(0, 3).join(", ")}</p>
                  <span className="mt-auto inline-flex items-center gap-1 pt-6 text-sm font-medium text-brand-secondary">
                    See trends <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
