/**
 * Dev-only geometry probe for the photo-first layout.
 *
 * Usage: node scripts/measure-plate-layout.mjs
 * Requires the Vite dev server at http://127.0.0.1:5173.
 */
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const caseId = '00000000-0000-4000-8000-000000000101';
const shotDir = process.env.PLATE_LAYOUT_SHOTS
  ? path.resolve(process.env.PLATE_LAYOUT_SHOTS)
  : null;
if (shotDir) mkdirSync(shotDir, { recursive: true });

const scenarios = [
  { name: 'importer-1366', role: 'client_viewer', target: '/#/', width: 1366, height: 768 },
  { name: 'importer-1920', role: 'client_viewer', target: '/#/', width: 1920, height: 1080 },
  {
    name: 'case-1366',
    role: 'agent_staff',
    target: `/#/cases/${caseId}`,
    width: 1366,
    height: 768,
  },
  {
    name: 'case-documents-1366',
    role: 'agent_staff',
    target: `/#/cases/${caseId}/documents`,
    width: 1366,
    height: 768,
  },
  {
    name: 'case-payments-1366',
    role: 'agent_staff',
    target: `/#/cases/${caseId}/payments`,
    width: 1366,
    height: 768,
  },
  { name: 'settings-1366', role: 'agent_staff', target: '/#/settings', width: 1366, height: 768 },
  { name: 'cases-1366', role: 'agent_staff', target: '/#/cases', width: 1366, height: 768 },
  { name: 'importer-390', role: 'client_viewer', target: '/#/', width: 390, height: 844 },
  {
    name: 'case-390',
    role: 'agent_staff',
    target: `/#/cases/${caseId}`,
    width: 390,
    height: 844,
  },
  {
    name: 'cases-sheet-390',
    role: 'client_viewer',
    target: '/#/cases',
    width: 390,
    height: 844,
    click: 'Quick view',
    waitFor: '.case-sheet',
  },
];

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const context = await browser.newContext();
const page = await context.newPage();
const rows = [];

for (const scenario of scenarios) {
  await page.setViewportSize({ width: scenario.width, height: scenario.height });
  const params = new URLSearchParams({
    role: scenario.role,
    theme: 'light',
    target: scenario.target,
  });
  await page.goto(`${base}/role-shot.html?${params.toString()}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.plate-layer', { timeout: 15000 });
  await page.waitForLoadState('load');
  if (scenario.click) await page.getByText(scenario.click, { exact: true }).click();
  if (scenario.waitFor) await page.waitForSelector(scenario.waitFor, { timeout: 15000 });
  await page.waitForTimeout(150);
  const measured = await page.evaluate(() => {
    const layer = document.querySelector('.plate-layer');
    const rail = document.querySelector('.app-rail');
    const shellBody = document.querySelector('.shell__body');
    const shellContent = document.querySelector('.shell__content');
    const casePage = document.querySelector('.case-page');
    const cockpit = casePage?.firstElementChild;
    const casePanels = document.querySelector('.case-panels');
    const sheet = document.querySelector('.case-sheet');
    const nav = document.querySelector('.bottom-nav');
    const box = (element) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        top: Math.round(rect.top),
        left: Math.round(rect.left),
        bottom: style.bottom,
        right: style.right,
        maxWidth: style.maxWidth,
        maxHeight: style.maxHeight,
        minHeight: style.minHeight,
        position: style.position,
        alignSelf: style.alignSelf,
        radius: style.borderTopLeftRadius,
      };
    };
    return {
      band: layer?.getAttribute('data-band') ?? null,
      intensity: layer?.getAttribute('data-intensity') ?? null,
      plate: box(layer),
      rail: box(rail),
      railPosition: rail ? getComputedStyle(rail).position : null,
      shellBody: box(shellBody),
      shellContent: box(shellContent),
      casePage: box(casePage),
      cockpit: box(cockpit),
      casePanels: box(casePanels),
      casePanelsMarginTop: casePanels ? getComputedStyle(casePanels).marginTop : null,
      sheet: box(sheet),
      nav: box(nav),
    };
  });
  rows.push({ name: scenario.name, ...measured });
  if (shotDir) {
    await page.screenshot({ path: path.join(shotDir, `${scenario.name}.png`) });
  }
}

console.log(JSON.stringify(rows, null, 2));
await browser.close();
