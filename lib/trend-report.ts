import "server-only";

import { isFullCountry, type CountryCode, type TrendConfidence, type TrendLabel, type TrendReport, type TrendingTopic } from "@/lib/trend-searcher";

/**
 * Trend Searcher prototype — builds a live report from free public sources.
 *
 * Sources (no API keys):
 * - Wikipedia search            → resolves a free-text query to an article
 * - Wikimedia monthly pageviews → 24 months of public interest
 * - Hacker News (Algolia)       → recent tech/startup discussion
 *
 * Google Trends has no free official API and is deliberately not used here.
 */

const UA = "TrendSearcherPrototype/0.1 (https://axonill.com)";
const TIMEOUT_MS = 8000;
const MONTHS = 24;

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

const clamp = (n: number, lo = 0, hi = 100) => Math.min(hi, Math.max(lo, n));
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const avg = (xs: number[]) => (xs.length ? sum(xs) / xs.length : 0);
const pad = (n: number) => String(n).padStart(2, "0");
const wikiUrl = (title: string) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, "_"))}`;

/** Maps a change onto 0–100, log-shaped: -50% → 0, 0% → 50, +100% → 100. */
const changeToScore = (pct: number) => clamp(50 + 50 * Math.log2(1 + Math.max(-0.5, pct)));

type WikiSearch = { query?: { search?: { title: string; snippet: string }[]; searchinfo?: { suggestion?: string } } };
type Pageviews = { items?: { timestamp: string; views: number }[] };
type HnSearch = { nbHits?: number; hits?: { title?: string; url?: string; objectID: string; created_at_i: number }[] };

const stripTags = (s: string) =>
  s.replace(/<[^>]+>/g, "").replace(/&quot;/g, '"').replace(/&amp;/g, "&").replace(/&#039;/g, "'").replace(/\s+/g, " ").trim();

async function searchWikipedia(q: string) {
  const data = await getJson<WikiSearch>(
    `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=6&srinfo=suggestion&format=json&origin=*`
  );
  return {
    results: (data?.query?.search ?? []).map((r) => ({ title: r.title, snippet: stripTags(r.snippet) })),
    suggestion: data?.query?.searchinfo?.suggestion ?? null,
  };
}

/** The last MONTHS complete months as API timestamps. */
function monthWindow() {
  const now = new Date();
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0)); // last day of previous month
  const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - (MONTHS - 1), 1));
  const fmt = (d: Date) => `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}00`;
  return { start, from: fmt(start), to: fmt(end) };
}

/** Last MONTHS complete months, oldest first, with zero-filled gaps. */
async function monthlyViews(title: string) {
  const { start, from, to } = monthWindow();
  const article = encodeURIComponent(title.replace(/ /g, "_"));
  const data = await getJson<Pageviews>(
    `https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user/${article}/monthly/${from}/${to}`
  );
  const byMonth = new Map((data?.items ?? []).map((i) => [i.timestamp.slice(0, 6), i.views]));
  return Array.from({ length: MONTHS }, (_, i) => {
    const d = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + i, 1));
    const key = `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}`;
    return { month: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`, views: byMonth.get(key) ?? 0 };
  });
}

/** The same link is often posted more than once; keep the first of each. */
function uniqueByUrl<T extends { url: string }>(items: T[]) {
  const seen = new Set<string>();
  return items.filter((i) => !seen.has(i.url) && !!seen.add(i.url));
}

/**
 * All of English Wikipedia's readers per month. Overall readership is falling
 * (people get answers from search and AI instead), so a topic's growth is
 * measured against this baseline — otherwise everything looks like it's cooling.
 */
let baseline: { at: number; views: Promise<number[] | null> } | null = null;
function wikipediaBaseline(): Promise<number[] | null> {
  if (baseline && Date.now() - baseline.at < 6 * 60 * 60 * 1000) return baseline.views;
  const { from, to } = monthWindow();
  const views = getJson<Pageviews>(
    `https://wikimedia.org/api/rest_v1/metrics/pageviews/aggregate/en.wikipedia/all-access/user/monthly/${from}/${to}`
  ).then((d) => {
    const v = (d?.items ?? []).map((i) => i.views);
    return v.length === MONTHS ? v : null;
  });
  baseline = { at: Date.now(), views };
  views.then((v) => { if (!v) baseline = null; });
  return views;
}

async function hackerNews(q: string) {
  const since = Math.floor(Date.now() / 1000) - 90 * 86400;
  const data = await getJson<HnSearch>(
    `https://hn.algolia.com/api/v1/search?query=${encodeURIComponent(q)}&tags=story&typoTolerance=false&numericFilters=${encodeURIComponent(`created_at_i>${since}`)}&hitsPerPage=3`
  );
  if (!data) return null;
  return {
    mentions: data.nbHits ?? 0,
    stories: uniqueByUrl(
      (data.hits ?? [])
        .filter((h) => h.title)
        .map((h) => ({ title: h.title as string, url: h.url || `https://news.ycombinator.com/item?id=${h.objectID}` }))
    ),
  };
}

