# Gap report — Phase 0 truth baseline

Baseline: `origin/master` at `7c30511`; Phase 0 branch
`phase/0-baseline-and-truth`. Verified by reading code, migrations, tests and
generated docs on 28 Nov 2026. Nothing here is an integration with ZRA or
ASYCUDA World.

Labels are exact and exclusive:

- **Real** — backed by code and covered by tests.
- **Simulated** — in-memory, role-only tokens, explicitly labelled, no network.
- **Mock** — static screen, disabled controls, `MOCK` badge on screen.
- **Roadmap** — not built; discussion slide only.
- **Blocked** — needs owner input before any build.

Service-level scoping (RLS plus role checks in the service) applies even where
a permission is **Real**. A permission is never widened to make UI work easier.

## 1. Capability truth at a glance

| Label | Capabilities |
|---|---|
| **Real** | Tenancy/auth/RBAC/RLS/append-only audit; shipments and one-tap stages; driver-assigned manual check-in; tenant document checklist with private upload/signed download and scan gate; quotes, ZMW invoices, payments, handoff JSON + PDF; importer review send/query/revise/approve with deterministic draft check and freshness guard; notification outbox; registry guidance; compliance assistant (estimator refuses by default); agent directory with consented appointment; importer case status/valuation; published permission matrix (`docs/permissions-matrix.md`) |
| **Simulated** | Credential-free Sample workspace: five synthetic roles, in-memory cases, review query/approve/revise and payments. No API calls. Importer "Approve" works here only |
| **Real, inert** | Points/referrals structure — three read-only endpoints, no earning values, redemption, expiry or rewards. No incentives may be inferred from it |
| **Real, sends nothing** | `sms_mock` outbox outcomes; `mock` provider; `sms`/`whatsapp` fail closed. No real provider configured |
| **Mock** | Eight screens behind the `MOCKUPS` toggle plus one dev-gallery-only agent-directory card; USSD-lite, SMS thread, ASYCUDA outage banner, cross check-in, cost check, signup/PIN, Zamtel payment. All controls disabled |
| **Roadmap** | Polished handoff download UI, border-ready flag, cell-tower tracking, Deliver indicators, local-language strings, real SIM verification, Zamtel Money integration, simulated filing queue, real USSD-lite API |
| **Blocked / absent** | Owner point rules and referral states; VAT source confirmation; `expectedArrival`; handoff approval gate; SMS length policy; audit-log read endpoint (absent by decision); permissions matrix was absent and is now published |

`integrations/` is **absent** from the repository, not merely empty. Keep it that
way until explicitly approved.

## 2. Journey gaps by role

### Importer (`client_viewer`)

- **Works (Real):** browse the published agent directory and appoint with
  explicit consent; type their own case; read their own personalised checklist;
  read plain-language case status and valuation; query a review; read scoped
  notifications, quotes and invoices.
- **Does not work:** live approval. `client_viewer` has `review:read` and
  `review:query` but not `review:approve`; `POST /reviews/:id/approve` returns
  `403` (`reviews.e2e.spec.ts`). The "Approve" button in
  `ImporterReviewDecision.tsx` is functional only under a sample token
  (**Simulated**).
- **Next:** keep the live button disabled for this role or label it as sample
  only; never grant `review:approve` to fix a UI mismatch. Agency staff/admin
  own approval.

### Agency agent (`agent_staff` / `agency_owner`)

- **Works (Real):** create and stage shipments, upload documents, publish a
  directory profile, send/revise reviews, issue quotes and invoices, record
  payments, export the one-way handoff artifact, read scoped notifications.
- **Does not work in UI:** agency-side approve control, review-scoped Clear
  Points display, draft-vs-source comparison values and approval actor identity.
  The stale-revision refresh prompt is now fixed (**Real**) using existing API
  fields. The API already returns `isStale`, `approvedAt`, `revision`,
  `draftFindings` and `allowedActions`.
- **Next:** plan additive API fields for the remaining gaps (section 3).

### Driver (`driver`)

