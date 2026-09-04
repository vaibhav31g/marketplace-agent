import { pickWinners } from "./analyze";
import { launchMarketplaceBrowser } from "./browser";
import { extractListings } from "./extract";
import { marketplaceSearchUrl } from "./facebook";
import type { ScanResult, ScrapeRequest } from "./types";

export interface ScrapeTiming {
  browserMs: number;
  extractionMs: number;
  analysisMs: number;
  totalMs: number;
}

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
  request: ScrapeRequest,
  onTiming?: (timing: ScrapeTiming) => void
): Promise<ScanResult> {
  const startedAt = performance.now();
  const searchUrl = marketplaceSearchUrl(request.location, request.query);
  const { page, release } = await launchMarketplaceBrowser(searchUrl);
  const browserReadyAt = performance.now();

  try {
    const extracted = await extractListings(page);
    const extractedAt = performance.now();
    const winnersPromise = pickWinners(extracted, request);
    await release();
    const result = await winnersPromise;
    const completedAt = performance.now();
    const timing = {
      browserMs: Math.round(browserReadyAt - startedAt),
      extractionMs: Math.round(extractedAt - browserReadyAt),
      analysisMs: Math.round(completedAt - extractedAt),
      totalMs: Math.round(completedAt - startedAt),
    };

    console.info("Marketplace scan timing", {
      ...timing,
      scannedCount: extracted.length,
    });
    onTiming?.(timing);

    return result;
  } finally {
    await release().catch(() => undefined);
  }
}
