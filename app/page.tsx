import type { Metadata } from "next";

import { TrendSearcherLanding } from "@/components/trend-searcher/landing";

const TITLE = "Trend Searcher — Every trend. One search.";
const DESCRIPTION =
  "Fashion, sports, education, business, tech, crypto and more. See what's rising now, what's likely next, and the data behind it — worldwide and in Pakistan. Join the waitlist.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", siteName: "Trend Searcher by Axonill" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ topic?: string | string[] }> }) {
  const { topic } = await searchParams;
  const value = (Array.isArray(topic) ? topic[0] : topic)?.trim().slice(0, 80) || null;
  return <TrendSearcherLanding topic={value} />;
}
