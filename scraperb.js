import { chromium } from 'playwright';
import { google } from '@ai-sdk/google';
import { generateObject } from 'ai';
import { z } from 'zod';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

// HELPER: Sleep function to stop API crashes
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  console.log("Connecting to Chrome...");

  try {
    const browser = await chromium.connectOverCDP('http://127.0.0.1:9222');
    const defaultContext = browser.contexts()[0];
    const pages = defaultContext.pages();
    const page = pages.length > 0 ? pages[0] : await defaultContext.newPage();

    console.log("Connected! Navigating...");
    await page.goto('https://www.facebook.com/marketplace/van/search/?query=macbook', {
      waitUntil: 'networkidle'
    });

    console.log("Scrolling to load items...");
    await page.evaluate(() => window.scrollBy(0, 2000));
    await page.waitForTimeout(3000); 

    // 1. Extract RAW HTML
    const listingsHTML = await page.evaluate(() => {
      const items = Array.from(document.querySelectorAll('div[style*="max-width"] a[href*="/marketplace/item/"]'));
      // Still grab 10, but we will process them slowly
      return items.slice(0, 10).map(item => {
        const container = item.parentElement?.parentElement || item; 
        return container.outerHTML;
      });
    });

    console.log(`Found ${listingsHTML.length} listings. Analyzing one by one...`);

    // 2. The Loop (With Delays)
    for (const html of listingsHTML) {
      
      // PAUSE for 1 second before calling AI (Fixes "Quota Limit" error)
      await sleep(1000); 

      const { object } = await generateObject({
        model: google('gemini-2.5-flash'), 
        schema: z.object({
          title: z.string(),
          price: z.number().describe('Just the number. If free/sold, put 0.'),
          modelType: z.enum(['Air', 'Pro', 'Other']).optional(),
          chip: z.string().optional().describe('e.g. M1, M2, M3, Intel'),
          isScamLikely: z.boolean(),
          scamReason: z.string().describe('Explain reasoning based on price vs model.'),
        }),
        // NEW PROMPT: Contextual Pricing
        prompt: `Analyze this MacBook listing. 
        
        RULES FOR SCAM DETECTION:
        1. Identify the Model (Air vs Pro) and Chip (M1, M2, M3, Intel).
        2. COMPARE Price to Model:
           - MacBook Air M1 under $400 is A GOOD DEAL (Not a scam).
           - MacBook Pro M3 under $800 is A SCAM.
           - Old Intel Macs under $200 are NORMAL.
        3. Only mark 'isScamLikely' as TRUE if the price is IMPOSSIBLY low for that specific chip, or if description says "shipping only/kindly text".
        
        HTML: ${html}`,
      });

      console.log("------------------------------------------------");
      console.log(`💻 ITEM: ${object.title}`);
      console.log(`⚙️ SPECS: ${object.modelType} ${object.chip || ''}`);
      console.log(`💰 PRICE: $${object.price}`);
      
      if (object.isScamLikely) {
        console.log(`🚨 RISK: HIGH (${object.scamReason})`);
      } else {
        console.log(`✅ RISK: Safe`);
      }
    }

    console.log("------------------------------------------------");
    console.log("Done!");
    // await browser.close(); 

  } catch (error) {
    console.error("❌ ERROR:", error);
  }
})();

//Use this bash command to launch a bot broswer -  /Applications/Google\ Chrome.app/Contents/MacOS/Google\ Chrome --remote-debugging-port=9222 --user-data-dir="$HOME/chrome-bot-profile"