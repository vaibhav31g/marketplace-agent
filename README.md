# Market Radar

Local Facebook Marketplace search + Gemini deal picks. Student resume project — laptop only.

Facebook automation is against their Terms of Service. Use an account you own. This app does not bypass checkpoints.

## How to run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), search, and wait. The scrape stays headless. Gemini returns only 2–3 winners plus reasons. Chat is about that shortlist.

The first login may open Chrome. After that, scraping is hidden.

You need `GOOGLE_GENERATIVE_AI_API_KEY` in `.env.local`.

## What it does

Search → headless Playwright loads the Marketplace results page → one DOM extract of the visible page → Gemini picks 2–3 winners → UI shows only those picks.

## Stack

Next.js 16 · TypeScript · Playwright · Vercel AI SDK · Gemini · Tailwind CSS
