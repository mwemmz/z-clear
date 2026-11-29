/**
 * Headless regression check for the case queue.
 *
 * Opens the sample workspace at 1366x728 for staff roles in every theme,
 * navigates to Cases, and fails if no case row is actually inside the viewport.
 * This catches the grid-stretch bug where rows existed in the DOM but were
 * pushed hundreds of pixels below the fold.
 *
 * Usage: node scripts/verify-case-queue.mjs
 * Requires a dev server at http://127.0.0.1:5173 (override with UI_BASE_URL).
 */
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = Number(process.env.QUEUE_CHECK_PORT ?? 9451);
const browser = spawn(
  chrome,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${path.join(tmpdir(), 'zclear-queue-check')}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const VIEWPORT = { width: 1366, height: 728 };
const ROLES = ['platform_admin', 'agent_staff'];
const THEMES = ['light', 'dark', 'cocoa'];

async function cdpUrl() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await response.json();
      const page = targets.find((target) => target.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      // Chrome is still starting.
    }
    await sleep(250);
  }
  throw new Error('Chrome DevTools endpoint did not start');
}

const socket = new WebSocket(await cdpUrl());
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true });
  socket.addEventListener('error', reject, { once: true });
});

let nextId = 0;
const pending = new Map();
socket.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (!message.id) return;
  const resolve = pending.get(message.id);
  if (!resolve) return;
  pending.delete(message.id);
  resolve(message);
});

function send(method, params = {}) {
  const id = ++nextId;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => pending.set(id, resolve));
}

async function evaluate(expression) {
  const response = await send('Runtime.evaluate', { expression, returnByValue: true });
  return response.result?.result?.value;
}

const rowProbe = `(() => {
  const rows = Array.from(document.querySelectorAll(
    '[data-testid="case-queue"] [data-testid="case-row"], [data-testid="case-queue"] .mini-case',
  ));
  const visible = rows.filter((row) => {
    const style = getComputedStyle(row);
    const rect = row.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' &&
      Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0 &&
      rect.top < ${VIEWPORT.height} && rect.bottom > 0;
  });
  return {
    rowCount: rows.length,
    visibleCount: visible.length,
    first: visible[0]
      ? {
          text: visible[0].textContent.trim().slice(0, 80),
          top: Math.round(visible[0].getBoundingClientRect().top),
          height: Math.round(visible[0].getBoundingClientRect().height),
        }
      : null,
  };
})()`;

await send('Page.enable');
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', {
  width: VIEWPORT.width,
  height: VIEWPORT.height,
  deviceScaleFactor: 1,
  mobile: false,
});

const results = [];
let failed = false;
try {
  for (const role of ROLES) {
    for (const theme of THEMES) {
      const target = '/#/cases';
      await send('Page.navigate', {
        url: `${base}/role-shot.html?role=${role}&theme=${theme}&target=${encodeURIComponent(target)}`,
      });
      for (let attempt = 0; attempt < 160; attempt += 1) {
        if (await evaluate('Boolean(document.querySelector(\'[data-testid="role-badge"]\'))'))
          break;
        await sleep(250);
      }
      // The pre-router shell needs the rail click; the router shell reads the hash.
      await evaluate(`(() => {
        const button = document.querySelector('.app-rail__nav button[aria-label="Cases"]');
        if (button) button.click();
      })()`);
      let value = null;
      for (let attempt = 0; attempt < 80; attempt += 1) {
        value = await evaluate(rowProbe);
        if (value?.visibleCount > 0) break;
        await sleep(250);
      }
      const passed = Boolean(value?.visibleCount > 0);
      if (!passed) failed = true;
      results.push({ role, theme, ...value, passed });
      console.log(
        `${role}/${theme}: ${passed ? 'PASS' : 'FAIL'} ` +
          `${value?.visibleCount ?? 0}/${value?.rowCount ?? 0} visible rows` +
          (value?.first ? ` (first at y=${value.first.top}, h=${value.first.height})` : ''),
      );
    }
  }
} finally {
  socket.close();
  browser.kill();
}

if (failed) {
  console.error('Case queue visibility check failed.');
  process.exitCode = 1;
} else {
  console.log('Case queue visibility check passed in all roles and themes.');
}
