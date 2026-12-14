import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { PRIVATE_CACHE, securityEvent } from "@/lib/http-security";

/** Per-client limits: reports 30 a minute, waitlist joins 5 a minute. */
export async function limitEndpoint(request: Request, action: "waitlist" | "trend_report", actorId?: string) {
  const { env } = getCloudflareContext();
  const limiter = action === "trend_report" ? env.REPORT_RATE_LIMITER : env.WAITLIST_RATE_LIMITER;
  // Cloudflare sets this at ingress. A shared fallback also supports local Workerd.
  const identity = actorId ?? request.headers.get("cf-connecting-ip") ?? "unknown-client";
  try {
    const { success } = await limiter.limit({ key: `${action}:${identity}` });
    if (success) return null;
    securityEvent("rate_limit_exceeded", { action });
    return Response.json(
      { error: "Too many requests. Try again in a minute." },
      { status: 429, headers: { "Retry-After": "60", "Cache-Control": PRIVATE_CACHE } }
    );
  } catch {
    securityEvent("rate_limiter_unavailable", { action });
    return Response.json({ error: "Temporarily unavailable" }, { status: 503, headers: { "Cache-Control": PRIVATE_CACHE } });
  }
}
