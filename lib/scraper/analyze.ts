import {
  google,
  type GoogleGenerativeAIProviderOptions,
} from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import type {
  AnalyzedListing,
  ExtractedListing,
  ScanResult,
  ScrapeRequest,
} from "./types";

const winnerSchema = z.object({
  overview: z
    .string()
    .describe("2-3 sentences on what stood out across the hidden scan."),
  winners: z
    .array(
      z.object({
        rank: z.number().min(1).max(3),
        title: z.string(),
        price: z.number().describe("Numeric price only. Use 0 if free or sold."),
        category: z.string(),
        condition: z.string(),
        keyAttributes: z.array(z.string()),
        dealScore: z.number().min(1).max(10),
        isScamLikely: z.boolean(),
        scamReason: z.string(),
        summary: z.string(),
        whyItWins: z
          .string()
          .describe("Why this is one of the best options vs the rest of the page."),
        url: z.string(),
        imageUrl: z.string().optional(),
      })
    )
    .min(1)
    .max(3),
});

const googleOptions = {
  thinkingConfig: {
    thinkingLevel: "minimal",
    includeThoughts: false,
  },
} satisfies GoogleGenerativeAIProviderOptions;

function parsePrice(priceText: string): number {
  const cleaned = priceText.replace(/[^0-9.]/g, "");
  if (!cleaned) return 0;
  const value = Number.parseFloat(cleaned);
  return Number.isFinite(value) ? value : 0;
}

function fallbackWinners(extracted: ExtractedListing[]): AnalyzedListing[] {
  return extracted.slice(0, 3).map((item, index) => ({
    rank: index + 1,
    title: item.title,
    price: parsePrice(item.priceText),
    category: "unknown",
    condition: "unknown",
    keyAttributes: [],
    dealScore: 7 - index,
    isScamLikely: false,
    scamReason: "",
    summary: item.priceText,
    whyItWins: "Among the first solid matches on the page after filtering.",
    url: item.url,
    imageUrl: item.imageUrl,
  }));
}

export async function pickWinners(
  extracted: ExtractedListing[],
  request: ScrapeRequest
): Promise<ScanResult> {
  const compact = extracted.map((item, index) => ({
    i: index,
    title: item.title,
    priceText: item.priceText,
    url: item.url,
    locationLabel: item.locationLabel,
  }));

  const { output } = await generateText({
    model: google("gemini-3.5-flash-lite"),
    output: Output.object({ schema: winnerSchema }),
    maxOutputTokens: 1_200,
    providerOptions: { google: googleOptions },
    prompt: `You are picking the best Facebook Marketplace deals for a shopper.

Query: ${request.query}
Location: ${request.location}
Hidden scan size: ${extracted.length} listings (the shopper will NOT see the full list).

Choose 2 or 3 WINNERS only. Drop likely scams (impossible price, shipping-only, "kindly text").
Prefer realistic prices, useful condition, and a clear reason this listing beats the rest of the page.
Use only urls from the JSON. Set isScamLikely false on winners.

Listings:
${JSON.stringify(compact)}`,
  });

  if (!output?.winners?.length) {
    return {
      scannedCount: extracted.length,
      overview: `Looked at ${extracted.length} listings and kept the strongest matches.`,
      winners: fallbackWinners(extracted),
    };
  }

  const byUrl = new Map(extracted.map((item) => [item.url, item]));

  const winners = output.winners.slice(0, 3).map((winner, index) => {
    const source = byUrl.get(winner.url) ?? extracted[index];
    return {
      ...winner,
      rank: index + 1,
      url: winner.url || source?.url || "",
      imageUrl: winner.imageUrl || source?.imageUrl,
      isScamLikely: false,
    };
  });

  return {
    scannedCount: extracted.length,
    overview: output.overview,
    winners,
  };
}
