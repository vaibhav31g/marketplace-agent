import { chromium } from 'playwright';

(async () => {
  // 1. Launch a "Visible" browser (headless: false means you can see it)
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  // 2. Go to Facebook Marketplace
  console.log("Going to Marketplace...");
  // We use a specific search query to test
  await page.goto('https://www.facebook.com/marketplace/van/search/?query=macbook');

  // 3. Wait 5 seconds so you can see it loaded
  await page.waitForTimeout(5000);

  // 4. Close the browser
  console.log("Closing browser...");
  await browser.close();
})();