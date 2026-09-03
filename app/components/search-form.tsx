"use client";

interface SearchFormProps {
  query: string;
  location: string;
  isLoading: boolean;
  onQueryChange: (value: string) => void;
  onLocationChange: (value: string) => void;
  onSubmit: () => void;
}

export function SearchForm({
  query,
  location,
  isLoading,
  onQueryChange,
  onLocationChange,
  onSubmit,
}: SearchFormProps) {
  return (
    <form
      className="grid gap-3 rounded-[28px] border border-ink/10 bg-ticket p-4 shadow-[0_18px_40px_rgba(28,25,21,0.08)] md:grid-cols-[1.4fr_1fr_auto] md:items-end"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <label className="block" htmlFor="query">
        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mute">
          Looking for
        </span>
        <input
          id="query"
          className="w-full rounded-2xl border border-ink/10 bg-white/70 px-3 py-3 text-base outline-none ring-sticker/40 focus:ring-2"
          value={query}
          placeholder="iphone, couch, bike…"
          onChange={(event) => onQueryChange(event.target.value)}
        />
      </label>
      <label className="block" htmlFor="location">
        <span className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.18em] text-mute">
          City
        </span>
        <input
          id="location"
          className="w-full rounded-2xl border border-ink/10 bg-white/70 px-3 py-3 text-base outline-none ring-sticker/40 focus:ring-2"
          value={location}
          placeholder="vancouver"
          onChange={(event) => onLocationChange(event.target.value)}
        />
      </label>
      <button
        className="rounded-2xl bg-ink px-5 py-3 text-sm font-semibold tracking-wide text-ticket transition hover:bg-sticker disabled:opacity-60"
        type="submit"
        disabled={isLoading}
      >
        {isLoading ? "Finding deals…" : "Find best deals"}
      </button>
    </form>
  );
}
