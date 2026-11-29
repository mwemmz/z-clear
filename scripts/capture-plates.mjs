/**
 * Captures the plate system across roles, themes, Photo settings and screens.
 * Dev-only harness; no production route is added.
 *
 * Usage: node scripts/capture-plates.mjs <round>   (round = before|after)
 * Requires: pnpm --filter @zclear/web dev -- --host 127.0.0.1 --port 5173
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const round = process.argv[2] ?? 'after';
const root = process.cwd();
const out = path.resolve(
  process.env.PLATE_SHOT_DIR ?? path.join(root, 'docs', 'plate-screenshots', round),
);
mkdirSync(out, { recursive: true });

const base = process.env.UI_BASE_URL ?? 'http://127.0.0.1:5173';
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const profileRoot = path.join(tmpdir(), `zclear-plates-${round}`);
const minimal = process.env.PLATE_SHOT_MINIMAL === '1';
const themes = minimal ? ['light', 'cocoa'] : ['light', 'dark', 'cocoa'];
const photos = minimal ? ['full', 'off'] : ['full', 'dim', 'off'];
const viewports = minimal
  ? [{ name: '390', size: '390,844' }]
  : [
      { name: '1366', size: '1366,768' },
      { name: '390', size: '390,844' },
    ];
const allScreens = [
  { name: 'signin', role: '', target: '/#/sign-in' },
  { name: 'importer-home', role: 'client_viewer', target: '/#/' },
  { name: 'staff-home', role: 'agent_staff', target: '/#/' },
  { name: 'driver-checkin', role: 'driver', target: '/#/check-in' },
];
const screens = minimal ? [allScreens[1], allScreens[3]] : allScreens;

let count = 0;
for (const screen of screens) {
  for (const theme of themes) {
    for (const photo of photos) {
      for (const viewport of viewports) {
        const name = `${screen.name}-${theme}-${photo}-${viewport.name}.png`;
        const file = path.join(out, name).replaceAll('\\', '/');
        const params = new URLSearchParams({ theme, photo, target: screen.target });
        if (screen.role) params.set('role', screen.role);
        const url = `${base}/role-shot.html?${params.toString()}`;
        const profile = path.join(profileRoot, `${count}`);
        const result = spawnSync(
          chrome,
          [
            '--headless=new',
            '--disable-gpu',
            '--hide-scrollbars',
            '--no-first-run',
            '--no-default-browser-check',
            '--force-device-scale-factor=1',
            `--user-data-dir=${profile}`,
            `--window-size=${viewport.size}`,
            '--virtual-time-budget=5000',
            '--run-all-compositor-stages-before-draw',
            `--screenshot=${file}`,
            url,
          ],
          { stdio: 'ignore' },
        );
        if (result.status !== 0) throw new Error(`Chrome screenshot failed for ${name}`);
        count += 1;
      }
    }
  }
}

console.log(`Captured ${count} plate screenshots in ${out}`);
