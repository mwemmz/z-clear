# Security

Security requirements for Z Clear, the current posture, and
the checks CI must reference. Controls marked **(Phase n)** are specified here
and implemented in that phase; Phase 0 already implements the ones marked
**(Phase 0)**.

## Threat model (STRIDE)

Scope: the API, the web client, public status links, uploaded documents, and the
notification channel. Out of scope by design: ASYCUDA World (we never touch it).

| STRIDE | Example threat | Primary controls |
|---|---|---|
| **Spoofing** | Credential stuffing, stolen refresh token, forged public link | Argon2id + breached-password check, short access TTL, rotating refresh in httpOnly/Secure/SameSite cookies with revocation, TOTP (owners, required for `platform_admin`), 128-bit random public tokens (Phase 1/4) |
| **Tampering** | Editing another tenant's shipment, forging audit rows | Tenant scoping on every query **and** PostgreSQL RLS; append-only `audit_logs`/`shipment_events` with a DB role that cannot UPDATE/DELETE (Phase 1/2) |
| **Repudiation** | "I never changed that stage" | Every state change writes an append-only event with actor, time, from/to, source (Phase 2) |
| **Information disclosure** | Cross-tenant leak, IDOR, public link exposing fees/notes, document scraping, secret in logs | Look up by `(tenant_id, id)` not id alone; RLS; whitelisted public payload; short-lived signed URLs after authz; PII redaction in logs (Phase 0); no stack traces to clients (Phase 0) |
| **Denial of service** | Credential stuffing, public-link hammering | Login rate limiting with backoff, per-IP and per-token limits on public links, per-tenant quotas (Phase 1/4) |
| **Elevation of privilege** | Missing permission check on an endpoint | Central policy layer, deny by default, every endpoint declares a permission and a test fails the build if one does not (Phase 1) |

### Prompt injection (AI, post-MVP)

Uploaded documents and inbound messages are untrusted and may contain hidden
instructions. Defense: a model reading untrusted content gets **no tools** and no
access to other shipments or tenants; it returns strict schema output only;
humans confirm all side effects; tools, if ever added, are least-privilege,
tenant-scoped and read-only by default; model output is treated as untrusted
data. Full detail and model/tool disclosure in `docs/ai-safety.md`.

## Controls by area

### Authentication (Phase 1, shipped)
- Argon2id password hashing. **Not yet:** known-breached-password rejection.
- Short-lived signed JWT access tokens (15m default); opaque refresh tokens
  stored only as SHA-256 hashes, rotated on every use, revocable server-side and
  delivered in an `httpOnly`, `SameSite=Lax`, `Secure`-in-production cookie.
- Account lockout after repeated failed logins; generic errors everywhere (no
  account enumeration). Login/refresh are rate limited (`@nestjs/throttler`).
- **Scaffolded, not enforced:** TOTP 2FA. The secret column and primitives
  exist; enforcement (optional for `agency_owner`, required for
  `platform_admin`) lands in a later phase.

### Authorization (Phase 1, shipped)
- Central RBAC + tenant-scope policy layer; deny by default. Every non-public
  route must declare permissions; a build-time test fails otherwise.
- IDOR prevention by always scoping lookups to `(tenant_id, id)`.

### Tenancy isolation (Phase 1, shipped)
- Two layers: application scoping on every query, plus RLS keyed to a
  per-request `SET LOCAL app.tenant_id`. Policies are fail-closed, and
  `nullif(current_setting('app.tenant_id', true), '')` guards the empty-string
  reset value so an unset tenant yields no rows instead of a cast error.
- The application connects as a **non-owner** DB role, so it cannot bypass RLS.
- Tests attempt cross-tenant reads and writes and prove they fail, and verify
  `audit_logs` is append-only.

### Public status links (Phase 4)
- 128-bit+ random tokens, stored **hashed**, with expiry and revocation.
- Rate limited per IP and per token.
- Minimal whitelisted payload: stage, last update, missing-document **names**.
  Never internal notes, fees, or other shipments. `noindex`; no sensitive data
  in URLs beyond the token.

### Importer review (Phase 5, shipped)
- Importer assignment is enforced server-side: `client_viewer` reads/queries
  only reviews of shipments assigned to them; everything else is 404, so
  existence is not leaked across tenants. RLS is the backstop.
