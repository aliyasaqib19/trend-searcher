import type { Metadata } from "next";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { GlowHeader } from "@/components/trend-searcher/glow-header";

export const metadata: Metadata = {
  title: "Pricing",
  description: "Start free. Pro, Business and Institution plans in Pakistani rupees, paid with JazzCash, Easypaisa or card.",
};

const PLANS = [
  {
    name: "Free",
    price: "Rs 0",
    period: "forever",
    blurb: "For curious people and students.",
    features: ["10 searches a day", "Trend Score and 12-month chart", "Trending today", "Sources on every report"],
  },
  {
    name: "Pro",
    price: "Rs 999",
    period: "per month",
    blurb: "For founders, freelancers and creators.",
    features: ["Unlimited searches", "Pakistan data on every report", "Weekly alerts on 20 topics", "Urdu & English AI assistant", "PDF reports"],
    featured: true,
  },
  {
    name: "Business",
    price: "Rs 4,999",
    period: "per month",
    blurb: "For teams planning products and campaigns.",
    features: ["Everything in Pro", "5 team seats", "Alerts on 200 topics", "Competitor and category tracking", "CSV export"],
  },
  {
    name: "Institution",
    price: "Rs 25,000+",
    period: "per month",
    blurb: "For schools, colleges and academies.",
    features: ["Degree and career reports for students", "Counsellor dashboard", "Branded PDF reports", "Onboarding session"],
  },
] as const;

const FAQ = [
  {
    q: "Is the preview free?",
    a: "Yes. The preview runs on public data and is free while we build. Join the waitlist to hear when paid plans open.",
  },
  {
    q: "How will I pay?",
    a: "JazzCash, Easypaisa and debit or credit cards. Plans are billed monthly and you can cancel any time.",
  },
  {
    q: "Are these prices final?",
    a: "These are planned launch prices and may change before launch. Waitlist members get Pro free for the first month.",
  },
  {
    q: "Is crypto data investment advice?",
    a: "No. Trend Searcher shows how much attention a topic gets. It never tells you to buy or sell anything.",
  },
];

export default function Page() {
  return (
    <main className="relative isolate">
      <GlowHeader
        object="dome"
        eyebrow="Pricing"
        title="Start free. Pay when you need more."
        intro="Prices in Pakistani rupees. These are planned launch prices and may change before we open."
      />
      <div className="relative mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <ul className="grid border-t-2 border-foreground md:grid-cols-2 lg:grid-cols-4">
          {PLANS.map((p, i) => {
            const featured = "featured" in p && p.featured;
            return (
              <li
                key={p.name}
                className={cn(
                  "flex flex-col border-b bg-background py-8 md:px-6",
                  i % 2 === 1 && "md:border-l",
                  i > 0 && "lg:border-l",
                  i === 0 && "md:pl-0",
                  featured && "bg-card"
                )}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="font-sans text-lg font-medium">{p.name}</h2>
                  {featured && <span className="text-xs tracking-wide text-brand-secondary uppercase">Most chosen</span>}
                </div>
                <p className="mt-1 text-sm text-muted-foreground">{p.blurb}</p>
                <p className="mt-6">
                  <span className="font-heading text-4xl">{p.price}</span>{" "}
                  <span className="text-sm text-muted-foreground">{p.period}</span>
                </p>
                <ul className="mt-6 grid gap-2 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="border-t pt-2">
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  {p.name === "Free" ? (
                    <Link href="/explore" className={cn(buttonVariants({ variant: "outline" }), "h-10 w-full")}>
                      Try the preview
                    </Link>
                  ) : (
                    <Link
                      href="/#waitlist"
                      className={cn(buttonVariants({ variant: featured ? "default" : "outline" }), "h-10 w-full")}
                    >
                      Join the waitlist
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        <section className="mt-20 grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-20">
          <h2 className="text-3xl">Questions</h2>
          <dl className="divide-y border-y">
            {FAQ.map((f) => (
              <div key={f.q} className="py-5">
                <dt className="font-medium">{f.q}</dt>
                <dd className="mt-1.5 leading-relaxed text-muted-foreground">{f.a}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </main>
  );
}
