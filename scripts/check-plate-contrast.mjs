/**
 * Automated worst-case contrast check for text placed over photographic plates.
 *
 * For every plate, theme, viewport class and declared text region, composite
 * the directional text-zone scrim and the panel opacity over the plate's
 * p05/p95 luminance in that zone, then check text, muted text, link, chip,
 * icon and display colours.
 *
 * Usage: node scripts/check-plate-contrast.mjs
 * Writes docs/plate-contrast-report.md and records any suggested minimum in
 * apps/web/src/plates/plates.manifest.json under contrastSuggestions.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const manifestPath = path.join(root, 'apps', 'web', 'src', 'plates', 'plates.manifest.json');
const zonesPath = path.join(root, 'apps', 'web', 'src', 'plates', 'zones.json');
const tokensPath = path.join(root, 'apps', 'web', 'src', 'styles', 'tokens.css');
const reportPath = path.join(root, 'docs', 'plate-contrast-report.md');
const themes = ['light', 'dark', 'cocoa'];

function parseColor(value) {
  const text = value.trim();
  const hex = text.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const raw =
      hex[1].length === 3
        ? hex[1]
            .split('')
            .map((c) => c + c)
            .join('')
        : hex[1];
    return [0, 2, 4].map((index) => Number.parseInt(raw.slice(index, index + 2), 16));
  }
  const rgb = text.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
  if (rgb) return [Number(rgb[1]), Number(rgb[2]), Number(rgb[3])];
  throw new Error(`Unsupported colour token value: ${value}`);
}

function tokenBlock(theme) {
  const css = readFileSync(tokensPath, 'utf8');
  const pattern =
    theme === 'light'
      ? /:root,\s*\[data-theme='light'\]\s*\{([\s\S]*?)\}/
      : new RegExp(`\\[data-theme='${theme}'\\]\\s*\\{([\\s\\S]*?)\\}`);
  const block = css.match(pattern)?.[1];
  if (!block) throw new Error(`Missing token block for ${theme}`);
  return block;
}

const blocks = Object.fromEntries(themes.map((theme) => [theme, tokenBlock(theme)]));

function tokenText(theme, name) {
  const match = blocks[theme].match(new RegExp(`--${name}:\\s*([^;]+);`));
  if (!match) throw new Error(`Missing --${name} for ${theme}`);
  return match[1].trim();
}

function tokenColour(theme, name, seen = new Set()) {
  if (seen.has(name)) throw new Error(`Circular token alias: ${name}`);
  seen.add(name);
  const value = tokenText(theme, name);
  const alias = value.match(/^var\(\s*--([a-z0-9-]+)\s*\)$/i)?.[1];
  return alias ? tokenColour(theme, alias, seen) : parseColor(value);
}

function tokenNumber(theme, name) {
  const value = Number(tokenText(theme, name));
  if (!Number.isFinite(value)) throw new Error(`--${name} is not numeric for ${theme}`);
  return value;
}

function luminance([r, g, b]) {
  const channel = (value) => {
    const scaled = value / 255;
    return scaled <= 0.03928 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function srgbFromLuminance(value) {
  const channel = value <= 0.0031308 ? 12.92 * value : 1.055 * value ** (1 / 2.4) - 0.055;
  return Math.round(Math.min(1, Math.max(0, channel)) * 255);
}

function composite(base, overlay, alpha) {
  return base.map((channel, index) => Math.round(overlay[index] * alpha + channel * (1 - alpha)));
}

function contrast(a, b) {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

function effectiveBackground(plateLuminance, scrim, scrimStrength, panel, panelOpacity) {
  const plate = [
    srgbFromLuminance(plateLuminance),
    srgbFromLuminance(plateLuminance),
    srgbFromLuminance(plateLuminance),
  ];
  const scrimmed = composite(plate, scrim, scrimStrength);
  return panelOpacity >= 1 ? panel : composite(scrimmed, panel, panelOpacity);
}

function surfaceFor(theme, surface) {
  if (surface === 'headline') return null;
  const opacity =
    surface === 'solid'
      ? 1
      : tokenNumber(theme, surface === 'glass-strong' ? 'glass-opacity-strong' : 'glass-opacity');
  return { colour: tokenColour(theme, 'surface'), opacity };
}

function checkRow(
  theme,
  plate,
  region,
  zones,
  textRoles,
  panelOverride = null,
  scrimOverride = null,
) {
  const panel = surfaceFor(theme, region.surface);
  const opacity = panelOverride ?? panel?.opacity ?? 0;
  const panelColour = panel?.colour ?? tokenColour(theme, 'surface');
  const scrimStrength = scrimOverride ?? tokenNumber(theme, 'plate-scrim-textzone');
  // Declared text regions always sit in the strong part of the directional
  // gradient; the light subject wash is measured separately by plates:check.
  const scrims = [tokenColour(theme, 'plate-scrim-top')];
  const luminances = [plate.zoneLuminance[region.zone].p05, plate.zoneLuminance[region.zone].p95];
  let worst = Number.POSITIVE_INFINITY;
  let required = 0;
  let failingRoles = [];

  for (const value of luminances) {
    for (const scrim of scrims) {
      const background = effectiveBackground(
        value,
        scrim,
        scrimStrength,
        region.surface === 'headline' ? scrim : panelColour,
        region.surface === 'headline' ? 0 : opacity,
      );
      for (const roleName of region.roles) {
        const role = textRoles[roleName];
        const ratio = contrast(tokenColour(theme, role.token), background);
        worst = Math.min(worst, ratio);
        required = Math.max(required, role.threshold);
        if (ratio < role.threshold) failingRoles.push(roleName);
      }
    }
  }

  return {
    ratio: Number(worst.toFixed(2)),
    required,
    pass: failingRoles.length === 0,
    failingRoles: [...new Set(failingRoles)],
    panelOpacity: opacity,
    scrimStrength,
  };
}

function suggestMinimum(theme, plate, region, zones, textRoles) {
  if (region.surface !== 'headline') {
    for (
      let opacity = surfaceFor(theme, region.surface).opacity;
      opacity <= 1.0001;
      opacity += 0.01
    ) {
      const result = checkRow(theme, plate, region, zones, textRoles, Number(opacity.toFixed(2)));
      if (result.pass) return { panelOpacity: Number(opacity.toFixed(2)) };
    }
  }
  for (
    let strength = tokenNumber(theme, 'plate-scrim-textzone');
    strength <= 1.0001;
    strength += 0.01
  ) {
    const result = checkRow(
      theme,
      plate,
      region,
      zones,
      textRoles,
      null,
      Number(strength.toFixed(2)),
    );
    if (result.pass) return { scrimStrength: Number(strength.toFixed(2)) };
  }
  return { note: 'No suggestion passes; use a solid panel and a darker plate.' };
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const zoneConfig = JSON.parse(readFileSync(zonesPath, 'utf8'));
const rows = [];
const suggestions = {};

for (const [key, plate] of Object.entries(manifest.plates)) {
  for (const region of zoneConfig.regions[plate.viewportClass]) {
    // The relaxed headline treatment exists on exactly one screen: sign-in.
    if (region.id === 'display-headline' && plate.scene !== '1-signin') continue;
    const result = checkRow(themeOf(plate), plate, region, zoneConfig, zoneConfig.textRoles);
    rows.push({ key, plate, region, result });
    if (!result.pass) {
      suggestions[`${key}_${region.id}`] = suggestMinimum(
        themeOf(plate),
        plate,
        region,
        zoneConfig,
        zoneConfig.textRoles,
      );
    }
  }
}

function themeOf(plate) {
  return plate.theme;
}

const failures = rows.filter((row) => !row.result.pass);
manifest.contrastSuggestions = suggestions;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

const byTheme = Object.fromEntries(
  themes.map((theme) => {
    const themeRows = rows.filter((row) => row.plate.theme === theme);
    const worst = Math.min(...themeRows.map((row) => row.result.ratio));
    return [
      theme,
      {
        rows: themeRows.length,
        worst: worst.toFixed(2),
        failures: themeRows.filter((row) => !row.result.pass).length,
      },
    ];
  }),
);

const lines = [
  '# Plate contrast report',
  '',
  'Worst-case contrast for every declared text region over every generated plate.',
  'Backgrounds are composited from the plate zone p05/p95 luminance, the strong',
  'end of the directional text-zone scrim, and the panel opacity. Body, small',
  'text, links and chips require 4.5:1;',
  'icons and UI glyphs require 3:1; the single sign-in display headline requires 7:1.',
  '',
  `Checked **${rows.length} rows** across ${Object.keys(manifest.plates).length} plates. ` +
    `**${failures.length} failures.**`,
  '',
  '| Theme | Rows | Worst ratio | Failures |',
  '|---|---:|---:|---:|',
  ...themes.map(
    (theme) =>
      `| ${theme} | ${byTheme[theme].rows} | ${byTheme[theme].worst}:1 | ${byTheme[theme].failures} |`,
  ),
  '',
  '## Detail',
  '',
  '| Plate | Zone | Region | Surface | Worst ratio | Required | Result |',
  '|---|---|---|---|---:|---:|---|',
  ...rows.map(
    ({ key, plate, region, result }) =>
      `| ${key} | ${region.zone} | ${region.id} | ${region.surface} | ${result.ratio}:1 | ${result.required}:1 | ${result.pass ? 'PASS' : `FAIL (${result.failingRoles.join(', ')})`} |`,
  ),
  '',
  '## Suggested minimums',
  '',
];

if (Object.keys(suggestions).length === 0) {
  lines.push('No failures. `contrastSuggestions` in the manifest is empty.');
} else {
  lines.push('| Check | Suggestion |', '|---|---|');
  for (const [key, value] of Object.entries(suggestions)) {
    lines.push(`| ${key} | ${JSON.stringify(value)} |`);
  }
}

lines.push(
  '',
  'Generated by `pnpm plates:contrast`. Re-run after any plate, token or zone change.',
  '',
);
writeFileSync(reportPath, lines.join('\n'));
console.log(
  `Checked ${rows.length} plate regions; ${failures.length} failures. Report: docs/plate-contrast-report.md`,
);
if (failures.length > 0) process.exitCode = 1;