- Approval binds to the exact revision and rejects stale baselines after a
  material edit; the points ledger is append-only and cannot be rewritten.
- The optional AI wording step is flag-gated (`FEATURE_AI`), has a fixed
  fallback and would receive no tools and no other tenants' data.

### Handoff, PDF and notifications (Phase 5, shipped)

- Handoff export is an authenticated, tenant-scoped, permission-gated
  (`export:create`) read-only artifact. It contains no duty/tax figures the
  agency did not enter, and makes no outbound call to ASYCUDA World. Every
  export writes an audit entry.
- Invoice PDFs are rendered from the stored immutable snapshot; the download is
  authorized per request, served as an attachment with a safe filename, and
  audited. No generated PDF is publicly addressable.
- Notification recipients are resolved from active tenant users at emit time —
  no real addresses or phone numbers exist in code, fixtures or tests (unit
  tests use `example.com` placeholders only). Delivery
  outcomes are append-only. `mock` sends nothing; `email` requires configured
  sender and webhook and sends a minimal `{from, to, subject, text}` payload with
  an optional bearer token from configuration. Unimplemented channels fail
  closed at boot.
- Document requirements are tenant-owned config behind RLS and
  `document:read|write`; client viewers can read but never change them.
- `sms_mock` records skipped outcomes with tenant phone data in the append-only
  outbox and sends nothing. `sms` and `whatsapp` fail closed at boot.

### Compliance assistant and estimator (importer self-service branch)

- `GET /compliance/assistant/:caseId` reuses the importer-scoped case lookup, so
  another importer gets 404 and existence is not leaked. Prompts come only from
  the tenant's own configured requirements plus the value the importer typed;
  no legal requirement is invented. Every prompt carries verification status
  and source labels.
- `POST /compliance/estimate` is a pure computation with zod validation and a
  permission declaration. It refuses unless an external `VERIFIED` rule
  matches. `SAMPLE` rules require explicit `COMPLIANCE_SAMPLE_MODE=true` and are
  labelled do-not-pay-or-file. `NEEDS_VERIFICATION` and `SUPERSEDED` rules are
  never used. No rule, rate, duty or fee is stored in code.
- No AI model is called at runtime. `FEATURE_AI` wording seams have a fixed
  fallback; disclosure is in `docs/ai-safety.md`.

### Loyalty structure (read-only, inert)

- `loyalty_program_config`, `point_ledger_entries` and `referral_records` are
  tenant-owned and covered by the same fail-closed RLS policies as Phase 1.
  Lookups are scoped by tenant and the current user's id: no cross-user or
  cross-tenant loyalty row is returned.
- The ledger and referral tables are append-only by database trigger. No write
  endpoints exist while the programmes are unconfigured; a future owner-supplied
  rules row cannot be `VERIFIED` without a source note and non-empty rules.
- `GET /points/me`, `GET /points/ledger` and `GET /referrals/me` declare
  `points:read` / `referral:read` and are throttled at 60/min. Drivers are denied
  these permissions. Legacy `review_points` rows are not exposed.
- No earning value, redemption rule, expiry, reward or referral incentive is
  stored, returned or rendered. An unconfigured balance is `null`, never `0`,
  and the client cannot turn it into a claim. Sample tokens route to explicit
  unconfigured data without a network request.

### Files and documents (Phase 3, shipped)
- Private, tenant-scoped storage behind a provider interface: in-memory for
  dev/test, S3-compatible (R2/MinIO) for production. Keys are namespaced
  `${tenant_id}/${shipment_id}/${file_id}`; object storage is never public.
- Uploads are size-limited and content-type allowlisted, and are re-checked
  server-side after the multipart body is parsed. Oversize is `413`, bad type
  is `400`.
- Downloads are authorized first (lookup by `(tenant_id, id)`), then served via
  a short-lived signed URL (`SIGNED_URL_TTL_SECONDS`) or an authenticated stream.
  Responses are `Content-Disposition: attachment` with `X-Content-Type-Options:
  nosniff`; uploaded HTML/SVG is never rendered inline.
