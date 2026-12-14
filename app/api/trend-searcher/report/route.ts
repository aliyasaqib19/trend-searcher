import { z } from "zod";

import { badRequest, json } from "@/lib/api";
import { withApiErrors } from "@/lib/http-security";
import { limitEndpoint } from "@/lib/rate-limit";
import { getReport, trendingIn } from "@/lib/trend-report";
import { isCountryCode, isFullCountry } from "@/lib/trend-searcher";

export const dynamic = "force-dynamic";

const querySchema = z.object({ q: z.string().trim().min(1).max(80) });

/** Public, cacheable for 6 hours at the edge — the sources update daily at most. */
const CACHE = "public, max-age=300, s-maxage=21600, stale-while-revalidate=86400";

/**
 * Public — the Trend Searcher preview.
 *   GET ?q=padel   → a live report (or suggestions when nothing matches)
 *   GET            → today's trending topics worldwide
 *   GET ?country=GB → what readers in that country opened most (latest day published)
 */
export const GET = withApiErrors("GET /api/trend-searcher/report", async function GET(request: Request) {
  const limited = await limitEndpoint(request, "trend_report");
  if (limited) return limited;

  const params = new URL(request.url).searchParams;
  const raw = params.get("q");
  if (raw === null || raw.trim() === "") {
    const country = (params.get("country") ?? "WW").toUpperCase();
    if (!isCountryCode(country)) return badRequest("Unknown country");
    const trending = await trendingIn(country);
    const res = json({ trending, country, full: country === "WW" || isFullCountry(country) });
    res.headers.set("Cache-Control", "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600");
    return res;
  }

  const parsed = querySchema.safeParse({ q: raw });
  if (!parsed.success) return badRequest("Search for 1–80 characters.");

  const report = await getReport(parsed.data.q);
  return withCache(json({ report }));
});

function withCache(res: Response) {
  res.headers.set("Cache-Control", CACHE);
  return res;
}
