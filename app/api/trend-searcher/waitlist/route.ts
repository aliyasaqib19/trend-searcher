import { desc, sql } from "drizzle-orm";

import { getCloudflareContext } from "@opennextjs/cloudflare";

import { badRequest, db, json, newId, notFound, parseBody } from "@/lib/api";
import { waitlistSignup } from "@/lib/db/schema";
import { securityEvent, withApiErrors } from "@/lib/http-security";
import { limitEndpoint } from "@/lib/rate-limit";
import { waitlistSchema, type WaitlistSignup } from "@/lib/trend-searcher";

export const dynamic = "force-dynamic";

/**
 * Public — the Trend Searcher landing page posts here.
 *
 * Joining twice with the same email updates the existing row, and the answer is
 * the same either way, so the endpoint never reveals whether an email is
 * already on the list.
 */
export const POST = withApiErrors("POST /api/trend-searcher/waitlist", async function POST(request: Request) {
  const limited = await limitEndpoint(request, "waitlist");
  if (limited) return limited;

  const body = await parseBody(request, waitlistSchema);
  if (body instanceof Response) return body;

  const email = body.email.trim().toLowerCase();
  const name = body.name?.trim() || null;
  const interests = [...new Set(body.interests)];

  try {
    await db()
      .insert(waitlistSignup)
      .values({ id: newId(), email, name, interests, source: body.source?.trim() || null })
      .onConflictDoUpdate({
        target: waitlistSignup.email,
        set: {
          name: sql`coalesce(${name}, ${waitlistSignup.name})`,
          interests,
          updatedAt: new Date(),
        },
      });
    return json({ ok: true }, 201);
  } catch {
    securityEvent("waitlist_write_failed");
    return badRequest("Could not join the waitlist");
  }
});

/**
 * Owner-only — every signup, newest first. Send `Authorization: Bearer <WAITLIST_ADMIN_TOKEN>`.
 * Without that secret set, the list is not exposed at all.
 */
export const GET = withApiErrors("GET /api/trend-searcher/waitlist", async function GET(request: Request) {
  const token = getCloudflareContext().env.WAITLIST_ADMIN_TOKEN;
  const sent = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token || token.length < 16 || sent.length !== token.length || !timingSafeEqual(sent, token)) {
    securityEvent("waitlist_list_denied");
    return notFound();
  }

  const rows = await db().select().from(waitlistSignup).orderBy(desc(waitlistSignup.createdAt));
  const signups: WaitlistSignup[] = rows.map((r) => ({
    id: r.id,
    email: r.email,
    name: r.name,
    interests: r.interests as WaitlistSignup["interests"],
    source: r.source,
    createdAt: r.createdAt.toISOString(),
  }));
  return json({ signups });
});

/** Compares two equal-length strings without an early exit. */
function timingSafeEqual(a: string, b: string) {
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
