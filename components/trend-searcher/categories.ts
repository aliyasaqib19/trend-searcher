import type { TrendCategoryKey } from "@/lib/trend-searcher";

/** One-line blurb and page intro for each Trend Searcher category. */
export const CATEGORY_INFO: Record<
  TrendCategoryKey,
  { blurb: string; intro: string }
> = {
  education: {
    blurb: "Degrees and skills gaining value over the next 5 years",
    intro: "Which fields people are reading about more each year — a first signal of where degrees and skills are heading.",
  },
  business: {
    blurb: "Business ideas, products and industries on the rise",
    intro: "Business models and industries drawing more attention, from food delivery to clean energy.",
  },
  tech: {
    blurb: "Tools, languages and gadgets people are switching to",
    intro: "AI, programming languages and hardware that people and developers are moving towards.",
  },
  fashion: {
    blurb: "Styles, colours and products picking up speed",
    intro: "Styles and movements in clothing that are gaining or losing interest.",
  },
  sports: {
    blurb: "Games, leagues and gear drawing new fans",
    intro: "Sports and competitions pulling in new fans — and the ones cooling off.",
  },
  crypto: {
    blurb: "Which narratives people talk about — information, not advice",
    intro: "How much attention each crypto narrative gets. This is public interest, not a price signal and never investment advice.",
  },
  entertainment: {
    blurb: "Shows, music, games and creators breaking out",
    intro: "Music, shows, games and formats that audiences are spending more time on.",
  },
  travel: {
    blurb: "Destinations and travel styles people are searching",
    intro: "Destinations and ways of travelling that people are reading up on, including in Pakistan.",
  },
  food: {
    blurb: "Dishes, diets and restaurant concepts catching on",
    intro: "Ingredients, diets and kitchen gadgets that are catching on.",
  },
  health: {
    blurb: "Workouts, wellness and habits on the way up",
    intro: "Workouts, supplements and wellbeing topics with rising — or fading — interest.",
  },
};