function labelFor(score: number, growth: number): TrendLabel {
  // A clear fall over the year is "Cooling" whatever the buzz says.
  if (growth <= -0.25) return "Cooling";
  if (score >= 72 && growth > 0.25) return "Rising fast";
  if (score >= 58 && growth > 0) return "Rising";
  if (score >= 42) return "Steady";
  return "Cooling";
}

const OUTLOOK: Record<TrendLabel, string> = {
  "Rising fast": "Likely to keep growing over the next few months",
  Rising: "Likely to grow, at a moderate pace",
  Steady: "Likely to hold roughly where it is",
  Cooling: "Interest is fading — likely to keep slowing",
};

/**
 * Words people add to a search that aren't the topic itself ("BS Data Science
 * scope in Pakistan" → "Data Science"). Encyclopedia search matches them
 * literally and drifts to the wrong article.
 */
const QUALIFIERS =
  /\b(bs|bsc|ba|ms|msc|ma|mba|phd|mphil|adp|degree|degrees|course|courses|diploma|scope|future|career|careers|jobs?|salary|trend|trends|trending|in pakistan|pakistan|pk|20\d\d)\b/gi;

export const topicOf = (q: string) => q.replace(QUALIFIERS, " ").replace(/\s+/g, " ").trim() || q;

const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length > 2);

export async function buildReport(q: string): Promise<TrendReport> {
  const topic = topicOf(q);
  const [wiki, hn] = await Promise.all([searchWikipedia(topic), hackerNews(topic)]);
  // An exact title wins ("AI agents" → "AI agent"); then Wikipedia's own top hit
  // if it shares a word with the topic; then any hit that does; then the top hit.
  const want = words(topic);
  const norm = (t: string) => t.toLowerCase().replace(/s$/, "");
  const shares = (t: string) => words(t).some((w) => want.includes(w));
  const results = wiki.results;
  const top =
    results.find((r) => norm(r.title) === norm(topic)) ??
    (results[0] && shares(results[0].title) ? results[0] : results.find((r) => shares(r.title))) ??
    results[0];

  const related = wiki.results.filter((r) => r !== top).slice(0, 5).map((r) => r.title);
  const suggestions = [wiki.suggestion, ...related].filter((s): s is string => !!s);

  if (!top) {
    // Only offer the spelling suggestion if it actually leads somewhere, and
    // always offer today's trending topics so nobody leaves empty-handed.
    const [checked, trending] = await Promise.all([
      wiki.suggestion ? searchWikipedia(wiki.suggestion) : null,
      trendingToday(6),
    ]);
    return {
      status: "not_found",
      query: q,
      suggestions: checked?.results.length ? [wiki.suggestion as string] : [],
      trending: trending.map((t) => t.title),
      generatedAt: new Date().toISOString(),
    };
  }

  const [series, base] = await Promise.all([monthlyViews(top.title), wikipediaBaseline()]);
  const views = series.map((s) => s.views);
  const last3 = views.slice(-3), yearAgo3 = views.slice(-15, -12), prev3 = views.slice(-4, -1);
  const lastMonth = views[views.length - 1];
  const total12 = sum(views.slice(-12));

  const rawGrowth = avg(yearAgo3) > 0 ? avg(last3) / avg(yearAgo3) - 1 : avg(last3) > 0 ? 1 : 0;
  const rawMomentum = avg(prev3) > 0 ? lastMonth / avg(prev3) - 1 : 0;

  // Relative to all of English Wikipedia (see wikipediaBaseline).
  const baseGrowth = base ? avg(base.slice(-3)) / avg(base.slice(-15, -12)) - 1 : 0;
  const baseMomentum = base ? base[base.length - 1] / avg(base.slice(-4, -1)) - 1 : 0;
  const growth = (1 + rawGrowth) / (1 + baseGrowth) - 1;
  const momentum = (1 + rawMomentum) / (1 + baseMomentum) - 1;

  // Stability: share of the last 12 month-on-month moves that went up, damped by volatility.
  const recent = views.slice(-13);
  const ups = recent.slice(1).filter((v, i) => v >= recent[i]).length / 12;
  const mean12 = avg(views.slice(-12));
  const cv = mean12 > 0 ? Math.sqrt(avg(views.slice(-12).map((v) => (v - mean12) ** 2))) / mean12 : 1;
  const stabilityScore = clamp(100 * (0.7 * ups + 0.3 * (1 - Math.min(1, cv))));

  // Buzz: HN stories in the last 90 days (log scale, 300+ ≈ 100).
  const buzzScore = hn ? clamp((Math.log10(1 + hn.mentions) / Math.log10(301)) * 100) : 50;
  // Level: monthly views on a log scale (1M+/month ≈ 100).
  const levelScore = clamp((Math.log10(1 + mean12) / 6) * 100);

  const parts = {
    growth: Math.round(changeToScore(growth)),
    momentum: Math.round(changeToScore(momentum)),
    buzz: Math.round(buzzScore),
    stability: Math.round(stabilityScore),
    level: Math.round(levelScore),
  };
  const score = Math.round(
    0.35 * parts.growth + 0.2 * parts.momentum + 0.2 * parts.buzz + 0.15 * parts.stability + 0.1 * parts.level
  );
  const label = labelFor(score, growth);

  const monthsWithData = views.filter((v) => v > 0).length;
  const confidence: TrendConfidence =
    monthsWithData >= 22 && mean12 >= 3000 && hn ? "High" : monthsWithData >= 15 && mean12 >= 300 ? "Medium" : "Low";

  const sources = [
    { name: "Wikipedia article", url: wikiUrl(top.title), detail: `Matched “${top.title}”` },
    {
      name: "Wikimedia pageviews",
      url: `https://pageviews.wmcloud.org/?pages=${encodeURIComponent(top.title.replace(/ /g, "_"))}&project=en.wikipedia.org&range=latest-730`,
      detail: `${total12.toLocaleString("en-US")} views in the last 12 months`,
    },
    ...(hn
      ? [{
          name: "Hacker News",
          url: `https://hn.algolia.com/?q=${encodeURIComponent(topic)}&dateRange=pastYear&type=story`,
          detail: `${hn.mentions.toLocaleString("en-US")} stories in the last 90 days`,
        }]
      : []),
  ];

  return {
    status: "ok",
    query: q,
    title: top.title,
    summary: top.snippet,
    series,
    score,
    parts,
    label,
    growthPct: Math.round(growth * 100),
    momentumPct: Math.round(momentum * 100),
    baselineGrowthPct: base ? Math.round(baseGrowth * 100) : null,
    outlook: OUTLOOK[label],
    confidence,
    headlines: hn?.stories ?? [],
    sources,
    related,
    suggestions,
    generatedAt: new Date().toISOString(),
  };
}

