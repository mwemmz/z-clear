/**
 * Headless check for the second UI-unification pass.
 *
 * Runs against the in-browser sample workspace through the dev-only
 * `/role-shot.html` harness, so it needs no database and makes no API calls.
 * At 1440x900 and 390x844 it fails when:
 *  - a case reference is rendered more than once in the visible case queue
 *  - the desktop grid and the mobile mini cards are both visible
 *  - the case file repeats reference, client, goods, route or stage facts
 *  - the case file still carries the old standalone stage track or a second
 *    progress element beside the recorded-stage bar
 *  - the Demo tag is oversized, a stage label wraps, or the page scrolls
 *    sideways
 *  - stray placeholder text appears, or the browser logs an error
 *
 * Usage:
 *   pnpm verify:ui-pass-2
 *   UI_BASE_URL=http://127.0.0.1:5173 pnpm verify:ui-pass-2
 *
 * When UI_BASE_URL is not already answering, the script starts the web dev
 * server itself and stops it on exit. Chrome is taken from CHROME_PATH.
 */
import { spawn, spawnSync } from 'node:child_process';
import process from 'node:process';
import { chromium } from 'playwright-core';

const root = process.cwd();
const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const DESKTOP = { width: 1440, height: 900 };
const MOBILE = { width: 390, height: 844 };
const MATRIX = [
  { role: 'agent_staff', route: '/' },
  { role: 'agent_staff', route: '/cases' },
  { role: 'client_viewer', route: '/' },
  { role: 'client_viewer', route: '/cases' },
];
const SUSPICIOUS = /\b(undefined|NaN|TODO|FIXME|lorem|placeholder|TBD)\b|\[object Object\]|\uFFFD/i;

const failures = [];
let server = null;
let currentLabel = 'page';

function fail(message) {
  failures.push(message);
  console.error(`FAIL ${message}`);
}

