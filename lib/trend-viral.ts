import { getCloudflareContext } from "@opennextjs/cloudflare";

import type { ViralItem, ViralPlatform, ViralResult } from "@/lib/trend-searcher";

/**
 * Popular videos, posts and stories about a topic, from public sources that
 * need no account: Dailymotion (most viewed), Bluesky (top posts), Hacker News
 * (top stories). YouTube (most viewed) is added when YOUTUBE_API_KEY is set.
 * TikTok, Instagram, X and Facebook offer no open search, so the page links
 * out to their own search instead of copying their content.
 */

const UA = "TrendSearcherPrototype/0.1 (https://axonill.com)";
const TIMEOUT_MS = 8000;

async function getJson<T>(url: string): Promise<T | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

const fold = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** True when the topic appears as a whole phrase (words in order, on word boundaries). */
function mentions(text: string, q: string) {
  const words = fold(q).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  if (words.length === 0) return false;
  const phrase = words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("[^\\p{L}\\p{N}]+");
  return new RegExp(`(^|[^\\p{L}\\p{N}])${phrase}($|[^\\p{L}\\p{N}])`, "u").test(fold(text));
}

const decode = (s: string) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");

async function youtube(q: string, key: string): Promise<ViralItem[]> {
  type Search = { items?: { id: { videoId?: string } }[] };
  type Videos = {
    items?: {
      id: string;
      snippet: { title: string; channelTitle: string; publishedAt: string; thumbnails?: { medium?: { url: string } } };
      statistics: { viewCount?: string };
    }[];
  };
  const s = await getJson<Search>(
    `https://www.googleapis.com/youtube/v3/search?part=id&type=video&order=viewCount&maxResults=10&q=${encodeURIComponent(q)}&key=${key}`
  );
  const ids = (s?.items ?? []).map((i) => i.id.videoId).filter(Boolean).join(",");
  if (!ids) return [];
  const v = await getJson<Videos>(`https://www.googleapis.com/youtube/v3/videos?part=snippet,statistics&id=${ids}&key=${key}`);
  return (v?.items ?? []).map((x) => ({
    platform: "youtube" as const,
    kind: "video" as const,
    title: decode(x.snippet.title),
    url: `https://www.youtube.com/watch?v=${x.id}`,
    author: x.snippet.channelTitle,
    metric: Number(x.statistics.viewCount ?? 0),
    metricLabel: "views" as const,
    date: x.snippet.publishedAt,
    thumbnail: x.snippet.thumbnails?.medium?.url,
  }));
}

async function dailymotion(q: string): Promise<ViralItem[]> {
  type Res = {
    list?: { id: string; title: string; views_total: number; "owner.screenname": string; created_time: number; thumbnail_360_url?: string }[];
  };
  const d = await getJson<Res>(
    `https://api.dailymotion.com/videos?search=${encodeURIComponent(q)}&sort=visited&limit=30&fields=id,title,views_total,owner.screenname,created_time,thumbnail_360_url`
  );
  return (d?.list ?? [])
    .filter((x) => mentions(x.title, q))
    .slice(0, 6)
    .map((x) => ({
      platform: "dailymotion" as const,
      kind: "video" as const,
      title: x.title,
      url: `https://www.dailymotion.com/video/${x.id}`,
      author: x["owner.screenname"],
      metric: x.views_total,
      metricLabel: "views" as const,
      date: new Date(x.created_time * 1000).toISOString(),
      thumbnail: x.thumbnail_360_url,
    }));
}

async function bluesky(q: string): Promise<ViralItem[]> {
  type Res = {
    posts?: { uri: string; author: { handle: string; displayName?: string }; record: { text?: string; createdAt?: string }; likeCount?: number; indexedAt: string }[];
  };
  const d = await getJson<Res>(`https://api.bsky.app/xrpc/app.bsky.feed.searchPosts?q=${encodeURIComponent(q)}&sort=top&limit=25`);
  return (d?.posts ?? [])
    .filter((p) => (p.likeCount ?? 0) >= 5 && mentions(p.record.text ?? "", q))
    .sort((a, b) => (b.likeCount ?? 0) - (a.likeCount ?? 0))
    .slice(0, 5)
    .map((p) => ({
      platform: "bluesky" as const,
      kind: "post" as const,
      title: (p.record.text ?? "").replace(/\s+/g, " ").trim().slice(0, 220),
      url: `https://bsky.app/profile/${p.author.handle}/post/${p.uri.split("/").pop()}`,
      author: p.author.displayName || p.author.handle,
      metric: p.likeCount ?? 0,
      metricLabel: "likes" as const,
      date: p.record.createdAt ?? p.indexedAt,
    }));
}

async function hackerNews(q: string): Promise<ViralItem[]> {
  type Res = { hits?: { objectID: string; title: string; url?: string; author: string; points: number; created_at: string }[] };
  const d = await getJson<Res>(
    `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=story&typoTolerance=false&numericFilters=points%3E30&hitsPerPage=20`
  );
  return (d?.hits ?? [])
    .filter((h) => mentions(h.title, q))
    .slice(0, 4)
    .map((h) => ({
      platform: "hackernews" as const,
      kind: "story" as const,
      title: h.title,
      url: `https://news.ycombinator.com/item?id=${h.objectID}`,
      author: h.author,
      metric: h.points,
      metricLabel: "points" as const,
      date: h.created_at,
    }));
}

function youtubeKey(): string | undefined {
  try {
    return getCloudflareContext().env.YOUTUBE_API_KEY || undefined;
  } catch {
    return undefined;
  }
}

export async function buildViral(q: string): Promise<ViralResult> {
  const key = youtubeKey();
  const jobs: [ViralPlatform, Promise<ViralItem[]>][] = [
    ["dailymotion", dailymotion(q)],
    ["bluesky", bluesky(q)],
    ["hackernews", hackerNews(q)],
  ];
  if (key) jobs.unshift(["youtube", youtube(q, key)]);
  const settled = await Promise.all(jobs.map(([, p]) => p.catch(() => [] as ViralItem[])));
  return {
    query: q,
    items: settled.flat(),
    checked: jobs.map(([name]) => name),
    youtubeEnabled: Boolean(key),
  };
}

const TTL_MS = 6 * 60 * 60 * 1000;
const cache = new Map<string, { at: number; result: Promise<ViralResult> }>();

/** buildViral with a 6-hour in-memory cache per Worker isolate. */
export function getViral(q: string): Promise<ViralResult> {
  const key = q.trim().toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.result;
  const result = buildViral(q);
  cache.set(key, { at: Date.now(), result });
  result.catch(() => cache.delete(key));
  if (cache.size > 300) cache.delete(cache.keys().next().value as string);
  return result;
}
