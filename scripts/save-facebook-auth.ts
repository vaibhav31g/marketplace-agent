import { mkdirSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const authDir = path.join(process.cwd(), "auth");
const authPath = path.join(authDir, "facebook.json");

async function saveFacebookAuth() {
  mkdirSync(authDir, { recursive: true });

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });
  const page = await context.newPage();

  console.log("A browser window will open. Log into Facebook, then open Marketplace.");
  console.log("This script saves cookies once Marketplace loads (up to 3 minutes).");

  await page.goto("https://www.facebook.com/marketplace/", {
    waitUntil: "domcontentloaded",
  });

  await page.waitForURL(/facebook\.com\/marketplace/i, { timeout: 180_000 });
  await new Promise((resolve) => setTimeout(resolve, 2000));

  await context.storageState({ path: authPath });
  await browser.close();

  console.log(`Saved session to ${authPath}`);
  console.log("Keep this file off git. Re-run this script if searches start asking you to log in.");
}

saveFacebookAuth().catch((error) => {
  console.error(error);
  process.exit(1);
});
