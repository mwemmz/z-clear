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

function refreshCookieFrom(response: request.Response): string {
  const raw = response.headers['set-cookie'] as unknown as string[] | string | undefined;
  const cookies = Array.isArray(raw) ? raw : raw ? [raw] : [];
  const cookie = cookies.find((value) => value.startsWith('refresh_token='));
  if (!cookie) throw new Error('refresh cookie was not set');
  return cookie;
}

/**
 * Own app instance so these logins do not share a rate-limit counter with the
 * main auth suite (login is throttled per IP).
 */
describe('auth hardening (e2e)', () => {
  let app: INestApplication;
  let db: DatabaseService;
  let passwords: PasswordService;
  const previousMaxAttempts = process.env.AUTH_LOGIN_MAX_ATTEMPTS;

  const tenant = uuidv7();
  const owner = uuidv7();
  const ownerEmail = `hardening-owner-${tenant}@example.com`;

  beforeAll(async () => {
    process.env.AUTH_LOGIN_MAX_ATTEMPTS = '3';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.use(cookieParser());
    app.use(requestIdMiddleware);
    app.useGlobalFilters(new ApiExceptionsFilter(pino({ level: 'silent' })));
    await app.init();

    db = app.get(DatabaseService);
    passwords = app.get(PasswordService);
    await db.withTenant(tenant, (trx) =>
      trx.insertInto('tenants').values({ id: tenant, name: 'Hardening Tenant' }).execute(),
    );
    await db.withTenant(tenant, async (trx) => {
      await trx
        .insertInto('users')
        .values({
          id: owner,
          tenant_id: tenant,
          email: ownerEmail,
          password_hash: await passwords.hash(PASSWORD),
          role: 'agency_owner',
        })
        .execute();
    });
  });

  afterAll(async () => {
    await app?.close();
    if (previousMaxAttempts === undefined) delete process.env.AUTH_LOGIN_MAX_ATTEMPTS;
    else process.env.AUTH_LOGIN_MAX_ATTEMPTS = previousMaxAttempts;
  });

  const server = () => request(app.getHttpServer());
  const login = (email: string, password = PASSWORD) =>
    server().post('/api/v1/auth/login').send({ email, password });

  it('answers unknown, wrong-password and locked accounts identically', async () => {
    const wrong = await login(ownerEmail, 'wrong-password').expect(401);
    const unknown = await login(`nobody-${uuidv7()}@example.com`).expect(401);
    expect(unknown.body.error.message).toBe(wrong.body.error.message);
    expect(unknown.body.error.code).toBe(wrong.body.error.code);

    // Two more failures reach the lock limit (3); the right password is then refused too.
    await login(ownerEmail, 'wrong-password').expect(401);
    await login(ownerEmail, 'wrong-password').expect(401);
    const locked = await login(ownerEmail).expect(401);
    expect(locked.body.error.message).toBe(wrong.body.error.message);
    expect(JSON.stringify(locked.body).toLowerCase()).not.toContain('locked');
  });

  it('revokes every session when a rotated refresh token is replayed', async () => {
    // Clear the lock from the previous test.
    await db.withTenant(tenant, (trx) =>
      trx
        .updateTable('users')
        .set({ failed_login_attempts: 0, locked_until: null })
        .where('id', '=', owner)
        .execute(),
    );

    const first = await login(ownerEmail).expect(200);
    const stolen = refreshCookieFrom(first);
    const rotated = await server().post('/api/v1/auth/refresh').set('Cookie', stolen).expect(200);
    const legitimate = refreshCookieFrom(rotated);

    // A replay inside the double-submit window is only rejected, not treated as theft.
    await server().post('/api/v1/auth/refresh').set('Cookie', stolen).expect(401);
    await server().post('/api/v1/auth/refresh').set('Cookie', legitimate).expect(200);

    // Age the revocation past the grace window, then replay the stolen token.
    await db.withTenant(tenant, (trx) =>
      trx
        .updateTable('refresh_tokens')
        .set({ revoked_at: new Date(Date.now() - 60_000) })
        .where('user_id', '=', owner)
        .where('revoked_at', 'is not', null)
        .execute(),
    );
    const afterRotation = await login(ownerEmail).expect(200);
    const live = refreshCookieFrom(afterRotation);
    await server().post('/api/v1/auth/refresh').set('Cookie', stolen).expect(401);
    // The replay revoked the user's other live sessions as well.
    await server().post('/api/v1/auth/refresh').set('Cookie', live).expect(401);
  });
});