- A scan-status gate blocks download while a file is `pending`, `infected` or
  `failed`. Default `SCAN_PROVIDER=noop` reports `skipped` because no daemon is
  bundled; `SCAN_PROVIDER=clamav` talks INSTREAM to an external clamd and reports
  `failed` on timeout or connection error, so a broken scanner never silently
  unlocks a file.
- The first bytes of every upload must match the declared type (PDF, JPEG, PNG,
  DOCX signatures), so an HTML or script file cannot pass as a PDF or image
  because the client set a friendly `Content-Type`.
- Uploads and downloads carry tighter per-IP throttles (30/min and 60/min) than
  the global 120/min default, and the multipart reader is capped at one file per
  request.

### Input and output (Phase 0 + ongoing)
- **(Phase 0)** Schema validation on every request; unknown fields rejected.
- **(Phase 0)** One error envelope; no stack traces or internals to clients.
- **(Phase 0)** Structured logs with PII redaction.
- **(Phase 0)** `helmet` security headers; CORS allowlist.
- **(ongoing)** Parameterized queries only; output encoding; strict CSP; CSRF
  protection; sanitize data into PDFs and CSV/XLSX (guard formula injection for
  cells starting with `=`, `+`, `-`, `@`).

### Secrets and infrastructure
- **(Phase 0)** Secrets only from environment; `.env` gitignored; `.env.example`
  holds placeholders only; secret scanning (gitleaks) in CI.
- Separate keys per environment; TLS everywhere; encryption at rest.
- Field-level encryption for sensitive fields (e.g. client tax numbers).
- Least-privilege DB roles (the app role cannot write audit tables). On Render,
  migrations run as `DATABASE_MIGRATION_URL` and a post-migration grant script
  gives the non-owner `APP_DB_ROLE` DML on current and future tables; a table
  owner would bypass RLS, so these roles must stay separate.
- `render.yaml` contains no secret values: credentials are `sync: false` or
  generated by Render, and are supplied in the dashboard. CORS is limited to
  the deployed web origin; TLS is terminated by Render.
- Dependency audit + lockfile; structured logging; PII redaction.

### Privacy
- The web client stores only an explicitly chosen theme name in `localStorage`,
  inside `try/catch`; system-default themes are never persisted and denied
  storage still applies the theme for the session. It never stores tokens,
  customer data or mock figures there.
- Mock screens are static, labelled `MOCK` / `Sample data only`, make no network
  calls, and never present duty, VAT or tax figures as verified amounts. The
  dev-only `role-shot.html` harness seeds a synthetic sample role in
  `sessionStorage`; it is served only by Vite middleware and is absent from
  production builds. The web client uses hash routing so case URLs are
  shareable on static hosts; the URL carries only opaque case IDs and tab
  names, never tokens or duty figures. Case search terms stay in navigation
  state and are not written into the URL, logs or persistent storage.
- Per-tenant retention settings; data export and deletion on request; consent
  records for WhatsApp/SMS.
- **Unverified:** the exact obligations of Zambia's data-protection law have not
  been confirmed from primary sources in this environment. Confirm statutory
  retention, lawful basis, and cross-border transfer rules before production.
  Tracked as an open item.

## Hardening pass: production and AI-agent attackers (Dec 2026)

Attackers now use autonomous LLM agents that enumerate every route, chain small
weaknesses and weaponise published patches within hours. The controls below
assume that: leak little, answer every failure the same way, limit what any one
client can do, patch fast, and detect machine-speed behaviour.

Shipped in this pass (each has a test or a config check):

- **No account enumeration by message or timing.** Unknown email, inactive
  account, locked account and wrong password return the same 401 text, and each
  burns one Argon2id verification so response time does not reveal the account.
  Trade-off: a locked user sees the generic message until the lock (15 min)
  expires.
- **Refresh-token theft detection.** Presenting an already-rotated refresh token
  (outside a 10 second double-submit window) revokes every session of that user
  and writes an `auth.refresh_reuse_detected` audit row.
