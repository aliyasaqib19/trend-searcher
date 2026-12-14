<div align="center">

# Trend Searcher

### Every trend. One search.

What's rising in **fashion, sports, education, business, tech and crypto**, with the numbers and the sources behind every one of them.

**Live data** · **Pakistan, UK & USA** · **41 countries** · **No guesses, only sources**

Powered by **[Axonill](https://axonill.com)**

<br />

![Trend Searcher landing: the glowing TRENDS dome](docs/screenshots/hero.png)

</div>

---

## What it does

Type anything: a degree, a sport, a celebrity, a business idea, a coin. In seconds you get a **Trend Score from 0 to 100**, a two-year chart, whether it is **Rising, Steady or Cooling**, and every source the number came from.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/phone.png" alt="Fast. Real. Free. with the live phone preview" /></td>
    <td width="50%"><img src="docs/screenshots/globe.png" alt="Dotted world globe: 41 countries, 3 with live Google searches" /></td>
  </tr>
  <tr>
    <td align="center"><b>Fast. Real. Free.</b><br />A live Trend Score, in your pocket</td>
    <td align="center"><b>Trends across the world</b><br />41 countries, live Google searches for Pakistan, UK and USA</td>
  </tr>
</table>

## Features

| | |
|---|---|
| 🔎 **Search any trend** | A live report for any topic: score, label, 24-month chart, one-month and one-year change |
| 🌍 **Country filter** | 41 countries. Pakistan, the UK and the USA get the full set of sources, updated daily |
| 🗂️ **10 categories** | Education, business, tech & AI, fashion & beauty, sports, crypto, travel, food, entertainment, health. Each has hand-picked topics per country |
| 🔥 **Viral & talked about** | The most-watched videos, most-shared posts and top stories for a topic, with one-tap links to TikTok, Instagram, X, Facebook and Reddit |
| 📈 **Crypto narratives** | A live 30-day Bitcoin chart. Information only, never financial advice |
| ✉️ **Waitlist** | Email sign-ups stored in Cloudflare D1, rate-limited and private |
| 🌗 **Light & dark** | An editorial look (paper, ink, one deep green) with glowing dark openers |
| ♿ **Accessible motion** | Every animation switches off under "reduce motion" |

## A look inside

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/explore.png" alt="Explore: a live report for Psychology" /></td>
    <td width="50%"><img src="docs/screenshots/fashion.png" alt="Fashion & beauty: live scores for Pakistan" /></td>
  </tr>
  <tr>
    <td align="center"><b>Explore</b><br />A live report with its sources</td>
    <td align="center"><b>Categories</b><br />Live scores for the topics people in Pakistan follow</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/categories.png" alt="All ten categories" /></td>
    <td><img src="docs/screenshots/how-it-works.png" alt="How it works: data you can check, not guesses" /></td>
  </tr>
  <tr>
    <td align="center"><b>Browse by category</b></td>
    <td align="center"><b>How it works</b><br />Data you can check, not guesses</td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/pricing.png" alt="Pricing in Pakistani rupees" /></td>
    <td><img src="docs/screenshots/waitlist.png" alt="Looking for the next big thing? Join the waitlist" /></td>
  </tr>
  <tr>
    <td align="center"><b>Pricing</b><br />Free, Pro, Business and Institution, in PKR</td>
    <td align="center"><b>Join the waitlist</b></td>
  </tr>
</table>

## Where the data comes from

Only public sources, and every number on screen links back to one of them.

| Source | Used for |
|---|---|
| **Google Trends** (daily RSS) | What people are searching today in Pakistan, the UK and the USA |
| **Wikipedia / Wikimedia** pageviews | Two years of readership per topic, and what each country is reading today |
| **Hacker News** | Tech stories and how much they are being discussed |
| **Dailymotion · Bluesky** | Most-watched videos and most-shared posts for a topic |
| **CoinGecko** | The 30-day Bitcoin chart |
| **Wikimedia Commons** | Card photos and videos, each credited with its licence |

Each topic is measured against Wikipedia as a whole, so a topic only counts as "rising" when it beats the general fall in readership.

## Tech stack

- **Next.js 16** (App Router) · **React 19** · **TypeScript**
- **Tailwind CSS v4** · **shadcn/ui** · **lucide-react**
- **framer-motion** for scroll scenes · **three.js** for the 3D globe and landscape
- **Cloudflare Workers** via **OpenNext** · **D1** + **drizzle** · Cloudflare rate limiters

## Project structure

```
app/
  page.tsx                 landing (TRENDS hero, scroll story, category ring)
  explore/                 search any trend
  categories/  c/[category]/
  pricing/  how-it-works/
  api/trend-searcher/      report · topics · viral · crypto · waitlist
components/trend-searcher/ every screen and scene
lib/                       trend reports, viral lists, data sources, D1 schema
drizzle/                   database migrations
docs/screenshots/          the pictures in this README
```

## Run it locally

```bash
npm install
npm run db:migrate:local   # creates the local waitlist table
npm run dev                # http://localhost:3000
```

Optional secrets go in `.dev.vars` (copy `.dev.vars.example`):

| Name | What it does |
|---|---|
| `YOUTUBE_API_KEY` | Adds YouTube's most-watched videos to the viral list |
| `WAITLIST_ADMIN_TOKEN` | Lets you list sign-ups from the API (16+ characters) |

See sign-ups locally with `npm run waitlist:local`.

## Deploy to Cloudflare

1. `npx wrangler d1 create trend-searcher`, then paste the printed `database_id` into `wrangler.jsonc`
2. `npm run db:migrate:remote`
3. Optional: `npx wrangler secret put YOUTUBE_API_KEY` and `npx wrangler secret put WAITLIST_ADMIN_TOKEN`
4. `npm run cf:deploy`

To list sign-ups on the live site, call `GET /api/trend-searcher/waitlist` with the header `Authorization: Bearer <WAITLIST_ADMIN_TOKEN>`.

---

<div align="center">

Trends are information, not financial or investment advice.

Made with care by **[Axonill](https://axonill.com)** · *Innovating Digital Experiences.*

</div>

