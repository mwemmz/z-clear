import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('app shell assets', () => {
  it('links an existing favicon so browsers do not 404 the default path', () => {
    const html = readFileSync(resolve(process.cwd(), 'index.html'), 'utf8');
    expect(html).toMatch(/<title>Portlink<\/title>/);
    expect(html).toMatch(/<link rel="icon"[^>]+href="\/favicon\.svg"/);

    const icon = readFileSync(resolve(process.cwd(), 'public/favicon.svg'), 'utf8');
    expect(icon).toContain('<svg');
    expect(icon).toContain('aria-label="Portlink"');
  });
});