- **Algorithm pinning.** Access tokens are signed and verified as HS256 only.
- **Real client IP for rate limits and audit rows.** `TRUST_PROXY_HOPS` (1 on
  Render) makes Express derive `req.ip` from the right end of `X-Forwarded-For`.
  Without it every user shared the proxy's address, so per-IP limits were
  effectively global. Verify after deploy that audit rows show client addresses;
  if they show a proxy, raise the value to 2. Render appends to, and does not
  clear, a client-supplied `X-Forwarded-For`, which is why a hop count is used
  instead of trusting the whole header.
- **API docs hidden in production** (`API_DOCS_ENABLED=false`); set `true` only
  for a reviewer demo.
- **Upload content verification** by file signature (see Files and documents).
- **Readiness endpoint** `GET /api/v1/health/ready` checks the database; the
  health body no longer reports the environment name.
- **Browser protections on the web host:** `nosniff`, `X-Frame-Options: DENY`,
  referrer and permissions policies, HSTS, and a Content-Security-Policy in
  **Report-Only** mode. Move it to enforcing once the console shows no
  violations on the live app.
- **CI hardening:** read-only `GITHUB_TOKEN`, actions pinned to full commit SHAs,
  no persisted checkout credentials, Dependabot with a 5-day cooldown for
  routine updates, `security.txt` for responsible disclosure.

Still open (tracked, not hidden):

- `SCAN_PROVIDER=noop` in the hosted demo: files are signature-checked but not
  virus-scanned. Needs an external clamd.
- Edge bot and agent management: put the web and API behind Cloudflare (WAF,
  bot score rules, rate limits on `/auth/*` and uploads, Turnstile on login).
- TOTP enforcement for owners and platform admins (primitives exist).
- Known-breached-password rejection at account creation and password change.
- Decoy endpoints/canary tokens that alert on first touch.
- Enforce the CSP after Report-Only tuning; consider a separate registrable
  domain for the web and API so SameSite cookies behave predictably.
- Restore test of the Neon database backup and a written RPO/RTO.
- Confirm Zambia Data Protection Act duties (registration, 24-hour breach
  notice to the Commissioner) with a lawyer before real customer data is held.
- Run `docs/incident-response.md` as a tabletop exercise once.

## What Phase 0 already does

- Fail-fast environment validation with a readable error (`loadEnv`).
- Single API error envelope; internal errors logged, never returned.
- Request correlation id on every request and response.
- `helmet` headers, `compression`, CORS allowlist from env.
- Pino structured logging with redaction of auth headers, cookies, tokens,
  secrets, emails and phone numbers.
- Health endpoint and code-generated OpenAPI.

## What Phase 1 already does

- Two-layer tenancy: application scoping plus fail-closed Postgres RLS, with the
  app connecting as a non-owner role.
- Append-only `audit_logs` enforced by a database trigger, not just convention.
- Argon2id passwords; rotating, hash-stored, revocable refresh tokens in an
  `httpOnly` cookie; short-lived access tokens; login lockout and rate limiting;
  generic auth errors.
- Central permission matrix with a deny-by-default global guard and a build-time
  test that fails when a route omits its policy declaration.
- End-to-end isolation and auth tests run against a real PostgreSQL.

## What Phase 2 already does

- `shipments` and `shipment_events` are tenant-owned and covered by the same
  fail-closed RLS policies as Phase 1; isolation tests exercise the new tables.
- The stage timeline is append-only enforced by a database trigger, so a stage
  change can never be silently edited or erased — the audit trail for
  repudiation is the row itself.
- A stage change writes the shipment, its `shipment_events` row and its
  `audit_logs` entry in one transaction with the actor id, from/to stages and
  source, so state and history cannot diverge.
- Stage/type input is validated against a single shared enum; unknown values and
  unknown fields are rejected, and a hold requires a reason (also a DB
  constraint).
- Tariff/duty tables ship **empty** and flagged `NEEDS_VERIFICATION`; no duty,
  VAT or fee numbers are invented, and the tables hold no tenant data.

## What Phase 3 already does

- `documents`, `files` and `document_requirements` are tenant-owned and covered
  by the same fail-closed RLS policies as Phase 1/2; isolation tests exercise
  the new tables (a second tenant sees `404` for both a shipment's checklist and
  a file download).
- Uploads are capped by `MAX_UPLOAD_BYTES` and restricted to
  `ALLOWED_UPLOAD_TYPES`; the service re-validates size and type after parsing,
  so a fabricated `Content-Type` does not bypass the allowlist.
