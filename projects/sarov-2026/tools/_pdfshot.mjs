// screenshot page 1 of a PDF in Chrome's own viewer (fit to page, sidebar hidden): nothing on the page is changed
import { chromium } from 'playwright';
const b = await chromium.launch({ channel: 'chrome', headless: false });
const ctx = await b.newContext({ viewport: { width: 1280, height: 1600 }, deviceScaleFactor: 2 });
const p = await ctx.newPage();
await p.goto(process.argv[2], { waitUntil: 'load', timeout: 60000 }); await p.waitForTimeout(6000);
await p.mouse.click(32, 28); await p.waitForTimeout(800);       // hide thumbnails
await p.mouse.click(652, 28); await p.waitForTimeout(1500);      // fit to page
await p.mouse.move(1270, 1500); await p.waitForTimeout(2500);    // let the toolbar fade
await p.screenshot({ path: process.argv[3] });
await b.close();
