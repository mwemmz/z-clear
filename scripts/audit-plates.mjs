/**
 * Dev-only plate audit. Uses the Chrome DevTools Protocol so no browser test
 * dependency is added to the product bundle.
 *
 * Usage: node scripts/audit-plates.mjs <round>
 * Requires the Vite dev server described in scripts/capture-plates.mjs.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const round = process.argv[2] ?? 'after';
const root = process.cwd();
const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = Number(process.env.PLATE_AUDIT_PORT ?? 9444);
const profile = path.join(tmpdir(), `zclear-plate-audit-${round}`);
const outDir = path.resolve(
  process.env.PLATE_AUDIT_OUT ?? path.join(root, 'docs', 'plate-screenshots'),
);
mkdirSync(outDir, { recursive: true });

const browser = spawn(
  chrome,
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=' + port,
    `--user-data-dir=${profile}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function cdpUrl() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await response.json();
      const page = targets.find((target) => target.type === 'page');
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      // Still starting.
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

await send('Page.enable');
await send('Runtime.enable');

const expression = `(() => {
  const layer = document.querySelector('.plate-layer');
  const panelSelectors = '.card, .glass-panel, .panel, .shell__content, .shell__header, .app-rail, .bottom-nav, .header-menu__panel, .notification-bell__panel, .sheet, .case-sheet, .loyalty-panel, .demo-drawer, .mode-pill';
  const textOnPhoto = Array.from(document.body.querySelectorAll('*'))
    .filter((element) => element.getClientRects().length > 0)
    .filter((element) => Array.from(element.childNodes).some((node) => node.nodeType === 3 && node.textContent.trim()))
    .filter((element) => !element.closest('.plate-layer'))
    .filter((element) => !element.closest('.skip-link'))
    .filter((element) => !element.closest(panelSelectors))
    .map((element) => (element.className || element.tagName).toString().slice(0, 60));
  const focusTarget = document.querySelector('button:not([disabled])');
  const focusStyle = focusTarget ? (() => {
    focusTarget.focus();
    const style = getComputedStyle(focusTarget);
    return { outlineWidth: style.outlineWidth, outlineStyle: style.outlineStyle, boxShadow: style.boxShadow };
  })() : null;
  return {
    hasLayer: Boolean(layer),
    ariaHidden: layer?.getAttribute('aria-hidden') ?? null,
    photo: layer?.getAttribute('data-photo') ?? null,
    intensity: layer?.getAttribute('data-intensity') ?? null,
    pictureVisible: Boolean(layer?.querySelector('.plate-layer__picture')),
    scrimBackground: layer ? getComputedStyle(layer.querySelector('.plate-layer__scrim')).backgroundImage.slice(0, 60) : null,
    textOnPhoto,
    focusStyle,
    theme: document.documentElement.getAttribute('data-theme'),
    blur: document.documentElement.getAttribute('data-plate-blur'),
    bodyStart: document.body.innerHTML.slice(0, 240),
  };
})()`;

const scenarios = [];
for (const theme of ['light', 'dark', 'cocoa']) {
  for (const photo of ['full', 'dim', 'off']) {
    scenarios.push({
      id: `importer-${theme}-${photo}`,
      role: 'client_viewer',
      target: '/#/',
      theme,
      photo,
    });
  }
}
scenarios.push({
  id: 'signin-light-full',
  role: '',
  target: '/#/sign-in',
  theme: 'light',
  photo: 'full',
});
scenarios.push({
  id: 'staff-dark-full',
  role: 'agent_staff',
  target: '/#/',
  theme: 'dark',
  photo: 'full',
});
scenarios.push({
  id: 'driver-cocoa-full',
  role: 'driver',
  target: '/#/check-in',
  theme: 'cocoa',
  photo: 'full',
});

const results = [];
for (const scenario of scenarios) {
  const params = new URLSearchParams({
    theme: scenario.theme,
    photo: scenario.photo,
    target: scenario.target,
  });
  if (scenario.role) params.set('role', scenario.role);
  await send('Page.navigate', { url: `${base}/role-shot.html?${params.toString()}` });
  let value;
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await sleep(250);
    const ready = await send('Runtime.evaluate', {
      expression: 'Boolean(document.querySelector(".plate-layer"))',
      returnByValue: true,
    });
    if (ready.result?.result?.value) {
      const response = await send('Runtime.evaluate', { expression, returnByValue: true });
      value = response.result?.result?.value;
      break;
    }
  }
  if (!value) {
    const diagnostic = await send('Runtime.evaluate', { expression, returnByValue: true });
    value = {
      error: 'plate layer never mounted',
      diagnostic: diagnostic.result?.result?.value ?? diagnostic.result?.exceptionDetails?.text,
    };
  }
  results.push({ ...scenario, ...value });
}

const failures = results.filter(
  (row) =>
    !row.hasLayer ||
    row.ariaHidden !== 'true' ||
    row.textOnPhoto.length > 0 ||
    (row.photo === 'off' && row.pictureVisible) ||
    (row.photo === 'full' && !row.pictureVisible) ||
    Boolean(row.error),
);

const report = {
  round,
  scenarios: results.length,
  failures: failures.length,
  note: 'Chrome DevTools DOM/computed-style audit; no pixel inspection was available in this session.',
  rows: results,
};
const file = path.join(outDir, `plate-audit-${round}.json`);
writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`);
console.log(
  `Audited ${results.length} plate scenarios; ${failures.length} failures. Report: ${path.relative(root, file)}`,
);
browser.kill('SIGTERM');
socket.close();
if (failures.length > 0) process.exitCode = 1;
