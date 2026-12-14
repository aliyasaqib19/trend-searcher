import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

/**
 * WaitlistSignup — an email that joined the Trend Searcher waitlist on the
 * landing page. One row per email (lower-cased).
 */
export const waitlistSignup = sqliteTable("waitlist_signup", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  name: text("name"),
  /** TREND_CATEGORIES keys, JSON string array. */
  interests: text("interests", { mode: "json" }).$type<string[]>().notNull().default([]),
  source: text("source"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull().default(sql`(unixepoch())`),
});
