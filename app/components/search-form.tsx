"use client";

interface SearchFormProps {
  query: string;
  location: string;
  isLoading: boolean;
  onQueryChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onSubmit: () => void;
}

function PinIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d="M19 10c0 4.7-7 10-7 10S5 14.7 5 10a7 7 0 1 1 14 0Z" stroke="currentColor" strokeWidth="1.7" />
      <circle cx="12" cy="10" r="2.3" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
      <path d="M5 12h13M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function SearchForm({ query, location, isLoading, onQueryChange, onLocationChange, onSubmit }: SearchFormProps) {
  const canSubmit = query.trim().length > 0 && location.trim().length > 0 && !isLoading;

  return (
    <form className="search-composer" onSubmit={(event) => { event.preventDefault(); if (canSubmit) onSubmit(); }}>
      <label className="sr-only" htmlFor="query">What are you looking for?</label>
      <textarea
        id="query"
        rows={1}
        value={query}
        placeholder="Describe what you want to find…"
        onChange={(event) => onQueryChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey) {
            event.preventDefault();
            if (canSubmit) onSubmit();
          }
        }}
      />
      <div className="composer-controls">
        <label className="location-control" htmlFor="location">
          <PinIcon />
          <span className="sr-only">Search location</span>
          <input id="location" value={location} placeholder="City" onChange={(event) => onLocationChange(event.target.value)} />
        </label>
        <span className="composer-hint">Enter to search · Shift + Enter for a new line</span>
        <button className="search-submit" type="submit" disabled={!canSubmit}>
          <span>Search Marketplace</span>
          <ArrowIcon />
        </button>
      </div>
    </form>
  );
}
