/**
 * Dev-only visual/a11y audit of the real web app across roles, themes and
 * viewports. Uses the Chrome DevTools Protocol so no browser test dependency
 * is added to the product bundle or the test suite.
 *
 * Usage: node scripts/audit-ui.mjs before|after
 * Requires the Vite dev server described in scripts/capture-ui.mjs.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

const set = process.argv[2];
if (set !== 'before' && set !== 'after') {
  console.error('Usage: node scripts/audit-ui.mjs before|after');
  process.exit(1);
}

const root = process.cwd();
const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const target = process.env.UI_AUDIT_TARGET ?? '/#/';
const outDir = process.env.UI_AUDIT_OUT
  ? path.resolve(process.env.UI_AUDIT_OUT)
  : path.join(root, 'docs', 'backoffice-screenshots');
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = Number(process.env.AUDIT_PORT ?? 9333);
const profile = path.join(tmpdir(), `zclear-audit-${set}`);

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
      // The browser is still starting.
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

const auditExpression = `(() => {
  const visible = (element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' &&
      Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0 &&
      !element.closest('.sr-only');
  };
  const all = Array.from(document.body.querySelectorAll('*')).filter(visible);
  const textNodes = all.filter((element) =>
    Array.from(element.childNodes).some((node) => node.nodeType === 3 && node.textContent.trim()),
  );
  const numeric = (value) => Number.parseFloat(value) || 0;
  const smallText = textNodes
    .map((element) => ({ element, size: numeric(getComputedStyle(element).fontSize) }))
    // Body copy must be >=15px; compact labels are allowed down to 13px.
    .filter((item) => item.size < 13);
  const smallTargets = all
    .filter((element) => element.matches('button, a, select, summary, [role="button"]'))
    .map((element) => ({
      label: (element.getAttribute('aria-label') || element.textContent || '').trim().slice(0, 40),
      rect: element.getBoundingClientRect(),
    }))
    .filter((item) => item.rect.height < 44 || item.rect.width < 44);
  const unlabelledIconButtons = all
    .filter((element) => element.matches('button'))
    .filter((element) => element.querySelector('svg') && element.textContent.trim() === '')
    .filter((element) => !element.getAttribute('aria-label') && !element.getAttribute('title'));
  const luminance = (color) => {
    const parts = color.match(/[\\d.]+/g)?.slice(0, 3).map((value) => Number(value) / 255) ?? [];
    const linear = parts.map((value) =>
      value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
    );
    return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 1) + 0.0722 * (linear[2] ?? 0);
  };
  const background = (element) => {
    let current = element;
    while (current && current !== document.documentElement) {
      const value = getComputedStyle(current).backgroundColor;
      if (value && !value.includes('rgba(0, 0, 0, 0)')) return value;
      current = current.parentElement;
    }
    return getComputedStyle(document.body).backgroundColor;
  };
  const contrast = (a, b) => {
    const first = luminance(a);
    const second = luminance(b);
    return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
  };
  const lowContrast = textNodes
    .map((element) => {
      const style = getComputedStyle(element);
      return { element, ratio: contrast(style.color, background(element)) };
    })
    .filter((item) => item.ratio < 4.5)
    .slice(0, 20)
    .map((item) => item.element.className + ':' + item.ratio.toFixed(2));
  const bodyText = (document.body.textContent || '');
  const rail = document.querySelector('.app-rail');
  const queue = document.querySelector('[data-testid="case-queue"]');
  return {
    theme: document.documentElement.dataset.theme || 'none',
    viewport: [window.innerWidth, window.innerHeight],
    bodyFontSize: getComputedStyle(document.body).fontSize,
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    smallTextCount: smallText.length,
    smallTextSizes: Array.from(new Set(smallText.map((item) => item.size))).sort(),
    smallTextSamples: smallText.slice(0, 8).map((item) => item.element.className + ':' + item.size),
    smallTargetCount: smallTargets.length,
    smallTargetSamples: smallTargets.slice(0, 8).map((item) => item.label),
    unlabelledIconButtons: unlabelledIconButtons.length,
    lowContrastCount: lowContrast.length,
    lowContrastSamples: lowContrast,
    brandCount: all.filter((element) => element.classList.contains('app-mark')).length,
    pointsMentions: (bodyText.match(/Points & referrals/g) || []).length,
    navCount: document.querySelectorAll('nav').length,
    bottomNav: Boolean(document.querySelector('[data-testid="bottom-nav"]')),
    railWidth: rail ? Math.round(rail.getBoundingClientRect().width) : 0,
    topbarHeight: (() => {
      const bar = document.querySelector('.topbar');
      return bar ? Math.round(bar.getBoundingClientRect().height) : 0;
    })(),
    caseTable: Boolean(document.querySelector('.case-table')),
    caseTabs: document.querySelectorAll('.case-tabs [role="tab"]').length,
    demoToolsVisible: (bodyText.match(/Sample data/g) || []).length,
    hash: window.location.hash,
    caseSwitcher: Boolean(document.querySelector('[data-testid="case-switcher"]')),
    prototypeBanner: Boolean(document.querySelector('[data-testid="prototype-banner"]')),
    modePills: document.querySelectorAll('[data-testid^="mode-pill-"]').length,
    statusAndLimits: bodyText.includes('Status and limits'),
    needsAction: bodyText.includes('Needs your action'),
    homeTiles: document.querySelectorAll('[data-testid="home-tile"]').length,
    checkinCards: document.querySelectorAll('[data-testid="checkin-card"]').length,
    statePanels: document.querySelectorAll('.state-panel').length,
    queueChildren: queue ? queue.children.length : 0,
    queueWidth: queue ? Math.round(queue.getBoundingClientRect().width) : 0,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  };
})()`;

const roles = ['platform_admin', 'agency_owner', 'agent_staff', 'client_viewer', 'driver'];
const themes = ['light', 'dark', 'cocoa'];
const viewports = [
  { name: '1366', size: [1366, 728] },
  { name: '360', size: [360, 800] },
];
const results = [];

for (const role of roles) {
  for (const theme of themes) {
    for (const viewport of viewports) {
      await send('Emulation.setDeviceMetricsOverride', {
        width: viewport.size[0],
        height: viewport.size[1],
        deviceScaleFactor: 1,
        mobile: false,
      });
      const url = `${base}/role-shot.html?role=${role}&theme=${theme}&target=${encodeURIComponent(target)}`;
      await send('Page.navigate', { url });
      let value = null;
      for (let attempt = 0; attempt < 160; attempt += 1) {
        // Wait for the signed-in shell, not just the login/redirect page.
        const ready = await send('Runtime.evaluate', {
          // Wait for the signed-in shell; the baseline uses a different marker.
          expression:
            set === 'before'
              ? "Boolean(document.querySelector('.shell__context'))"
              : "Boolean(document.querySelector('.shell__content'))",
          returnByValue: true,
        });
        if (ready.result?.result?.value === true) {
          const response = await send('Runtime.evaluate', {
            expression: auditExpression,
            returnByValue: true,
          });
          value = response.result?.result?.value;
          break;
        }
        await sleep(250);
      }
      results.push({ role, theme, viewport: viewport.name, ...value });
      console.log(`${role}/${theme}/${viewport.name}: ${JSON.stringify(value)}`);
    }
  }
}

mkdirSync(outDir, { recursive: true });
writeFileSync(path.join(outDir, `audit-${set}.json`), JSON.stringify(results, null, 2) + '\n');
console.log(
  `Wrote ${results.length} audit rows to ${path.relative(root, path.join(outDir, `audit-${set}.json`))}`,
);
socket.close();
browser.kill();
