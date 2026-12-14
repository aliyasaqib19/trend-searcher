import { z } from "zod";

/**
 * Trend Searcher — Axonill's trends product (pre-launch).
 *
 * The categories are shared by the landing page, the waitlist API and the admin
 * waitlist view, so a signup's `interests` always use these exact keys.
 */
export const TREND_CATEGORIES = [
  { key: "education", label: "Education & careers" },
  { key: "business", label: "Business & startups" },
  { key: "tech", label: "Tech & AI" },
  { key: "fashion", label: "Fashion & beauty" },
  { key: "sports", label: "Sports" },
  { key: "crypto", label: "Crypto narratives" },
  { key: "entertainment", label: "Entertainment" },
  { key: "travel", label: "Travel" },
  { key: "food", label: "Food" },
  { key: "health", label: "Health & fitness" },
] as const;

export type TrendCategoryKey = (typeof TREND_CATEGORIES)[number]["key"];

const CATEGORY_KEYS = TREND_CATEGORIES.map((c) => c.key) as [
  TrendCategoryKey,
  ...TrendCategoryKey[],
];

export const categoryLabel = (key: string) =>
  TREND_CATEGORIES.find((c) => c.key === key)?.label ?? key;

/** Public waitlist form body. */
export const waitlistSchema = z.object({
  email: z.email().max(254),
  name: z.string().trim().max(120).optional(),
  interests: z.array(z.enum(CATEGORY_KEYS)).max(TREND_CATEGORIES.length).default([]),
  /** Where the visitor came from, e.g. "instagram" (from ?ref= / utm_source). */
  source: z.string().trim().max(60).optional(),
});

export type WaitlistInput = z.infer<typeof waitlistSchema>;

export type WaitlistSignup = {
  id: string;
  email: string;
  name: string | null;
  interests: TrendCategoryKey[];
  source: string | null;
  createdAt: string;
};

/* ------------------------------ live report ------------------------------- */

export type TrendLabel = "Rising fast" | "Rising" | "Steady" | "Cooling";
export type TrendConfidence = "High" | "Medium" | "Low";

export type TrendReport =
  | {
      status: "ok";
      query: string;
      /** The Wikipedia article the query resolved to. */
      title: string;
      summary: string;
      /** Monthly English-Wikipedia pageviews, oldest first (YYYY-MM). */
      series: { month: string; views: number }[];
      /** Trend Score 0–100 and its five 0–100 signals. */
      score: number;
      parts: { growth: number; momentum: number; buzz: number; stability: number; level: number };
      label: TrendLabel;
      /** Last 3 months vs the same 3 months a year earlier, in %, relative to Wikipedia overall. */
      growthPct: number;
      /** Last month vs the 3 months before it, in %. */
      momentumPct: number;
      /**
       * How all of English Wikipedia's readership moved over the same year, in %.
       * growthPct and momentumPct are already relative to it; null if unavailable.
       */
      baselineGrowthPct: number | null;
      outlook: string;
      confidence: TrendConfidence;
      headlines: { title: string; url: string }[];
      sources: { name: string; url: string; detail: string }[];
      related: string[];
      suggestions: string[];
      generatedAt: string;
    }
  | { status: "not_found"; query: string; suggestions: string[]; trending: string[]; generatedAt: string };

/** `lang` is set when the topic comes from a non-English Wikipedia (e.g. "pl"); `url` opens that article. */
/**
 * One item in a country's trending list. Google Trends items carry `searches`
 * (e.g. "2000+") and a news link; Wikipedia items carry `views`.
 */
export type TrendingTopic = {
  title: string;
  views?: number;
  searches?: string;
  source: "google" | "wikipedia";
  lang?: string;
  url?: string;
  news?: { title: string; url: string; source: string };
};

/* ------------------------------ category pages ---------------------------- */

export const isCategoryKey = (k: string): k is TrendCategoryKey => TREND_CATEGORIES.some((c) => c.key === k);

