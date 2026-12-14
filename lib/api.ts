import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";
import type { z } from "zod";

import * as schema from "@/lib/db/schema";
import { boundedBody, JSON_BODY_LIMIT, PRIVATE_CACHE } from "@/lib/http-security";

/** Drizzle client bound to D1 — must be called inside a request. */
export function db() {
  const { env } = getCloudflareContext();
  return drizzle(env.DB, { schema });
}

export const json = <T>(data: T, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": PRIVATE_CACHE } });

export const badRequest = (message: string, details?: unknown) => json({ error: message, details }, 400);

export const notFound = (message = "Not found") => json({ error: message }, 404);

/** Parse+validate a JSON body. Returns a 400 Response on failure. */
export async function parseBody<S extends z.ZodType>(request: Request, input: S): Promise<z.infer<S> | Response> {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ error: "Expected application/json" }, 415);
  }
  let raw: unknown;
  try {
    const bytes = await boundedBody(request, JSON_BODY_LIMIT);
    if (bytes instanceof Response) return bytes;
    raw = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return badRequest("Body must be valid JSON");
  }
  const result = input.safeParse(raw);
  if (!result.success) return badRequest("Validation failed", result.error.issues);
  return result.data;
}

export const newId = () => crypto.randomUUID();
