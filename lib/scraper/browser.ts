import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { isLoginWall } from "./facebook";
import { ScrapeError } from "./types";

export const AUTH_STATE_PATH = path.join(process.cwd(), "auth", "facebook.json");

const VIEWPORT = { width: 1440, height: 1800 };
const LOGIN_WAIT_MS = 180_000;

export function isHeadless(): boolean {
  return process.env.HEADLESS !== "false";
}

function hasSavedSession(): boolean {
  return existsSync(AUTH_STATE_PATH);
}

async function openBrowser(headless: boolean, useSavedSession: boolean) {
  const browser = await chromium.launch({ headless });
  const context = await browser.newContext({
    viewport: VIEWPORT,
    ...(useSavedSession ? { storageState: AUTH_STATE_PATH } : {}),
  });
  const page = await context.newPage();
  return { browser, context, page };
}

async function saveSession(context: BrowserContext): Promise<void> {
  mkdirSync(path.dirname(AUTH_STATE_PATH), { recursive: true });
  await context.storageState({ path: AUTH_STATE_PATH });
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

export async function launchMarketplaceBrowser(searchUrl: string): Promise<{
  browser: Browser;
  context: BrowserContext;
  page: Page;
}> {
  const savedSession = hasSavedSession();
  let session = await openBrowser(savedSession, savedSession);

  await session.page.goto(searchUrl, {
    waitUntil: "domcontentloaded",
    timeout: 45_000,
  });

  if (!isLoginWall(session.page.url())) {
    await saveSession(session.context).catch(() => undefined);
    return session;
  }

  await session.browser.close();

  session = await openBrowser(false, false);
  await session.page.goto(searchUrl, {
    waitUntil: "domcontentloaded",
    timeout: 45_000,
  });

  if (isLoginWall(session.page.url())) {
    await waitForInteractiveLogin(session.page);
    await session.page.goto(searchUrl, {
      waitUntil: "domcontentloaded",
      timeout: 45_000,
    });
  }

  if (isLoginWall(session.page.url())) {
    await session.browser.close();
    throw new ScrapeError(
      "BLOCKED",
      "Facebook still asked for login after the browser window opened. Complete any checkpoint in that window, then search again."
    );
  }

  await saveSession(session.context);
  return session;
}
