/**
 * Runs Lighthouse mobile audits for sign-in and the importer home using the
 * production build. A temporary copy of the dev role-shot harness is written
 * into dist so the synthetic session is injected without adding a production
 * route; it is removed afterwards.
 *
 * Usage: node scripts/lighthouse-plates.mjs
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';

const root = process.cwd();
const webDir = path.join(root, 'apps', 'web');
const distDir = path.join(webDir, 'dist');
const harness = path.join(distDir, 'role-shot.html');
const outDir = path.join(root, 'docs', 'lighthouse');
const port = Number(process.env.LIGHTHOUSE_PORT ?? 4173);
const base = `http://127.0.0.1:${port}`;
const chrome =
  process.env.CHROME_PATH ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

if (!existsSync(path.join(distDir, 'index.html'))) {
  throw new Error('Build the web app before running Lighthouse: pnpm --filter @zclear/web build');
}

mkdirSync(outDir, { recursive: true });
copyFileSync(path.join(webDir, 'dev', 'role-shot.html'), harness);

const preview = spawn(
  process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm',
  [
    '--filter',
    '@zclear/web',
    'preview',
    '--',
    '--host',
    '127.0.0.1',
    '--port',
    String(port),
    '--strictPort',
  ],
  { cwd: root, stdio: 'ignore' },
);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let ready = false;
for (let attempt = 0; attempt < 40; attempt += 1) {
  await sleep(250);
  try {
    const response = await fetch(base);
    if (response.ok) {
      ready = true;
      break;
    }
  } catch {
    // Preview is still starting.
  }
}
if (!ready) {
  preview.kill('SIGTERM');
  rmSync(harness, { force: true });
  throw new Error('Vite preview did not start');
}

const targets = [
  {
    name: 'signin-mobile',
    url: `${base}/#/sign-in`,
  },
  {
    name: 'home-mobile',
    url: `${base}/role-shot.html?role=client_viewer&theme=light&photo=full&target=%2F%23%2F`,
  },
];

const rows = [];
try {
  for (const target of targets) {
    const json = path.join(outDir, `plate-${target.name}.json`);
    const cli = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
    const result = spawnSync(
      cli,
      [
        'exec',
        'lighthouse',
        target.url,
        '--only-categories=performance,accessibility',
        '--output=json',
        `--output-path=${json}`,
        `--chrome-path=${chrome}`,
        '--chrome-flags=--headless=new --no-sandbox',
        '--quiet',
        '--max-wait-for-load=45000',
      ],
      { cwd: root, stdio: 'inherit' },
    );
    if (result.status !== 0) throw new Error(`Lighthouse failed for ${target.name}`);
    const report = JSON.parse(readFileSync(json, 'utf8'));
    rows.push({
      target: target.name,
      performance: Math.round((report.categories.performance?.score ?? 0) * 100),
      accessibility: Math.round((report.categories.accessibility?.score ?? 0) * 100),
      lcp: report.audits['largest-contentful-paint']?.displayValue ?? null,
      cls: report.audits['cumulative-layout-shift']?.displayValue ?? null,
    });
  }
} finally {
  preview.kill('SIGTERM');
  rmSync(harness, { force: true });
}

const markdown = [
  '# Plate Lighthouse report',
  '',
  'Mobile emulation, production build, synthetic data only.',
  '',
  '| Screen | Performance | Accessibility | LCP | CLS |',
  '|---|---:|---:|---|---|',
  ...rows.map(
    (row) =>
      `| ${row.target} | ${row.performance} | ${row.accessibility} | ${row.lcp ?? 'n/a'} | ${row.cls ?? 'n/a'} |`,
  ),
  '',
  'Raw JSON reports are in `docs/lighthouse/`.',
  '',
].join('\n');
writeFileSync(path.join(outDir, 'plate-report.md'), markdown);
console.log(markdown);
