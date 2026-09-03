import { scrapeAndAnalyze, ScrapeError } from "@/lib/scraper";

export const maxDuration = 180;
export const runtime = "nodejs";

function jsonError(status: number, code: string, error: string) {
  return Response.json({ code, error }, { status });
}

export async function POST(req: Request) {
  if (process.env.VERCEL) {
    return jsonError(
      501,
      "BLOCKED",
      "This scraper is local-only. Facebook Marketplace cannot run on Vercel."
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonError(400, "INVALID_REQUEST", "Request body must be JSON.");
  }

  if (!body || typeof body !== "object") {
    return jsonError(400, "INVALID_REQUEST", "Request body must be an object.");
  }

  const { query, location } = body as {
    query?: unknown;
    location?: unknown;
  };

  if (typeof query !== "string" || !query.trim()) {
    return jsonError(400, "INVALID_REQUEST", "Provide a search query.");
  }

  if (typeof location !== "string" || !location.trim()) {
    return jsonError(
      400,
      "INVALID_REQUEST",
      "Provide a Marketplace city slug, e.g. vancouver."
    );
  }

  try {
    const result = await scrapeAndAnalyze({
      query: query.trim(),
      location: location.trim(),
    });

    return Response.json(result);
  } catch (err) {
    if (err instanceof ScrapeError) {
      const status =
        err.code === "NO_AUTH"
          ? 401
          : err.code === "INVALID_REQUEST"
            ? 400
            : err.code === "NO_LISTINGS"
              ? 404
              : 403;
      return jsonError(status, err.code, err.message);
    }

    console.error("Scrape API error:", err);
    return jsonError(
      500,
      "BLOCKED",
      err instanceof Error ? err.message : "Scrape failed."
    );
  }
}
