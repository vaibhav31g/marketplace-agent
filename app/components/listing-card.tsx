import type { AnalyzedListing } from "@/lib/scraper/types";

interface ListingCardProps {
  listing: AnalyzedListing;
}

function formatPrice(price: number): string {
  if (price <= 0) return "Free / sold";
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(price);
}

export function ListingCard({ listing }: ListingCardProps) {
  return (
    <article className="relative overflow-hidden rounded-[26px] border border-ink/10 bg-ticket shadow-[0_12px_30px_rgba(28,25,21,0.08)]">
      <div className="absolute left-3 top-3 z-10 rounded-full bg-stamp px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-white">
        Pick {listing.rank}
      </div>
      <div className="absolute right-3 top-3 z-10 rotate-6 rounded-full border-2 border-dashed border-stamp/70 bg-white/90 px-3 py-1 text-[11px] font-bold uppercase tracking-widest text-stamp">
        Deal {listing.dealScore}/10
      </div>
      {listing.imageUrl ? (
        // Facebook CDN URLs are session-bound and often blocked by next/image.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={listing.imageUrl}
          alt=""
          className="h-44 w-full object-cover"
        />
      ) : (
        <div className="flex h-44 items-end bg-stall px-4 py-3 text-sm text-mute">
          No photo
        </div>
      )}
      <div className="space-y-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="font-display text-lg leading-tight">
            {listing.title}
          </h2>
          <p className="shrink-0 text-lg font-semibold text-sticker">
            {formatPrice(listing.price)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-[11px] uppercase tracking-wider text-mute">
          <span>{listing.category}</span>
          <span>{listing.condition}</span>
          {listing.isScamLikely ? (
            <span className="rounded-full bg-warn px-2 py-0.5 font-semibold text-white">
              Scam likely
            </span>
          ) : (
            <span className="rounded-full bg-stamp/15 px-2 py-0.5 font-semibold text-stamp">
              Risk low
            </span>
          )}
        </div>
        {listing.keyAttributes.length > 0 && (
          <p className="text-sm text-mute">{listing.keyAttributes.join(" · ")}</p>
        )}
        <p className="text-sm leading-relaxed">{listing.whyItWins}</p>
        <p className="text-sm leading-relaxed text-mute">{listing.summary}</p>
        <a
          className="inline-block text-sm font-semibold text-stamp underline-offset-4 hover:underline"
          href={listing.url}
          target="_blank"
          rel="noreferrer"
        >
          Open on Marketplace
        </a>
      </div>
    </article>
  );
}
