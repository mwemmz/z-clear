/**
 * Captures the real web app for every synthetic role, theme and viewport.
 * Uses the dev-only role-shot harness; no production route or router is added.
 *
 * Usage: node scripts/capture-ui.mjs before|after
 * Requires a dev server: pnpm --filter @zclear/web dev -- --host 127.0.0.1 --port 5173
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';

const set = process.argv[2];
if (set !== 'before' && set !== 'after') {
  console.error('Usage: node scripts/capture-ui.mjs before|after');
  process.exit(1);
}

const root = process.cwd();
const out = process.env.UI_SHOT_DIR
  ? path.resolve(process.env.UI_SHOT_DIR)
  : path.join(root, 'docs', 'backoffice-screenshots', set);
mkdirSync(out, { recursive: true });

const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profile = path.join(tmpdir(), `zclear-shot-${set}-${path.basename(out)}`);
const roles = ['platform_admin', 'agency_owner', 'agent_staff', 'client_viewer', 'driver'];
const themes = ['light', 'dark', 'cocoa'];
const viewports = [
  { name: '1366', size: '1366,728' },
  { name: '360', size: '360,800' },
];
const target = process.env.UI_SHOT_TARGET ?? '/#/';

for (const role of roles) {
  for (const theme of themes) {
    for (const viewport of viewports) {
      const file = path.join(out, `${role}-${theme}-${viewport.name}.png`).replaceAll('\\', '/');
      const url = `${base}/role-shot.html?role=${role}&theme=${theme}&target=${encodeURIComponent(target)}`;
      const args = [
        '--headless=new',
        '--disable-gpu',
        '--hide-scrollbars',
        '--no-first-run',
        '--no-default-browser-check',
        '--force-device-scale-factor=1',
        `--user-data-dir=${profile}`,
        `--window-size=${viewport.size}`,
        '--virtual-time-budget=8000',
        '--run-all-compositor-stages-before-draw',
        `--screenshot=${file}`,
        url,
      ];
      const result = spawnSync(chrome, args, { stdio: 'inherit' });
      if (result.status !== 0) {
        throw new Error(`Chrome screenshot failed for ${role}/${theme}/${viewport.name}`);
      }
      console.log(`${role}-${theme}-${viewport.name}.png`);
    }
  }
}

console.log(`Captured ${roles.length * themes.length * viewports.length} screenshots in ${out}`);
