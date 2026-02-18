import { chromium } from 'playwright';

(async () => {
  console.log("Connecting to Chrome at 127.0.0.1:9222...");

  try {
    // 1. Connect to your "Logged In" Chrome
    const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
    const defaultContext = browser.contexts()[0];
    const pages = defaultContext.pages();
    const page = pages.length > 0 ? pages[0] : await defaultContext.newPage();

    console.log("Connected! Navigating to Facebook Marketplace...");
    
    // 2. Go to the URL (Search for MacBook)
    // Note: We wait for 'networkidle' which means "wait until the spinning stops"
    await page.goto('https://www.facebook.com/marketplace/van/search/?query=macbook', {
      waitUntil: 'networkidle' 
    });

    console.log("Page loaded. Scrolling down to trigger lazy loading...");
    
    // 3. Scroll down a bit (Facebook loads items as you scroll)
    await page.evaluate(() => window.scrollBy(0, 1000));
    await page.waitForTimeout(3000); // Wait for items to appear

    console.log("Extracting listing HTML...");

    // 4. THE MAGIC: Extract the raw HTML of the first 5 items
    // We look for the main grid roles that Facebook uses
    const listings = await page.evaluate(() => {
      // This is a generic selector for Marketplace items. 
      // It might change, but usually items are in 'div[role="article"]' or similar link tags.
      const items = Array.from(document.querySelectorAll('div[style*="max-width"] a[href*="/marketplace/item/"]'));
      
      return items.slice(0, 5).map(item => {
        // We grab the PARENT container to get price + image + title
        // .parentElement is risky but works for V1
        const container = item.parentElement?.parentElement || item; 
        return container.outerHTML; // We want the raw HTML code
      });
    });

    console.log(`Found ${listings.length} listings!`);
    console.log("--- SAMPLE LISTING HTML ---");
    console.log(listings[0]?.substring(0, 500) + "..."); // Show first 500 chars
    console.log("---------------------------");

    console.log("Disconnecting...");
    await browser.close(); 

  } catch (error) {
    console.error("❌ ERROR:", error.message);
  }
})();

//Use this bash command to launch a bot broswer -  /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222 --user-data-dir="$HOME/chrome-bot-profile"