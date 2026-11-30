/**
 * Dev-only geometry and colour-contrast verification for the photo-first
 * redesign. Checks the directional scrim tokens, the PC subject/panel-free
 * zone, the mobile sheet/nav band and axe colour contrast.
 *
 * Usage: node scripts/verify-photo-geometry.mjs
 * Requires the Vite dev server at http://127.0.0.1:5173.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import axe from 'axe-core';
import { chromium } from 'playwright-core';

const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outDir = path.resolve(
  process.env.PHOTO_GEOMETRY_OUT ??
    path.join(process.cwd(), 'docs', 'ui-redesign-screenshots', 'plates', 'final'),
);
mkdirSync(outDir, { recursive: true });

const caseId = '00000000-0000-4000-8000-000000000101';
const scenarios = [
  {
    id: 'pc-case-light-1366',
    kind: 'pc-case',
    role: 'agent_staff',
    theme: 'light',
    target: `/#/cases/${caseId}`,
    width: 1366,
    height: 768,
    waitFor: '[data-testid="case-overview"]',
  },
  {
    id: 'pc-case-light-1920',
    kind: 'pc-case',
    role: 'agent_staff',
    theme: 'light',
    target: `/#/cases/${caseId}`,
    width: 1920,
    height: 1080,
    waitFor: '[data-testid="case-overview"]',
  },
  {
    id: 'pc-case-cocoa-1366',
    kind: 'pc-case',
    role: 'agent_staff',
    theme: 'cocoa',
    target: `/#/cases/${caseId}`,
    width: 1366,
    height: 768,
    waitFor: '[data-testid="case-overview"]',
  },
  {
    id: 'pc-case-dark-1366',
    kind: 'pc-case',
    role: 'agent_staff',
    theme: 'dark',
    target: `/#/cases/${caseId}`,
    width: 1366,
    height: 768,
    waitFor: '[data-testid="case-overview"]',
  },
  {
    id: 'mobile-home-light',
    kind: 'mobile-home',
    role: 'client_viewer',
    theme: 'light',
    target: '/#/',
    width: 390,
    height: 844,
    waitFor: '[data-testid="importer-home"]',
  },
  {
    id: 'mobile-sheet-light',
    kind: 'mobile-sheet',
    role: 'client_viewer',
    theme: 'light',
    target: '/#/cases',
    width: 390,
    height: 844,
    click: 'Quick view',
    waitFor: '.page',
  },
  {
    id: 'mobile-home-cocoa',
    kind: 'mobile-home',
    role: 'client_viewer',
    theme: 'cocoa',
    target: '/#/',
    width: 390,
    height: 844,
    waitFor: '[data-testid="importer-home"]',
  },
  {
    id: 'mobile-home-dark',
    kind: 'mobile-home',
    role: 'client_viewer',
    theme: 'dark',
    target: '/#/',
    width: 390,
    height: 844,
    waitFor: '[data-testid="importer-home"]',
  },
  {
    id: 'signin-light',
    kind: 'signin',
    role: '',
    theme: 'light',
    target: '/#/sign-in',
    width: 1366,
    height: 768,
    waitFor: '.login-brand h1',
  },
];

const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: ['--no-first-run', '--no-default-browser-check'],
});
const context = await browser.newContext();
await context.addInitScript({ content: axe.source });
const page = await context.newPage();
const rows = [];

for (const scenario of scenarios) {
  await page.setViewportSize({ width: scenario.width, height: scenario.height });
  const params = new URLSearchParams({
    theme: scenario.theme,
    photo: 'full',
    target: scenario.target,
  });
  if (scenario.role) params.set('role', scenario.role);
  await page.goto(`${base}/role-shot.html?${params.toString()}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.plate-layer', { timeout: 30_000 });
  await page.waitForSelector(scenario.waitFor, { timeout: 30_000 });
  await page.waitForLoadState('load');
  if (scenario.click) {
    const trigger = page.getByText(scenario.click, { exact: true });
    await trigger.waitFor({ timeout: 15_000 });
    await trigger.click();
    await page.waitForSelector('.case-sheet', { timeout: 15_000 });
  }
  await page.waitForTimeout(150);

  const measured = await page.evaluate(() => {
    const rectOf = (element) => {
      if (!element) return null;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return {
        left: Math.round(rect.left),
        top: Math.round(rect.top),
        right: Math.round(rect.right),
        bottom: Math.round(rect.bottom),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        radius: style.borderTopLeftRadius,
        position: style.position,
      };
    };
    const overlap = (a, b) => {
      if (!a || !b) return 0;
      const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return width * height;
    };
    const layer = document.querySelector('.plate-layer');
    const scrim = layer?.querySelector('.plate-layer__scrim');
    const rootStyle = getComputedStyle(document.documentElement);
    const content = document.querySelector('.shell__content');
    const casePage = document.querySelector('.case-page');
    const casePanels = document.querySelector('.case-panels');
    const sheet = document.querySelector('.case-sheet');
    const nav = document.querySelector('.bottom-nav');
    const contentRect = content?.getBoundingClientRect();
    const panelRects = casePage
      ? Array.from(casePage.children).map((element) => element.getBoundingClientRect())
      : [];
    const panelRight =
      panelRects.length > 0 ? Math.max(...panelRects.map((rect) => rect.right)) : null;
    const subjectZone = contentRect
      ? {
          left: contentRect.left + contentRect.width * 0.65,
          top: window.innerHeight * 0.4,
          right: contentRect.right,
          bottom: window.innerHeight,
        }
      : null;
    const subjectArea = subjectZone
      ? Math.max(1, (subjectZone.right - subjectZone.left) * (subjectZone.bottom - subjectZone.top))
      : 1;
    const subjectPanelRatio = subjectZone
      ? panelRects.reduce((sum, rect) => sum + overlap(rect, subjectZone), 0) / subjectArea
      : null;

    return {
      viewport: { width: window.innerWidth, height: window.innerHeight },
      plate: {
        present: Boolean(layer),
        ariaHidden: layer?.getAttribute('aria-hidden') ?? null,
        photo: layer?.getAttribute('data-photo') ?? null,
        intensity: layer?.getAttribute('data-intensity') ?? null,
        band: layer?.getAttribute('data-band') ?? null,
        box: rectOf(layer),
      },
      scrim: {
        tokens: {
          textzone: Number.parseFloat(rootStyle.getPropertyValue('--plate-scrim-textzone')),
          subject: Number.parseFloat(rootStyle.getPropertyValue('--plate-scrim-subject')),
        },
        background: scrim ? getComputedStyle(scrim).backgroundImage : '',
      },
      content: rectOf(content),
      panelRight: panelRight === null ? null : Math.round(panelRight),
      freeRatio:
        contentRect && panelRight !== null
          ? Number(((contentRect.right - panelRight) / contentRect.width).toFixed(3))
          : null,
      subjectPanelRatio: subjectPanelRatio === null ? null : Number(subjectPanelRatio.toFixed(3)),
      overlap: casePanels ? getComputedStyle(casePanels).marginTop : null,
      sheet: rectOf(sheet),
      nav: rectOf(nav),
    };
  });

  const contrast = await page.evaluate(async () => {
    const results = await window.axe.run(document, {
      runOnly: { type: 'rule', values: ['color-contrast'] },
    });
    return results.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      nodes: violation.nodes.length,
      targets: violation.nodes.slice(0, 3).map((node) => node.target.join(' ')),
    }));
  });

  const reasons = [];
  const { plate, scrim } = measured;
  if (!plate.present || plate.ariaHidden !== 'true') reasons.push('plate layer is not decorative');
  if (plate.photo !== 'full' || plate.intensity === 'off') reasons.push('plate is not visible');
  if (Math.abs(scrim.tokens.textzone - 0.67) > 0.01) reasons.push('text-zone scrim is not 0.67');
  if (Math.abs(scrim.tokens.subject - 0.16) > 0.01) reasons.push('subject-zone scrim is not 0.16');

  const isMobile = scenario.width < 768;
  const expectedBand = {
    hero: isMobile ? scenario.height * 0.44 : Math.min(460, Math.max(280, scenario.height * 0.44)),
    compact: 160,
    strip: 176,
  }[plate.band];
  if (!expectedBand) reasons.push(`unknown plate band ${plate.band ?? 'missing'}`);
  if (!expectedBand || !plate.box || Math.abs(plate.box.height - expectedBand) > 4) {
    reasons.push(
      `plate band is ${plate.box?.height ?? 'missing'}px, expected ${Math.round(expectedBand)}px`,
    );
  }

  const stops = isMobile ? ['35%', '50%', '80%', '85%'] : ['55%', '70%'];
  for (const stop of stops) {
    if (!scrim.background.includes(stop)) reasons.push(`scrim is missing the ${stop} stop`);
  }

  if (scenario.kind === 'pc-case') {
    if (!measured.content || measured.freeRatio === null || measured.freeRatio < 0.3) {
      reasons.push('right-side subject zone is not panel-free');
    }
    if (measured.subjectPanelRatio === null || measured.subjectPanelRatio > 0.12) {
      reasons.push('panels cover the subject zone');
    }
    if (measured.overlap !== '-40px') {
      reasons.push(`case panel overlap is ${measured.overlap ?? 'missing'}, expected -40px`);
    }
  }

  if (scenario.kind === 'mobile-sheet') {
    const expectedTop = scenario.height * 0.44;
    if (!measured.sheet || Math.abs(measured.sheet.top - expectedTop) > 12) {
      reasons.push(
        `sheet starts at ${measured.sheet?.top ?? 'missing'}px, expected ${Math.round(expectedTop)}px`,
      );
    }
    if (!measured.sheet || measured.sheet.radius !== '28px') {
      reasons.push('sheet does not use 28px corners');
    }
  }

  if (isMobile && scenario.kind !== 'signin') {
    if (!measured.nav || measured.nav.top < scenario.height * 0.85) {
      reasons.push('bottom pill nav is inside the middle image band');
    }
  }

  for (const violation of contrast) reasons.push(`axe:${violation.id}`);

  rows.push({ ...scenario, ...measured, contrast, reasons });
  console.log(`${scenario.id}: ${reasons.length === 0 ? 'ok' : reasons.join('; ')}`);
}

const failures = rows.filter((row) => row.reasons.length > 0);
const report = {
  round: 'photo-final',
  scenarios: rows.length,
  failures: failures.length,
  note: 'Playwright + axe-core against the dev harness. All data is synthetic.',
  rows,
};
const reportPath = path.join(outDir, 'photo-geometry-audit.json');
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`);
await context.close();
await browser.close();

console.log(
  `Audited ${rows.length} photo geometry scenarios; ${failures.length} failures. Report: ${path.relative(
    process.cwd(),
    reportPath,
  )}`,
);
if (failures.length > 0) process.exitCode = 1;
