export const PAGE_LISTING_CAP = 48;

export function marketplaceSearchUrl(location: string, query: string): string {
  const slug = location.trim().toLowerCase().replace(/\s+/g, "");
  const encodedQuery = encodeURIComponent(query.trim());
  return `https://www.facebook.com/marketplace/${slug}/search/?query=${encodedQuery}`;
}

export function isLoginWall(url: string): boolean {
  return /login|checkpoint|recover/i.test(url);
}
