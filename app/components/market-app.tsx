"use client";

import { useState } from "react";
import { ListingCard } from "./listing-card";
import { ListingChat } from "./listing-chat";
import { SearchForm } from "./search-form";
import type { AnalyzedListing, ScanResult } from "@/lib/scraper/types";

interface ScrapeResponse extends Partial<ScanResult> {
  code?: string;
  error?: string;
}

export function MarketApp() {
  const [query, setQuery] = useState("iphone");
  const [location, setLocation] = useState("vancouver");
  const [winners, setWinners] = useState<AnalyzedListing[]>([]);
  const [overview, setOverview] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch() {
    setIsLoading(true);
    setError(null);
    setWinners([]);
    setOverview(null);

    try {
      const response = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query, location }),
      });
      const data = (await response.json()) as ScrapeResponse;

      if (!response.ok) {
        setError(data.error || "Could not find deals.");
        return;
      }

      setOverview(data.overview ?? null);
      setWinners(data.winners ?? []);
    } catch {
      setError("Could not reach the local scan API.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-6xl flex-col gap-8 px-4 py-8 md:px-8">
      <header className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-mute">
            Local only · Facebook Marketplace
          </p>
          <h1 className="mt-2 font-display text-4xl leading-none md:text-6xl">
            Market Radar
          </h1>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-mute md:text-base">
            Search, then wait. The page is scanned in the background and Gemini
            returns only 2–3 winners — not the raw listings.
          </p>
        </div>
        <p className="max-w-xs text-right text-xs leading-relaxed text-mute">
          First login may open a Chrome window. After that, scraping stays
          headless and hidden.
        </p>
      </header>

      <SearchForm
        query={query}
        location={location}
        isLoading={isLoading}
        onQueryChange={setQuery}
        onLocationChange={setLocation}
        onSubmit={handleSearch}
      />

      {error && (
        <p className="rounded-2xl border border-warn/20 bg-warn/10 px-4 py-3 text-sm text-warn">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(20rem,0.85fr)]">
        <section className="space-y-4">
          {isLoading && (
            <p className="rounded-[28px] border border-dashed border-ink/20 bg-ticket/70 px-4 py-8 text-sm text-mute">
              Checking the market in the background and picking winners…
            </p>
          )}
          {!isLoading && winners.length === 0 && !error && (
            <p className="rounded-[28px] border border-dashed border-ink/20 bg-ticket/70 px-4 py-8 text-sm text-mute">
              Search something like “iphone” or “couch”. You’ll only see the
              shortlist Gemini recommends.
            </p>
          )}
          {overview && (
            <p className="rounded-[28px] bg-ink px-5 py-4 text-sm leading-relaxed text-ticket">
              {overview}
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {winners.map((listing) => (
              <ListingCard key={listing.url} listing={listing} />
            ))}
          </div>
        </section>
        <ListingChat listings={winners} />
      </div>
    </main>
  );
}
