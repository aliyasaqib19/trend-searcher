import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Newsreader } from "next/font/google";

import { ThemeProvider } from "@/components/theme-provider";
import { SiteFooter, SiteHeader } from "@/components/trend-searcher/site-chrome";
import { THEME_SCRIPT } from "@/lib/theme-script";

import "./globals.css";
import "./theme.css";

const newsreader = Newsreader({ variable: "--font-newsreader", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });
const plexSans = IBM_Plex_Sans({ variable: "--font-plex-sans", subsets: ["latin"], weight: ["400", "500", "600"], display: "swap" });
const plexMono = IBM_Plex_Mono({ variable: "--font-plex-mono", subsets: ["latin"], weight: ["400", "500"], display: "swap" });

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Trend Searcher — Every trend. One search.", template: "%s — Trend Searcher" },
  description: "What's rising in fashion, sports, education, business, tech and crypto, with the numbers behind it. Powered by Axonill.",
};

/**
 * Trend Searcher: editorial type (theme.css re-points the font variables) and
 * its own header and footer. THEME_SCRIPT sets light/dark before first paint.
 */
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="antialiased">
        <ThemeProvider defaultTheme="system" enableSystem>
          <div className={`${newsreader.variable} ${plexSans.variable} ${plexMono.variable} ts-theme flex min-h-dvh flex-col bg-background font-sans text-foreground`}>
            <SiteHeader />
            <div className="flex-1">{children}</div>
            <SiteFooter />
          </div>
        </ThemeProvider>
      </body>
    </html>
  );
}
