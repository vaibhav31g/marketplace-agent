import type { Page } from "playwright";
import { PAGE_LISTING_CAP } from "./facebook";
import { ScrapeError, type ExtractedListing } from "./types";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function listingCount(page: Page): Promise<number> {
  return page.locator('a[href*="/marketplace/item/"]').count();
}

async function loadVisiblePage(page: Page): Promise<void> {
  try {
    await page.waitForSelector('a[href*="/marketplace/item/"]', {
      timeout: 12_000,
    });
  } catch {
    throw new ScrapeError(
      "NO_LISTINGS",
      "No Marketplace cards loaded. Check the city slug (e.g. vancouver) or log into Facebook if a window appears."
    );
  }

  let previous = 0;
  for (let pass = 0; pass < 6; pass += 1) {
    const count = await listingCount(page);
    if (count >= PAGE_LISTING_CAP) break;
    if (pass > 0 && count <= previous) break;
    previous = count;
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await sleep(350);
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
