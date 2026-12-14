import { z } from "zod";

import { badRequest, json } from "@/lib/api";
import { withApiErrors } from "@/lib/http-security";
import { limitEndpoint } from "@/lib/rate-limit";
import { getViral } from "@/lib/trend-viral";

export const dynamic = "force-dynamic";

const querySchema = z.object({ q: z.string().trim().min(1).max(80) });

/**
 * Public — popular videos, posts and stories about a topic.
 *   GET ?q=padel
 */
export const GET = withApiErrors("GET /api/trend-searcher/viral", async function GET(request: Request) {
  const limited = await limitEndpoint(request, "trend_report");
  if (limited) return limited;

  const parsed = querySchema.safeParse({ q: new URL(request.url).searchParams.get("q") ?? "" });
  if (!parsed.success) return badRequest("Search for 1–80 characters.");

  const viral = await getViral(parsed.data.q);
  const res = json({ viral });
  res.headers.set("Cache-Control", "public, max-age=300, s-maxage=21600, stale-while-revalidate=86400");
  return res;
});
