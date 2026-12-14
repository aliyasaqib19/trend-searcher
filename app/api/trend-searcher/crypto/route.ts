import { json } from "@/lib/api";
import { withApiErrors } from "@/lib/http-security";
import { limitEndpoint } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

type Prices = { coin: string; points: number[]; last: number; changePct: number; asOf: string };

let cache: { at: number; data: Prices } | null = null;
const TTL = 30 * 60_000;

/**
 * Public — Bitcoin's daily USD price for the last 30 days, from CoinGecko's free API
 * (no key), for the chart on the Crypto narratives card. Cached 30 minutes so the
 * page never leans on CoinGecko's rate limit.
 */
export const GET = withApiErrors("GET /api/trend-searcher/crypto", async function GET(request: Request) {
  const limited = await limitEndpoint(request, "trend_report");
  if (limited) return limited;

  if (!cache || Date.now() - cache.at > TTL) {
    const res = await fetch("https://api.coingecko.com/api/v3/coins/bitcoin/market_chart?vs_currency=usd&days=30&interval=daily", {
      headers: { "User-Agent": "TrendSearcherPrototype/0.1 (https://axonill.com)", Accept: "application/json" },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      if (cache) return json(cache.data);
      return json({ error: "Price data is unavailable right now" }, 502);
    }
    const body = (await res.json()) as { prices?: [number, number][] };
    const prices = (body.prices ?? []).filter((p) => Number.isFinite(p[1]));
    if (prices.length < 2) return json({ error: "Price data is unavailable right now" }, 502);
    const points = prices.map((p) => Math.round(p[1]));
    const first = points[0];
    const last = points[points.length - 1];
    cache = {
      at: Date.now(),
      data: { coin: "Bitcoin", points, last, changePct: Math.round(((last - first) / first) * 1000) / 10, asOf: new Date(prices[prices.length - 1][0]).toISOString() },
    };
  }

  const out = json(cache.data);
  out.headers.set("Cache-Control", "public, max-age=300, s-maxage=1800, stale-while-revalidate=3600");
  return out;
});
