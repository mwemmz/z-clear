/**
 * Second critique pass: geometry, focus, motion and theme checks that the
 * broad audit does not cover. Dev-only; no product dependency is added.
 *
 * Usage: node scripts/critique-ui.mjs
 * Requires the Vite dev server at http://127.0.0.1:5173.
 */
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const target = process.env.UI_CRITIQUE_TARGET ?? '/#/';
const label = process.env.CRITIQUE_LABEL ?? 'after';
const outDir = process.env.UI_CRITIQUE_OUT
  ? path.resolve(process.env.UI_CRITIQUE_OUT)
  : path.join(root, 'docs', 'backoffice-screenshots');
const chrome =
  process.env.CRITIQUE_CHROME_PATH ??
  process.env.CHROME_PATH ??
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const port = Number(process.env.CRITIQUE_PORT ?? 9445);
const profile = path.join(tmpdir(), 'zclear-critique');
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
// Reduced motion is a hard requirement; verify the app has no active animations.
await send('Emulation.setEmulatedMedia', {
  features: [{ name: 'prefers-reduced-motion', value: 'reduce' }],
});

const probe = `(() => {
  const visible = (element) => {
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    return style.display !== 'none' && style.visibility !== 'hidden' &&
      Number(style.opacity) > 0 && rect.width > 0 && rect.height > 0 &&
      !element.closest('.sr-only');
  };
  const all = Array.from(document.body.querySelectorAll('*')).filter(visible);
  const sizes = Array.from(new Set(all
    .filter((element) => Array.from(element.childNodes).some((node) => node.nodeType === 3 && node.textContent.trim()))
    .map((element) => Number.parseFloat(getComputedStyle(element).fontSize)))).sort((a, b) => a - b);
  const railLabels = Array.from(document.querySelectorAll('.app-rail__nav button > span'));
  const nav = document.querySelector('[data-testid="bottom-nav"]');
  const navItems = nav ? Array.from(nav.querySelectorAll('button, [role="button"]')) : [];
  const navLabels = navItems.map((item) => (item.textContent || '').trim());
  const navTops = navItems.map((item) => Math.round(item.getBoundingClientRect().top));
  const newItem = nav?.querySelector('.bottom-nav__item--new');
  const newTop = newItem ? Math.round(newItem.getBoundingClientRect().top) : null;
  const otherTops = navItems.filter((item) => item !== newItem).map((item) => Math.round(item.getBoundingClientRect().top));
  const focused = document.activeElement;
  const focusStyle = focused ? getComputedStyle(focused) : null;
  const rootStyle = getComputedStyle(document.documentElement);
  return {
    minTextSize: sizes[0] ?? null,
    textSizes: sizes,
    railLabels: railLabels.length,
    railLabelsVisible: railLabels.some((label) => visible(label)),
    phoneNavItems: navItems.length,
    phoneNavLabels: navLabels,
    raisedNewItem: nav ? newTop !== null && otherTops.length > 0 && newTop < Math.min(...otherTops) : null,
    pageTitle: document.querySelector('.page-header h1, .topbar__place strong')?.textContent?.trim() ?? null,
    headerActions: Array.from(document.querySelectorAll('.page-header__actions button, .page-header__actions a')).filter(visible).length,
    caseTabs: document.querySelectorAll('.case-tabs [role="tab"]').length,
    minTapSize: all
      .filter((element) => element.matches('button, a, select, summary, [role="button"]'))
      .reduce((min, element) => {
        const rect = element.getBoundingClientRect();
        return Math.min(min, rect.width, rect.height);
      }, Infinity),
    focusedElement: focused ? focused.tagName.toLowerCase() : null,
    focusOutline: focusStyle ? focusStyle.outlineWidth + ' ' + focusStyle.outlineStyle : null,
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    meaningfulAnimations: document
      .getAnimations()
      .filter((animation) => (animation.effect?.getTiming().duration ?? 0) > 0.01).length,
    accentFill: rootStyle.getPropertyValue('--accent-fill').trim(),
    onAccentFill: rootStyle.getPropertyValue('--on-accent-fill').trim(),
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
        const ready = await send('Runtime.evaluate', {
          expression: "Boolean(document.querySelector('.shell__content'))",
          returnByValue: true,
        });
        if (ready.result?.result?.value === true) {
          // A real keyboard step is needed for :focus-visible in Chrome.
          await send('Input.dispatchKeyEvent', {
            type: 'keyDown',
            key: 'Tab',
            code: 'Tab',
            windowsVirtualKeyCode: 9,
          });
          await send('Input.dispatchKeyEvent', {
            type: 'keyUp',
            key: 'Tab',
            code: 'Tab',
            windowsVirtualKeyCode: 9,
          });
          const response = await send('Runtime.evaluate', {
            expression: probe,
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
writeFileSync(path.join(outDir, `critique-${label}.json`), JSON.stringify(results, null, 2) + '\n');
console.log(
  `Wrote ${results.length} critique rows to ${path.relative(root, path.join(outDir, `critique-${label}.json`))}`,
);
socket.close();
browser.kill();
