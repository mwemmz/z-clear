import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

function findRepoRoot(start: string): string {
  for (let current = resolve(start); ;) {
    if (existsSync(join(current, 'render.yaml'))) {
      return current;
    }
    const parent = dirname(current);
    if (parent === current) {
      throw new Error('render.yaml not found from the current directory');
    }
    current = parent;
  }
}

const repoRoot = findRepoRoot(process.cwd());
const ledger = readFileSync(join(repoRoot, 'docs/lessons-learned.md'), 'utf8');

const REQUIRED_LESSONS = [
  'Unused modules',
  'Unfinished interface',
  'Unmatched records',
  'Scope creep',
  'Single-source award',
  'Abandonment after funding or graduation',
  'Big-bang migration',
  'Unproven quality',
] as const;

function tableRows(): string[][] {
  return ledger
    .split('\n')
    .filter((line) => line.startsWith('| ') && !line.startsWith('| Lesson'))
    .map((line) =>
      line
        .slice(1, -1)
        .split('|')
        .map((cell) => cell.trim()),
    )
    .filter((cells) => cells.length >= 4);
}

/** Keeps the traceability ledger complete and its evidence paths real. */
describe('Lessons ledger', () => {
  it('contains one row for every required lesson', () => {
    const lessons = tableRows().map((cells) => cells[0]?.replace(/`/g, '') ?? '');
    for (const lesson of REQUIRED_LESSONS) {
      expect(lessons, `missing ledger row: ${lesson}`).toContain(lesson);
    }
    expect(lessons).toHaveLength(REQUIRED_LESSONS.length);
  });

  it('points every evidence path at something that exists', () => {
    const paths = tableRows().flatMap((cells) =>
      Array.from((cells[2] ?? '').matchAll(/`([^`]+)`/g))
        .map((match) => match[1])
        .filter(
          (candidate): candidate is string =>
            candidate !== undefined &&
            (candidate.includes('/') || /\.(md|ts|js|json|yml)$/.test(candidate)),
        ),
    );
    expect(paths.length).toBeGreaterThan(0);
    for (const path of paths) {
      expect(existsSync(join(repoRoot, path)), `missing evidence path: ${path}`).toBe(true);
    }
  });
});
