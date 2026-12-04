import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(resolve(process.cwd(), 'src/styles/tokens.css'), 'utf8');
const layoutCss = readFileSync(resolve(process.cwd(), 'src/styles/patterns.css'), 'utf8');
const indexCss = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8');
const componentsCss = readFileSync(resolve(process.cwd(), 'src/styles/components.css'), 'utf8');
const transitCss = readFileSync(resolve(process.cwd(), 'src/styles/transit-layout.css'), 'utf8');
const declarations = layoutCss.replace(/\/\*[\s\S]*?\*\//g, '');

function token(name: string): string | undefined {
  return css.match(new RegExp(`--${name}:\\s*([^;]+);`))?.[1]?.trim();
}

describe('photo-first layout', () => {
  it.each([
    'plate-band-hero',
    'plate-band-hero-mobile',
    'plate-band-compact',
    'plate-band-strip',
    'plate-rail-inset',
    'plate-rail-width',
    'plate-content-max',
    'plate-cockpit-max',
    'plate-panel-overlap',
    'plate-sheet-start',
    'plate-sheet-radius',
    'plate-nav-max',
  ])('defines --%s', (name) => {
    expect(token(name)).toBeDefined();
  });

  it('uses the hero band, cockpit and overlap tokens', () => {
    expect(token('plate-band-hero')).toBe('clamp(280px, 44vh, 460px)');
    expect(token('plate-band-compact')).toBe('160px');
    expect(token('plate-band-strip')).toBe('176px');
    expect(token('plate-rail-width')).toBe('232px');
    expect(token('plate-content-max')).toBe('1120px');
    expect(token('plate-cockpit-max')).toBe('560px');
    expect(token('plate-panel-overlap')).toBe('40px');
    expect(declarations).toMatch(/max-width:\s*var\(--plate-cockpit-max\)/);
    expect(declarations).toMatch(/margin-top:\s*calc\(var\(--plate-panel-overlap\)\s*\*\s*-1\)/);
  });

  it('pins the desktop rail over the header and reserves its width', () => {
    expect(declarations).toMatch(/max-width:\s*var\(--plate-content-max\)/);
    expect(transitCss).toMatch(
      /@media \(min-width:\s*48rem\)[\s\S]*?grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
    expect(transitCss).toMatch(/position:\s*fixed/);
    expect(transitCss).toMatch(/top:\s*0/);
    expect(transitCss).toMatch(/left:\s*0/);
    expect(transitCss).toMatch(/bottom:\s*0/);
    expect(transitCss).toMatch(/z-index:\s*50/);
    expect(transitCss).toMatch(/height:\s*100dvh/);
    expect(transitCss).toMatch(/width:\s*var\(--plate-rail-width\)/);
  });

  it('uses compact solid frame panels without an image band', () => {
    expect(transitCss).toMatch(/\.frame--plain \.frame__stage\s*\{[^}]*min-height:\s*0/);
    expect(transitCss).toMatch(
      /\.frame--plain \.frame__cockpit\s*\{[^}]*padding:\s*var\(--space-4\)/,
    );
    expect(transitCss).toMatch(/\.frame--plain \.frame__sheet\s*\{[^}]*margin-top:\s*0/);
  });

  it('uses a mobile solid sheet and pill nav', () => {
    expect(declarations).toMatch(/top:\s*var\(--plate-sheet-start\)/);
    expect(declarations).toMatch(/border-radius:\s*var\(--plate-sheet-radius\)/);
    expect(declarations).toMatch(/background:\s*var\(--solid-bg\)/);
    expect(declarations).toMatch(/border-radius:\s*var\(--radius-pill\)/);
    expect(declarations).toMatch(/max-width:\s*var\(--plate-nav-max\)/);
  });

  it('fills the shell width and stacks quick actions on phones', () => {
    expect(transitCss).toMatch(/\.shell__body\s*\{\s*max-width:\s*none;/);
    expect(transitCss).toMatch(
      /@media \(max-width:\s*47\.99rem\)[\s\S]*?\.quick-vis-grid\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\)/,
    );
  });

  it('keeps the demo tag readable and avoids clipped stage labels', () => {
    expect(token('demo-tag-size')).toBe('22px');
    const stageLabel = componentsCss.match(/\.stage-track__label\s*\{[^}]*\}/)?.[0] ?? '';
    expect(stageLabel).not.toContain('text-overflow');
    expect(stageLabel).toContain('white-space: normal');
    expect(declarations).toMatch(/data-hide-label/);
  });

  it('adds role accents and the visual case overview', () => {
    expect(declarations).toMatch(/\[data-role='client_viewer'\]/);
    expect(declarations).toMatch(/--role-accent:\s*var\(--primary\)/);
    expect(declarations).toMatch(/\.case-overview__facts/);
    expect(declarations).toMatch(/\.case-overview__ring/);
    expect(declarations).toMatch(/\.case-overview__fact--clock/);
  });

  it('loads the photo-first rules after the legacy cascade', () => {
    const imports = indexCss
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const patternsIndex = imports.indexOf("@import './styles/patterns.css';");
    expect(patternsIndex).toBeGreaterThan(imports.indexOf("@import './styles/backoffice.css';"));
    expect(imports.at(-1)).toBe("@import './styles/accessibility.css';");
  });
});
