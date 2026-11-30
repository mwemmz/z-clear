/**
 * Final report for the photographic rebuild. Reads the generated plate,
 * contrast, browser and bundle artifacts and fails if any gate is not met.
 *
 * Usage: node scripts/report-photo-verification.mjs
 * Requires: pnpm plates:check, pnpm plates:contrast, pnpm plates:matrix,
 * pnpm plates:geometry and a production web build.
 */
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { gzipSync } from 'node:zlib';

const root = process.cwd();
const readJson = (relative) => JSON.parse(readFileSync(path.join(root, relative), 'utf8'));
const exists = (relative) => existsSync(path.join(root, relative));

const manifest = readJson('apps/web/src/plates/plates.manifest.json');
const baseline = readJson('docs/photo-bundle-baseline.json');
const contrastText = readFileSync(path.join(root, 'docs', 'plate-contrast-report.md'), 'utf8');
const visibilityText = readFileSync(path.join(root, 'docs', 'plate-visibility-report.md'), 'utf8');
const matrixPath = 'docs/ui-redesign-screenshots/plates/final/plate-audit-final.json';
const geometryPath = 'docs/ui-redesign-screenshots/plates/final/photo-geometry-audit.json';

if (!exists(matrixPath) || !exists(geometryPath)) {
  throw new Error('Run pnpm plates:matrix and pnpm plates:geometry before generating the report');
}
const matrix = readJson(matrixPath);
const geometry = readJson(geometryPath);

const contrastMatch = contrastText.match(
  /Checked \*\*(\d+) rows\*\* across (\d+) plates\. \*\*(\d+) failures\.\*\*/,
);
if (!contrastMatch) throw new Error('Could not parse docs/plate-contrast-report.md');
const contrast = {
  rows: Number(contrastMatch[1]),
  plates: Number(contrastMatch[2]),
  failures: Number(contrastMatch[3]),
};

const visibilityRows = visibilityText
  .split('\n')
  .filter((line) => /^\| (?:light|dark|cocoa) \|/.test(line))
  .map((line) =>
    line
      .split('|')
      .map((cell) => cell.trim())
      .filter(Boolean),
  )
  .filter((cells) => cells.length >= 8);
if (visibilityRows.length === 0) throw new Error('Could not parse docs/plate-visibility-report.md');
const worst = (index) => Math.min(...visibilityRows.map((cells) => Number(cells[index])));
const visibility = {
  rows: visibilityRows.length,
  hero: worst(5),
  ambient: worst(6),
  dense: worst(7),
};

const plates = Object.values(manifest.plates);
const largest = (viewportClass) =>
  Math.max(
    ...plates
      .filter((plate) => plate.viewportClass === viewportClass)
      .map((plate) => plate.largestServedBytes),
  );
const budgets = {
  pc: { bytes: largest('pc'), limit: manifest.budgets.pc.bytes },
  mobile: { bytes: largest('mobile'), limit: manifest.budgets.mobile.bytes },
};

const assetsDir = path.join(root, 'apps', 'web', 'dist', 'assets');
if (!existsSync(assetsDir)) throw new Error('Build the web app before generating this report');
const jsFiles = readdirSync(assetsDir).filter(
  (file) => file.endsWith('.js') && !file.endsWith('.map'),
);
if (jsFiles.length === 0) throw new Error('No built JavaScript assets found');
const bundle = jsFiles.reduce(
  (total, file) => {
    const full = path.join(assetsDir, file);
    const buffer = readFileSync(full);
    total.rawKb += statSync(full).size / 1000;
    total.gzipKb += gzipSync(buffer, { level: 9 }).length / 1000;
    return total;
  },
  { rawKb: 0, gzipKb: 0 },
);
const bundleDelta = {
  rawKb: Number((bundle.rawKb - baseline.jsRawKb).toFixed(2)),
  gzipKb: Number((bundle.gzipKb - baseline.jsGzipKb).toFixed(2)),
};

