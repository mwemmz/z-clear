import { z } from 'zod';

const booleanish = z
  .enum(['true', 'false', '1', '0'])
  .transform((value) => value === 'true' || value === '1');

/**
 * Environment schema. Fail fast at boot with a readable error rather than
 * discovering a missing setting halfway through a request.
 */
export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().positive().max(65535).default(3000),
  API_BASE_URL: z.string().url().default('http://localhost:3000'),
  WEB_BASE_URL: z.string().url().default('http://localhost:5173'),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),

  // Optional so the API boots without a DB (health check, Phase 0 parity).
  DATABASE_URL: z.string().url().optional(),
  DATABASE_MIGRATION_URL: z.string().url().optional(),

  // Comma-separated list of allowed origins. Empty => same-origin only.
  CORS_ALLOWLIST: z.string().default(''),

  // Number of reverse proxies in front of the API (Render adds at least one).
  // Express then derives req.ip from the right-hand end of X-Forwarded-For, so
  // rate limits and audit rows see the real client and a client cannot spoof it.
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),

  // Swagger UI and the OpenAPI JSON help attackers map the API. Default: on in
  // development and test, off in production unless explicitly enabled.
  API_DOCS_ENABLED: booleanish.optional(),

  // Auth. In production AUTH_JWT_SECRET must be provided (see the refine below).
  AUTH_JWT_SECRET: z.string().min(32).default('dev-only-insecure-jwt-secret-please-override-32b'),
  AUTH_ACCESS_TOKEN_TTL: z.string().default('15m'),
  AUTH_REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().max(365).default(30),
  AUTH_LOGIN_MAX_ATTEMPTS: z.coerce.number().int().positive().default(5),
  AUTH_LOGIN_LOCK_MINUTES: z.coerce.number().int().positive().default(15),
  COOKIE_SECURE: booleanish.default(false),
  COOKIE_DOMAIN: z.string().optional(),

  // `sms_mock` is a local interface only. `sms`/`whatsapp` remain fail-closed
  // until a real provider is explicitly approved and implemented.
  NOTIFICATION_PROVIDER: z.enum(['mock', 'sms_mock', 'sms', 'whatsapp', 'email']).default('mock'),
  /** Pilot channel is email. Delivered through a configurable webhook endpoint. */
  NOTIFICATION_FROM: z.string().default(''),
  NOTIFICATION_WEBHOOK_URL: z.string().url().optional(),
  NOTIFICATION_WEBHOOK_TOKEN: z.string().optional(),
  NOTIFICATION_TIMEOUT_MS: z.coerce.number().int().positive().default(5_000),

  // Tariff/compliance data is external configuration, never invented in code.
  // Rules must carry a source URL, effective date and verification status.
  COMPLIANCE_RULES_FILE: z.string().optional(),
  // Demo-only opt-in: allow rules explicitly marked SAMPLE to be estimated.
  // Results are labelled SAMPLE and must never be used to pay or file.
  COMPLIANCE_SAMPLE_MODE: booleanish.default(false),

  FEATURE_AI: booleanish.default(false),
  FEATURE_NOTIFICATIONS: booleanish.default(false),

  // Opt-in hosted demo seed. Runs once on the first boot after deployment and
  // is skipped thereafter by a tenant-owned DB marker. Never enabled locally.
  HOSTED_DEMO_SEED_ONCE: booleanish.default(false),
  HOSTED_DEMO_PASSWORD: z.string().optional(),

  // File storage. `memory` is the dev/test default; production uses an
  // S3-compatible bucket (private only). Uploads are never public.
  STORAGE_DRIVER: z.enum(['memory', 's3']).default('memory'),
  MAX_UPLOAD_BYTES: z.coerce
    .number()
    .int()
    .positive()
    .default(15 * 1024 * 1024),
  ALLOWED_UPLOAD_TYPES: z
    .string()
    .default(
      'application/pdf,image/jpeg,image/png,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ),
  SIGNED_URL_TTL_SECONDS: z.coerce.number().int().positive().max(3600).default(300),

  // Malware scanning. `noop` reports skipped; `clamav` talks INSTREAM to clamd.
  // Delivery stays blocked unless a scan is clean (or explicitly skipped).
  SCAN_PROVIDER: z.enum(['noop', 'clamav']).default('noop'),
  CLAMAV_HOST: z.string().default('127.0.0.1'),
  CLAMAV_PORT: z.coerce.number().int().positive().max(65535).default(3310),
  CLAMAV_TIMEOUT_MS: z.coerce.number().int().positive().default(5_000),
  S3_ENDPOINT: z.string().url().optional(),
  S3_REGION: z.string().default('us-east-1'),
  S3_BUCKET: z.string().optional(),
  S3_ACCESS_KEY_ID: z.string().optional(),
  S3_SECRET_ACCESS_KEY: z.string().optional(),
  S3_FORCE_PATH_STYLE: booleanish.default(true),

  APP_VERSION: z.string().default('0.0.0'),
});

export type AppEnv = z.infer<typeof envSchema>;

const DEV_JWT_SECRET = 'dev-only-insecure-jwt-secret-please-override-32b';

export function corsOrigins(env: AppEnv): string[] {
  return env.CORS_ALLOWLIST.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export function docsEnabled(env: AppEnv): boolean {
  return env.API_DOCS_ENABLED ?? env.NODE_ENV !== 'production';
}

export function allowedUploadTypes(env: AppEnv): string[] {
  return env.ALLOWED_UPLOAD_TYPES.split(',')
    .map((type) => type.trim().toLowerCase())
    .filter((type) => type.length > 0);
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  const env = parsed.data;
  if (env.NODE_ENV === 'production') {
    const problems: string[] = [];
    if (env.AUTH_JWT_SECRET === DEV_JWT_SECRET) {
      problems.push('AUTH_JWT_SECRET must be set to a strong, unique value in production.');
    }
    if (!env.DATABASE_URL) {
      problems.push('DATABASE_URL is required in production.');
    }
    if (env.STORAGE_DRIVER === 's3') {
      if (!env.S3_BUCKET) problems.push('S3_BUCKET is required when STORAGE_DRIVER=s3.');
      if (!env.S3_ACCESS_KEY_ID) {
        problems.push('S3_ACCESS_KEY_ID is required when STORAGE_DRIVER=s3.');
      }
      if (!env.S3_SECRET_ACCESS_KEY) {
        problems.push('S3_SECRET_ACCESS_KEY is required when STORAGE_DRIVER=s3.');
      }
    }
    if (env.FEATURE_NOTIFICATIONS && env.NOTIFICATION_PROVIDER === 'email') {
      if (!env.NOTIFICATION_FROM) {
        problems.push('NOTIFICATION_FROM is required for email notifications in production.');
      }
      if (!env.NOTIFICATION_WEBHOOK_URL) {
        problems.push(
          'NOTIFICATION_WEBHOOK_URL is required for email notifications in production.',
        );
      }
    }
    if (problems.length > 0) {
      throw new Error(`Invalid environment configuration:\n  - ${problems.join('\n  - ')}`);
    }
  }

  return env;
}
