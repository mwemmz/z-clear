import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { pino } from 'pino';
import cookieParser from 'cookie-parser';
import { AppModule } from '../src/app.module';
import { requestIdMiddleware } from '../src/common/http/request-id.middleware';
import { ApiExceptionsFilter } from '../src/common/errors/api-exceptions.filter';
import { DatabaseService } from '../src/database/database.service';
import { PasswordService } from '../src/modules/auth/password.service';
import { uuidv7 } from '../src/common/ids';

const PASSWORD = 'correct horse battery staple';
const CONSENT = 'I consent to transfer this case to the appointed agency.';

const casePayload = {
  clientName: 'Mwila Traders',
  clientContact: '+260970000003',
  consignment: {
    caseKind: 'vehicle',
    vehicle: {
      make: 'Toyota',
      model: 'Hilux',
      year: 2022,
      vinOrChassis: 'AHTFR22C000000003',
      engine: '2GD-FTV',
      purchasePriceMinor: 1850000000,
      currency: 'ZMW',
      origin: 'Japan',
      portOfEntry: 'Ndola',
    },
  },
};

describe('case message thread (e2e)', () => {
  let app: INestApplication;
  let db: DatabaseService;
  let passwordHash: string;

  const agencyTenant = uuidv7();
  const otherAgencyTenant = uuidv7();
  const agentId = uuidv7();
  const otherAgentId = uuidv7();
  const driverId = uuidv7();
  const agentEmail = `msg-agent-${agencyTenant}@example.com`;
  const otherAgentEmail = `msg-agent-other-${otherAgencyTenant}@example.com`;
  const driverEmail = `msg-driver-${agencyTenant}@example.com`;

  const server = () => request(app.getHttpServer());
  const staffTokens = new Map<string, string>();
  async function staffLogin(email: string): Promise<string> {
    const cached = staffTokens.get(email);
    if (cached) return cached;
    const token = await login(email);
    staffTokens.set(email, token);
    return token;
  }

  // Resolve the token BEFORE building a supertest request (see appointments spec).
  // The login route is throttled to 10 per minute, so keep each sign-in to the minimum.
  async function login(email: string): Promise<string> {
    const response = await server()
      .post('/api/v1/auth/login')
      .send({ email, password: PASSWORD })
      .expect(200);
    return `Bearer ${response.body.accessToken as string}`;
  }

  async function newImporter(label: string): Promise<{ email: string; userId: string }> {
    const tenantId = uuidv7();
    const userId = uuidv7();
    const email = `msg-${label}-${tenantId}@example.com`;
    await db.withTenant(tenantId, (trx) =>
      trx
        .insertInto('tenants')
        .values({ id: tenantId, name: `${label} Tenant` })
        .execute(),
    );
    await db.withTenant(tenantId, (trx) =>
      trx
        .insertInto('users')
        .values({
          id: userId,
          tenant_id: tenantId,
          email,
          password_hash: passwordHash,
          role: 'client_viewer',
        })
        .execute(),
    );
    return { email, userId };
  }

  async function newCase(auth: string): Promise<string> {
    const response = await server()
      .post('/api/v1/cases')
      .set('Authorization', auth)
      .send(casePayload)
      .expect(201);
    return response.body.id as string;
  }

  /** Appoint the agency, then sign in again: the importer now lives in the agency tenant. */
  async function appointedCase(label: string): Promise<{
    caseId: string;
    importerEmail: string;
    importerUserId: string;
  }> {
    const importer = await newImporter(label);
    const auth = await login(importer.email);
    const caseId = await newCase(auth);
    await server()
      .post('/api/v1/appointments')
      .set('Authorization', auth)
      .send({ caseId, agentUserId: agentId, consentText: CONSENT })
      .expect(201);
    return { caseId, importerEmail: importer.email, importerUserId: importer.userId };
  }

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.use(requestIdMiddleware);
    app.useGlobalFilters(new ApiExceptionsFilter(pino({ level: 'silent' })));
    await app.init();

    db = app.get(DatabaseService);
    passwordHash = await app.get(PasswordService).hash(PASSWORD);

    for (const [id, name] of [
      [agencyTenant, 'Messages Agency'],
      [otherAgencyTenant, 'Other Messages Agency'],
    ] as const) {
      await db.withTenant(id, (trx) => trx.insertInto('tenants').values({ id, name }).execute());
    }
    for (const [tenant, id, email, role] of [
      [agencyTenant, agentId, agentEmail, 'agency_owner'],
      [agencyTenant, driverId, driverEmail, 'driver'],
      [otherAgencyTenant, otherAgentId, otherAgentEmail, 'agent_staff'],
    ] as const) {
      await db.withTenant(tenant, (trx) =>
        trx
          .insertInto('users')
          .values({ id, tenant_id: tenant, email, password_hash: passwordHash, role })
          .execute(),
      );
    }
    await db.withTenant(agencyTenant, (trx) =>
      trx
        .insertInto('agent_profiles')
        .values({
          id: uuidv7(),
          tenant_id: agencyTenant,
          user_id: agentId,
          agency_name: 'Messages Clearing',
          location: 'Ndola',
          is_published: true,
        })
        .execute(),
    );
  });

  afterAll(async () => {
    await app?.close();
  });

  it('keeps the thread closed to the importer until an agent is appointed', async () => {
    const importer = await newImporter('early');
    const auth = await login(importer.email);
    const caseId = await newCase(auth);
    const path = `/api/v1/cases/${caseId}/messages`;

    const thread = await server().get(path).set('Authorization', auth).expect(200);
    expect(thread.body).toMatchObject({
      messages: [],
      canPost: false,
      reason: 'Messages open once an agent is appointed to this case.',
    });
    await server().post(path).set('Authorization', auth).send({ body: 'Hello?' }).expect(409);
  });

  it('shares one thread between the importer and the agency, labelled by role', async () => {
    const { caseId, importerEmail } = await appointedCase('shared');
    const importerAuth = await login(importerEmail);
    const agentAuth = await staffLogin(agentEmail);
    const path = `/api/v1/cases/${caseId}/messages`;

    const first = await server()
      .post(path)
      .set('Authorization', importerAuth)
      .send({ body: '  When will the invoice be ready?  ' })
      .expect(201);
    expect(first.body.canPost).toBe(true);
    expect(first.body.messages).toHaveLength(1);
    expect(first.body.messages[0]).toMatchObject({
      author: 'importer',
      mine: true,
      body: 'When will the invoice be ready?',
    });

    const reply = await server()
      .post(path)
      .set('Authorization', agentAuth)
      .send({ body: 'Tomorrow morning. I will upload it to the case.' })
      .expect(201);
    expect(reply.body.messages.map((m: { author: string }) => m.author)).toEqual([
      'importer',
      'agency',
    ]);
    expect(reply.body.messages[1].mine).toBe(true);

    const seenByImporter = await server().get(path).set('Authorization', importerAuth).expect(200);
    expect(seenByImporter.body.messages).toHaveLength(2);
    expect(seenByImporter.body.messages[1]).toMatchObject({ author: 'agency', mine: false });
    for (const message of seenByImporter.body.messages as Array<Record<string, unknown>>) {
      expect(message).not.toHaveProperty('email');
      expect(message).not.toHaveProperty('authorUserId');
      expect(message).not.toHaveProperty('author_user_id');
    }

    // Validation and audit on the same case.

    await server().post(path).set('Authorization', importerAuth).send({ body: '   ' }).expect(400);
    await server()
      .post(path)
      .set('Authorization', importerAuth)
      .send({ body: 'x'.repeat(1001) })
      .expect(400);
    await server()
      .post(path)
      .set('Authorization', importerAuth)
      .send({ body: 'ok', authorRole: 'agency_owner' })
      .expect(400);
    await server()
      .post(`/api/v1/cases/${uuidv7()}/messages`)
      .set('Authorization', importerAuth)
      .send({ body: 'No such case' })
      .expect(404);

    const secret = 'Please call me about the container seal 7788';
    await server().post(path).set('Authorization', importerAuth).send({ body: secret }).expect(201);

    const audit = await db.withTenant(agencyTenant, (trx) =>
      trx
        .selectFrom('audit_logs')
        .select(['action', 'metadata'])
        .where('entity_id', '=', caseId)
        .where('action', '=', 'case.message_posted')
        .execute(),
    );
    // One audit row per posted message (importer, agency, then this one).
    expect(audit).toHaveLength(3);
    expect(JSON.stringify(audit.map((row) => row.metadata))).not.toContain('container seal');
    expect(audit.map((row) => (row.metadata as { length: number }).length)).toContain(
      secret.length,
    );
  });

  it('hides a case thread from other importers, other agencies and drivers', async () => {
    const { caseId } = await appointedCase('private-a');
    const other = await appointedCase('private-b');
    const path = `/api/v1/cases/${caseId}/messages`;

    const otherImporter = await login(other.importerEmail);
    await server().get(path).set('Authorization', otherImporter).expect(404);
    await server()
      .post(path)
      .set('Authorization', otherImporter)
      .send({ body: 'Not my case' })
      .expect(404);

    const otherAgency = await staffLogin(otherAgentEmail);
    await server().get(path).set('Authorization', otherAgency).expect(404);

    const driver = await staffLogin(driverEmail);
    await server().get(path).set('Authorization', driver).expect(403);
    await server().post(path).set('Authorization', driver).send({ body: 'Hi' }).expect(403);

    await server().get(path).expect(401);
  });
});
