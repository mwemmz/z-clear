# Architecture

Z Clear: a multi-tenant SaaS for small and mid-size clearing and forwarding
agents in Zambia. This document describes the target architecture and
what exists today. Phase 0 ships only the foundations described under "Status".

## Product boundary (read this first)

Declarations, duty assessment and release physically happen in **ASYCUDA World**,
the ZRA customs system. We do **not** integrate with, scrape, or automate
ASYCUDA. Our scope is the workflow *around* it: documents, client updates,
quotes, invoicing, shipment history, and a clean **one-way handoff export** of
data the agent keys into ASYCUDA.

Because there is no live status feed, **stage updates are manual** and optimized
for one tap on a phone.

## Style: modular monolith

One deployable API, internally split into modules with explicit service
interfaces. No module reaches into another module's tables. This keeps
infrastructure cost and operational complexity low while the customer base is
small, and leaves a clean path to extract a module later if ever needed.

### Target modules

```mermaid
flowchart TB
  subgraph Client
    WEB[React web client]
    PUB[Public status page<br/>no login]
  end

  subgraph API[NestJS API - single deployable]
    AUTH[auth]
    TEN[tenants]
    USR[users]
    SHP[shipments]
    DOC[documents]
    FIL[files]
    TAR[compliance + tariff rules<br/>VERIFIED-only data]
    QUO[quotes]
    INV[invoices]
    EXP[exports - ASYCUDA handoff]
    NOT[notifications]
    PS[public_status]
    AUD[audit]
    JOB[jobs]
  end

  subgraph Infra
    PG[(PostgreSQL + RLS)]
    OBJ[(S3-compatible<br/>private objects)]
    WRK[[Job worker]]
  end

  BOUND{{integrations/<br/>reserved, empty}}

  WEB --> API
  PUB --> PS
  SHP --> AUD
  DOC --> FIL
  QUO --> TAR
  INV --> QUO
  EXP --> SHP
  NOT --> JOB
  JOB --> WRK
  API --> PG
  FIL --> OBJ
  EXP -. future only .-> BOUND
```

Dashed edge to `integrations/` is a **documented boundary only**. Nothing is
built for ASYCUDA/ZRA now.

## Request flow (target)

```mermaid
sequenceDiagram
  participant U as Staff (mobile)
  participant W as Web client
  participant A as API
  participant P as Policy layer
  participant D as PostgreSQL (RLS)
  participant J as Job queue

  U->>W: One-tap stage update
  W->>A: POST /api/v1/shipments/:id/stage
  A->>A: Validate body (schema, reject unknown fields)
  A->>P: Authorize(permission, tenant scope)
  P-->>A: allow / deny (deny by default)
  A->>D: SET LOCAL app.tenant_id; write shipment + shipment_event
  D-->>A: ok
  A->>J: enqueue notify + invalidate status cache (idempotent)
  A-->>W: 200 + updated shipment (optimistic UI confirmed)
  J->>J: send WhatsApp/SMS/email, generate cache entry
```

Nothing here talks to ASYCUDA.

## Layering rules

- Each module exposes a service interface; controllers validate and delegate.
- Stateless app servers. No in-memory session state. Safe to run N replicas.
- PDF rendering, handoff artifacts and notification delivery run synchronously
  today; a Postgres-backed job table is the path for slow external work (for
  example AV scanning) when latency warrants it. Jobs must be idempotent and
  retry-safe.
- API-first, versioned REST under `/api/v1`. OpenAPI is generated from code
  (`apps/api/src/openapi.ts`), never hand-written.
- Config over code: checklists, fee structures, stage labels and export field
  mappings are data, editable per agency.
- Notification channels sit behind a `NotificationProvider` interface with a
  mock for tests (`mock` is the Phase 0 default).

## Web UI

