# Future Plans - Portlink

Handoff for the next agent. Read `AGENTS.md`, `ARCHITECTURE.md` and `SECURITY.md`
before making changes. This is a handoff, not a promise: anything below marked
`Roadmap, not built` must stay out of "built" claims in the demo and submission.

## Phase 4 status (completed)

- Billing module implemented: quotes and invoices with integer minor-unit money.
- Pricing helper: VAT applies only to service-fee lines (pass-through lines not
  taxed); taxability from charge-type config.
- Quotes: draft → sent → accepted/declined/expired; drafts editable;
  accepted/declined/expired final; draft → accepted allowed.
- Invoices: created from accepted quote (snapshot) or standalone lines; ZMW-only;
  issued immutable (void with reason); sequential per-tenant numbers
  (`INV-<year>-<seq>`).
- Payments: append-only (DB trigger); status derived (issued/partially_paid/paid).
- RLS fail-closed; permissions: `quote:read|write`, `invoice:read|write`,
  `payment:record`; `client_viewer` read-only.
- VAT: 16% (1600 bp), seeded as `NEEDS_VERIFICATION`.
- Tests at the Phase 0 baseline (`7c30511`): billing e2e has 11 cases; the full
  suite is `56` shared + `160` API + `79` web = `295` passing cases. The older
  "10 files, 52 tests" figure is historical and no longer valid.

## Prototype surface (historical snapshot, since expanded)

- `apps/web/src/api.ts`: the original small `/api/v1` client (login,
  `/auth/me`, shipments list/detail). It now covers every module in the API
  surface. No credentials or customer data in source.
- `apps/web/src/App.tsx`: the original phone-first sign-in, role badge,
  case-file header and read-only stage-history timeline. It is now a thin route
  host; screens live in `apps/web/src/pages`, the shell in `apps/web/src/layout`
  and session work in `apps/web/src/app/WorkspaceContext.tsx`.
- `apps/web/src/index.css`, `apps/web/src/App.spec.tsx`: styles and the original
  five tests. `App.spec.tsx` now has 55 cases covering the routed shell.
- **No audit-log read endpoint exists** (`AuditModule` only writes). Per the
  owner's instruction, none was added; the UI shows the stage-events timeline
  from `GET /shipments/:id/events` (also embedded in `GET :id`) instead of an
  "Activity" list. Do not add an audit read endpoint without an explicit
  owner decision on access control and redaction.

## Phase 5 - status (completed in this handoff)

Dev 1's importer-review feature was merged from `feat/importer-review-api` at
`ca2cdf4`, alongside the case-file UI. The remaining Phase 5 slices were
committed and are in `origin/master` at `7c30511` (not merely in a working
tree):

1. **One-way handoff export (Real).** `POST /api/v1/shipments/:id/handoff-export`
   returns a versioned JSON artifact (shipment, stage events, issued invoice)
   and writes `handoff.export_created` to the audit log. Guardrail upheld: no
   scraping, automation or replacement of ASYCUDA World; `integrations/` is
   absent from the repository. A polished downloadable file and review UI remain
   `Roadmap, not built`.
2. **Invoice PDF (Real).** `GET /api/v1/invoices/:id/pdf` renders an immutable
   snapshot with `invoice.pdf_generated` audit. Issued invoices are never
   edited in place. Short-lived signed-link delivery is not added because the
   private download route already authorizes per request.
3. **Notifications (Real seam, unconfigured delivery).** Append-only
   `notification_outbox` plus a provider interface. Recipients come from tenant
   users, never fixtures. `mock` is the default and sends nothing; `email`
   posts to a configurable webhook and requires `NOTIFICATION_FROM` +
   `NOTIFICATION_WEBHOOK_URL`. Events: invoice issued/payment recorded and
   review sent/queried/approved. SMS/WhatsApp fail closed as roadmap.
4. **Malware scanning (Real seam, external daemon required).** `SCAN_PROVIDER=clamav`
   speaks INSTREAM to clamd; unreachable/timeout reports `failed`, which keeps
   downloads blocked. Default `noop` still reports `skipped` because no daemon
   is bundled.
5. **Document requirements (Real API and management UI).** Tenant-scoped
   list/create/update/delete with RLS, zod validation, permissions and audit
   rows. The table ships empty; no ZRA document list is invented. Agency roles
   manage rows from Settings → Manage requirements; importers cannot open the
   page, and sample roles see a labelled no-live-calls notice.