/** Site pages and adult-site titles that top the daily list but are not trends. */
const SKIP = /^(Main_Page|Special:|Wikipedia:|Portal:|File:|Help:|Talk:|Category:|Template:|User:|Deaths_in_|List_of_|\.xxx|XXX|Pornhub|XHamster|XVideos|OnlyFans)/i;

/** Most-read English Wikipedia articles yesterday — the "Trending today" list. */
export async function trendingToday(limit = 12): Promise<TrendingTopic[]> {
  const d = new Date(Date.now() - 86400_000);
  type Top = { items?: { articles?: { article: string; views: number }[] }[] };
  let data = await getJson<Top>(
    `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}`
  );
  if (!data?.items?.length) {
    const d2 = new Date(Date.now() - 2 * 86400_000);
    data = await getJson<Top>(
      `https://wikimedia.org/api/rest_v1/metrics/pageviews/top/en.wikipedia/all-access/${d2.getUTCFullYear()}/${pad(d2.getUTCMonth() + 1)}/${pad(d2.getUTCDate())}`
    );
  }
  return (data?.items?.[0]?.articles ?? [])
    .filter((a) => !SKIP.test(a.article))
    .slice(0, limit)
    .map((a) => ({ title: a.article.replace(/_/g, " "), views: a.views, source: "wikipedia" as const }));
}

const decode = (t: string) =>
  t
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .trim();
const tag = (xml: string, name: string) => decode(xml.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1] ?? "");

/**
 * Today's rising Google searches in one country, from the public Google Trends RSS
 * feed (no key). Each item has an approximate search count and the news story behind it.
 */
async function googleTrending(country: string): Promise<TrendingTopic[]> {
  try {
    const res = await fetch(`https://trends.google.com/trending/rss?geo=${country}`, {
      headers: { "User-Agent": UA, Accept: "application/rss+xml, application/xml" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, item]) => {
      const title = tag(item, "title");
      const news = item.match(/<ht:news_item>([\s\S]*?)<\/ht:news_item>/)?.[1];
      const searches = tag(item, "ht:approx_traffic");
      return {
        title: title.charAt(0).toUpperCase() + title.slice(1),
        source: "google" as const,
        ...(searches ? { searches } : {}),
        ...(news
          ? { news: { title: tag(news, "ht:news_item_title"), url: tag(news, "ht:news_item_url"), source: tag(news, "ht:news_item_source") } }
          : {}),
      };
    }).filter((t) => t.title);
  } catch {
    return [];
  }
}

