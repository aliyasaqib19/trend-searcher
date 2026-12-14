import { badRequest, json } from "@/lib/api";
import { withApiErrors } from "@/lib/http-security";
import { limitEndpoint } from "@/lib/rate-limit";
import { getReport } from "@/lib/trend-report";
import { isCategoryKey, isCountryCode, topicsFor, type TopicSummary } from "@/lib/trend-searcher";

export const dynamic = "force-dynamic";

/**
 * Public — every topic of one category page in a single call, so browsing
 * categories costs one rate-limit slot per page, not one per topic.
 *   GET ?category=sports&country=PK  (country optional; PK, GB and US have their own topics)
 */
export const GET = withApiErrors("GET /api/trend-searcher/topics", async function GET(request: Request) {
  const limited = await limitEndpoint(request, "trend_report");
  if (limited) return limited;

  const params = new URL(request.url).searchParams;
  const category = params.get("category") ?? "";
  if (!isCategoryKey(category)) return badRequest("Unknown category");
  const country = (params.get("country") ?? "WW").toUpperCase();
  if (!isCountryCode(country)) return badRequest("Unknown country");

  const topics: TopicSummary[] = await Promise.all(
    topicsFor(category, country).map(async (query) => {
      const r = await getReport(query).catch(() => null);
      return r?.status === "ok"
        ? { query, title: r.title, score: r.score, label: r.label, growthPct: r.growthPct, points: r.series.slice(-12).map((m) => m.views) }
        : { query, title: null, score: null, label: null, growthPct: null, points: [] };
    })
  );

  const res = json({ category, country, topics });
  res.headers.set("Cache-Control", "public, max-age=300, s-maxage=21600, stale-while-revalidate=86400");
  return res;
});