/**
 * Hand-picked topics shown on each category page. Each is resolved and scored
 * live, exactly like a search on /explore, so the two pages always agree.
 */
export const CATEGORY_TOPICS: Record<TrendCategoryKey, string[]> = {
  education: ["Data science", "Computer security", "Software engineering", "Nursing", "Psychology", "Accounting"],
  business: ["Ghost kitchen", "Drop shipping", "E-commerce", "Solar power", "Electric vehicle", "Franchising"],
  tech: ["AI agent", "Large language model", "Quantum computing", "Rust (programming language)", "Vibe coding", "Humanoid robot"],
  fashion: ["Quiet luxury", "Athleisure", "Streetwear", "Vintage clothing", "Modest fashion", "Sustainable fashion"],
  sports: ["Padel", "Pickleball", "Formula One", "Esports", "Mixed martial arts", "Cricket"],
  crypto: ["Bitcoin", "Ethereum", "Solana", "Stablecoin", "Memecoin", "Tokenization (finance)"],
  entertainment: ["K-pop", "Anime", "Podcast", "Video game", "Stand-up comedy", "Webtoon"],
  travel: ["Digital nomad", "Ecotourism", "Hunza Valley", "Skardu", "Umrah", "Backpacking (travel)"],
  food: ["Matcha", "Plant-based diet", "Intermittent fasting", "Air fryer", "Korean cuisine", "Specialty coffee"],
  health: ["Pilates", "Creatine", "Semaglutide", "Running", "Yoga", "Mental health"],
};

/** One row on a category page. `null` fields mean the topic could not be scored right now. */
export type TopicSummary = {
  query: string;
  title: string | null;
  score: number | null;
  label: TrendLabel | null;
  growthPct: number | null;
  points: number[];
};

/* -------------------------------- countries ------------------------------- */

/**
 * Countries for the trending filter. Wikimedia publishes per-country top
 * articles only where it is safe for readers; Pakistan, the UAE, Saudi Arabia,
 * Bangladesh, Turkey and Egypt are withheld, so they are listed as coming at
 * launch. Lists include every language edition of Wikipedia, so most countries
 * show topics in their own language.
 */
/**
 * Countries in the filter. Pakistan, the UK and the USA are "full": today's Google
 * Trends searches plus Wikipedia readership, refreshed through the day. The rest
 * are labelled "not fully updated": one day-old source only.
 */
export const TREND_COUNTRIES = [
  { code: "PK", name: "Pakistan", full: true },
  { code: "GB", name: "United Kingdom", full: true },
  { code: "US", name: "United States", full: true },
  { code: "WW", name: "Worldwide" },
  { code: "AR", name: "Argentina" },
  { code: "AU", name: "Australia" },
  { code: "AT", name: "Austria" },
  { code: "BD", name: "Bangladesh" },
  { code: "BE", name: "Belgium" },
  { code: "BR", name: "Brazil" },
  { code: "CA", name: "Canada" },
  { code: "CL", name: "Chile" },
  { code: "CO", name: "Colombia" },
  { code: "CZ", name: "Czechia" },
  { code: "DK", name: "Denmark" },
  { code: "EG", name: "Egypt" },
  { code: "FI", name: "Finland" },
  { code: "FR", name: "France" },
  { code: "DE", name: "Germany" },
  { code: "GR", name: "Greece" },
  { code: "HU", name: "Hungary" },
  { code: "IN", name: "India" },
  { code: "ID", name: "Indonesia" },
  { code: "IE", name: "Ireland" },
  { code: "IL", name: "Israel" },
  { code: "IT", name: "Italy" },
  { code: "JP", name: "Japan" },
  { code: "MY", name: "Malaysia" },
  { code: "MX", name: "Mexico" },
  { code: "NL", name: "Netherlands" },
  { code: "NZ", name: "New Zealand" },
  { code: "NO", name: "Norway" },
  { code: "PH", name: "Philippines" },
  { code: "PL", name: "Poland" },
  { code: "RO", name: "Romania" },
  { code: "SA", name: "Saudi Arabia" },
  { code: "RS", name: "Serbia" },
  { code: "SG", name: "Singapore" },
  { code: "ZA", name: "South Africa" },
  { code: "KR", name: "South Korea" },
  { code: "ES", name: "Spain" },
  { code: "SE", name: "Sweden" },
  { code: "CH", name: "Switzerland" },
  { code: "TW", name: "Taiwan" },
  { code: "TH", name: "Thailand" },
  { code: "TR", name: "Turkey" },
  { code: "UA", name: "Ukraine" },
  { code: "AE", name: "United Arab Emirates" },
] as const satisfies readonly { code: string; name: string; full?: boolean }[];