`apps/web/src/styles/tokens.css` is the only place with raw colour values. The
two selectable palettes (`light`, `dark`) are exposed as semantic tokens and
consumed by `base.css`, `components.css`, `screens.css` and `ui-rescue.css`.
`theme.ts` applies the stored explicit choice or `prefers-color-scheme` before
first paint. Mount and switcher synchronisation never persist a system default;
only a deliberate ThemeSwitcher click writes `zclear-theme` in `localStorage`
behind `try/catch`. Older unsupported saved values fall back to the system
preference. Cocoa tokens remain only for generated plate and visual-audit
assets, not as an application theme. No API contract changed.

Shared primitives live in `apps/web/src/ui`; reusable role views in
`apps/web/src/screens`; the persistent shell in `apps/web/src/layout`; routed
screens in `apps/web/src/pages`; and static, explicitly labelled sample flows
in `apps/web/src/mockups`. `WorkspaceContext` owns session, API reads and
mutations; route components only render their screen. Every screen accepts a
state variant (`loading`, `empty`, `error`, `denied`, `stale`) so permission and
freshness states are designed, not inferred from colour.

Navigation is hash-routed (`/#/cases/:caseId/:tab`) so static hosting needs no
rewrites, deep links work and the browser back button is intact. The shell has
a full labelled sidebar from 1280px, a slim icon rail from 768–1279px and one
bottom bar below 768px; never both desktop and phone navigation. `nextCaseAction` in
`@zclear/shared` derives one next step from the manual stage and case flags.
The gallery at `/design` and the `role-shot.html` harness are gated by
`import.meta.env.DEV` and are not in the production bundle. Their `?screen=`,
`?state=`, `?role=` and `?theme=` query parameters are screenshot aids only;
they do not alter API data.

## Deployment (Render)

`render.yaml` creates a Node web service for the API and a static site for the
web client from `master`. The API build installs the workspace and builds
`@zclear/api...` (shared helpers first); the web build publishes
`apps/web/dist`. The API reads `API_PORT` mapped from Render's `PORT`, and its
health check is `/api/v1/health`. Pre-deploy runs migrations and then
`grant-app-role.ts` so the non-owner API role keeps RLS enforced. The web client
bakes `VITE_API_ORIGIN` into the bundle at build time; locally it falls back to
Vite's `/api` proxy. Secrets stay in Render, never in the repository. See
`docs/render-deploy.md`.

## Key decisions and trade-offs

| Decision | Why | Trade-off accepted |
|---|---|---|
| Modular monolith over microservices | Tiny market, low infra budget, one team | Must enforce module boundaries by discipline and review |
| Shared schema + `tenant_id` + RLS (not DB-per-tenant) | Cheapest at pilot scale; one migration path | Noisy-neighbour risk; later option to move a large tenant to its own DB |
| Postgres-backed job table first, Redis later | Avoid a second stateful service before it earns its keep | Lower throughput; revisit when job latency matters |
| Manual stage updates | No ASYCUDA integration allowed now | Staff must tap to update; UI must make that one tap |
| Three-theme, phone-first web UI | Importers and agents need one calm workflow on slow phones | Semantic-token discipline and CSS-only motion |
| Dev-only design gallery | Theme and state review without staging customer data | Loaded only on `/design` in local development |
| OpenAPI generated from code | Spec cannot drift | Decorators must be kept on every DTO |
| Money as integer minor units + ISO code | No float rounding errors on duty/VAT | Every layer must respect minor units |
| Forward-only migrations | Simple, auditable history | Rollback = restore from backup, so backups must be tested |

## Data and scaling path

Design now, implement when needed:

1. Single primary + connection pooling.
2. Short-TTL cache of public status payloads, invalidated on stage change.
3. Read replicas for reporting and public pages.
4. Time-partition `audit_logs`, `shipment_events`, `notifications`.
5. Object-storage lifecycle rules for files and generated PDFs.
6. Per-tenant rate limits and quotas.
7. One code path for tenant routing, so a large tenant can move to its own DB.

## Repository layout

```
apps/api        NestJS API (modular monolith)
apps/web        React + Vite client (mobile-first)
packages/shared Shared domain types and pure helpers
docker/         Dockerfiles + nginx config
docs/           Supplemental docs (performance, runbook, ai-safety — later)
.github/        CI: lint, typecheck, build, test, audit, secret scan
```

