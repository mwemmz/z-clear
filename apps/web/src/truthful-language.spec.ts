import { readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const WEB_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_ROOT = resolve(WEB_ROOT, 'src');

/** Claims that imply a live ZRA/ASYCUDA feed or agency action we do not perform. */
const FORBIDDEN_CLAIMS = [
  { label: '"ZRA Entry"', pattern: /\bZRA Entry\b/ },
  { label: '"Filed"', pattern: /\bFiled\b/ },
  { label: '"% cleared"', pattern: /%\s*cleared/i },
  { label: '"Active corridor"', pattern: /\bActive corridor\b/ },
  { label: '"Live"', pattern: /\bLive\b/ },
] as const;

/**
 * Allow-list for a claim only when the wording is backed by a documented source.
 * Add entries as `'src/path/file.tsx': ['Live — docs/current-state.md#section']`.
 */
const DOCUMENTED_CLAIMS: Record<string, readonly string[]> = {};

function sourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = resolve(directory, entry.name);
    if (entry.isDirectory()) return sourceFiles(fullPath);
    if (!/\.(?:ts|tsx|css)$/.test(entry.name)) return [];
    if (/\.spec\.(?:ts|tsx)$/.test(entry.name)) return [];
    return [fullPath];
  });
}

const APP_SOURCE_FILES = sourceFiles(SOURCE_ROOT);

describe('truthful status language', () => {
  it('finds the application source it guards', () => {
    expect(APP_SOURCE_FILES.length).toBeGreaterThan(0);
  });

  it('rejects false live-ZRA claims unless a source is documented', () => {
    for (const file of APP_SOURCE_FILES) {
      const relPath = relative(WEB_ROOT, file).split(sep).join('/');
      const documented = DOCUMENTED_CLAIMS[relPath] ?? [];
      const content = readFileSync(file, 'utf8');
      for (const claim of FORBIDDEN_CLAIMS) {
        if (documented.includes(claim.label)) continue;
        expect(content, `${relPath} uses ${claim.label} without a documented source`).not.toMatch(
          claim.pattern,
        );
      }
    }
  });
});