export type CountryCode = (typeof TREND_COUNTRIES)[number]["code"];

export const isCountryCode = (c: string): c is CountryCode => TREND_COUNTRIES.some((x) => x.code === c);
export const FULL_COUNTRIES = ["PK", "GB", "US"] as const;
export type FullCountry = (typeof FULL_COUNTRIES)[number];
export const isFullCountry = (c: string): c is FullCountry => (FULL_COUNTRIES as readonly string[]).includes(c);

/**
 * Topics for each category in the three full-data countries, so a category page and
 * its card show what that country follows. Scores still come from each topic's
 * worldwide Wikipedia readership; other countries use CATEGORY_TOPICS.
 */
export const COUNTRY_CATEGORY_TOPICS: Record<FullCountry, Record<TrendCategoryKey, string[]>> = {
  PK: {
    education: ["Lahore University of Management Sciences", "National University of Sciences and Technology (Pakistan)", "Central Superior Services", "Higher Education Commission (Pakistan)", "Aga Khan University", "Medical College Admission Test"],
    business: ["Pakistan Stock Exchange", "Daraz", "China–Pakistan Economic Corridor", "Economy of Pakistan", "Freelancer", "Solar power in Pakistan"],
    tech: ["Information technology in Pakistan", "Starlink", "ChatGPT", "Telecommunications in Pakistan", "Arfa Software Technology Park", "5G"],
    fashion: ["Hania Aamir", "Lux Style Awards", "Mahira Khan", "Khaadi", "Sana Safinaz", "Shalwar kameez"],
    sports: ["Pakistan Super League", "Babar Azam", "Pakistan national cricket team", "Arshad Nadeem", "Shaheen Afridi", "Pakistan Cricket Board"],
    crypto: ["Bitcoin", "Tether (cryptocurrency)", "Binance", "Ethereum", "Pakistan Crypto Council", "Solana (blockchain platform)"],
    entertainment: ["Fawad Khan", "Mahira Khan", "Kabhi Main Kabhi Tum", "Coke Studio Pakistan", "Atif Aslam", "Hania Aamir"],
    travel: ["Hunza Valley", "Skardu", "Swat District", "Naran", "Fairy Meadows", "Pakistan International Airlines"],
    food: ["Biryani", "Nihari", "Haleem", "Karahi", "Chapli kebab", "Halwa puri"],
    health: ["Sehat Sahulat Program", "Dengue fever", "Polio eradication", "Shaukat Khanum Memorial Cancer Hospital and Research Centre", "Diabetes", "Edhi Foundation"],
  },
  GB: {
    education: ["University of Oxford", "University of Cambridge", "Imperial College London", "GCE Advanced Level", "UCAS", "Student loans in the United Kingdom"],
    business: ["London Stock Exchange", "Revolut", "Monzo", "Bank of England", "Cost-of-living crisis", "Deliveroo"],
    tech: ["Google DeepMind", "Arm Holdings", "Wayve", "Online Safety Act 2023", "Raspberry Pi", "Nothing (company)"],
    fashion: ["Burberry", "London Fashion Week", "Vivienne Westwood", "Primark", "ASOS (retailer)", "Alexander McQueen (brand)"],
    sports: ["Premier League", "Arsenal F.C.", "Liverpool F.C.", "Manchester City F.C.", "England cricket team", "Wimbledon Championships"],
    crypto: ["Bitcoin", "Ethereum", "Coinbase", "Stablecoin", "Financial Conduct Authority", "Tether (cryptocurrency)"],
    entertainment: ["Strictly Come Dancing", "Glastonbury Festival", "Doctor Who", "Adolescence (TV series)", "BBC iPlayer", "Taylor Swift"],
    travel: ["Heathrow Airport", "Edinburgh", "Lake District", "Eurostar", "Cornwall", "Ryanair"],
    food: ["Fish and chips", "Full breakfast", "Greggs", "Sunday roast", "Nando's", "Afternoon tea"],
    health: ["National Health Service", "Semaglutide", "Mental health", "Parkrun", "Junior doctor", "Obesity in the United Kingdom"],
  },
  US: {
    education: ["Harvard University", "Student debt in the United States", "SAT", "Stanford University", "Massachusetts Institute of Technology", "Community college"],
    business: ["Nvidia", "Tesla, Inc.", "New York Stock Exchange", "Federal Reserve", "Tariff", "Amazon (company)"],
    tech: ["OpenAI", "ChatGPT", "Apple Inc.", "SpaceX", "Waymo", "Google Gemini"],
    fashion: ["Met Gala", "New York Fashion Week", "Skims", "Ralph Lauren Corporation", "Nike, Inc.", "Coach New York"],
    sports: ["National Football League", "National Basketball Association", "Super Bowl", "Major League Baseball", "LeBron James", "Caitlin Clark"],
    crypto: ["Bitcoin", "Ethereum", "Coinbase", "Dogecoin", "Solana (blockchain platform)", "Bitcoin exchange-traded fund"],
    entertainment: ["Taylor Swift", "Netflix", "Marvel Cinematic Universe", "Beyoncé", "Grammy Awards", "The Last of Us (TV series)"],
    travel: ["New York City", "Grand Canyon", "Walt Disney World", "Las Vegas", "Hawaii", "Yellowstone National Park"],
    food: ["Hamburger", "Chick-fil-A", "In-N-Out Burger", "Barbecue in the United States", "Pizza", "Starbucks"],
    health: ["Semaglutide", "Medicaid", "Affordable Care Act", "Measles", "Obesity in the United States", "CrossFit"],
  },
};

