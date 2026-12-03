/**
 * Mechanical UI audit for the visual-first unification pass.
 * Captures screenshots and reports objective signals (blank render,
 * horizontal overflow, console errors) so success does not depend on eyeballing.
 *
 * Usage: node scripts/audit-visual-first.mjs [suffix]
 */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright-core';

const suffix = process.argv[2] ?? 'round1';
const root = process.cwd();
const out = path.join(root, 'docs', 'ui-redesign-screenshots', 'visual-first', suffix);
mkdirSync(out, { recursive: true });

const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const executablePath =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const CASE = '00000000-0000-4000-8000-000000000101';

const shots = [
  { name: 'signin', role: null, target: '/#/sign-in' },
  { name: 'home-importer', role: 'client_viewer', target: '/#/' },
  { name: 'home-agent', role: 'agent_staff', target: '/#/' },
  { name: 'home-admin', role: 'platform_admin', target: '/#/' },
  { name: 'home-driver', role: 'driver', target: '/#/check-in' },
  { name: 'cases', role: 'agent_staff', target: '/#/cases' },
  { name: 'case-detail', role: 'agent_staff', target: `/#/cases/${CASE}` },
  { name: 'case-detail-documents', role: 'agent_staff', target: `/#/cases/${CASE}/documents` },
  { name: 'case-detail-review', role: 'client_viewer', target: `/#/cases/${CASE}/review` },
  { name: 'reviews', role: 'agent_staff', target: '/#/reviews' },
  // The directory is importer-only; another role is redirected home.
  { name: 'agents', role: 'client_viewer', target: '/#/agents' },
  { name: 'rewards', role: 'client_viewer', target: '/#/rewards' },
  { name: 'requirements', role: 'agent_staff', target: '/#/requirements' },
  { name: 'guidance', role: 'agent_staff', target: '/#/guidance' },
  { name: 'notifications', role: 'agent_staff', target: '/#/notifications' },
  { name: 'settings', role: 'agent_staff', target: '/#/settings' },
  { name: 'status', role: 'agent_staff', target: '/#/status' },
];

const viewports = [
  { label: 'pc', width: 1440, height: 900 },
  { label: 'phone', width: 390, height: 844 },
];

const themes = process.env.UI_THEMES ? process.env.UI_THEMES.split(',') : ['light', 'dark'];

const browser = await chromium.launch({ executablePath, headless: true });
const rows = [];
let failures = 0;

for (const theme of themes) {
  for (const shot of shots) {
    for (const viewport of viewports) {
      const context = await browser.newContext({
        viewport: { width: viewport.width, height: viewport.height },
        deviceScaleFactor: 1,
        reducedMotion: 'reduce',
      });
      const page = await context.newPage();
      const consoleErrors = [];
      page.on('console', (message) => {
        if (message.type() !== 'error') return;
        const text = message.text().slice(0, 160);
        // A missing favicon is not a UI defect.
        if (/favicon|Failed to load resource/i.test(text) && !/\.(png|jpe?g|webp|avif)/i.test(text))
          return;
        consoleErrors.push(text);
      });
      page.on('pageerror', (error) => consoleErrors.push(String(error).slice(0, 160)));
      page.on('response', (response) => {
        const responseUrl = response.url();
        if (response.status() >= 400 && !/favicon/i.test(responseUrl)) {
          consoleErrors.push(`${response.status()} ${responseUrl.slice(-70)}`);
        }
      });

      const params = new URLSearchParams({ theme, target: shot.target });
      if (shot.role) params.set('role', shot.role);
      const url = `${base}/role-shot.html?${params.toString()}`;

      await page.goto(url, { waitUntil: 'networkidle' });
      // The sample workspace paints a short "Getting your case ready" state.
      await page
        .waitForFunction(
          () => !document.body.innerText.includes('Getting your case ready'),
          undefined,
          { timeout: 20_000 },
        )
        .catch(() => undefined);
      await page.waitForTimeout(700);

      const metrics = await page.evaluate(() => {
        const doc = document.documentElement;
        const body = document.body;
        const scrollWidth = Math.max(doc.scrollWidth, body ? body.scrollWidth : 0);
        const clientWidth = doc.clientWidth;
        const wide = [];
        for (const el of Array.from(document.querySelectorAll('body *'))) {
          const rect = el.getBoundingClientRect();
          if (rect.width > 0 && rect.right > clientWidth + 2) {
            wide.push(
              `${el.tagName.toLowerCase()}.${String(el.className).split(' ').filter(Boolean).slice(0, 2).join('.')}`,
            );
          }
          if (wide.length >= 5) break;
        }
        const text = (body && body.innerText ? body.innerText : '').trim();
        return {
          scrollWidth,
          clientWidth,
          overflow: scrollWidth - clientWidth,
          wide,
          textLength: text.length,
          sample: text.slice(0, 90).replaceAll('\n', ' | '),
          title: document.querySelector('h1')?.innerText ?? '',
        };
      });

      const file = path.join(out, `${shot.name}-${theme}-${viewport.label}.png`);
      await page.screenshot({
        path: file,
        timeout: 60_000,
        animations: 'disabled',
        caret: 'hide',
      });

      const status =
        metrics.overflow > 2 || metrics.textLength < 40 || consoleErrors.length ? 'FAIL' : 'ok';
      if (status === 'FAIL') failures += 1;
      rows.push({
        screen: shot.name,
        theme,
        vp: viewport.label,
        status,
        overflow: metrics.overflow,
        wide: metrics.wide.join(','),
        text: metrics.textLength,
        h1: metrics.title.slice(0, 40),
        errors: consoleErrors.slice(0, 2).join(' ~ '),
      });
      await context.close();
    }
  }
}

await browser.close();

const header = ['screen', 'theme', 'vp', 'status', 'overflow', 'wide', 'text', 'h1', 'errors'];
const widths = header.map((h) => Math.max(h.length, ...rows.map((r) => String(r[h]).length)));
const line = (values) =>
  values.map((value, index) => String(value).padEnd(widths[index])).join(' | ');

console.log(line(header));
console.log(widths.map((width) => '-'.repeat(width)).join('-+-'));
for (const row of rows) {
  console.log(line(header.map((h) => row[h])));
}
console.log(`\n${rows.length - failures}/${rows.length} clean. Shots in ${out}`);
if (failures) process.exitCode = 1;
