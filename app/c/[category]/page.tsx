import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { CategoryView } from "@/components/trend-searcher/category-view";
import { CATEGORY_INFO } from "@/components/trend-searcher/categories";
import { TREND_CATEGORIES, isCategoryKey } from "@/lib/trend-searcher";

type Props = { params: Promise<{ category: string }> };

export function generateStaticParams() {
  return TREND_CATEGORIES.map((c) => ({ category: c.key }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  if (!isCategoryKey(category)) return {};
  const label = TREND_CATEGORIES.find((c) => c.key === category)!.label;
  return { title: `${label} trends`, description: CATEGORY_INFO[category].intro };
}

export default async function Page({ params }: Props) {
  const { category } = await params;
  if (!isCategoryKey(category)) notFound();
  return (
    <Suspense>
      <CategoryView category={category} />
    </Suspense>
  );
}
