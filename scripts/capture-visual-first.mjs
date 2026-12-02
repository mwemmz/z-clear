/**
 * Captures the visual-first unified UI for review.
 *
 * Usage: node scripts/capture-visual-first.mjs [outDirSuffix]
 * Requires a dev server: pnpm --filter @zclear/web dev -- --host 127.0.0.1 --port 5173
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

const suffix = process.argv[2] ?? 'round1';
const root = process.cwd();
const out = path.join(root, 'docs', 'ui-redesign-screenshots', 'visual-first', suffix);
mkdirSync(out, { recursive: true });

const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profile = path.join(tmpdir(), `zclear-visual-${suffix}`);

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
  { name: 'agents', role: 'agency_owner', target: '/#/agents' },
  { name: 'requirements', role: 'agent_staff', target: '/#/requirements' },
  { name: 'guidance', role: 'agent_staff', target: '/#/guidance' },
  { name: 'notifications', role: 'agent_staff', target: '/#/notifications' },
  { name: 'settings', role: 'agent_staff', target: '/#/settings' },
  { name: 'status', role: 'agent_staff', target: '/#/status' },
];

const viewports = [
  { label: 'pc', size: '1440,900' },
  { label: 'phone', size: '390,844' },
];

const themes = process.env.UI_THEMES ? process.env.UI_THEMES.split(',') : ['light'];

let failures = 0;
for (const theme of themes) {
  for (const shot of shots) {
    for (const viewport of viewports) {
      const file = path
        .join(out, `${shot.name}-${theme}-${viewport.label}.png`)
        .replaceAll('\\', '/');
      const params = new URLSearchParams({ theme, target: shot.target });
      if (shot.role) params.set('role', shot.role);
      const url = `${base}/role-shot.html?${params.toString()}`;
      const args = [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        '--force-device-scale-factor=1',
        `--user-data-dir=${profile}`,
        `--window-size=${viewport.size}`,
        '--virtual-time-budget=9000',
        '--run-all-compositor-stages-before-draw',
        `--screenshot=${file}`,
        url,
      ];
      const result = spawnSync(chrome, args, { stdio: 'inherit' });
      if (result.status !== 0) {
        failures += 1;
        console.error(`FAILED ${shot.name}/${theme}/${viewport.label}`);
      }
    }
  }
}

console.log(
  `Captured ${shots.length * viewports.length * themes.length - failures} shots in ${out}`,
);
if (failures) process.exit(1);