6. **Web case-file refinements.** Only surface data the API already returns;
   keep stage updates one-tap and phone-first; do not invent live customs
   status.

## Roadmap (slide-only, not built)

See `docs/roadmap.md` for the one-line items and their guardrails: polished
handoff file/UI, Cross check-in/border-ready UI, cell-tower tracking, Deliver
forecasts/trade indicators, Zamtel Money, local languages, real SIM
verification. Every line is labelled `Roadmap, not built`.

## Demo and submission

Owner-supplied documents live under `docs/`: `roadmap.md`, `demo-runbook.md`,
`demo-script.md`, `solution-overview.md`, `submission-checklist.md`,
`organisers-email.md`. The owner's workload division has now been supplied and
is recorded in sections 7-10 below, after the Mock policy section. Only items
whose level is `Real` there may be claimed as built.

## Mock policy

- `apps/web/src/mockups/` holds **eight** static screens behind the account-menu
  **Demo tools** drawer in the Sample workspace: USSD-lite, SMS messages, cross
  check-in, ASYCUDA outage notice, cost check, agent reviews, Zamtel sign-up/PIN
  and Zamtel Money payment. There is also one dev-gallery-only agent-directory
  mock in `apps/web/src/screens/AgentDirectoryMock.tsx`. Each drawer screen is
  wrapped in `MockScreen` and shows exactly `MOCK` plus "Sample data only — no
  API calls. Controls are shown for layout only."
- Use that exact on-screen wording in slides; do not rename the badge to
  "Mock-up, sample data". Do not add more mock screens without an owner request.
- All data shown in demos must be synthetic. No real client, cargo, customs,
  payment or SIM data.

## 7. Workload division (owner-supplied, received 27 Nov 2026)

Two developers, 24-29 November 2026, all times CAT. Dev 1 owns `apps/api`, the
migration and shared types; Dev 2 owns `apps/web`, the demo and the submission.
Internal target was submit by Saturday 28 November 18:00 CAT; the portal lists
29 November 23:59 CAT and the training kit lists 5 December 2026. **Deadline
conflict is unresolved** — get it in writing from the organisers.

Status was recorded against the repo at `a96e9bb` (the baseline in the
division), then superseded by `9731656`. The current baseline is `7c30511`:
the review/approve flow, assignment scoping, Draft check, points ledger,
seed/smoke scripts and both phone-width views are **Real** and merged. The
eight toggle screens plus the dev-gallery card are **Mock**, not Real. The
organiser email, audible demo video, final package and submission confirmation
are Dev 2 / owner actions, not code.

## 8. Feature scope — Real / Mock / Roadmap

Only the `Real` level may be claimed as built. `Mock` means a static screen
labelled exactly `MOCK` with "Sample data only — no API calls"; `Roadmap` means
slide-only. `Simulated` means the in-memory, credential-free Sample workspace.

