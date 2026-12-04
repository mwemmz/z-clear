# Portlink - where we are vs where we need to go

Baseline: `origin/master` at `7c30511` (Phase 4 billing, importer review,
Phase 5 handoff/PDF/notifications/requirements/ClamAV slices, importer
self-service and the credential-free Sample workspace). The Phase 0 branch
`phase/0-baseline-and-truth` starts from that commit and records the
`295`-test baseline (`56` shared + `160` API + `79` web). Labels are exact:
**Real** = code plus tests, **Simulated** = in-memory and labelled as such,
**Mock** = static disabled screen, **Roadmap** = not built. Nothing in this
document may be described as integrated with ZRA or ASYCUDA World.

## 1. Where we are

| Area | Status | Evidence |
|---|---|---|
| Tenancy, Argon2id auth, JWT + refresh, RBAC, RLS, audit log | **Real** | Phase 1 modules and cross-tenant e2e tests; `docs/permissions-matrix.md` publishes the role matrix |
| Shipments, one-tap stage updates, append-only `shipment_events` | **Real** | `apps/api/src/modules/shipments`, `shipments.e2e.spec.ts` |
| Tenant-scoped `driver` role and manual border check-in | **Real** | `1738000000000_driver-checkins.js`, `driver-checkins.e2e.spec.ts`, `DriverCheckIn.tsx`, `docs/api/driver-checkin.json`; no stage change, no live border feed |
| Agent review inbox | **Real** | `AgentReviews.tsx` over `GET /reviews`; state, revision, draft findings and staleness come from the API; no mock rating data |
| Document checklists, private storage, signed downloads, scan-status gate | **Real** | Phase 3; default scanner is a no-op (`skipped`); tenants configure their own requirement rows |
| Quotes, ZMW invoices, payments, per-tenant numbering, VAT config | **Real** | Phase 4; 16% standard VAT is cited to the [ZRA VAT information page](https://www.zra.org.zm/tax-information/#VAT), and the agency confirmed its service fee is standard-rated |
| Importer review: agent send → importer query/approve → agency revise, deterministic draft check, points ledger | **Real** | `reviews` module, `reviews.e2e.spec.ts`; `client_viewer` has `review:read`/`review:query`/`review:approve`, and the service limits approval to the importer's assigned shipment, current revision, clear draft check and fresh baseline (`409` otherwise). Staff keep tenant-wide approval. The Sample workspace mirrors the same rules |
| Phone-first UI: case-file header, read-only stage timeline, split sign-in role guide | **Real** | `apps/web/src/pages`, `apps/web/src/ui`, `App.spec.tsx`; no credentials embedded in the UI |
| UI rescue: one shell chrome, role-specific homes, case switcher, prototype banner, mode labels, Status and limits, 44px tap targets | **Historical, dev-gallery evidence** | `apps/web/src/{ShellChrome,CaseSwitcher,BottomNav,RoleHome,StatusAndLimits,PrototypeBanner,ModePills}.tsx`, `docs/ui-redesign-screenshots/`; superseded in the app shell by the back-office restructure |
| Back-office restructure: hash routes, persistent sidebar/top bar, list/detail pages, in-case tabs, Demo tools drawer | **Real** | `apps/web/src/{app,layout,pages,styles/backoffice.css}`, `docs/backoffice-screenshots/`; no API contract change; 30 before/after screenshot pairs and two critique passes |
| Four synthetic demo logins (agent, importer, admin, driver), local and opt-in hosted | **Real** | `seed-review-demo.ts` hashes `DEMO_PASSWORD` locally or `HOSTED_DEMO_PASSWORD` in explicit `--hosted` mode; first-deploy hosted seed with DB marker; `docs/demo-accounts.md` |
| Importer self-service: typed own cases, labelled checklist, agent appointment with explicit consent, plain-language case status, valuation query, compliance assistant, SMS mock interface | **Real** | Merged into `origin/master` at `7c30511`; `FUTURE_PLANS.md` section 9; samples in `docs/api/case-status.json`, `docs/api/valuation-query.json`, `docs/api/compliance.json` |
| SMS notification interface (`sms_mock`) | **Real, sends nothing** | Outbox records skipped outcomes with tenant phone data; `sms`/`whatsapp` fail closed; `sms_mock` outcomes require `FEATURE_NOTIFICATIONS=true`, otherwise the factory returns the plain no-op mock provider |
| Notification status UI and scoped read endpoint | **Real** | `GET /notifications` + `NotificationStatus.tsx`; no recipient address returned; importers see only their own outcomes |
| Tenant-owned registry guidance | **Real** | `GET/POST/PATCH/DELETE /guidance` + `RegistryGuidance.tsx`; nothing seeded, `VERIFIED` requires a source, audited and RLS-scoped; `docs/api/registry-guidance.json` |
| Tenant-owned checklist rules | **Real** | `GET/POST/PATCH/DELETE /requirements` + `RequirementsManager.tsx`; agency roles manage rows, importers are read-only/blocked, sample roles see a no-live-calls notice; `docs/api/requirements.json` |
| Manual invoice payment capture | **Real** | `PaymentCapture.tsx` over `GET /invoices` and `POST /invoices/:id/payments`; off-platform observation only, no provider or money movement; importer-scoped billing reads; `docs/api/invoice-payment.json` |
| Compliance assistant + illustrative estimator | **Real, estimator refuses by default** | Agency-owned prompts with provenance; only external `VERIFIED` rules produce a figure, `SAMPLE` mode labelled do-not-pay-or-file; `docs/ai-safety.md` |
| Credential-free Sample workspace: four login role cards, five synthetic roles, in-memory cases, one-tap stage changes, review query/approve/revise, payments and reset | **Simulated** | `apps/web/src/simulation.ts`, `api.ts` sample-token routing, `app/WorkspaceContext.tsx`; no network requests, state persists across role switches, all records labelled sample |
| Points/referrals structure: versioned config tables, append-only ledger/records, three read-only endpoints, a first-class Points & referrals page reached from navigation, a home card, and the same panel from Profile → Status and limits | **Real, inert** | `1738300000000_loyalty.js`, `apps/api/src/modules/loyalty`, `packages/shared/src/loyalty.ts`, `LoyaltyPanel.tsx`, `LoyaltyContent.tsx`, `RewardsPage.tsx`, `ProgrammeCard.tsx`, `StatusAndLimits.tsx`, `docs/api/loyalty.json`; no rules, values, rewards or incentives are supplied |
| Nine static labelled screens behind the account-menu Demo tools drawer, plus one dev-gallery-only agent-directory mock | **Mock** | `apps/web/src/mockups/`, `apps/web/src/layout/DemoToolsDrawer.tsx` and `apps/web/src/screens/AgentDirectoryMock.tsx`; on-screen label is `MOCK` with "Sample data only — no API calls"; controls are disabled |
| One-way handoff artifact + PDF snapshot + notification outbox + requirements API | **Real** | Phase 5 slices, committed and merged into `origin/master` |
| ClamAV INSTREAM provider behind config | **Real seam, external daemon required** | `SCAN_PROVIDER=clamav`; default `noop` reports `skipped` |
| Border-ready flag, cell-tower tracking, Deliver indicators, local-language strings, real SIM verification | **Roadmap, not built** | `docs/roadmap.md`; the manual driver check-in above is already Real |
| Review affordances: draft-vs-source values, approval who/when/revision and stale refresh prompt **fixed**; review Clear Points **blocked** | **Real (3 of 4), 1 blocked** | `docs/gap-report.md`; four affordances traced to exact evidence; stale refresh fixed in Phase 0, comparison values and approval actor in Phase 1 with shared, e2e, screen and app tests |
| Owner point values, earning events, redemption/expiry rules and referral states | **Blocked** | Needed before the inert loyalty structure can do anything; keep `NEEDS_VERIFICATION` and balances `null` until supplied and checked |
| Workload plan with a "Real" column and the MOCKS section | **Done, documented** | Received 27 Nov 2026 and recorded in `FUTURE_PLANS.md` section 8 |
| Audit-log read endpoint | **Absent by decision** | `AuditModule` is write-only; UI shows the stage timeline instead |
| Render deployment blueprint + guide | **Real, not deployed** | `render.yaml`, `docs/render-deploy.md`; dashboard secrets and service creation still pending |
| Photographic visual foundation: generated plates, glass surfaces, Photo setting and contrast gate | **Real, decorative only** | `design/plates-src/`, `apps/web/public/backgrounds/`, `apps/web/src/plates/`, `GlassPanel.tsx`, `docs/visual-foundation.md`, `docs/plate-contrast-report.md`; AI illustrations of a generic corridor, model not recorded, not real locations or live imagery; human visual sign-off still open |

Truthful status pass (3 Dec 2026): the case visuals now say
`Stage N of M (recorded by agency)`, use `Recorded`/`Waiting` compartment
metrics, label the corridor map `Illustrative route`, and carry the note
`Manual record, not a ZRA feed`. `apps/web/src/truthful-language.spec.ts`
fails the build if application source reintroduces `ZRA Entry`, `Filed`,
`% cleared`, `Active corridor` or `Live` without an entry in its documented
allow-list. No live ZRA/ASYCUDA feed or status claim was added.

The credential-free Sample workspace is in `origin/master` at `7c30511`
(merged from `feat/usable-simulated-workspace`). It uses role-only sample tokens
and the existing `/api/v1` response shapes; no API contract changed and no ZRA
or ASYCUDA integration was added. `integrations/` is **absent**, not merely
empty, and stays that way.

## 2. Where we need to go

| Gap | Deliverable | Guardrail / open decision |
|---|---|---|
| API artifact exists but no downloadable file/UI | Polished handoff file + agency review screen | **Roadmap, not built**; no ASYCUDA integration, scraping or automation |
| PDF download exists; no private stored artifact/signed link | Store generated PDFs privately if needed | Issued invoices are immutable; regenerate as a new artifact, never edit |
| Notification outbox + local `sms_mock` interface exist; no real provider configured | Configure pilot email webhook + sender | Pilot channel is email; `sms_mock` sends nothing; `sms`/`whatsapp` fail closed; no real addresses in code or fixtures (only `example.com` placeholders in unit tests); `FEATURE_NOTIFICATIONS` off by default |
| Requirements management UI is live for agency roles | Keep the tenant-scoped table and sample JSON current | Never invent a ZRA document list; agencies configure their own |
| ClamAV provider exists; no daemon bundled | Point `SCAN_PROVIDER=clamav` at a real clamd | Downloads stay blocked while `pending`/`infected`/`failed` |
| Review-scoped Clear Points is incomplete | Owner decision on point values, earning events and redemption before any endpoint or UI; the other three affordances are fixed | See `docs/gap-report.md`; no UI change weakens a permission or RLS policy; `review_points` stays unexposed |
| Final demo docs | Correct runbook, script, overview and account guide to match this file | Only the Real column from the workload plan may be claimed as built; nine mock screens remain behind the Demo tools drawer |
| Docker/compose untested | Exercise local stack where Docker is available | Environment limitation, not a code change |
| Human visual sign-off on the back-office and plate screenshots | Open until the owner reviews before/after evidence | Scripted audits pass; do not treat the automated critique as a substitute for owner approval. Plate DOM audit: `docs/plate-screenshots/plate-audit-after.json`; no pixel review was possible in this session |
| Submission logistics unconfirmed | Organiser email + completed checklist | Deadline, portal, file limits, submitter = registered group leader |

## 3. Next steps in order

1. Phase 0 truth reconciliation is done: this file, `FUTURE_PLANS.md`, the demo
   docs, `docs/roadmap.md` and `docs/permissions-matrix.md` match the shipped
   back-office shell; evidence is in `docs/backoffice-screenshots/`.
2. Stale-revision refresh prompt fixed in Phase 0 using the existing review API;
   comparison values and approval who/when/revision fixed in Phase 1 with shared,
   e2e, screen and app tests. Review Clear Points still awaits owner decisions.
3. Deploy the Render blueprint with dashboard-only secrets and verify both
   services (health route + deployed web sign-in).
4. Owner: confirm Clear Points and phase direction; review the before/after
   screenshots; send the organiser email and record the ≤5-minute video. VAT
   source and agency-fee treatment are now confirmed and recorded.