## Status

**Phase 5 (done):** importer review workflow.

- Migration adds `users.tpin`, `shipments.importer_user_id` / `assigned_agent_id` /
  `review_freshness`, the revision-based `importer_reviews` table
  (draft -> in_review -> queried -> approved) and the append-only
  `review_points` ledger, all tenant-owned and fail-closed RLS-protected.
- Assignment is enforced server-side: a `client_viewer` reads only shipments
  assigned to them (list/get/events filter in the service, not the UI). An
  importer must be an active tenant `client_viewer`; the assigned agent an
  active `agent_staff`/owner.
- Review endpoints: `GET /reviews`, `GET /reviews/:id`,
  `POST /shipments/:id/review/send`, `POST /reviews/:id/query`,
  `POST /reviews/:id/revise`, `POST /reviews/:id/approve`. Transitions come
  from the shared `REVIEW_TRANSITIONS` table; sent revisions snapshot the
  shipment data they describe.
- Approval binds to the exact revision: a superseded revision cannot be
  approved, and a material shipment edit (reference, client, contact, type,
  route, consignment) bumps `review_freshness`, which makes every existing
  revision stale (`isStale`) and blocks approval until a fresh revision is
  raised against the new data. Non-material edits (stage/hold) do not.
- The deterministic draft check runs per revision (`checkDraft` in
  `packages/shared`) and stores its findings on the row; a blocking finding
  keeps the revision a draft — nothing was sent, so no points.
- `review_points` is append-only (reject_mutation trigger, payments pattern)
  with a unique (tenant, review, event) index, so each qualifying event
  (`review_sent`, `review_approved`) earns points exactly once, written in the
  same transaction as the state change via `AuditService.recordInTransaction`.
- An optional TPIN rule: a digits-only shape check plus a mismatch warning
  against the importer user's stored (synthetic) TPIN.
- The optional AI wording step is behind `FEATURE_AI` with a fixed fallback
  template; no model is wired, so behaviour never depends on an external
  service. Filing remains manual in ASYCUDA World.

**Phase 5 (done):** case-file surface plus the remaining handoff slices.

- `POST /shipments/:id/handoff-export` returns a versioned, read-only JSON
  artifact (shipment, stage events, issued invoice lines) and audits
  `handoff.export_created`. It is data for an agent to key into ASYCUDA World by
  hand: no outbound call, no scraping and no live status feed. `integrations/`
  stays empty.
- `GET /invoices/:id/pdf` renders an immutable PDF snapshot from the stored
  invoice and audits `invoice.pdf_generated`; rendering is synchronous, so no
  job table is needed yet.
- `notification_outbox` is append-only and RLS-protected. `NotificationsService`
  resolves recipients from tenant users, calls a provider, then appends the
  outcome. `mock` is the default; `email` uses a configurable webhook and fails
  closed without `NOTIFICATION_FROM`/`NOTIFICATION_WEBHOOK_URL`. SMS/WhatsApp
  throw as roadmap. Billing and review controllers emit events.
- `document_requirements` now has tenant-scoped list/create/update/delete
  endpoints with zod validation, `document:read|write` permissions and audit
  rows. The table ships empty; agencies configure their own checklist.
- `SCAN_PROVIDER=clamav` selects an INSTREAM client for an external clamd;
  unreachable or timed-out scans report `failed`, keeping downloads blocked.
  Default `noop` reports `skipped` because no daemon is bundled.
- `export:create` is granted to owner/staff/admin roles only; importers cannot
  generate a handoff artifact.

**Loyalty structure (read-only, inert):** referral and point programme shell.

- Migration `1738300000000_loyalty.js` adds tenant-scoped
  `loyalty_program_config`, `point_ledger_entries` and `referral_records`. All
  three use the same fail-closed RLS policy as Phase 1. The ledger and referral
  tables are append-only via `reject_mutation()` triggers.
