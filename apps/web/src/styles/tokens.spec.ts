import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const baseCss = readFileSync(resolve(process.cwd(), 'src/styles/base.css'), 'utf8');
const accessibilityCss = readFileSync(
  resolve(process.cwd(), 'src/styles/accessibility.css'),
  'utf8',
);
const componentsCss = readFileSync(resolve(process.cwd(), 'src/styles/components.css'), 'utf8');
const platesCss = readFileSync(resolve(process.cwd(), 'src/styles/plates.css'), 'utf8');
const platesDeclarations = platesCss.replace(/\/\*[\s\S]*?\*\//g, '');
const themes = ['light', 'dark', 'cocoa'] as const;

const SEMANTIC_TOKENS = [
  'bg',
  'surface',
  'surface-2',
  'border',
  'border-strong',
  'text',
  'text-muted',
  'primary',
  'on-primary',
  'accent-fill',
  'on-accent-fill',
  'success',
  'warning',
  'danger',
  'info',
  'focus',
] as const;

function themeTokens(theme: (typeof themes)[number]): Record<string, string> {
  const start = css.indexOf(`[data-theme='${theme}']`);
  expect(start, `${theme} theme block is missing`).toBeGreaterThan(-1);
  const end = css.indexOf('\n}', start);
  const block = css.slice(start, end);
  const result: Record<string, string> = {};
  for (const match of block.matchAll(/--([a-z0-9-]+):\s*([^;]+);/g)) {
    const name = match[1];
    const value = match[2];
    if (name && value) result[name] = value.trim();
  }
  return result;
}

function required(tokens: Record<string, string>, name: string): string {
  const value = tokens[name];
  expect(value, `missing token --${name}`).toBeDefined();
  return value ?? '';
}

function luminance(hex: string): number {
  const channels = (hex.slice(1).match(/../g) ?? []).map((value) => parseInt(value, 16) / 255);
  const linear = channels.map((value) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4,
  );
  return 0.2126 * (linear[0] ?? 0) + 0.7152 * (linear[1] ?? 0) + 0.0722 * (linear[2] ?? 0);
}

function contrast(a: string, b: string): number {
  const first = luminance(a);
  const second = luminance(b);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

describe('semantic colour tokens', () => {
  it.each(themes)('%s defines every required token', (theme) => {
    const tokens = themeTokens(theme);
    for (const token of SEMANTIC_TOKENS) {
      expect(tokens[token], `${theme} is missing --${token}`).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });

  it.each(themes)('%s meets WCAG AA contrast on every required pair', (theme) => {
    const token = themeTokens(theme);
    const bg = required(token, 'bg');
    const surface = required(token, 'surface');
    expect(contrast(required(token, 'text'), bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(required(token, 'text-muted'), bg)).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(required(token, 'on-primary'), required(token, 'primary')),
    ).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(required(token, 'on-accent-fill'), required(token, 'accent-fill')),
    ).toBeGreaterThanOrEqual(4.5);
    for (const status of ['success', 'warning', 'danger', 'info'] as const) {
      expect(
        contrast(required(token, status), surface),
        `${theme} ${status}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
    expect(contrast(required(token, 'border-strong'), surface)).toBeGreaterThanOrEqual(3);
  });

  it.each([
    ['light', '#b93c13', '#1b65b8'],
    ['dark', '#58a6ff', '#58a6ff'],
  ] as const)(
    '%s keeps its mockup primary and blue informational accents',
    (theme, primary, info) => {
      const tokens = themeTokens(theme);
      expect(required(tokens, 'primary')).toBe(primary);
      expect(required(tokens, 'info')).toBe(info);
    },
  );

  it('defines rest, hover, pressed, focus, disabled, loading and success states', () => {
    expect(baseCss).toMatch(/button:hover:not\(:disabled\)/);
    expect(baseCss).toMatch(/button:active:not\(:disabled\)/);
    expect(baseCss).toMatch(/button:focus-visible/);
    expect(baseCss).toMatch(/button:disabled/);
    expect(baseCss).toMatch(/@media \(hover: hover\) and \(pointer: fine\)/);
    expect(componentsCss).toMatch(/\.zc-button\[data-loading\]/);
    expect(componentsCss).toMatch(/\.zc-button\[data-success\]/);
    expect(accessibilityCss).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });

  it.each(themes)('%s defines every plate, glass and focus-ring token', (theme) => {
    const tokens = themeTokens(theme);
    for (const name of [
      'plate-scrim-top',
      'plate-scrim-bottom',
      'plate-scrim-textzone',
      'plate-scrim-subject',
      'glass-bg',
      'glass-border',
      'glass-shadow',
      'solid-bg',
      'text-on-plate',
      'focus-ring-inner',
      'focus-ring-outer',
    ]) {
      expect(tokens[name], `${theme} is missing --${name}`).toBeDefined();
    }
    expect(Number(tokens['plate-scrim-textzone'])).toBeLessThanOrEqual(0.7);
    expect(Number(tokens['plate-scrim-subject'])).toBeLessThanOrEqual(0.2);
    for (const removed of [
      'plate-scrim-hero',
      'plate-scrim-ambient',
      'plate-scrim-dense',
      'plate-scrim-strength',
    ]) {
      expect(tokens, `${theme} still defines --${removed}`).not.toHaveProperty(removed);
    }
    expect(tokens['glass-bg']).toContain('color-mix');
    expect(tokens['glass-bg']).toContain('--surface');
  });

  it('uses a double focus ring on glass, solid and chip surfaces', () => {
    expect(baseCss).toMatch(/outline:\s*2px solid var\(--focus-ring-outer/);
    expect(baseCss).toMatch(/box-shadow:\s*0 0 0 2px var\(--focus-ring-inner/);
  });

  it('keeps the plate layer decorative and session-safe', () => {
    expect(platesCss).toMatch(/aria-hidden|decorative/i);
    expect(platesDeclarations).not.toMatch(/background-attachment\s*:\s*fixed/);
    expect(platesCss).toMatch(/height:\s*var\(--plate-band-hero\)/);
    expect(platesCss).toMatch(/data-band='compact'[\s\S]*?--plate-band-compact/);
    expect(platesCss).toMatch(/data-band='strip'[\s\S]*?--plate-band-strip/);
    expect(platesCss).toMatch(/@media\s*\(forced-colors: active\),\s*print/);
    expect(platesCss).toMatch(/@media\s*\(prefers-reduced-motion: reduce\)/);
    expect(platesCss).toMatch(/@supports\s*\(backdrop-filter/);
    expect(platesCss).toMatch(/backdrop-filter:\s*blur\(14px\)/);
    expect(platesCss).toMatch(/html\s*\{[\s\S]*?background:\s*var\(--bg\)/);
    expect(baseCss).toMatch(/body\s*\{[\s\S]*?background:\s*transparent/);
  });

  it('uses directional text-zone and subject-zone scrims', () => {
    const blocks = [...platesDeclarations.matchAll(/\.plate-layer__scrim\s*\{([\s\S]*?)\}/g)].map(
      (match) => match[1] ?? '',
    );
    const scrim = blocks.find((block) => block.includes('--plate-scrim-textzone')) ?? '';
    expect(scrim).toContain('--plate-scrim-subject');
    expect(scrim).toMatch(/90deg/);
    expect(scrim).toMatch(/55%/);
    expect(scrim).toMatch(/70%/);

    const mobile = blocks.find((block) => block.includes('180deg')) ?? '';
    expect(mobile).toMatch(/180deg/);
    expect(mobile).toMatch(/35%/);
    expect(mobile).toMatch(/85%/);
    expect(platesDeclarations).toMatch(/@media\s*\(max-width:\s*47\.99rem\)/);
    expect(platesDeclarations).not.toMatch(/@media\s*\(max-width:\s*720px\)/);
    expect(platesDeclarations).not.toMatch(/plate-scrim-(hero|ambient|dense|strength)/);
  });

  it('keeps raw colour values inside the token file', () => {
    const styleDir = resolve(process.cwd(), 'src/styles');
    const files = readdirSync(styleDir)
      .filter((file) => file.endsWith('.css') && file !== 'tokens.css')
      .map((file) => resolve(styleDir, file));
    const indexCss = resolve(process.cwd(), 'src/index.css');
    for (const file of [...files, indexCss]) {
      const source = readFileSync(file, 'utf8');
      expect(source, `${file} contains a raw colour`).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    }
  });
});
