# Trend Searcher

**Every trend. One search.** A trends product by [Axonill](https://axonill.com): what's rising in
fashion, sports, education, business, tech and crypto, with the numbers and sources behind it.
It was split out of the Axonill repo into its own project.

## Tech stack

- **Next.js 16** (App Router) + **React 19** + **TypeScript**, on **Cloudflare Workers** via OpenNext
- **Tailwind CSS v4** (`@theme` in [app/globals.css](app/globals.css)), **shadcn/ui** (`base-nova`, `lucide`)
- **framer-motion** for motion, **three.js** for the 3D scenes
- **D1** (SQLite) + **drizzle** for the waitlist; Cloudflare rate limiters on the public APIs

## Data

Live, public sources only: Google Trends daily RSS (Pakistan, UK, USA), Wikipedia/Wikimedia pageviews,
Hacker News, Dailymotion, Bluesky, CoinGecko (Bitcoin chart). Media on the category cards comes from
Wikimedia Commons with its licence credited in the UI. **No YouTube embeds.** Trends are information,
never financial advice.

## Palette and type ("Editorial")

Trend Searcher is a product of Axonill with a data-journalism look: paper and
ink, one deep green, serif headlines. It is **scoped**: the `.ts-theme` class on its layout
re-points the same tokens (defined in [app/theme.css](app/theme.css)), so components keep using `bg-background`, `text-success`,
`text-destructive` etc. — no new utilities, no hex in JSX. 

| Token | Light | Dark |
|---|---|---|
| `--background` (paper) | `#F7F5F0` | `#111315` |
| `--foreground` (ink) | `#16181D` | `#ECEAE4` |
| `--brand-secondary` / `--brand-success` (accent, "rising") | `#0B6E4F` | `#4CC38A` |
| `--destructive` ("cooling") | `#B42318` | `#F97066` |
| `--card` | `#FBFAF7` | `#17191C` |
| `--primary` (buttons) | `#16181D` | `#ECEAE4` |

**Type:** Newsreader (serif) for `h1`/`h2`, IBM Plex Sans for text and small headings, IBM Plex
Mono for figures (`tabular-nums`). Loaded with `next/font` in the Trend Searcher layout.

**One exception, the page openers:** a dark stage (`.ts-night` re-points the dark tokens) with a
green glow. The landing has the horizon dome over the spaced word "TRENDS"
([components/trend-searcher/arc-hero.tsx](components/trend-searcher/arc-hero.tsx)); every other page
opens with `GlowHeader` ([components/trend-searcher/glow-header.tsx](components/trend-searcher/glow-header.tsx)):
one glowing object (orb, eclipse, dome or the dotted 3D globe) behind a centred heading.
Everywhere else:

**No decoration:** no gradients, glows, icon tiles or shimmering text. Use rules (`border-t`,
`border-t-2 border-foreground`), numbers and tables. Icons only where they do a job (search,
external link, menu).

## Conventions

- Use the tokens/utilities, never hex in components. No purple.
- Icons from `lucide-react` only. Respect `prefers-reduced-motion`.
- Add shadcn components with `npx shadcn@latest add <component>`.