- Every file record stores a `sha256` checksum, size, original name and the
  provider's storage key; checklists derive their `missing` list from a
  satisfied document (`pending`/`uploaded`/`verified`, not `rejected`).
- Downloads are authorized by `(tenant_id, id)` before any signed URL is minted;
  a file whose scan status is `pending`/`infected`/`failed` cannot be downloaded.
- Deleting a document cascades its file rows and best-effort removes the objects
  from storage.
- The storage driver is selected by `STORAGE_DRIVER`; production requires an
  S3-compatible bucket (validated in config), and the in-memory driver refuses
  to run in production.

## What Phase 4 already does

- `quotes`, `invoices`, `payments` and `invoice_counters` are tenant-owned and
  covered by the same fail-closed RLS policies as Phase 1–3; isolation tests
  confirm a second tenant gets `404` for another tenant's quote and invoice.
- Money is integer minor units only — no floats anywhere in the pricing path —
  and taxability is derived from server-side charge-type configuration, so a
  client cannot mark a pass-through line as taxable or vice versa.
- The VAT rate is configuration (a versioned `tax_rates` row), not code: it is
  seeded at the owner's stated 16% but flagged `NEEDS_VERIFICATION`. No duty,
  VAT or fee *amounts* are invented; figures come from staff-entered lines.
- Issued invoices are immutable: an issued invoice cannot be edited (only a
  draft can), and a wrong one is voided with a mandatory reason and reissued.
  Invoice numbers are allocated by an atomic per-tenant upsert.
- Payments are append-only (a database trigger rejects UPDATE/DELETE), and the
  invoice's paid amount and status are derived from them, so the money trail
  cannot be rewritten.

## CI checklist (must reference these)

- [ ] Format, lint, type check and tests pass (`.github/workflows/ci.yml`).
- [ ] `pnpm audit --audit-level high` runs (hard gate from Phase 1).
- [ ] gitleaks secret scan passes.
- [ ] Every endpoint has schema validation and a permission declaration (Phase 1).
- [ ] Cross-tenant isolation tests pass (Phase 1).
- [ ] Migrations run clean on a fresh DB (Phase 1).
- [ ] No secrets, real data, or unlisted security gaps.

## Open items

0. Phase 1 gaps still to close: wire breached-password checks, enforce TOTP,
   and move login throttling from in-memory to a shared store before running
   more than one replica.
1. Confirm Zambian data-protection obligations (see Privacy).
2. Confirm breach-notification duties and any sector retention rules.
3. Decide the public-link retention window and whether clients can self-revoke.
4. **Dependency override (revisit):** `pnpm.overrides.tinypool` forces
   `tinypool@^2.1.2` to clear two critical advisories in Vitest's transitive
   worker pool. Vitest 3.2.7 declares `tinypool@^1.1.1`, so this forced major
   version is out of its stated range: it passes the full test suite today but
   must be dropped once Vitest ships a release that depends on the patched
   version. Remaining `pnpm audit` findings are dev-only (vitest, @vitest/mocker,
   js-yaml) and moderate; the CI gate is `--audit-level high`.
5. **Real malware scanning (Phase 3):** the default `SCAN_PROVIDER` is a no-op
   that records `skipped`. Files are therefore downloadable once uploaded.
   A real AV scanner (e.g. ClamAV) should run as a background job before a file
   is marked available; the gate and status model already support it.
6. **Document requirements are unmanaged:** `document_requirements` ships empty
   with no admin endpoints; agencies must load their checklists (config over
   code). No default checklist is invented.
7. **In-memory storage driver** loses objects on restart and is rejected in
   production; only the S3-compatible driver retains files.
8. **VAT rate needs verification (Phase 4):** the seeded standard rate is 16%
   flagged `NEEDS_VERIFICATION`; confirm it against a current ZRA source before
   issuing real invoices. Tax *amounts* are never invented — they come from
   staff-entered lines.
9. **No credit notes / refunds yet (Phase 4):** a wrong issued invoice is voided
   and reissued; partial credit notes and refunds (which would need their own
   accounting rules) are not modelled.
10. **Invoice delivery and PDF export** are not built; invoices exist only as
    API records.
