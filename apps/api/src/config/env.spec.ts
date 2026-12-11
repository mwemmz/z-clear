import { describe, expect, it } from 'vitest';
import { corsOrigins, docsEnabled, loadEnv } from './env';

describe('loadEnv', () => {
  it('applies safe defaults', () => {
    const env = loadEnv({} as NodeJS.ProcessEnv);
    expect(env.NODE_ENV).toBe('development');
    expect(env.API_PORT).toBe(3000);
    expect(env.FEATURE_AI).toBe(false);
    expect(env.NOTIFICATION_PROVIDER).toBe('mock');
  });

  it('coerces numeric and boolean values', () => {
    const env = loadEnv({
      API_PORT: '8080',
      FEATURE_AI: 'true',
      NODE_ENV: 'test',
    } as NodeJS.ProcessEnv);
    expect(env.API_PORT).toBe(8080);
    expect(env.FEATURE_AI).toBe(true);
  });

  it('accepts the local SMS mock provider value in the enum', () => {
    expect(loadEnv({ NOTIFICATION_PROVIDER: 'sms_mock' }).NOTIFICATION_PROVIDER).toBe('sms_mock');
  });

  it('throws a readable error on invalid values', () => {
    expect(() => loadEnv({ API_PORT: 'not-a-port' } as NodeJS.ProcessEnv)).toThrow(
      /Invalid environment configuration/,
    );
  });

  it('splits and trims the CORS allowlist', () => {
    const env = loadEnv({
      CORS_ALLOWLIST: 'https://a.test, https://b.test ,',
    } as NodeJS.ProcessEnv);
    expect(corsOrigins(env)).toEqual(['https://a.test', 'https://b.test']);
  });

  it('lets the API boot while the optional hosted seed password is unset', () => {
    const production = {
      NODE_ENV: 'production',
      AUTH_JWT_SECRET: 'a-strong-unique-jwt-secret-value',
      DATABASE_URL: 'postgresql://app:secret@localhost:5432/clearing',
      HOSTED_DEMO_SEED_ONCE: 'true',
    } as NodeJS.ProcessEnv;
    expect(loadEnv(production).HOSTED_DEMO_SEED_ONCE).toBe(true);
    expect(loadEnv({ ...production, HOSTED_DEMO_PASSWORD: 'short' })).toMatchObject({
      HOSTED_DEMO_SEED_ONCE: true,
    });
    expect(loadEnv({ ...production, HOSTED_DEMO_SEED_ONCE: 'false' })).toMatchObject({
      HOSTED_DEMO_SEED_ONCE: false,
    });
  });
});

describe('production exposure defaults', () => {
  const prod = {
    NODE_ENV: 'production',
    AUTH_JWT_SECRET: 'x'.repeat(40),
    DATABASE_URL: 'postgres://u:p@localhost:5432/db',
  } as NodeJS.ProcessEnv;

  it('hides the API docs in production unless explicitly enabled', () => {
    expect(docsEnabled(loadEnv(prod))).toBe(false);
    expect(docsEnabled(loadEnv({ ...prod, API_DOCS_ENABLED: 'true' }))).toBe(true);
    expect(docsEnabled(loadEnv({ NODE_ENV: 'development' } as NodeJS.ProcessEnv))).toBe(true);
  });

  it('bounds the number of trusted proxy hops', () => {
    expect(loadEnv(prod).TRUST_PROXY_HOPS).toBe(0);
    expect(loadEnv({ ...prod, TRUST_PROXY_HOPS: '1' }).TRUST_PROXY_HOPS).toBe(1);
    expect(() => loadEnv({ ...prod, TRUST_PROXY_HOPS: '50' })).toThrow();
  });
});
