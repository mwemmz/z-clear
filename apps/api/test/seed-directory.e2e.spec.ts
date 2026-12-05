import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Client } from 'pg';
import { startTestDatabase, type TestDatabase } from './support/test-db';
import { SAMPLE_AGENCIES, seedAgencyDirectory } from '../src/scripts/seed-agency-directory';

describe('sample agency directory seed', () => {
  let database: TestDatabase;
  let owner: Client;

  beforeAll(async () => {
    database = await startTestDatabase();
    owner = new Client({ connectionString: database.ownerUrl });
    await owner.connect();
  });

  afterAll(async () => {
    await owner.end();
    await database.stop();
  });

  it('publishes every sample agency with labelled ratings and is idempotent', async () => {
    await owner.query('begin');
    await seedAgencyDirectory(owner, 'not-a-real-hash');
    await owner.query('commit');
    await owner.query('begin');
    await seedAgencyDirectory(owner, 'not-a-real-hash');
    await owner.query('commit');

    const { rows } = await owner.query(`select * from published_agent_directory()`);
    expect(rows).toHaveLength(SAMPLE_AGENCIES.length);
    const copperbelt = rows.find((row) => row.agency_name === 'Copperbelt Clearing');
    expect(copperbelt.rating_count).toBe(3);
    expect(Number(copperbelt.rating_average)).toBeCloseTo(4.7, 1);
    expect(copperbelt.licence_status).toBe('SIMULATED');
    expect(copperbelt.recent_ratings.every((item: { isSample: boolean }) => item.isSample)).toBe(
      true,
    );
    const unrated = rows.find((row) => row.agency_name === 'Kasumbalesa Trade Services');
    expect(unrated.rating_average).toBeNull();
    expect(unrated.rating_count).toBe(0);
  });
});
