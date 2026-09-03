import { google } from "@ai-sdk/google";
import {
  convertToModelMessages,
  streamText,
  type UIMessage,
} from "ai";
import type { AnalyzedListing } from "@/lib/scraper/types";

export const maxDuration = 30;

function listingsContext(listings?: AnalyzedListing[]): string {
  if (!listings?.length) {
    return "The user has not found deals yet. Ask them to search, then talk about the winners.";
  }

  return `Winning shortlist only (JSON):\n${JSON.stringify(listings, null, 2)}`;
}

export async function POST(req: Request) {
  try {
    const {
      messages,
      listings,
    }: { messages: UIMessage[]; listings?: AnalyzedListing[] } = await req.json();

    if (!messages?.length) {
      return Response.json(
        { error: "Missing or empty messages" },
        { status: 400 }
      );
    }

    const result = streamText({
      model: google("gemini-2.5-flash"),
      system: `You are a concise Marketplace deal advisor.
The shopper only sees 2-3 winning listings. Do not mention the hidden raw scrape.
Explain why a pick is good using price, condition, and scam risk.
Do not invent listings that are not in the shortlist.
${listingsContext(listings)}`,
      messages: await convertToModelMessages(messages),
    });

    return result.toUIMessageStreamResponse();
  } catch (err) {
    console.error("Chat API error:", err);
    return Response.json(
      {
        error: err instanceof Error ? err.message : "Chat request failed",
      },
      { status: 500 }
    );
  }
}
