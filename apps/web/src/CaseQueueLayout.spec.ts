import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Geometry is checked by scripts/verify-case-queue.mjs in a real headless
 * browser. This guard keeps the CSS rule that fixed it from being removed.
 */
describe('case queue layout', () => {
  it('does not let the queue column stretch with the detail column', () => {
    const css = readFileSync(path.join(process.cwd(), 'src/styles/screens.css'), 'utf8');
    const block = css.match(/\.agent-workspace__list\s*\{([^}]*)\}/)?.[1] ?? '';
    expect(block).toContain('align-content: start');
    expect(block).toContain('align-self: start');
  });
});