/** Main pages of the larger Wikipedias, which top every country's list. */
const MAIN_PAGES = new Set([
  "Main_Page", "Strona_główna", "Pagina_principale", "Portada", "Página_principal", "Hauptseite", "Huvudsida",
  "Forside", "Etusivu", "Hlavní_strana", "Kezdőlap", "Pagina_principală", "Κύρια_Σελίδα", "Главна_страна",
  "Главная_страница", "Заглавная_страница", "Головна_сторінка", "עמוד_ראשי", "الصفحة_الرئيسة", "大门", "首页",
  "メインページ", "대문", "หน้าหลัก", "Hoofdpagina", "Accueil_principal", "Wikipedia", "Trang_Chính",
  "Halaman_Utama", "Laman_Utama", "मुखपृष्ठ", "Glavna_stranica", "Hlavná_stránka", "Pagrindinis_puslapis",
]);

/**
 * What one country is into right now. Pakistan, the UK and the USA get today's Google
 * searches first, then what they read most on Wikipedia (Wikimedia does not publish
 * Pakistan, so Pakistan is Google only). Other countries get Wikipedia's latest day
 * (1–2 days old), or Google when Wikimedia withholds the country.
 */
const countryCache = new Map<string, { at: number; list: Promise<TrendingTopic[]> }>();
export function trendingIn(country: CountryCode, limit = 12): Promise<TrendingTopic[]> {
  if (country === "WW") return trendingToday(limit);
  const hit = countryCache.get(country);
  // Full countries refresh every 30 minutes (Google updates through the day); the rest every 3 hours.
  const ttl = isFullCountry(country) ? 30 * 60 * 1000 : 3 * 60 * 60 * 1000;
  if (hit && Date.now() - hit.at < ttl) return hit.list;

  const list = (async () => {
    if (isFullCountry(country)) {
      const [google, wiki] = await Promise.all([googleTrending(country), wikipediaIn(country, limit)]);
      const seen = new Set(google.map((g) => g.title.toLowerCase()));
      return [...google, ...wiki.filter((w) => !seen.has(w.title.toLowerCase()))].slice(0, Math.max(limit, google.length + 6));
    }
    const wiki = await wikipediaIn(country, limit);
    return wiki.length ? wiki : (await googleTrending(country)).slice(0, limit);
  })();
  countryCache.set(country, { at: Date.now(), list });
  list.then((l) => { if (!l.length) countryCache.delete(country); }, () => countryCache.delete(country));
  return list;
}

async function wikipediaIn(country: CountryCode, limit: number): Promise<TrendingTopic[]> {
  type Top = { items?: { articles?: { article: string; project: string; views_ceil: number }[] }[] };
  for (const back of [1, 2, 3]) {
    const d = new Date(Date.now() - back * 86400_000);
    const data = await getJson<Top>(
      `https://wikimedia.org/api/rest_v1/metrics/pageviews/top-per-country/${country}/all-access/${d.getUTCFullYear()}/${pad(d.getUTCMonth() + 1)}/${pad(d.getUTCDate())}`
    );
    const articles = data?.items?.[0]?.articles;
    if (!articles?.length) continue;
    return articles
      .filter((a) => a.project.endsWith(".wikipedia") && !a.article.includes(":") && !SKIP.test(a.article) && !MAIN_PAGES.has(a.article))
      .slice(0, limit)
      .map((a) => {
        const lang = a.project.split(".")[0];
        const title = a.article.replace(/_/g, " ");
        return lang === "en"
          ? { title, views: a.views_ceil, source: "wikipedia" as const }
          : { title, views: a.views_ceil, source: "wikipedia" as const, lang, url: `https://${a.project}.org/wiki/${encodeURIComponent(a.article)}` };
      });
  }
  return [];
}

/* ------------------------------ isolate cache ----------------------------- */

const TTL_MS = 6 * 60 * 60 * 1000;
const MAX_ENTRIES = 300;
const cache = new Map<string, { at: number; report: Promise<TrendReport> }>();

/**
 * buildReport with a 6-hour in-memory cache per Worker isolate, so a category
 * page (six topics) and repeat searches don't refetch the same public data.
 * Failed builds are not kept.
 */
export function getReport(q: string): Promise<TrendReport> {
  const key = q.trim().toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.report;

  const report = buildReport(q);
  cache.set(key, { at: Date.now(), report });
  report.catch(() => cache.delete(key));
  if (cache.size > MAX_ENTRIES) cache.delete(cache.keys().next().value as string);
  return report;
}