- No config rows are seeded and no earning, redemption, expiry, reward or
  referral incentive values are invented. `VERIFIED` config requires a source
  note and non-empty rules; until then the shared contract reports version 0,
  `NEEDS_VERIFICATION`, a `null` balance and empty collections.
- Additive endpoints: `GET /points/me`, `GET /points/ledger` (limit/offset),
  `GET /referrals/me`. They declare `points:read` and `referral:read`, are
  throttled, and return only the current user's own rows. Drivers are denied
  these permissions. Legacy `review_points` remain in the old review workflow
  and are deliberately not exposed by this API.
- The web client calls the same methods through `apps/web/src/api.ts`; sample
  tokens route to explicit unconfigured data in the in-memory workspace. The
  side panel and one shared navigation model are described in `DESIGN.md`.

**Phase 4 (done):** quotes and invoices.

- Migration adds `quotes`/`quote_lines`, `invoices`/`invoice_lines`, `payments`
  and the per-tenant `invoice_counters`, all tenant-owned and fail-closed
  RLS-protected. Two global reference tables — `charge_types` and `tax_rates` —
  carry configuration, not money: the charge categories come from the owner's
  brief and the standard VAT rate (16.00%, integer basis points) is seeded
  flagged `NEEDS_VERIFICATION` until confirmed against a current ZRA source.
  **No duty, VAT or fee amounts are invented**; every figure is entered per line
  by staff.
- Money is integer minor units plus an ISO currency, never a float. Pricing is a
  pure shared helper (`packages/shared/src/pricing.ts`): VAT applies only to the
  service-fee line, pass-through lines (duty, transport, port charges,
  disbursements) are summed untouched. Taxability is derived from the charge
  type's configuration, never from client input.
- Quotes (`POST /shipments/:id/quotes`, `GET|PATCH /quotes/:id`,
  `POST /quotes/:id/status`) move draft → sent → accepted/declined/expired;
  only drafts can be edited and accepted/declined/expired are final.
- Invoices (`POST /shipments/:id/invoices`, `GET /invoices`, `GET|PATCH
  /invoices/:id`, `POST /invoices/:id/issue|void`) are created from an accepted
  quote (a **snapshot**, so later quote edits cannot change an issued invoice) or
  from standalone lines. Invoices are ZMW only; a non-ZMW quote needs an
  explicit exchange rate to convert. Issued invoices are immutable — a wrong one
  is voided with a reason and reissued, never edited. Numbers are allocated by
  an atomic per-tenant upsert (`INV-<year>-<seq>`).
- Payments are append-only (a database trigger rejects UPDATE/DELETE) and the
  invoice's paid amount and status (`issued`/`partially_paid`/`paid`) are derived
  from them.
- New permissions `quote:read|write`, `invoice:read|write`, `payment:record`;
  `client_viewer` can read quotes and invoices but cannot create, edit, issue or
  record payments.

**Phase 3 (done):** document checklists and file storage.

- Migration adds `documents`, `files` and `document_requirements`. The first two
  are tenant-owned and RLS-protected with the same fail-closed policy as
  Phase 1/2; `document_requirements` holds per-tenant checklists (config over
  code) and ships empty — no default checklist is invented.
- Each shipment has a checklist view (`GET /shipments/:id/documents`) that joins
  required documents with what is attached and returns the `missing` mandatory
  types. A document is *satisfied* when it has a file and is not `rejected`.
- Files are stored through a `StorageProvider` interface selected by
  `STORAGE_DRIVER`: an in-memory driver for dev/test and an S3-compatible driver
  (R2/MinIO) for production. Keys are namespaced
  `${tenant_id}/${shipment_id}/${file_id}`; production config refuses the
  in-memory driver so objects are always durable and private.
- Uploads (`POST /documents/:id/files`, multipart) are capped by
  `MAX_UPLOAD_BYTES` and restricted to `ALLOWED_UPLOAD_TYPES`, re-validated
  server-side after parsing. Each file row stores a `sha256` checksum, size,
  original name and provider key.
