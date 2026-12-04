/**
 * Rehearse the five-minute demo against the real web app.
 *
 * Default mode uses the in-browser sample workspace, so it needs no database
 * and makes no network calls. It walks all nine guided steps, fails on any
 * browser error and checks the hardcoded co-pilot on the draft-check surface.
 *
 * Live mode adds a seeded-API pass when credentials are supplied:
 *   DEMO_LIVE_EMAIL=... DEMO_LIVE_PASSWORD=... pnpm demo:rehearse -- --live
 *
 * Usage:
 *   pnpm demo:rehearse
 *   UI_BASE_URL=http://127.0.0.1:5173 pnpm demo:rehearse
 *
 * When UI_BASE_URL is not already answering, the script starts the web dev
 * server itself and stops it on exit. Chrome is taken from CHROME_PATH.
 */
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright-core';

const root = process.cwd();
const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const live = process.argv.includes('--live');
const budgetPath = path.join(root, 'apps', 'web', 'src', 'demo', 'demoSteps.ts');
const budgetSource = readFileSync(budgetPath, 'utf8');
const budgets = [...budgetSource.matchAll(/seconds:\s*(\d+)/g)].map((match) => Number(match[1]));
const budgetTotal = budgets.reduce((total, seconds) => total + seconds, 0);
const STEP_COUNT = 9;
const BUDGET_SECONDS = 270;

const failures = [];
const browserErrors = [];
const transitions = [];
let server = null;

function fail(message) {
  failures.push(message);
  console.error(`FAIL ${message}`);
}

function format(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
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
  console.log('Starting web dev server for the rehearsal…');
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

function watchBrowser(page) {
  page.on('pageerror', (error) => browserErrors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(`console: ${message.text()}`);
  });
}

async function waitForStep(page, step) {
  await page
    .getByTestId('demo-step-count')
    .filter({ hasText: `Step ${step} of ${STEP_COUNT}` })
    .waitFor({ state: 'visible', timeout: 20_000 });
}

async function runCopilotCheck(page) {
  const trigger = page.getByTestId('copilot-trigger-draft-error').first();
  await trigger.waitFor({ state: 'visible', timeout: 20_000 });
  await trigger.click();

  const drawer = page.getByTestId('copilot-drawer');
  await drawer.waitFor({ state: 'visible', timeout: 10_000 });
  const honesty = await page.getByTestId('copilot-honesty').innerText();
  if (!honesty.includes('Demo AI. Context-limited to this case. No live tax advice.')) {
    fail('co-pilot honesty label is missing or changed');
  }
  const fallback = await page.getByTestId('copilot-fallback').innerText();
  if (
    !fallback.includes(
      'I can only help explain the specific documents and errors on this case file.',
    )
  ) {
    fail('co-pilot scope fallback is missing or changed');
  }

  const expected = [
    ['draft-error', 'draft-check quantity mismatch'],
    ['advance-tax', 'K7,200'],
    ['commercial-invoice', 'Commercial Invoice'],
  ];
  for (const [id, phrase] of expected) {
    await page.getByTestId(`copilot-chip-${id}`).click();
    const answer = page.getByTestId(`copilot-answer-${id}`).last();
    const text = await answer.innerText();
    if (!text.includes(phrase)) {
      fail(`co-pilot answer for ${id} did not contain "${phrase}"`);
    }
  }

  await page.getByRole('button', { name: 'Close co-pilot' }).click();
  await drawer.waitFor({ state: 'detached', timeout: 10_000 });
  console.log('Co-pilot: drawer, honesty label, fallback and three preset answers passed.');
}

async function walkGuidedDemo(page) {
  await page.goto(`${base}/#/sign-in`, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: 'Try a demo' }).click();
  await page.getByTestId('start-guided-demo').click();
  await page.getByTestId('demo-guide').waitFor({ state: 'visible', timeout: 15_000 });

  for (let step = 1; step <= STEP_COUNT; step += 1) {
    const started = Date.now();
    await waitForStep(page, step);
    await page.getByTestId('demo-narration').waitFor({ state: 'visible', timeout: 10_000 });

    if (step === 4) {
      await runCopilotCheck(page);
    }

    transitions.push({ step, ms: Date.now() - started });

    if (step < STEP_COUNT) {
      await page.getByRole('button', { name: 'Next step' }).click();
    }
  }

  await page.getByRole('button', { name: 'Finish demo' }).waitFor({ state: 'visible' });
  await page.getByRole('button', { name: 'Reset demo' }).click();
  await waitForStep(page, 1);
  console.log(`Guided demo: ${STEP_COUNT} steps, reset to step 1.`);
}

async function walkSeededApi(page) {
  const email = process.env.DEMO_LIVE_EMAIL;
  const password = process.env.DEMO_LIVE_PASSWORD;
  if (!email || !password) {
    fail('--live needs DEMO_LIVE_EMAIL and DEMO_LIVE_PASSWORD');
    return;
  }

  await page.goto(`${base}/#/sign-in`, { waitUntil: 'domcontentloaded' });
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByTestId('role-badge').waitFor({ state: 'visible', timeout: 20_000 });
  await page.goto(`${base}/#/cases`, { waitUntil: 'domcontentloaded' });
  await page.getByTestId('case-queue').waitFor({ state: 'visible', timeout: 20_000 });
  console.log('Seeded API: sign-in and case queue loaded.');
}

async function main() {
  if (budgets.length !== STEP_COUNT) {
    fail(`demo has ${budgets.length} step budgets, expected ${STEP_COUNT}`);
  }
  if (budgetTotal > BUDGET_SECONDS) {
    fail(`screen-time budget is ${format(budgetTotal)}, over ${format(BUDGET_SECONDS)}`);
  }
  console.log(
    `Budget: ${format(budgetTotal)} of ${format(BUDGET_SECONDS)} across ${budgets.length} steps.`,
  );

  await ensureServer();
  const browser = await chromium.launch({ executablePath: chrome, headless: true });
  const context = await browser.newContext({ viewport: { width: 1366, height: 900 } });
  const page = await context.newPage();
  watchBrowser(page);

  try {
    await walkGuidedDemo(page);
    if (live) await walkSeededApi(page);
  } finally {
    await context.close();
    await browser.close();
    stopServer();
  }

  for (const item of transitions) {
    console.log(`  step ${item.step}: ${item.ms}ms to settle`);
  }

  if (browserErrors.length > 0) {
    for (const error of browserErrors) fail(error);
  }

  if (failures.length > 0) {
    console.error(`\nRehearsal failed with ${failures.length} issue(s).`);
    process.exitCode = 1;
  } else {
    console.log('\nRehearsal passed with no browser errors.');
  }
}

main().catch((error) => {
  stopServer();
  console.error(error);
  process.exitCode = 1;
});
