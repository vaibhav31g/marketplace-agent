import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import {
  chromium,
  type Browser,
  type BrowserContext,
  type Page,
} from "playwright";
import { isLoginWall } from "./facebook";
import { ScrapeError } from "./types";

export const AUTH_STATE_PATH = path.join(process.cwd(), "auth", "facebook.json");

const VIEWPORT = { width: 1440, height: 1800 };
const LOGIN_WAIT_MS = 180_000;
const SESSION_SAVE_INTERVAL_MS = 5 * 60_000;

interface BrowserSession {
  browser: Browser;
  context: BrowserContext;
}

interface MarketplacePageHandle {
  page: Page;
  release: () => Promise<void>;
}

interface MarketplaceBrowserState {
  reusableSession?: Promise<BrowserSession>;
  lastSessionSaveAt: number;
}

const globalWithMarketplaceBrowser = globalThis as typeof globalThis & {
  __marketplaceBrowserState?: MarketplaceBrowserState;
};

// Keep the browser across Next.js route calls and development module reloads.
const browserState = (globalWithMarketplaceBrowser.__marketplaceBrowserState ??=
  { lastSessionSaveAt: 0 });

export function isHeadless(): boolean {
  return process.env.HEADLESS !== "false";
}

function hasSavedSession(): boolean {
  return existsSync(AUTH_STATE_PATH);
}

async function openBrowser(
  headless: boolean,
  useSavedSession: boolean
): Promise<BrowserSession> {
  const browser = await chromium.launch({ headless });

  try {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      ...(useSavedSession ? { storageState: AUTH_STATE_PATH } : {}),
    });
    return { browser, context };
  } catch (error) {
    await browser.close().catch(() => undefined);
    throw error;
  }
}

async function saveSession(context: BrowserContext): Promise<void> {
  mkdirSync(path.dirname(AUTH_STATE_PATH), { recursive: true });
  await context.storageState({ path: AUTH_STATE_PATH });
}

function refreshSavedSession(context: BrowserContext): void {
  const now = Date.now();
  if (now - browserState.lastSessionSaveAt < SESSION_SAVE_INTERVAL_MS) return;

  browserState.lastSessionSaveAt = now;
  void saveSession(context).catch(() => undefined);
}

async function configureLightweightPage(page: Page): Promise<void> {
  // Playwright's route() API disables the HTTP cache. CDP interception lets us
  // skip heavy assets while keeping scripts and API responses cacheable.
  const client = await page.context().newCDPSession(page);

  client.on("Fetch.requestPaused", ({ requestId }) => {
    void client
      .send("Fetch.failRequest", {
        requestId,
        errorReason: "BlockedByClient",
      })
      .catch(() => undefined);
  });

  await client.send("Fetch.enable", {
    patterns: [
      { resourceType: "Image", requestStage: "Request" },
      { resourceType: "Media", requestStage: "Request" },
      { resourceType: "Font", requestStage: "Request" },
    ],
  });
}

async function newLightweightPage(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();

  try {
    await configureLightweightPage(page);
    return page;
  } catch (error) {
    await page.close().catch(() => undefined);
    throw error;
  }
}

async function navigateToSearch(page: Page, searchUrl: string): Promise<void> {
  await page.goto(searchUrl, {
    waitUntil: "domcontentloaded",
    timeout: 45_000,
  });
}

async function waitForInteractiveLogin(page: Page): Promise<void> {
  try {
    await page.waitForURL(
      (url) => /\/marketplace\//i.test(url.pathname) && !isLoginWall(url.href),
      { timeout: LOGIN_WAIT_MS }
    );
  } catch {
    throw new ScrapeError(
      "NO_AUTH",
      "A Chrome window opened so you can log into Facebook. Finish login there, wait until Marketplace appears, then search again."
    );
  }
}

async function getReusableSession(): Promise<BrowserSession> {
  if (!browserState.reusableSession) {
    const sessionPromise = openBrowser(isHeadless(), true);
    browserState.reusableSession = sessionPromise;

    void sessionPromise
      .then(({ browser }) => {
        browser.once("disconnected", () => {
          if (browserState.reusableSession === sessionPromise) {
            browserState.reusableSession = undefined;
          }
        });
      })
      .catch(() => {
        if (browserState.reusableSession === sessionPromise) {
          browserState.reusableSession = undefined;
        }
      });
  }

  const session = await browserState.reusableSession;
  if (session.browser.isConnected()) return session;

  browserState.reusableSession = undefined;
  return getReusableSession();
}

async function closeReusableSession(): Promise<void> {
  const sessionPromise = browserState.reusableSession;
  browserState.reusableSession = undefined;
  if (!sessionPromise) return;

  const session = await sessionPromise.catch(() => undefined);
  await session?.browser.close().catch(() => undefined);
}

async function openInteractivePage(
  searchUrl: string
): Promise<MarketplacePageHandle> {
  const session = await openBrowser(false, false);

  try {
    // Keep the login window fully functional: checkpoints can contain images.
    // Once authentication succeeds, block heavy assets for the actual search.
    const page = await session.context.newPage();
    await navigateToSearch(page, searchUrl);

    if (isLoginWall(page.url())) {
      await waitForInteractiveLogin(page);
      await configureLightweightPage(page);
      await navigateToSearch(page, searchUrl);
    }

    if (isLoginWall(page.url())) {
      throw new ScrapeError(
        "BLOCKED",
        "Facebook still asked for login after the browser window opened. Complete any checkpoint in that window, then search again."
      );
    }

    await saveSession(session.context);

    return {
      page,
      release: async () => {
        await session.browser.close();
      },
    };
  } catch (error) {
    await session.browser.close().catch(() => undefined);
    throw error;
  }
}

export async function launchMarketplaceBrowser(
  searchUrl: string
): Promise<MarketplacePageHandle> {
  if (!hasSavedSession()) {
    return openInteractivePage(searchUrl);
  }

  const session = await getReusableSession();
  const page = await newLightweightPage(session.context);

  try {
    await navigateToSearch(page, searchUrl);

    if (!isLoginWall(page.url())) {
      refreshSavedSession(session.context);
      return {
        page,
        release: async () => {
          await page.close();
        },
      };
    }
  } catch (error) {
    await page.close().catch(() => undefined);
    throw error;
  }

  await page.close().catch(() => undefined);
  await closeReusableSession();
  return openInteractivePage(searchUrl);
}