export const topicsFor = (category: TrendCategoryKey, country: CountryCode) =>
  isFullCountry(country) ? COUNTRY_CATEGORY_TOPICS[country][category] : CATEGORY_TOPICS[category];

/* --------------------------------- viral ---------------------------------- */

export type ViralPlatform = "youtube" | "dailymotion" | "bluesky" | "hackernews";

/** One popular video, post or story about a topic, linking to the original. */
export type ViralItem = {
  platform: ViralPlatform;
  kind: "video" | "post" | "story";
  title: string;
  url: string;
  author: string;
  /** Views for videos, likes for posts, points for stories. */
  metric: number;
  metricLabel: "views" | "likes" | "points";
  /** ISO date. */
  date: string;
  thumbnail?: string;
};

export type ViralResult = {
  query: string;
  items: ViralItem[];
  /** Platforms we read but found nothing on, and ones that need setup. */
  checked: ViralPlatform[];
  youtubeEnabled: boolean;
};

/** Where to keep looking on platforms we can't read yet. Plain search links. */
export const socialSearchLinks = (q: string) => {
  const e = encodeURIComponent(q);
  return [
    { name: "YouTube", url: `https://www.youtube.com/results?search_query=${e}&sp=CAM%253D` },
    { name: "TikTok", url: `https://www.tiktok.com/search?q=${e}` },
    { name: "Instagram", url: `https://www.instagram.com/explore/search/keyword/?q=${e}` },
    { name: "X", url: `https://x.com/search?q=${e}&f=top` },
    { name: "Facebook", url: `https://www.facebook.com/search/videos/?q=${e}` },
    { name: "Reddit", url: `https://www.reddit.com/search/?q=${e}&sort=top&t=year` },
  ];
};
