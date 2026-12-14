"use client";

import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";
import { TREND_COUNTRIES, isFullCountry, type CountryCode } from "@/lib/trend-searcher";

/** Native select (keyboard and screen-reader friendly), styled as a pill. */
export function CountrySelect({
  value,
  onChange,
  className,
  id = "ts-country",
}: {
  value: CountryCode;
  onChange: (c: CountryCode) => void;
  className?: string;
  id?: string;
}) {
  return (
    <div className={cn("relative inline-flex items-center", className)}>
      <label htmlFor={id} className="sr-only">
        Country
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value as CountryCode)}
        className="h-9 appearance-none rounded-md border border-input bg-card pr-9 pl-3 text-sm transition-colors outline-none hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/40"
      >
        <optgroup label="Full data, updated today">
          {TREND_COUNTRIES.filter((c) => isFullCountry(c.code)).map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </optgroup>
        <optgroup label="Not fully updated">
          {TREND_COUNTRIES.filter((c) => !isFullCountry(c.code)).map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
              {c.code === "WW" ? "" : " (not fully updated)"}
            </option>
          ))}
        </optgroup>
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-muted-foreground" aria-hidden />
    </div>
  );
}

export const countryName = (c: CountryCode) => TREND_COUNTRIES.find((x) => x.code === c)?.name ?? "Worldwide";

/** One line on how fresh a country's list is, shown under every country filter. */
export function CountryNote({ country, className }: { country: CountryCode; className?: string }) {
  const full = isFullCountry(country);
  return (
    <p className={cn("text-xs", full ? "text-success" : "text-muted-foreground", className)}>
      {full
        ? country === "PK"
          ? "Full data: today's Google searches in Pakistan, updated through the day."
          : `Full data: today's Google searches plus what ${countryName(country)} reads on Wikipedia.`
        : country === "WW"
          ? "Worldwide: yesterday's most-read Wikipedia articles. Not fully updated."
          : `Not fully updated: one source only, usually 1–2 days old. Full data covers Pakistan, the UK and the USA.`}
    </p>
  );
}
