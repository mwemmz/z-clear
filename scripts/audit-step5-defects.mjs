/**
 * Dev-only DOM audit for the Step 5 defect fixes.
 *
 * Verifies that the demo tag is legible and tappable, stage status is not
 * duplicated, stage labels wrap instead of clipping, the visual case overview
 * is present, and all visible copy uses human dates/names.
 *
 * Usage: node scripts/audit-step5-defects.mjs
 * Requires the Vite dev server at http://127.0.0.1:5173.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { chromium } from 'playwright-core';

const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const outDir = path.resolve(
  process.env.STEP5_A11Y_OUT ??
    path.join(process.cwd(), 'docs', 'ui-redesign-screenshots', 'plates', 'defects'),
);
mkdirSync(outDir, { recursive: true });

const caseId = '00000000-0000-4000-8000-000000000101';
const caseTab = (name) => `/#/cases/${caseId}/${name}`;
const scenarios = [
  {
    id: 'case-agent-light',
    role: 'agent_staff',
    theme: 'light',
    target: caseTab('overview'),
    width: 1366,
    height: 768,
    waitFor: '[data-testid="case-overview"]',
    kind: 'case',
  },
  {
    id: 'case-agent-cocoa',
    role: 'agent_staff',
    theme: 'cocoa',
    target: caseTab('overview'),
    width: 1366,
    height: 768,
    waitFor: '[data-testid="case-overview"]',
    kind: 'case',
  },
  {
    id: 'case-importer-mobile',
    role: 'client_viewer',
    theme: 'light',
    target: caseTab('overview'),
    width: 390,
    height: 844,
    waitFor: '[data-testid="case-overview"]',
    kind: 'case',
  },
  {
    id: 'case-agent-activity',
    role: 'agent_staff',
    theme: 'light',
    target: caseTab('activity'),
    width: 1366,
    height: 768,
    waitFor: '#case-panel-activity .timeline',
    kind: 'activity',
  },
  {
    id: 'importer-home-mobile',
    role: 'client_viewer',
    theme: 'light',
    target: '/#/',
    width: 390,
    height: 844,
    waitFor: '[data-testid="importer-home"]',
    kind: 'home',
  },
  {
    id: 'admin-home-accent',
    role: 'platform_admin',
    theme: 'light',
    target: '/#/',
    width: 1366,
    height: 768,
    waitFor: '.shell__content',
    kind: 'home',
  },
];

const browser = await chromium.launch({
  executablePath: chrome,
  headless: true,
  args: ['--no-first-run', '--no-default-browser-check'],
});
const page = await browser.newPage();
const rows = [];
const failures = [];

for (const scenario of scenarios) {
  await page.setViewportSize({ width: scenario.width, height: scenario.height });
  const url = `${base}/role-shot.html?role=${scenario.role}&theme=${scenario.theme}&target=${encodeURIComponent(
    scenario.target,
  )}`;
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.shell__content', { timeout: 30_000 });
  await page.waitForSelector(scenario.waitFor, { timeout: 30_000 });

  const row = await page.evaluate((kind) => {
    const visible = (element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        Number(style.opacity) > 0 &&
        rect.width > 0 &&
        rect.height > 0 &&
        !element.closest('.sr-only')
      );
    };
    const text = document.body.innerText;
    const demo = document.querySelector('[data-testid="demo-tag"] > summary');
    const demoStyle = demo ? getComputedStyle(demo) : null;
    const demoRect = demo?.getBoundingClientRect();
    const shell = document.querySelector('.shell');
    const stageTrack = document.querySelector('.stage-track');
    const headerPills = document.querySelectorAll('.case-header .status-pill');
    const currentLabels = stageTrack
      ? Array.from(
          stageTrack.querySelectorAll(
            '.stage-track__step[data-state="current"] .stage-track__label',
          ),
        ).filter(visible)
      : [];
    const clippedLabels = Array.from(document.querySelectorAll('.stage-track__label'))
      .filter(visible)
      .filter((label) => {
        const style = getComputedStyle(label);
        return style.textOverflow === 'ellipsis' || label.scrollWidth > label.clientWidth + 1;
      })
      .map((label) => label.textContent?.trim() ?? '');

    return {
      kind,
      role: shell?.getAttribute('data-role') ?? null,
      roleAccent: shell ? getComputedStyle(shell).getPropertyValue('--role-accent').trim() : null,
      demo: demo
        ? {
            fontSize: demoStyle?.fontSize ?? null,
            minHeight: demoStyle?.minHeight ?? null,
            width: Math.round(demoRect?.width ?? 0),
            height: Math.round(demoRect?.height ?? 0),
          }
        : null,
      visibleStatusPills: Array.from(document.querySelectorAll('.status-pill'))
        .filter(visible)
        .map((pill) => pill.textContent?.trim() ?? ''),
      headerPills: headerPills.length,
      visibleCurrentStageLabels: currentLabels.length,
      clippedLabels,
      overview: {
        present: Boolean(document.querySelector('[data-testid="case-overview"]')),
        facts: Array.from(document.querySelectorAll('.case-overview__fact > span')).map(
          (node) => node.textContent?.trim() ?? '',
        ),
        people: document.querySelector('.case-overview__people')?.textContent?.trim() ?? '',
        ring: Boolean(document.querySelector('.case-overview__ring')),
        clock: Boolean(document.querySelector('.case-overview__fact--clock')),
      },
      stageCaption: document.querySelector('.stage-track__caption')?.textContent?.trim() ?? null,
      exactDate: /\d{2} [A-Z][a-z]{2} \d{4}, \d{2}:\d{2}/.test(text),
      relativeTime: /\b(just now|\d+ (?:minutes?|hours?|days?|months?|years?) ago)\b/.test(text),
      uuidFragments: text.match(/[0-9a-f]{8}-[0-9a-f]{4}/gi) ?? [],
      internalCopy: [
        'manual record',
        'case feed',
        'event log',
        'panel for this role',
        'stage source',
        'internal check',
        'goods:',
        'live get',
        'rev ',
        'last case update',
      ].filter((phrase) => text.toLowerCase().includes(phrase)),
      timelineMeta: Array.from(document.querySelectorAll('.timeline__meta')).map(
        (node) => node.textContent?.trim() ?? '',
      ),
      hasReadyStrip: Boolean(document.querySelector('.readiness-strip')),
    };
  }, scenario.kind);

  const result = { ...scenario, ...row, failures: [] };
  if (!row.demo || row.demo.fontSize !== '22px' || row.demo.height < 44 || row.demo.width < 72) {
    result.failures.push('demo tag is not 22px with a 44px tap target');
  }
  if (row.kind === 'case' && (row.headerPills !== 1 || row.visibleCurrentStageLabels !== 0)) {
    result.failures.push('case header does not have one status chip and zero rail stage labels');
  }
  if (
    row.kind === 'home' &&
    scenario.role === 'client_viewer' &&
    row.visibleStatusPills.length !== 1
  ) {
    result.failures.push('importer home does not have exactly one status chip');
  }
  if (row.hasReadyStrip) result.failures.push('duplicate readiness strip is still present');
  if (row.clippedLabels.length > 0) result.failures.push('stage labels clip');
  if (row.uuidFragments.length > 0) result.failures.push('UUID fragment is visible');
  if (row.internalCopy.length > 0) result.failures.push('internal copy is visible');
  if (!row.roleAccent) result.failures.push('role accent token is missing');
  if (row.kind === 'case') {
    if (
      !row.overview.present ||
      !row.overview.ring ||
      !row.overview.clock ||
      !row.overview.facts.includes('Goods') ||
      !row.overview.facts.includes('Route') ||
      !row.overview.facts.includes('Recorded value')
    ) {
      result.failures.push('visual case overview is incomplete');
    }
    if (!row.exactDate || !row.relativeTime) {
      result.failures.push('case dates are not both exact and relative');
    }
    if (row.stageCaption?.includes('Updated') || row.internalCopy.includes('last case update')) {
      result.failures.push('case freshness is duplicated outside the overview');
    }
  }
  if (row.kind === 'activity') {
    const human = ['You', 'Clearing agent', 'Driver', 'Case worker', 'System'];
    if (
      row.timelineMeta.length === 0 ||
      !row.timelineMeta.some((meta) => human.some((name) => meta.includes(name)))
    ) {
      result.failures.push('timeline does not name actors by role');
    }
    if (!row.exactDate) result.failures.push('timeline does not show an exact date');
  }

  rows.push(result);
  if (result.failures.length > 0) failures.push(`${scenario.id}: ${result.failures.join('; ')}`);
  console.log(
    `${scenario.id}: ${result.failures.length === 0 ? 'ok' : result.failures.join('; ')}`,
  );
}

const report = {
  round: 'step5-defects',
  scenarios: rows.length,
  failures: failures.length,
  note: 'Playwright DOM audit against the dev harness. All data is synthetic.',
  rows,
};
writeFileSync(path.join(outDir, 'step5-defect-audit.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(
  `Audited ${rows.length} scenarios; ${failures.length} failures. Report: ${path.relative(
    process.cwd(),
    path.join(outDir, 'step5-defect-audit.json'),
  )}`,
);

await browser.close();
if (failures.length > 0) process.exitCode = 1;