function watch(page) {
  page.on('pageerror', (error) => fail(`${currentLabel}: page error: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') fail(`${currentLabel}: console error: ${message.text()}`);
  });
}

async function reachable() {
  try {
    const response = await fetch(base, { signal: AbortSignal.timeout(1500) });
    return response.ok;
  } catch {
    return false;
  }
}

async function ensureServer() {
  if (await reachable()) return;
  console.log('Starting web dev server for the UI check…');
  server = spawn(
    'pnpm',
    ['--filter', '@zclear/web', 'dev', '--host', '127.0.0.1', '--port', '5173', '--strictPort'],
    { cwd: root, stdio: 'inherit', shell: process.platform === 'win32' },
  );
  for (let attempt = 0; attempt < 120; attempt += 1) {
    if (await reachable()) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`Web dev server did not start at ${base}`);
}

function stopServer() {
  if (!server) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    server.kill('SIGTERM');
  }
  server = null;
}

async function open(page, role, route, viewport, label) {
  await page.setViewportSize(viewport);
  await page.goto(
    `${base}/role-shot.html?role=${role}&theme=light&target=${encodeURIComponent(`/#${route}`)}`,
    { waitUntil: 'domcontentloaded' },
  );
  await page.waitForSelector('.shell__content', { timeout: 20_000 });
  await page.waitForTimeout(900);
  const url = await page.evaluate(() => window.location.hash);
  if (url !== `#${route}`) fail(`${label}: expected route #${route}, landed on ${url}`);
}

const pageProbe = `(() => {
  const visible = (el) => {
    const rect = el.getBoundingClientRect();
    const style = getComputedStyle(el);
    return (
      rect.width > 0 &&
      rect.height > 0 &&
      style.display !== 'none' &&
      style.visibility !== 'hidden' &&
      Number(style.opacity) > 0 &&
      !el.closest('[aria-hidden="true"]')
    );
  };
  const count = (selector) =>
    Array.from(document.querySelectorAll(selector)).filter(visible).length;
  const text = document.body.innerText;
  const references = text.match(/ZCLR-\\d+/g) ?? [];
  const uniqueReferences = Array.from(new Set(references));
  return {
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    suspicious: Array.from(new Set(text.match(${SUSPICIOUS.toString()}) ?? [])),
    references,
    uniqueReferences,
    visibleRows: count('[data-testid="case-row"]'),
    visibleGridCards: count('.visual-case-card'),
    visibleMiniCards: count('.mini-case'),
    demoTag: (() => {
      const el = document.querySelector('.demo-tag > summary');
      if (!el || !visible(el)) return null;
      const rect = el.getBoundingClientRect();
      return { width: Math.round(rect.width), height: Math.round(rect.height) };
    })(),
    stageLabels: Array.from(document.querySelectorAll('.stage-track__label'))
      .filter(visible)
      .map((el) => {
        const rect = el.getBoundingClientRect();
        return { text: el.textContent.trim(), width: Math.round(rect.width), height: Math.round(rect.height) };
      }),
    caseFacts: {
      reference: count('[data-testid="case-reference"]'),
      client: count('[data-testid="case-client"]'),
      goods: count('[data-testid="case-goods"]'),
      route: count('[data-testid="case-route"]'),
      stage: count('[data-testid="case-stage"]'),
    },
    stageTracks: count('.stage-track'),
    progressBars: count('[role="progressbar"]'),
    progressValues: Array.from(document.querySelectorAll('[role="progressbar"]'))
      .filter(visible)
      .map((el) => ({
        now: el.getAttribute('aria-valuenow'),
        min: el.getAttribute('aria-valuemin'),
        max: el.getAttribute('aria-valuemax'),
      })),
    headings: Array.from(document.querySelectorAll('h1, h2, h3'))
      .filter(visible)
      .map((el) => el.textContent.trim())
      .filter(Boolean),
  };
})()`;

async function inspect(page) {
  return page.evaluate(pageProbe);
}

function checkChrome(label, data, viewport) {
  if (data.overflowX > 2) fail(`${label}: horizontal overflow ${data.overflowX}px`);
  if (data.suspicious.length > 0) fail(`${label}: stray text ${JSON.stringify(data.suspicious)}`);
  if (!data.demoTag) fail(`${label}: Demo tag is not visible`);
  else if (data.demoTag.width > 72 || data.demoTag.height > 40) {
    fail(
      `${label}: Demo tag is ${data.demoTag.width}x${data.demoTag.height}px, expected at most 72x40px`,
    );
  }
  for (const labelInfo of data.stageLabels) {
    if (labelInfo.height > 22) {
      fail(`${label}: stage label "${labelInfo.text}" wraps to ${labelInfo.height}px`);
    }
  }
  if (viewport === MOBILE && data.visibleGridCards > 0) {
    fail(`${label}: desktop case grid is visible on mobile`);
  }
  if (viewport === DESKTOP && data.visibleMiniCards > 0) {
    fail(`${label}: mobile mini cards are visible on desktop`);
  }
}

function checkCaseQueue(label, data) {
  if (data.uniqueReferences.length === 0) {
    fail(`${label}: no case references rendered`);
    return;
  }
  if (data.references.length !== data.uniqueReferences.length) {
    fail(
      `${label}: case references repeat (${data.references.length} rendered, ${data.uniqueReferences.length} unique)`,
    );
  }
  if (data.visibleRows !== data.uniqueReferences.length) {
    fail(`${label}: ${data.visibleRows} visible rows for ${data.uniqueReferences.length} cases`);
  }
}

function checkCaseFile(label, data) {
  for (const [fact, count] of Object.entries(data.caseFacts)) {
    if (count !== 1) fail(`${label}: expected one ${fact} fact, found ${count}`);
  }
  if (data.stageTracks !== 0) {
    fail(`${label}: standalone stage track is still rendered (${data.stageTracks})`);
  }
  if (data.progressBars !== 1) {
    fail(`${label}: expected one progress bar, found ${data.progressBars}`);
  } else {
    const [value] = data.progressValues;
    const now = Number(value?.now);
    const min = Number(value?.min);
    const max = Number(value?.max);
    if (
      !Number.isFinite(now) ||
      !Number.isFinite(min) ||
      !Number.isFinite(max) ||
      now < min ||
      now > max
    ) {
      fail(`${label}: progress bar has invalid values ${JSON.stringify(value)}`);
    }
  }
}

async function main() {
  await ensureServer();
  const browser = await chromium.launch({ executablePath: chrome, headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();
  try {
    for (const viewport of [DESKTOP, MOBILE]) {
      const size = `${viewport.width}x${viewport.height}`;
      for (const { role, route } of MATRIX) {
        const label = `${role} ${route} ${size}`;
        await open(page, role, route, viewport, label);
        const data = await inspect(page);
        watch(page, label);
        checkChrome(label, data, viewport);
        if (route === '/cases') checkCaseQueue(label, data);
        console.log(`ok ${label}`);
      }

      // Open the first case from the list, so the check covers the real navigation.
      const label = `agent_staff case file ${size}`;
      await open(page, 'agent_staff', '/cases', viewport, label);
      await page
        .locator(viewport === MOBILE ? '.mini-case' : '.visual-case-card')
        .first()
        .click();
      await page.waitForSelector('[data-testid="case-reference"]', { timeout: 20_000 });
      await page.waitForTimeout(600);
      const data = await inspect(page);
      watch(page, label);
      if (!page.url().includes('/cases/')) fail(`${label}: did not open a case route`);
      checkChrome(label, data, viewport);
      checkCaseFile(label, data);
      console.log(`ok ${label}`);
    }
  } finally {
    await context.close();
    await browser.close();
    stopServer();
  }

  if (failures.length > 0) {
    console.error(`\nUI pass 2 check failed with ${failures.length} issue(s).`);
    process.exitCode = 1;
  } else {
    console.log('\nUI pass 2 check passed with no browser errors.');
  }
}

main().catch((error) => {
  console.error(error);
  stopServer();
  process.exitCode = 1;
});
