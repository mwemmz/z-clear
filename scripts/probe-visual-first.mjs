import { chromium } from 'playwright-core';

const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const browser = await chromium.launch({ executablePath, headless: true });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
page.on('console', (m) => console.log('console:', m.type(), m.text().slice(0, 200)));
page.on('pageerror', (e) => console.log('pageerror:', String(e).slice(0, 300)));
await page.goto(
  'http://127.0.0.1:5173/role-shot.html?theme=light&role=agent_staff&target=/%23/cases',
  { waitUntil: 'networkidle' },
);
for (const wait of [500, 1500, 4000]) {
  await page.waitForTimeout(wait);
  const info = await page.evaluate(() => ({
    url: location.hash,
    text: document.body.innerText.trim().slice(0, 400),
    h1: document.querySelector('h1')?.innerText ?? null,
    token: sessionStorage.getItem('zclear_demo_token'),
    storageKeys: Object.keys(localStorage),
  }));
  console.log(wait, JSON.stringify(info, null, 2));
}
await browser.close();
