import type { Metadata } from "next";
import { Suspense } from "react";

import { TrendExplorer } from "@/components/trend-searcher/explore";

export const metadata: Metadata = {
  title: "Explore trends",
  description: "Search any topic and see a live trend report built from public data.",
};

export default function Page() {
  return (
    <Suspense>
      <TrendExplorer />
    </Suspense>
  );
}
