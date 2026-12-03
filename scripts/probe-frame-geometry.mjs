import { chromium } from 'playwright-core';

const executablePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const CASE = '00000000-0000-4000-8000-000000000101';
const shots = [
  { name: 'signin', role: null, target: '/#/sign-in' },
  { name: 'home-importer', role: 'client_viewer', target: '/#/' },
  { name: 'home-agent', role: 'agent_staff', target: '/#/' },
  { name: 'home-admin', role: 'platform_admin', target: '/#/' },
  { name: 'home-driver', role: 'driver', target: '/#/check-in' },
  { name: 'cases', role: 'agent_staff', target: '/#/cases' },
  { name: 'case-detail', role: 'agent_staff', target: `/#/cases/${CASE}` },
  { name: 'case-detail-documents', role: 'agent_staff', target: `/#/cases/${CASE}/documents` },
  { name: 'case-detail-review', role: 'client_viewer', target: `/#/cases/${CASE}/review` },
  { name: 'reviews', role: 'agent_staff', target: '/#/reviews' },
  { name: 'agents', role: 'client_viewer', target: '/#/agents' },
  { name: 'rewards', role: 'client_viewer', target: '/#/rewards' },
  { name: 'requirements', role: 'agent_staff', target: '/#/requirements' },
  { name: 'guidance', role: 'agent_staff', target: '/#/guidance' },
  { name: 'notifications', role: 'agent_staff', target: '/#/notifications' },
  { name: 'settings', role: 'agent_staff', target: '/#/settings' },
  { name: 'status', role: 'agent_staff', target: '/#/status' },
];
const viewports = [
  { label: 'pc', width: 1440, height: 900 },
  { label: 'phone', width: 390, height: 844 },
];

const browser = await chromium.launch({ executablePath, headless: true });
const rows = [];
for (const viewport of viewports) {
  for (const shot of shots) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      reducedMotion: 'reduce',
    });
    const page = await context.newPage();
    const params = new URLSearchParams({ theme: 'light', target: shot.target });
    if (shot.role) params.set('role', shot.role);
    await page.goto(`http://127.0.0.1:5173/role-shot.html?${params}`, {
      waitUntil: 'networkidle',
    });
    await page
      .waitForFunction(
        () => !document.body.innerText.includes('Getting your case ready'),
        undefined,
        {
          timeout: 20_000,
        },
      )
      .catch(() => undefined);
    await page.waitForTimeout(600);
    const info = await page.evaluate(() => {
      const frame = document.querySelector('.frame');
      const stage = frame?.querySelector('.frame__stage');
      const sheet = frame?.querySelector('.frame__sheet');
      const cockpit = frame?.querySelector('.frame__cockpit');
      const round = (el) => (el ? getComputedStyle(el).borderRadius : null);
      const rect = (el) => (el ? Math.round(el.getBoundingClientRect().height) : null);
      const top = (el) => (el ? Math.round(el.getBoundingClientRect().top) : null);
      return {
        frames: document.querySelectorAll('.frame').length,
        stageH: rect(stage),
        stageRadius: round(stage),
        sheetTop: top(sheet),
        stageTop: top(stage),
        overlap:
          sheet && stage
            ? Math.round(stage.getBoundingClientRect().bottom - sheet.getBoundingClientRect().top)
            : null,
        sheetRadius: round(sheet),
        cockpit: Boolean(cockpit),
        sheets: document.querySelectorAll('.frame__sheet, .card, .panel').length,
        h2: document.querySelector('h1, h2')?.innerText.slice(0, 32) ?? null,
      };
    });
    rows.push({ vp: viewport.label, screen: shot.name, ...info });
    await context.close();
  }
}
await browser.close();

const header = [
  'vp',
  'screen',
  'frames',
  'stageH',
  'stageR',
  'overlap',
  'sheetR',
  'cockpit',
  'cards',
  'heading',
];
const widths = header.map((h) => Math.max(h.length, ...rows.map((r) => String(r[h]).length)));
const line = (v) => v.map((x, i) => String(x).padEnd(widths[i])).join(' | ');
console.log(line(header));
console.log(widths.map((w) => '-'.repeat(w)).join('-+-'));
for (const r of rows) console.log(line(header.map((h) => r[h])));