- Downloads (`GET /files/:id`) authorize by `(tenant_id, id)` first, then return
  a short-lived signed URL (S3) or stream the bytes (in-memory), always as an
  attachment with `X-Content-Type-Options: nosniff`. A scan-status gate blocks
  files that are `pending`/`infected`/`failed`; the default scanner is a no-op
  (`skipped`), so real malware scanning is an open item.
- New permissions `document:read|write` and `file:read|create`; `client_viewer`
  can read checklists and files but not create documents or upload.

**Phase 2 (done):** shipments and one-tap stage updates.

- Migration adds `shipments`, the append-only `shipment_events` timeline, and
  empty, versioned `tariff_schedules` / `tariff_lines` reference tables. The
  tariff tables ship **empty** and every schedule/line defaults to
  `NEEDS_VERIFICATION`: we never invent duty, VAT or fee numbers. Rates are
  integer basis points and stay NULL until confirmed against current ZRA
  sources. Tariffs are national data, so they carry no `tenant_id` and no RLS.
- `shipments` and `shipment_events` are tenant-owned and RLS-protected with the
  same fail-closed policy as Phase 1. `shipment_events` has an append-only
  trigger, so the stage history cannot be rewritten by anyone.
- Stage changes are **manual and one tap**: `POST /shipments/:id/stage` writes
  the shipment, the timeline event and the audit entry in a *single*
  transaction, so they can never disagree. A hold requires a reason; leaving
  hold clears it (enforced by both a zod refinement and a DB check constraint).
- Endpoints: tenant-scoped `GET|POST /shipments`, `GET|PATCH /shipments/:id`,
  `POST /shipments/:id/stage`, `GET /shipments/:id/events`. New permissions
  `shipment:read|create|update|stage`; `client_viewer` can read, staff can do
  everything short of tenant administration.
- Shipment stage/type enums and human labels live in `packages/shared` and are
  imported by both API and web, so they cannot drift.

**Phase 1 (done):** tenancy, identity, RBAC, RLS and audit.

- Migrations (`node-pg-migrate`) create `tenants`, `users`, `refresh_tokens`
  and `audit_logs`. RLS is enabled and **fail-closed** on every tenant-owned
  table, keyed to `SET LOCAL app.tenant_id` inside a transaction
  (`DatabaseService.withTenant`). `audit_logs` has a trigger that rejects
  UPDATE/DELETE, so history cannot be rewritten even by the app role.
- Auth: Argon2id passwords, short-lived signed JWT access tokens, opaque
  rotating refresh tokens stored only as SHA-256 hashes in an `httpOnly`
  cookie, login lockout after repeated failures, and generic errors (no account
  enumeration). TOTP primitives are implemented and unit-testable but **not yet
  enforced** in the login flow. Breached-password checking is not wired yet.
- RBAC: a central permission matrix (`role -> permissions`), a single global
  `AccessGuard`, deny by default. A build-time test fails if any route omits
  `@Public()` or `@RequirePermissions(...)`.
- Endpoints: `POST /auth/login|refresh|logout`, `GET /auth/me`,
  `GET|PATCH /tenants/current`, and tenant-scoped `GET|POST|PATCH|DELETE
  /users`, each writing an audit entry.
- Tests run end-to-end against a real PostgreSQL (an ephemeral instance booted
  by the suite) as a **non-owner** application role, so RLS is genuinely
  enforced rather than bypassed by table ownership.

**Phase 0 (done):** monorepo, tooling, CI, Docker, `.env.example`, config
validation, structured logging with PII redaction, single error envelope,
health + generated OpenAPI, `ARCHITECTURE.md`, `SECURITY.md`.

**Not built yet:** exports (the ASYCUDA handoff), notifications, public status
and the job worker. Real malware scanning for uploads, any management UI for
`document_requirements`, and invoice/quote web screens are also pending. The
`integrations/` boundary is intentionally empty. Phase 1's `platform_admin` is
tenant-scoped; cross-tenant administration is a later, audited path.