| Feature | Level | Status / evidence |
|---|---|---|
| Case file, roles, append-only audit trail | Real | Phase 1/2, `audit_logs` append-only trigger |
| Guided checklist, tenant-owned document rules, private upload/signed download, scan gate | Real | `GET /shipments/:id/documents`, `document_requirements`; agencies configure their own rows through `RequirementsManager.tsx`, no ZRA list is seeded, sample in `docs/api/requirements.json` |
| Draft check (flag wrong quantity, revision-bound) | Real | `checkDraft` in shared + review banner |
| Importer query / agency approval, exact-revision binding | Real | agency roles approve; importer has no `review:approve` and gets `403`; stale baseline rejected. A handoff approval gate is **Roadmap, not built** — see `docs/gap-report.md` |
| Importer access scoping (unrelated importer denied) | Real | service filter + `rls-isolation.e2e.spec.ts` |
| Clear Points ledger | Real, no UI | `review_points` append-only ledger; no endpoint exposes it to the web. The separate loyalty/points structure is Real but inert — never conflate the two |
| TPIN mismatch rule (synthetic) | Real | digits shape check + stored synthetic TPIN |
| Follow / delivery status from stage events | Real, read-only | `GET /shipments/:id/events` |
| One-way handoff **JSON artifact** | Real | `POST /shipments/:id/handoff-export`; manual keying only |
| Notifications (mock/sms_mock/email seam, outbox) | Real seam | `mock` and `sms_mock` send nothing; SMS/WhatsApp fail closed; `GET /notifications` is a scoped read of recorded outcomes |
| AI wording steps | Real seam, off | `FEATURE_AI`, fixed fallback, no model wired; `docs/ai-safety.md` |
| Registry guidance (agency-owned setup steps) | Real | `GET/POST/PATCH/DELETE /guidance` + `RegistryGuidance.tsx`; nothing seeded, VERIFIED needs a source; `docs/api/registry-guidance.json` |
| SIM/NRC sign-up and real SIM checks, PACRA/ZRA registration | Mock / Roadmap | static SIM screen only; official registration stays external |
| Agent directory + consented appointment | Real | API-backed `AgentDirectory.tsx`; curated published profiles; no email/phone/TPIN exposed. Only the rating/points/Choose card in the dev gallery is Mock |
| Cost check / advance-tax figures | Mock | sample figures only; "estimate, confirm with ZRA" |
| Notification status from the outbox | Real, read-only | `GET /notifications` + `NotificationStatus.tsx`; `sms_mock` outcomes say "nothing sent"; no recipient address returned |
| Manual invoice payment capture | Real | `PaymentCapture.tsx` over `GET /invoices` and `POST /invoices/:id/payments`; off-platform observation only, no provider; scoped importer reads; `docs/api/invoice-payment.json` |
| Zamtel Money fee payment screen | Mock | static sample screen only; real integration stays roadmap |
| Agent review inbox | Real | `AgentReviews.tsx` over `GET /reviews`; state, revision and query from the API; no rating line |
| Manual driver check-in (assigned driver, event only) | Real | `POST /shipments/:id/assign-driver`, `POST /shipments/:id/check-in`; narrow `driver` role, `driver-checkins.e2e.spec.ts`, phone-first `DriverCheckIn.tsx`; `docs/api/driver-checkin.json` |
| Cross check-in route illustration | Mock | static route diagram with disabled Check in / Report issue; border-ready flag is Roadmap |
| Local-language strings | Roadmap, not built | no i18n runtime or translated strings exist; native-speaker review required |
| Polished handoff file/UI | Roadmap | only the "ready" state and JSON artifact are Real |
| Cell-tower tracking | Roadmap | needs legal authority and driver consent |
| Forecasts, trade indicators | Roadmap | needs ZRA data and approval |
| ASYCUDA/ZRA integration, scraping, automation | Roadmap, not built | out of scope; `integrations/` is absent, not merely empty |
| Illustrative estimator | Real, refuses by default | external VERIFIED rules only; SAMPLE mode labelled do-not-pay-or-file |
| Credential-free Sample workspace | Simulated | five synthetic roles, in-memory cases and review/payment actions; no API calls; importer Approve works here only |
| Published permission matrix | Real | `docs/permissions-matrix.md`, kept in step with `ROLE_PERMISSIONS` by a CI test |

## 9. Importer self-service build (delivered, merged)

Built on `feat/importer-self-service` in small commits with synthetic data only
and merged into `origin/master` at `7c30511`. The local branch name is retained
for history; it is several commits behind. See
`docs/adr-importer-self-service.md` for the STEP 0 decision.

| Step | Deliverable | Status |
|---|---|---|
| STEP 0 | Design note comparing personal tenant vs holding space | Done (ADR written) |
| 1 | Importer case creation, typed consignment, own-case permission (API + web) | Done (`b9da053`, `7986559`, `6d41abe`) |
| 2 | Personalised rules-based checklist (API + web) | Done (`b6d09e9`, `15ad79b`) |
| 3 | Agent directory + consented appointment (API + web) | Done (`e17cf0e`, `d3395e5`, `150fc95`, `f1a6510`) |
| 4 | "My case" status answers from stages/hold/invoices/payments (web) | Done (`b2267d9`, `bf27d56`, `dd2b0e9`) |
| 5 | Valuation-disagree information flow + query to agent (API + web) | Done (`882776e`, `4b50ee8`, `0f8b1a2`) |
| 6 | Notification SMS interface + mock implementation | Done (`8065235`) |
| 7 | Pre-import compliance assistant + VERIFIED-only estimator | Done (`5ec14ea`, `4703302`, `d46bd8a`) |

### Final owner request (code complete; owner logistics outstanding)

- **Free Render plan:** API `plan: free`; no database in the Blueprint; Neon
  supplies `DATABASE_URL` and `DATABASE_MIGRATION_URL`; paid-only
  `preDeployCommand` removed and idempotent migrations/grants moved to
  `startCommand` (`76ac514`).
