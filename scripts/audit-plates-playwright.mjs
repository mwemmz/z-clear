/**
 * Playwright + axe-core audit of the photographic plate system.
 *
 * Captures every role, theme, Photo setting and required viewport and asserts
 * that no visible text sits on an unpaneled plate. Dev-only: it uses the
 * role-shot harness and is never part of the production bundle.
 *
 * Usage: node scripts/audit-plates-playwright.mjs <round>
 * Requires: pnpm --filter @zclear/web dev -- --host 127.0.0.1 --port 5173 --strictPort
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import axe from 'axe-core';
import { chromium } from 'playwright-core';

const round = process.argv[2] ?? 'after';
const root = process.cwd();
const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outDir = path.resolve(
  process.env.PLATE_A11Y_OUT ?? path.join(root, 'docs', 'ui-redesign-screenshots', 'plates', round),
);
mkdirSync(outDir, { recursive: true });

const screens = [
  { name: 'signin', role: '', target: '/#/sign-in' },
  { name: 'importer', role: 'client_viewer', target: '/#/' },
  { name: 'agent', role: 'agent_staff', target: '/#/' },
  { name: 'admin', role: 'platform_admin', target: '/#/' },
  { name: 'driver', role: 'driver', target: '/#/check-in' },
];
const themes = ['light', 'dark', 'cocoa'];
const photos = ['full', 'dim', 'off'];
const viewports = [
  { name: '1366x768', width: 1366, height: 768 },
  { name: '1920x1080', width: 1920, height: 1080 },
  { name: '390x844', width: 390, height: 844 },
];
const minimal = process.env.PLATE_A11Y_MINIMAL === '1';
const selectedScreens = minimal ? [screens[1], screens[4]] : screens;
const selectedThemes = minimal ? ['light'] : themes;
const selectedPhotos = minimal ? ['full'] : photos;
const selectedViewports = minimal ? [viewports[2]] : viewports;

const browser = await chromium.launch({ executablePath: chrome, headless: true });
const context = await browser.newContext();
await context.addInitScript({ content: axe.source });
const page = await context.newPage();

const inspect = () =>
  page.evaluate(() => {
    const layer = document.querySelector('.plate-layer');
    const panelSelectors = [
      '.card',
      '.glass-panel',
      '.panel',
      '.shell__content',
      '.shell__header',
      '.app-rail',
      '.bottom-nav',
      '.header-menu__panel',
      '.notification-bell__panel',
      '.case-sheet',
      '.loyalty-panel',
      '.demo-drawer',
      '.mode-pill',
      '.skip-link',
      '[data-plate-headline]',
    ].join(', ');
    const textOnPhoto = Array.from(document.body.querySelectorAll('*'))
      .filter((element) => element.getClientRects().length > 0)
      .filter((element) =>
        Array.from(element.childNodes).some(
          (node) => node.nodeType === 3 && node.textContent?.trim(),
        ),
      )
      .filter((element) => !element.closest('.plate-layer'))
      .filter((element) => !element.closest('[aria-hidden="true"]'))
      .filter((element) => !element.closest(panelSelectors))
      .map((element) => (element.className || element.tagName).toString().slice(0, 80));
    // Audit keyboard focus, not programmatic focus: :focus-visible is the
    // contract for people using a keyboard or switch device.
    const focusTarget = document.activeElement;
    let focusStyle = null;
    if (focusTarget && focusTarget !== document.body) {
      const style = getComputedStyle(focusTarget);
      focusStyle = {
        outlineWidth: style.outlineWidth,
        outlineStyle: style.outlineStyle,
        boxShadow: style.boxShadow,
      };
    }
    return {
      hasLayer: Boolean(layer),
      ariaHidden: layer?.getAttribute('aria-hidden') ?? null,
      photo: layer?.getAttribute('data-photo') ?? null,
      intensity: layer?.getAttribute('data-intensity') ?? null,
      pictureVisible: Boolean(layer?.querySelector('.plate-layer__picture')),
      scrimVisible: Boolean(
        layer?.querySelector('.plate-layer__scrim') &&
        getComputedStyle(layer.querySelector('.plate-layer__scrim')).display !== 'none',
      ),
      textOnPhoto,
      focusStyle,
      theme: document.documentElement.getAttribute('data-theme'),
      bodyBackground: getComputedStyle(document.body).backgroundColor,
      blur: document.documentElement.getAttribute('data-plate-blur'),
    };
  });

const runAxe = () =>
  page.evaluate(async () => {
    const results = await window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    });
    return results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.length,
      targets: violation.nodes.slice(0, 3).map((node) => node.target.join(' ')),
    }));
  });

const rows = [];
for (const screen of selectedScreens) {
  for (const theme of selectedThemes) {
    for (const photo of selectedPhotos) {
      for (const viewport of selectedViewports) {
        const id = `${screen.name}-${theme}-${photo}-${viewport.name}`;
        await page.setViewportSize({ width: viewport.width, height: viewport.height });
        const params = new URLSearchParams({
          theme,
          photo,
          target: screen.target,
        });
        if (screen.role) params.set('role', screen.role);
        await page.goto(`${base}/role-shot.html?${params.toString()}`, {
          waitUntil: 'domcontentloaded',
        });
        await page.waitForSelector('.plate-layer', { timeout: 15000 });
        await page.waitForLoadState('load');
        await page.waitForTimeout(150);
        await page.keyboard.press('Tab');

        const structure = await inspect();
        const violations = await runAxe();
        const screenshot = path.join(outDir, `${id}.jpg`);
        await page.screenshot({ path: screenshot, type: 'jpeg', quality: 72 });

        const reasons = [];
        if (!structure.hasLayer) reasons.push('plate layer missing');
        if (structure.ariaHidden !== 'true') reasons.push('plate layer is not aria-hidden');
        if (structure.textOnPhoto.length > 0) reasons.push('text on unpaneled plate');
        if (photo === 'off' && structure.pictureVisible)
          reasons.push('picture shown with Photo Off');
        if (photo === 'off' && structure.scrimVisible) reasons.push('scrim shown with Photo Off');
        if (photo !== 'off' && !structure.pictureVisible) reasons.push('picture missing');
        if (photo !== 'off' && !structure.scrimVisible) reasons.push('scrim missing');
        if (photo !== 'off' && structure.bodyBackground !== 'rgba(0, 0, 0, 0)')
          reasons.push('body background hides plate');
        if (structure.theme !== theme)
          reasons.push(`theme is ${structure.theme}, expected ${theme}`);
        const focus = structure.focusStyle;
        if (
          !focus ||
          focus.outlineStyle === 'none' ||
          Number.parseFloat(focus.outlineWidth) < 2 ||
          !focus.boxShadow.includes('2px')
        ) {
          reasons.push('focus ring is not a visible double ring');
        }
        for (const violation of violations) reasons.push(`axe:${violation.id}`);

        rows.push({
          id,
          role: screen.role || 'sign-in',
          target: screen.target,
          theme,
          photo,
          viewport: viewport.name,
          screenshot: path.relative(root, screenshot).replaceAll('\\', '/'),
          ...structure,
          violations,
          reasons,
        });
      }
    }
  }
}

const failures = rows.filter((row) => row.reasons.length > 0);
const report = {
  round,
  scenarios: rows.length,
  failures: failures.length,
  note: 'Playwright + axe-core against the dev harness. All data is synthetic.',
  rows,
};
const reportPath = path.join(outDir, `plate-audit-${round}.json`);
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
await context.close();
await browser.close();

console.log(
  `Audited ${rows.length} plate scenarios; ${failures.length} failures. Report: ${path.relative(root, reportPath)}`,
);
if (failures.length > 0) {
  for (const row of failures.slice(0, 8)) console.log(`  ${row.id}: ${row.reasons.join(', ')}`);
  process.exitCode = 1;
}
