import { pickWinners } from "./analyze";
import { launchMarketplaceBrowser } from "./browser";
import { extractListings } from "./extract";
import { marketplaceSearchUrl } from "./facebook";
import type { ScanResult, ScrapeRequest } from "./types";

export { AUTH_STATE_PATH, isHeadless } from "./browser";
export { PAGE_LISTING_CAP } from "./facebook";
export { ScrapeError } from "./types";
export type {
  AnalyzedListing,
  ExtractedListing,
  ScanResult,
  ScrapeErrorCode,
  ScrapeRequest,
} from "./types";

export async function scrapeAndAnalyze(
  request: ScrapeRequest
): Promise<ScanResult> {
  const searchUrl = marketplaceSearchUrl(request.location, request.query);
  const { browser, page } = await launchMarketplaceBrowser(searchUrl);

  try {
    const extracted = await extractListings(page);
    const winnersPromise = pickWinners(extracted, request);
    await browser.close();
    return winnersPromise;
  } catch (error) {
    await browser.close().catch(() => undefined);
    throw error;
  }
}
