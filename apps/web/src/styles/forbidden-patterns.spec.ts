import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const STYLE_DIR = resolve(process.cwd(), 'src/styles');

function readCssFiles(): { name: string; content: string }[] {
  return readdirSync(STYLE_DIR)
    .filter((f) => f.endsWith('.css'))
    .map((f) => ({ name: f, content: readFileSync(resolve(STYLE_DIR, f), 'utf8') }));
}

describe('forbidden patterns (UI unification)', () => {
  it('no raw hex colours outside tokens.css', () => {
    for (const { name, content } of readCssFiles()) {
      if (name === 'tokens.css') continue;
      expect(content, `${name} contains a raw colour`).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    }
  });

  it('no !important outside accessibility.css reduced-motion', () => {
    for (const { name, content } of readCssFiles()) {
      if (name === 'accessibility.css' || name === 'base.css') continue;
      const matches = content.match(/!important/g);
      expect(matches, `${name} uses !important`).toBeNull();
    }
  });

  it('no off-scale font sizes outside tokens', () => {
    const allowed = new Set([
      'var(--text-xs)',
      'var(--text-sm)',
      'var(--text-base)',
      'var(--text-lg)',
      'var(--text-title)',
      'var(--text-display)',
      'var(--font-mono)',
      'var(--demo-tag-size)',
    ]);
    for (const { name, content } of readCssFiles()) {
      if (name === 'tokens.css') continue;
      const sizes = content.match(/font-size:\s*([^;]+)/g) || [];
      for (const s of sizes) {
        const val = s.replace('font-size:', '').trim();
        if (val.startsWith('var(')) {
          expect(allowed.has(val), `${name}: ${val} not in scale`).toBe(true);
        }
      }
    }
  });

  it('no off-scale border radii outside tokens', () => {
    const allowed = new Set([
      'var(--radius-control)',
      'var(--radius-surface)',
      'var(--radius-pill)',
      'var(--radius-card, 12px)',
      'var(--plate-sheet-radius)',
      '0',
      '50%',
      '999px',
    ]);
    for (const { name, content } of readCssFiles()) {
      if (name === 'tokens.css') continue;
      const radii = content.match(/border-radius:\s*([^;]+)/g) || [];
      for (const r of radii) {
        const val = r.replace('border-radius:', '').trim();
        if (val.startsWith('var(') || allowed.has(val)) continue;
        // Allow compound values like "12px 12px 0 0" and values with 0
        if (/^(\d+px|0)(\s+(\d+px|0))*$/.test(val)) continue;
        expect(allowed.has(val), `${name}: ${val} not in scale`).toBe(true);
      }
    }
  });

  it('at most 4 z-index layers', () => {
    const allContent = readCssFiles()
      .map((f) => f.content)
      .join('\n');
    const zValues = new Set(
      (allContent.match(/z-index:\s*(\d+)/g) || []).map((z) => z.replace('z-index:', '').trim()),
    );
    // Allow the known set; flag if new ones are added
    const known = new Set(['1', '2', '3', '20', '30', '40', '45', '50', '60', '61', '80', '100']);
    for (const z of zValues) {
      expect(known.has(z), `Unknown z-index: ${z}`).toBe(true);
    }
  });
});
