import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { PERMISSIONS, ROLE_PERMISSIONS } from '../modules/policy/permissions';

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
const matrix = readFileSync(join(repoRoot, 'docs/permissions-matrix.md'), 'utf8');
const roles = Object.keys(ROLE_PERMISSIONS) as Array<keyof typeof ROLE_PERMISSIONS>;

function documentedGrants(): Map<string, string[]> {
  const grants = new Map<string, string[]>();
  for (const line of matrix.split('\n')) {
    if (!line.startsWith('| `')) continue;
    const cells = line
      .slice(1, -1)
      .split('|')
      .map((cell) => cell.trim());
    // The roles glossary also uses backticks; only the wide matrix has one
    // cell per role after the permission name.
    if (cells.length !== roles.length + 1) continue;
    const permission = cells[0]?.replace(/`/g, '') ?? '';
    const granted = roles.filter((_, index) => cells[index + 1] === '✓');
    grants.set(permission, granted);
  }
  return grants;
}

/** Keeps the published permission matrix in step with the code it describes. */
describe('Published permission matrix', () => {
  it('documents every permission exactly once and nothing else', () => {
    const documented = [...documentedGrants().keys()];
    expect(documented.slice().sort()).toEqual([...PERMISSIONS].sort());
  });

  it('matches the role grants in ROLE_PERMISSIONS', () => {
    const documented = documentedGrants();
    for (const role of roles) {
      const fromCode = [...ROLE_PERMISSIONS[role]].sort();
      const fromDocs = [...documented.entries()]
        .filter(([, granted]) => granted.includes(role))
        .map(([permission]) => permission)
        .sort();
      expect(fromDocs, `role grants differ for ${role}`).toEqual(fromCode);
    }
  });
});
