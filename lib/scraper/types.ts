export interface ScrapeRequest {
  query: string;
  location: string;
}

export interface ExtractedListing {
  title: string;
  priceText: string;
  url: string;
  imageUrl?: string;
  locationLabel?: string;
}

export interface AnalyzedListing {
  rank: number;
  title: string;
  price: number;
  category: string;
  condition: string;
  keyAttributes: string[];
  dealScore: number;
  isScamLikely: boolean;
  scamReason: string;
  summary: string;
  whyItWins: string;
  url: string;
  imageUrl?: string;
}

export interface ScanResult {
  scannedCount: number;
  overview: string;
  winners: AnalyzedListing[];
}

export type ScrapeErrorCode =
  | "NO_AUTH"
  | "NO_LISTINGS"
  | "BLOCKED"
  | "INVALID_REQUEST";

export class ScrapeError extends Error {
  readonly code: ScrapeErrorCode;

  constructor(code: ScrapeErrorCode, message: string) {
    super(message);
    this.name = "ScrapeError";
    this.code = code;
  }
}
