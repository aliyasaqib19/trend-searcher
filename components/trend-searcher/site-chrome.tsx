"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/theme-toggle";
import { buttonVariants } from "@/components/ui/button";
import { TREND_CATEGORIES } from "@/lib/trend-searcher";

export const NAV = [
  { href: "/explore", label: "Explore" },
  { href: "/categories", label: "Categories" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/pricing", label: "Pricing" },
] as const;

/** The wordmark. Type only — no badge or icon. */
export function Wordmark({ className }: { className?: string }) {
  return <span className={cn("font-heading text-xl leading-none font-semibold tracking-tight", className)}>Trend Searcher</span>;
}

const isActive = (pathname: string, href: string) =>
  pathname === href || (href === "/categories" && pathname.startsWith("/c/"));

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [shownPath, setShownPath] = React.useState(pathname);
  if (shownPath !== pathname) {
    // Close the mobile menu after navigating.
    setShownPath(pathname);
    setOpen(false);
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex min-w-0 items-baseline gap-3">
          <Wordmark className="truncate" />
          <span className="hidden text-xs tracking-wide text-muted-foreground uppercase lg:inline">Preview</span>
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              aria-current={isActive(pathname, n.href) ? "page" : undefined}
              className={cn(
                "relative px-3 py-2 text-sm transition-colors",
                isActive(pathname, n.href) ? "text-foreground" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {n.label}
              {isActive(pathname, n.href) && (
                <span aria-hidden className="absolute inset-x-3 -bottom-[13px] h-px bg-foreground" />
              )}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/#waitlist" className={cn(buttonVariants(), "hidden sm:inline-flex")}>
            Join the waitlist
          </Link>
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-lg border md:hidden"
            aria-expanded={open}
            aria-controls="ts-mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <X className="size-4.5" /> : <Menu className="size-4.5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="ts-mobile-nav" aria-label="Main" className="border-t bg-background px-4 py-3 md:hidden">
          <ul className="grid gap-1">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link
                  href={n.href}
                  aria-current={isActive(pathname, n.href) ? "page" : undefined}
                  className="block rounded-lg px-3 py-2.5 text-base font-medium hover:bg-muted"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/#waitlist" className={cn(buttonVariants(), "mt-3 h-11 w-full")}>
            Join the waitlist
          </Link>
        </nav>
      )}
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <Link href="/">
            <Wordmark />
          </Link>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">
            Every trend, one search. Built by{" "}
<a href="https://axonill.com" target="_blank" rel="noopener" className="font-medium text-foreground hover:underline">
              Axonill
            </a>
            .
          </p>
        </div>
        <div>
          <p className="text-xs tracking-wide text-muted-foreground uppercase">Product</p>
          <ul className="mt-3 grid gap-2 text-sm">
            {NAV.map((n) => (
              <li key={n.href}>
                <Link href={n.href} className="hover:text-brand-secondary hover:underline">
                  {n.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/#waitlist" className="hover:text-brand-secondary hover:underline">
                Join the waitlist
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-xs tracking-wide text-muted-foreground uppercase">Categories</p>
          <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {TREND_CATEGORIES.map((c) => (
              <li key={c.key}>
                <Link href={`/c/${c.key}`} className="hover:text-brand-secondary hover:underline">
                  {c.label.split(" & ")[0]}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Trends are information, not financial or investment advice. Preview data: Google Trends (Pakistan, UK, USA), Wikipedia readership, Hacker News, Dailymotion and Bluesky.
          </p>
          <p className="shrink-0">
            Powered by{" "}
<a href="https://axonill.com" target="_blank" rel="noopener" className="font-medium text-foreground underline-offset-4 hover:underline">
              Axonill
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
