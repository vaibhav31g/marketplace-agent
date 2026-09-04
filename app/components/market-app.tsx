"use client";

import { useEffect, useState } from "react";
import { ListingCard } from "./listing-card";
import { ListingChat } from "./listing-chat";
import { SearchForm } from "./search-form";
import type { AnalyzedListing, ScanResult } from "@/lib/scraper/types";

interface ScrapeResponse extends Partial<ScanResult> {
  code?: string;
  error?: string;
}

const recentSearches = ["iPhone 15 Pro", "Ergonomic chair", "Road bike"];

function ScoutMark({ small = false }: { small?: boolean }) {
  return (
    <span className={small ? "scout-mark scout-mark--small" : "scout-mark"} aria-hidden="true">
      <span />
    </span>
  );
}

function SearchIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <circle cx="10.8" cy="10.8" r="6.3" stroke="currentColor" strokeWidth="1.8" />
      <path d="m15.5 15.5 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function MarketApp() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState("vancouver");
  const [activeSearch, setActiveSearch] = useState<{ query: string; location: string } | null>(null);
  const [winners, setWinners] = useState<AnalyzedListing[]>([]);
  const [overview, setOverview] = useState<string | null>(null);
  const [scannedCount, setScannedCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    function handleShortcut(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        startNewSearch();
        requestAnimationFrame(() => document.getElementById("query")?.focus());
      }
    }
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  });

  async function handleSearch() {
    const cleanQuery = query.trim();
    const cleanLocation = location.trim();
    if (!cleanQuery || !cleanLocation || isLoading) return;

    setActiveSearch({ query: cleanQuery, location: cleanLocation });
    setIsLoading(true);
    setError(null);
    setWinners([]);
    setOverview(null);
    setScannedCount(0);

    try {
      const response = await fetch("/api/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: cleanQuery, location: cleanLocation }),
      });
      const data = (await response.json()) as ScrapeResponse;

      if (!response.ok) {
        setError(data.error || "The scan could not be completed.");
        return;
      }

      setOverview(data.overview ?? null);
      setWinners(data.winners ?? []);
      setScannedCount(data.scannedCount ?? 0);
    } catch {
      setError("The local scan service is not responding. Check that the app is running and try again.");
    } finally {
      setIsLoading(false);
    }
  }

  function startNewSearch() {
    setActiveSearch(null);
    setWinners([]);
    setOverview(null);
    setScannedCount(0);
    setError(null);
    setQuery("");
  }

  const hasConversation = Boolean(activeSearch);

  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="Search history">
        <div>
          <a className="brand" href="#top" aria-label="Scout home">
            <ScoutMark small />
            <span>Scout</span>
          </a>

          <button className="new-search" type="button" onClick={startNewSearch}>
            <PlusIcon />
            New search
            <span className="keycap">⌘ K</span>
          </button>

          <nav className="history" aria-label="Recent searches">
            <p className="sidebar-label">Recent hunts</p>
            {recentSearches.map((item) => (
              <button key={item} type="button" onClick={() => setQuery(item)}>
                <SearchIcon />
                <span>{item}</span>
              </button>
            ))}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="local-status">
            <span className="status-dot" />
            <div>
              <strong>Local scanner</strong>
              <span>Ready on this device</span>
            </div>
          </div>
          <p>Powered by Gemini · Marketplace data stays local</p>
        </div>
      </aside>

      <section className="workspace" id="top">
        <header className="topbar">
          <div className="mobile-brand">
            <ScoutMark small />
            <span>Scout</span>
          </div>
          <div>
            <p className="topbar-eyebrow">Marketplace intelligence</p>
            <p className="topbar-title">Deal scout</p>
          </div>
          <div className="privacy-chip">
            <span />
            Local session
          </div>
        </header>

        <div className={`conversation ${hasConversation ? "conversation--active" : ""}`}>
          <div className="conversation-feed" aria-live="polite">
            {!hasConversation && (
              <section className="welcome">
                <ScoutMark />
                <p className="utility-label">Your local buying agent</p>
                <h1>What should we<br />hunt down?</h1>
                <p className="welcome-copy">
                  I’ll scan nearby listings, compare the real details, and bring back only the strongest buys.
                </p>
                <div className="suggestions" aria-label="Search suggestions">
                  <button type="button" onClick={() => setQuery("iPhone 15 Pro under $800")}>iPhone 15 Pro under $800</button>
                  <button type="button" onClick={() => setQuery("A solid wood dining table")}>Solid wood dining table</button>
                  <button type="button" onClick={() => setQuery("A commuter bike in great condition")}>Reliable commuter bike</button>
                </div>
              </section>
            )}

            {activeSearch && (
              <>
                <div className="message-row message-row--user">
                  <div className="user-message">
                    Find <strong>{activeSearch.query}</strong> near {activeSearch.location}.
                  </div>
                </div>

                {isLoading && (
                  <div className="message-row message-row--assistant scan-progress">
                    <ScoutMark small />
                    <div>
                      <p className="message-author">Scout</p>
                      <h2>Scanning the market</h2>
                      <p>I’m comparing price, condition, listing quality, and scam signals.</p>
                      <div className="scan-line"><span /></div>
                      <div className="scan-steps">
                        <span>Collecting listings</span>
                        <span>Checking value</span>
                        <span>Ranking picks</span>
                      </div>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="message-row message-row--assistant">
                    <ScoutMark small />
                    <div className="error-message" role="alert">
                      <p className="message-author">Scan stopped</p>
                      <p>{error}</p>
                      <button type="button" onClick={handleSearch}>Try this search again</button>
                    </div>
                  </div>
                )}

                {!isLoading && winners.length > 0 && (
                  <div className="message-row message-row--assistant results-message">
                    <ScoutMark small />
                    <div className="assistant-content">
                      <p className="message-author">Scout</p>
                      <h2>I found {winners.length} worth a closer look.</h2>
                      {overview && <p className="overview">{overview}</p>}
                      <div className="result-meta">
                        <span>{scannedCount || "Several"} listings reviewed</span>
                        <span>{activeSearch.location}</span>
                      </div>
                      <div className="deal-shelf">
                        {winners.map((listing) => (
                          <ListingCard key={listing.url} listing={listing} />
                        ))}
                      </div>
                      <ListingChat
                        key={`${activeSearch.query}-${activeSearch.location}-${winners[0]?.url}`}
                        listings={winners}
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {!winners.length && !isLoading && (
            <div className="search-dock">
              <SearchForm
                query={query}
                location={location}
                isLoading={isLoading}
                onQueryChange={setQuery}
                onLocationChange={setLocation}
                onSubmit={handleSearch}
              />
              <p className="dock-note">Scout analyzes public listings. Verify item details before buying.</p>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
