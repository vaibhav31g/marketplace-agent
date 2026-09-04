import type { Page } from "playwright";
import { PAGE_LISTING_CAP } from "./facebook";
import { ScrapeError, type ExtractedListing } from "./types";

const LISTING_SELECTOR = 'a[href*="/marketplace/item/"]';
const LISTING_GROWTH_TIMEOUT_MS = 350;

async function listingCount(page: Page): Promise<number> {
  return page.locator(LISTING_SELECTOR).count();
}

async function waitForMoreListings(
  page: Page,
  previousCount: number
): Promise<boolean> {
  try {
    await page.waitForFunction(
      ({ selector, count }) =>
        document.querySelectorAll(selector).length > count,
      { selector: LISTING_SELECTOR, count: previousCount },
      { timeout: LISTING_GROWTH_TIMEOUT_MS }
    );
    return true;
  } catch {
    return false;
  }
}

async function loadVisiblePage(page: Page): Promise<void> {
  try {
    await page.waitForSelector(LISTING_SELECTOR, {
      timeout: 12_000,
    });
  } catch {
    throw new ScrapeError(
      "NO_LISTINGS",
      "No Marketplace cards loaded. Check the city slug (e.g. vancouver) or log into Facebook if a window appears."
    );
  }

  for (let pass = 0; pass < 6; pass += 1) {
    const count = await listingCount(page);
    if (count >= PAGE_LISTING_CAP) break;

    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    if (!(await waitForMoreListings(page, count))) break;
  }
}

export async function extractListings(page: Page): Promise<ExtractedListing[]> {
  await loadVisiblePage(page);

  const listings = await page.evaluate((cap: number) => {
    const anchors = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('a[href*="/marketplace/item/"]')
    );
    const seen = new Set<string>();
    const results: Array<{
      title: string;
      priceText: string;
      url: string;
      imageUrl?: string;
      locationLabel?: string;
    }> = [];

    for (const anchor of anchors) {
      const href = anchor.href.split("?")[0];
      if (!href || seen.has(href)) continue;
      seen.add(href);

      const lines = (anchor.innerText || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

      const priceText =
        lines.find((line) => /\$|free/i.test(line)) || lines[0] || "";
      const title =
        lines.find((line) => line !== priceText && !/^\$/.test(line)) ||
        lines[1] ||
        "Untitled listing";
      const locationLabel = lines.find(
        (line) =>
          line !== priceText &&
          line !== title &&
          !/ago|km|mi\b/i.test(line)
      );
      const image = anchor.querySelector("img");

      results.push({
        title,
        priceText,
        url: href,
        imageUrl: image?.src || undefined,
        locationLabel,
      });

      if (results.length >= cap) break;
    }

    return results;
  }, PAGE_LISTING_CAP);

  if (listings.length === 0) {
    throw new ScrapeError(
      "NO_LISTINGS",
      "Found Marketplace but no item links. Try again in a moment."
    );
  }

  return listings;
}
