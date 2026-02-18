import { chromium } from 'playwright';
import { google } from '@ai-sdk/google'; // <--- CHANGED THIS
import { generateObject } from 'ai';
import { z } from 'zod';
import dotenv from 'dotenv';

// Load keys
dotenv.config({ path: '.env.local' });

(async () => {
  console.log("Connecting to Chrome...");

  try {
    // 1. Connect to the browser (Make sure your bot chrome is running!)
    const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
    const defaultContext = browser.contexts()[0];
    const pages = defaultContext.pages();
    const page = pages.length > 0 ? pages[0] : await defaultContext.newPage();

    console.log("Connected! Navigating...");
    await page.goto('https://www.facebook.com/marketplace/van/search/?query=macbook', {
      waitUntil: 'networkidle'
    });

    console.log("Scrolling to load items...");
    await page.evaluate(() => window.scrollBy(0, 1000));
    await page.waitForTimeout(3000); 

    // 2. Extract RAW HTML
    const listingsHTML = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll('div[style*="max-width"] a[href*="/marketplace/item/"]'));
      return items.slice(0, 3).map(item => {
        const container = item.parentElement?.parentElement || item; 
        return container.outerHTML;
      });
    });

    console.log(`Found ${listingsHTML.length} listings. Sending to Gemini...`);

    // 3. The "Brain": Convert HTML -> Clean JSON
    for (const html of listingsHTML) {
      const { object } = await generateObject({
        // <--- CHANGED MODEL HERE
        model: google('gemini-2.5-flash'), 
        schema: z.object({
          title: z.string(),
          price: z.number().describe('Just the number, no $ sign'),
          condition: z.string().optional(),
          location: z.string().optional(),
          isScamLikely: z.boolean().describe('True if description mentions "shipping only" or "kindly"'),
          scamReason: z.string().optional(),
        }),
        prompt: `Analyze this Facebook Marketplace HTML and extract the details. If the price is "Free" or "123", mark it as suspicious. \n\n HTML: ${html}`,
      });

      console.log("------------------------------------------------");
      console.log(`💻 ITEM: ${object.title}`);
      console.log(`💰 PRICE: $${object.price}`);
      console.log(`📍 LOCATION: ${object.location || 'Unknown'}`);
      console.log(`⚠️ SCAM RISK: ${object.isScamLikely ? 'YES 🚨' : 'No'}`);
      if(object.isScamLikely) console.log(`   Reason: ${object.scamReason}`);
    }

    console.log("------------------------------------------------");
    console.log("Done! Disconnecting...");
    await browser.close(); 

  } catch (error) {
    console.error("❌ ERROR:", error);
  }
})();

//Use this bash command to launch a bot broswer -  /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222 --user-data-dir="$HOME/chrome-bot-profile"