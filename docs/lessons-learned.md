# Lessons learned (traceability ledger)

Status: **Real** (this document and its consistency test are code-backed). Labels follow the
project truth table in `docs/current-state.md`: **Real**, **Simulated**, **Mock** or
**Roadmap**. Tone is neutral: these are engineering lessons, not findings about any named
person or institution.

Every row maps a lesson to a concrete requirement, an existing artefact that proves it, and
a measurable check. Update the table whenever the referenced feature changes.

| Lesson | Concrete requirement | Code / test / doc evidence | Metric |
|---|---|---|---|
| Unused modules | Every shipped module must be reachable through a tested endpoint or explicitly documented as intentionally write-only. | `apps/api/src/app.module.ts`, `apps/api/test/handoff.e2e.spec.ts`, `docs/current-state.md` (audit-log read endpoint absent by decision) | 0 routes without a declared permission (`apps/api/test/policy.e2e.spec.ts`); 160 API tests at baseline |
| Unfinished interface | Incomplete provider seams fail closed and say what is missing; unconfigured delivery sends nothing. | `apps/api/src/modules/notifications/notification.provider.ts`, `apps/api/src/modules/notifications/notifications.service.ts`, `docs/roadmap.md` | 2 unimplemented channels (`sms`, `whatsapp`) refuse at boot; `sms_mock` records `skipped` and sends 0 messages |
| Unmatched records | A review approval must bind to the exact current revision and a stale baseline must be rejected. | `packages/shared/src/review.ts`, `apps/api/src/modules/reviews/reviews.service.ts`, `apps/api/test/reviews.e2e.spec.ts` | 9 review e2e tests; 1 exact-revision approval case; 1 stale-edit rejection case |
| Scope creep | The product complements ASYCUDA; it never integrates, scrapes, automates or claims a live ZRA feed. | `ARCHITECTURE.md` product boundary, `docs/ai-safety.md`, `apps/api/src/modules/compliance/compliance.service.ts` | 0 files under `integrations/`; 0 runtime AI model calls; 0 outbound ASYCUDA/ZRA requests |
| Single-source award | No duty, VAT, fee or legal figure is invented; rule data carries source, effective date and verification status. | `packages/shared/src/compliance.ts`, `apps/api/src/modules/compliance/tariff-rules.provider.ts`, `docs/api/compliance.json` | 1 standard VAT row at 16% verified against the ZRA VAT page after owner confirmation of agency-fee treatment; customs duty remains unverified |
| Abandonment after funding or graduation | Deployment and demo ownership stay reproducible without secrets in source; forward-only state is documented. | `render.yaml`, `docs/render-deploy.md`, `docs/demo-runbook.md`, `.github/workflows/ci.yml` | 1 blueprint, 4 CI jobs, 0 secret values in `render.yaml` |
| Big-bang migration | Change lands as small, timestamped, forward-only migrations that run on a fresh DB and on the prior schema. | `apps/api/migrations/`, `apps/api/test/rls-isolation.e2e.spec.ts`, `ARCHITECTURE.md` | 15 timestamped migrations; e2e suite runs all migrations on a fresh ephemeral Postgres |
| Unproven quality | Nothing is claimed as built without tests, checks and a labelled truth entry. | `AGENTS.md` Definition of Done, `.github/workflows/ci.yml`, `apps/web/src/styles/tokens.spec.ts`, `docs/current-state.md` | Current: 63 shared + 169 API + 208 web tests pass; format, lint, build and typecheck pass |

## Consistency check

`apps/api/src/scripts/lessons-ledger.spec.ts` parses this table and fails CI when a required
lesson is missing or an evidence path no longer exists. The ledger therefore cannot silently
drift away from the code it claims to prove.

## Change rule

When a feature referenced above changes status (`Real` → `Simulated`, `Mock`, `Roadmap` or
back), update the row in the same commit as the feature, rerun the consistency test, and
record the new metric in the phase handoff report.
