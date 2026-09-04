import type { AnalyzedListing } from "@/lib/scraper/types";

interface ListingCardProps { listing: AnalyzedListing; }

function formatPrice(price: number): string {
  if (price <= 0) return "Free / sold";
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(price);
}

function ExternalIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="M7 5h8v8M15 5 6 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ListingCard({ listing }: ListingCardProps) {
  return (
    <article className="listing-card">
      <div className="listing-image">
        {listing.imageUrl ? (
          // Facebook CDN URLs are session-bound and often blocked by next/image.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.imageUrl} alt={listing.title} />
        ) : (
          <div className="image-fallback"><span>Photo unavailable</span></div>
        )}
        <span className="rank-badge">#{listing.rank} pick</span>
        <span className="score-badge"><strong>{listing.dealScore}</strong>/10 value</span>
      </div>
      <div className="listing-body">
        <div className="listing-heading">
          <h3>{listing.title}</h3>
          <p>{formatPrice(listing.price)}</p>
        </div>
        <div className="listing-tags">
          <span>{listing.condition}</span>
          <span>{listing.category}</span>
          <span className={listing.isScamLikely ? "risk risk--high" : "risk"}>
            <i /> {listing.isScamLikely ? "Review risk" : "Low risk"}
          </span>
        </div>
        {listing.keyAttributes.length > 0 && <p className="attributes">{listing.keyAttributes.slice(0, 3).join(" · ")}</p>}
        <p className="listing-reason">{listing.whyItWins}</p>
        <a href={listing.url} target="_blank" rel="noreferrer">View original listing <ExternalIcon /></a>
      </div>
    </article>
  );
}