- **Works (Real):** see only assigned shipments and record one manual border
  check-in event via `POST /shipments/:id/check-in`. The stage does not change;
  there is no live border feed and no ASYCUDA update.
- **Does not exist:** a border-ready indicator, cell-tower location tracking and
  SIM ownership verification — all **Roadmap**. No location or identity data is
  collected.
- **Next:** leave the narrow permission set (`self:read`, `shipment:read`,
  `shipment:checkin`) unchanged.

### Agency owner / platform admin

- **Works (Real):** user CRUD, current-tenant name update, all agency work,
  notifications, billing and reviews. `platform_admin` is **tenant-scoped** in
  this implementation; cross-tenant administration is not built.
- **Does not exist:** a role catalogue endpoint, tenant creation, cross-tenant
  admin, audit-log reads (by decision), and a tenant-scoped requirements
  management UI.
- **Next:** do not add these without an explicit product/security decision.

## 3. The four review affordances — verified

All four were traced through shared types, DTOs, service, controller, web
components and tests. Affordance 4 is now fixed (**Real**); the other three
remain partially built or blocked.

| # | Affordance | Verdict | Existing evidence | Missing piece | Fix phase |
|---|---|---|---|---|---|
| 1 | Draft check shows flagged field with **draft vs source value** | **Partial** | `checkDraft()` in `packages/shared/src/review.ts` returns field-aware findings; `ReviewFindingSummary[]` is on `ImporterReviewSummary`; `ReviewScreen.tsx` renders one static "Agent draft note / Your case record" comparison | Findings carry `field`, `code`, `message`, `severity` but no draft/source values; live `ImporterReviewDecision.tsx` ignores `draftFindings` | API addition + UI, later phase |
| 2 | **Clear Points** visible to importer and agent | **Blocked** | `review_points` append-only ledger exists; `REVIEW_POINT_EVENTS` (`review_sent` 10, `review_approved` 25); seeded and e2e-tested | No endpoint exposes `review_points`; generic `/points/me` reads a different, inert loyalty table. Must not conflate the two | Additive read endpoint + UI, later phase |
| 3 | Approval details show **who / when / revision** | **Partial** | Summary has `revision`, `approvedAt`, `sentAt`, `queriedAt`; service stores `approved_by`, `sent_by`; approved view shows "Review complete" and revision only | Actor identity not exposed in the DTO; no who/when/revision block in importer or agent UI | Additive actor field + UI, later phase |
| 4 | Stale revision shows a **refresh prompt** | **Fixed (Real, Phase 0)** | `isStale`/`allowedActions` in the summary; `ReviewScreen` renders the stale `StatePanel` with a wired `Refresh review` button; both live flows pass a refresh callback and guard stale approval; approve still rejects stale with `409`; screen + app specs and API e2e cover it | — | Done in Phase 0 |

### Fix applied for affordance 4 (Phase 0)

- `ImporterReviewDecision.tsx` passes `review.isStale` and a refresh callback
  into `ReviewScreen`; the callback increments the load attempt so the review
  reloads from the existing `GET /reviews` endpoint.
- `ReviewScreen.tsx` renders an optional `Refresh review` button inside the
  existing `StatePanel variant="stale"` with a stable `review-refresh` test id.
- Query/approve handlers are guarded so a stale row cannot be submitted even if
  a control is re-enabled; query stays legal on a stale revision, approve does
  not.
- `AgentReviews.tsx` shows the same stale prompt for stale rows, wired to the
  existing reload callback with a per-row `review-refresh-<id>` test id.
- Tests: `screens/index.spec.tsx` asserts the prompt + callback; `App.spec.tsx`
  asserts both importer and agency stale reviews reload; API e2e stale tests
  were left unchanged. No schema, migration, endpoint, DTO or sample JSON change.

### Fix shape for affordances 1–3 (later phases)

Each needs an additive API change with its own schema, permission declaration,
sample JSON in `docs/api/`, OpenAPI exposure through code, and tests including
cross-tenant isolation:

1. Add comparison-ready values to `ReviewFindingSummary`, populated from the
   stored review snapshot and the joined shipment source fields.
2. Add a narrow read-only endpoint for the current user's `review_points`,
   tenant-scoped through `withTenant`, explicitly labelled as recorded workflow
   events and not money, reward or redemption.
3. Expose a display-safe approval actor (email or user id, no extra PII) next to
   the existing `approvedAt` and `revision`.

## 4. API contract gaps found while verifying

| Gap | Evidence | Guardrail / decision |
|---|---|---|
| `expectedArrival` is absent from create/update DTOs, shipment views, columns, migration and handoff export | No `expected_arrival` identifier in the API | Owner decision needed: material (bumps review freshness) or logistics-only metadata? |
| Handoff export has no approved-review gate | `HandoffService.create()` queries only shipment, events and invoice; no `importer_reviews` query | Proposed 409 gate reuses existing approval semantics: latest revision must be `approved` and `baseline_freshness === review_freshness`. Do not implement without owner confirmation |
| SMS body length policy is undefined | Full body stored; `SmsMockNotificationProvider` records `skipped` and ignores content | Business decision required: reject, truncate or segment, and whether subject counts. No number may be invented |
| No sample JSON for document requirements | `docs/api/` has guidance and other samples, none for requirements | Add a sample when the management UI is built; mark agency-configured rows `NEEDS_VERIFICATION` |
| No audit-log read endpoint | `AuditModule` write-only | Absent by decision; stage timeline is the UI substitute |
| No production router or deep links | Only dev gallery `/design?screen=...`; no router dependency | Add routing deliberately if case/review deep links are required |

## 5. Resilience seams — safe foundations, no filing

- **Real seam:** `NotificationsService.emit()` writes one append-only outbox
  row per recipient and one `notification.emitted` audit row. Channels are
  `mock`, `sms_mock` and an optional email webhook; no real SMS/WhatsApp
  provider exists. `FEATURE_NOTIFICATIONS=false` forces the plain no-op provider
  even if `sms_mock` is requested.
- **Real seam:** `FEATURE_AI` is off by default; wording services return fixed
  deterministic text and tag `source: 'fixed' | 'ai'`. No model is called at
  runtime. Mirror this pattern for any adapter flag: default off, fail closed,
  no network, explicit `source` in data and audit metadata.
- **Mock only:** ASYCUDA outage banner, USSD-lite menu, SMS thread and signup/PIN
  screens. Their wording already says nothing is sent and Z Clear has no live
  status feed. Keep the `MOCK` badge and disabled controls.
- **Absent by decision:** `queued_for_filing` stage, any `ZraAdapter`, any
  `queued_for_filing` table, and any code under `integrations/`. A later phase
  may add a **Simulated** queue after owner decisions on stage semantics, USSD
  authority, PIN policy and adapter labelling. Name it "queued for manual
  filing", never "filed"; produce no official ZRA reference.
- **I18n:** no i18n runtime exists. All strings are English; Bemba/Nyanja is
  **Roadmap** pending native-speaker review.

## 6. Guardrails carried into later phases

1. No integration, scrape, automation or live status feed for ASYCUDA/ZRA.
2. No invented duty, VAT, fee or legal rule; provenance fields carry source,
   effective date and `NEEDS_VERIFICATION` until verified.
3. Tenant lookups remain `(tenant_id, id)`; RLS policies are never weakened for
   UI. Audit and timeline tables stay append-only.
4. Every new endpoint declares permissions, validates input, applies relevant
   throttling, writes an audit entry for state changes, and has sample JSON in
   `docs/api/`.
5. AI stays behind `FEATURE_AI` with a deterministic fallback; SMS sends
   nothing until a provider is configured.
6. Added web JavaScript stays within the ~25 KB gzip budget for the whole job;
   the measured baseline is **138.64 kB gzip** for the existing bundle.
7. Loyalty/points/referrals stay read-only and inert; no earning values,
   redemption, expiry, rewards or incentives.
8. Tests are never edited to pass or skipped; add coverage with every change.