const axeViolations = matrix.rows.reduce(
  (sum, row) => sum + (Array.isArray(row.violations) ? row.violations.length : 0),
  0,
);
const gates = [
  {
    name: 'Plate contrast',
    pass: contrast.failures === 0,
    detail: `${contrast.rows} regions across ${contrast.plates} plates, ${contrast.failures} failures`,
  },
  {
    name: 'Subject visibility',
    pass: visibility.hero >= 0.6 && visibility.ambient >= 0.4 && visibility.dense >= 0.25,
    detail: `hero ${visibility.hero.toFixed(3)}, ambient ${visibility.ambient.toFixed(3)}, dense ${visibility.dense.toFixed(3)}`,
  },
  {
    name: 'Plate budgets',
    pass: budgets.pc.bytes <= budgets.pc.limit && budgets.mobile.bytes <= budgets.mobile.limit,
    detail: `PC ${budgets.pc.bytes} B / ${budgets.pc.limit} B, mobile ${budgets.mobile.bytes} B / ${budgets.mobile.limit} B`,
  },
  {
    name: 'Screenshot matrix and axe',
    pass: matrix.failures === 0 && axeViolations === 0,
    detail: `${matrix.scenarios} screenshots, ${matrix.failures} layout failures, ${axeViolations} axe violations`,
  },
  {
    name: 'Photo geometry and colour contrast',
    pass: geometry.failures === 0,
    detail: `${geometry.scenarios} scenarios, ${geometry.failures} failures`,
  },
  {
    name: 'Added JavaScript',
    pass: bundleDelta.gzipKb <= 15,
    detail: `+${bundleDelta.gzipKb.toFixed(2)} kB gzip / 15 kB budget`,
  },
];

const markdown = [
  '# Photo-first redesign verification',
  '',
  'All checks use synthetic data. The plates are AI-generated illustrations of a',
  'generic Southern African freight corridor; the generation model was not recorded.',
  'Nothing here is live ZRA or ASYCUDA imagery or status.',
  '',
  '| Gate | Result | Evidence |',
  '|---|---|---|',
  ...gates.map((gate) => `| ${gate.name} | ${gate.pass ? 'PASS' : 'FAIL'} | ${gate.detail} |`),
  '',
  '## Plate evidence',
  '',
  `- Contrast: [plate-contrast-report.md](plate-contrast-report.md)`,
  `- Visibility: [plate-visibility-report.md](plate-visibility-report.md)`,
  `- Screenshot matrix: \`docs/ui-redesign-screenshots/plates/final/\` (${matrix.scenarios} JPEGs)`,
  `- Geometry and axe: \`docs/ui-redesign-screenshots/plates/final/photo-geometry-audit.json\``,
  `- Step 5 defects: \`docs/ui-redesign-screenshots/plates/step5-review-2/step5-defect-audit.json\``,
  '',
  '## Bundle',
  '',
  '| Metric | Baseline | Current | Delta | Budget |',
  '|---|---:|---:|---:|---:|',
  `| JS raw | ${baseline.jsRawKb.toFixed(2)} kB | ${bundle.rawKb.toFixed(2)} kB | ${bundleDelta.rawKb >= 0 ? '+' : ''}${bundleDelta.rawKb.toFixed(2)} kB | n/a |`,
  `| JS gzip | ${baseline.jsGzipKb.toFixed(2)} kB | ${bundle.gzipKb.toFixed(2)} kB | ${bundleDelta.gzipKb >= 0 ? '+' : ''}${bundleDelta.gzipKb.toFixed(2)} kB | 15 kB |`,
  '',
  '## Open item',
  '',
  'Owner visual sign-off of the final screenshots is still required. Automated',
  'checks cover geometry, contrast, visibility, budgets and labels; they cannot',
  'replace a human judgement of whether the corridor reads as the hero.',
  '',
  'Generated by `pnpm plates:report`. Re-run after any plate, token, layout or bundle change.',
  '',
].join('\n');

const reportPath = path.join(root, 'docs', 'photo-redesign-verification.md');
writeFileSync(reportPath, markdown);
console.log(markdown);

const failed = gates.filter((gate) => !gate.pass);
if (failed.length > 0) {
  console.error(`Failed gates: ${failed.map((gate) => gate.name).join(', ')}`);
  process.exitCode = 1;
}
