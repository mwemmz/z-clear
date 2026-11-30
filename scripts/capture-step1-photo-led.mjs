import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
const out = path.resolve('docs/ui-redesign-screenshots/photo-led/step1-review-1');
fs.mkdirSync(out, { recursive: true });
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const browser = await chromium.launch({ executablePath: chrome, headless: true });
const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
await page.goto('http://127.0.0.1:5173/design/plate-editor', { waitUntil: 'load', timeout: 60000 });
await page.waitForSelector('h1');
await page.waitForTimeout(1000);
await page.screenshot({ path: path.join(out, 'plate-editor-1366.png'), fullPage: false });
await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(500);
await page.screenshot({ path: path.join(out, 'plate-editor-390.png'), fullPage: false });
await browser.close();
console.log('ok');