- **Tenant `driver` role and manual check-in (Real API, done):** new migration
  adds the role, `shipments.driver_user_id` and `shipment_events.source='driver'`;
  staff assign a tenant driver; the assigned driver records an append-only event
  without changing the stage. Permissions are
  `self:read`, `shipment:read`, `shipment:checkin` only. The phone-first
  `DriverCheckIn.tsx` UI is done.
- **Four demo logins + split sign-in (done):** local-only seed hashes
  `DEMO_PASSWORD` for agent, importer, admin (`platform_admin`) and driver; an
  extra importer supports isolation checks. The sign-in page has the form on the
  left and a short role guide on the right, with no credentials in source. See
  `docs/demo-accounts.md`.
- **Real staff/driver workflows (done):** `AgentReviews.tsx` reads the review
  API; `DriverCheckIn.tsx` records a manual check-in through the scoped API and
  reloads the event timeline. `NotificationStatus.tsx` reads recorded delivery
  outcomes from `GET /notifications` and states that the SMS mock sends nothing.
  Registry guidance is also real: each tenant configures its own steps, nothing
  is seeded, and unverified rows are labelled as guidance only.
- **Real payment capture (done):** `PaymentCapture.tsx` lists agency-issued
  invoices and lets staff record a payment observed off-platform. No provider is
  called, no money moves, and the seeded amount is an agency service fee only —
  never duty, VAT or a ZRA assessment. Billing reads are scoped to the assigned
  importer. Eight screens behind the Demo tools drawer plus one dev-gallery card remain labelled
  static mocks.
- **Outstanding:** owner confirmation of the VAT source and deadline, organiser
  email, demo video and submission. Completed phases are pushed to
  `origin/master` after checks pass; see `git log` for the current tip.

## 10. Verification gates and handoff

- Every step: migration on a fresh DB and the previous schema, zod validation,
  declared permission, audit entry for state changes, and e2e/web tests.
- `pnpm verify` and `pnpm audit --audit-level high` before each commit; changing
  a `VITE_` variable requires a web rebuild, not just a restart on Render.
- Report per step: files, endpoints, permissions, migrations, pass/fail commands,
  what is `Simulated, pending ZRA API`, what is `NEEDS_VERIFICATION`, blockers.
- Never invent duty, VAT, fee or legal figures. Tariff/rule content carries a
  source URL, effective date and verification status, and stays
  `NEEDS_VERIFICATION` until checked against a current ZRA source.
- No real customer, customs, payment, SIM or device data anywhere.

## Open items and verification gates

- Docker/compose images have not been exercised locally (Docker unavailable).
- VAT 16% is `NEEDS_VERIFICATION` against a current ZRA source.
- ClamAV provider is implemented but no scanner daemon is bundled or configured;
  default remains `noop`/`skipped`.
- Email delivery webhook and sender are not configured; default is `mock`, so
  nothing is sent in the demo. Confirm the pilot provider with the owner.
- `integrations/` is absent by design; do not create it without explicit owner
  approval.
- Historical context: before the Phase 3 owner gate the plan was to keep
  phases 0-2 lean, then the owner directed Steps 1-7 and further hardening. The
  owner interview and prototype gate for Phase 3 still need to be scheduled
  before any Phase 3 build; see `docs/gap-report.md` for the current baseline.
- Verification chain before any commit: `pnpm format:check`, `pnpm lint`,
  `pnpm typecheck`, `pnpm build`, `pnpm test` (or `pnpm verify`), plus
  `pnpm audit` and `pnpm secrets:scan` where available.

## Conventions

- Money: integer minor units; ISO currency (ZMW default). No floats.
- Tenancy: `(tenant_id, id)`; RLS enforced; cross-tenant returns 404.
- Append-only: `audit_logs`, `shipment_events`, `payments` (trigger); state
  changes audited.
- Config over code: checklists, fees, stage labels, export mappings.
- Migrations run clean fresh and on the previous version.
- Every endpoint: schema validation, permission declaration, rate limiting
  where relevant, audit entry for state changes.
- Tests required; lint/typecheck/build/test green.

## Build/Test

`pnpm install; pnpm verify; pnpm audit; pnpm secrets:scan`

## Notes

- `integrations/` is intentionally empty - do not integrate with ASYCUDA/ZRA.
- Stage updates are manual, one-tap, phone-first.
