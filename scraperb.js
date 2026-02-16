import { chromium } from 'playwright';

(async () => {
  console.log("Connecting to Chrome at 127.0.0.1:9222...");

  try {
    // FORCE IPv4 (127.0.0.1) instead of 'localhost'
    const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
    
    // Get the existing pages (tabs)
    const context = browser.contexts()[0];
    const pages = context.pages();
    
    // Use the first tab if available, otherwise open a new one
    const page = pages.length > 0 ? pages[0] : await context.newPage();

    console.log("Connected! Navigating to Facebook Marketplace...");
    
    // Go to the URL
    await page.goto('https://www.facebook.com/marketplace/van/search/?query=macbook', {
      waitUntil: 'domcontentloaded'
    });

    console.log("Success! I am controlling your Chrome window.");
    
    // Keep it alive for 10 seconds so you can see it
    await new Promise(resolve => setTimeout(resolve, 10000));

    console.log("Disconnecting script (Chrome stays open)...");
    await browser.close(); 

  } catch (error) {
    console.error("\n❌ CONNECTION ERROR ❌");
    console.error("Make sure you launched Chrome with the terminal command!");
    console.error("Detailed Error:", error.message);
  }
})();

//Use this bash command to launch a bot broswer -  /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222 --user-data-dir="$HOME/chrome-bot-profile"