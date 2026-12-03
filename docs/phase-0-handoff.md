# Phase 0 handoff — truth baseline

Status: **complete** on local branch `phase/0-baseline-and-truth`, HEAD `d039e57`.
The branch is 6 commits ahead of `origin/master` (`7c30511`) and is **not
pushed**. `origin/master` remains at `7c30511`.

Phase 0 was deliberately lean: no schema, migration, endpoint, DTO, sample JSON
or API contract was changed. The only API-adjacent work is two guard specs that
read committed docs, plus existing-API web fixes.

## What was established

- Ran `pnpm install`, `pnpm build`, `pnpm typecheck`, `pnpm test` at the baseline
  (`7c30511`): all passed. Recorded counts: 56 shared + 160 API + 79 web tests.
- Reconciled stale claims into the truth baseline: `docs/current-state.md`,
  `FUTURE_PLANS.md`, `docs/roadmap.md`, `docs/solution-overview.md`,
  `docs/demo-runbook.md`, `docs/demo-script.md`, `docs/demo-accounts.md`,
  `docs/submission-checklist.md`, `docs/ui-redesign-plan.md`.
- Published `docs/permissions-matrix.md` from `ROLE_PERMISSIONS`, guarded by
  `apps/api/src/config/permissions-matrix.spec.ts`.
- Published `docs/lessons-learned.md` (eight lessons mapped to requirement,
  evidence and metric), guarded by `apps/api/src/scripts/lessons-ledger.spec.ts`.
- Published `docs/gap-report.md`: capability truth by label, per-role journey
  gaps, four affordance verdicts, API contract gaps and resilience seams.

## Four review affordances

| # | Affordance | Status after Phase 0 |
|---|---|---|
| 1 | Draft check shows draft vs source value | **Partial** — needs additive API field |
| 2 | Clear Points visible to importer and agent | **Blocked** — needs owner decision; do not conflate with inert loyalty table |
| 3 | Approval details show who / when / revision | **Partial** — needs additive API field |
| 4 | Stale revision shows a refresh prompt | **Fixed (Real)** — existing APIs only, wired in both live flows |

Affordance 4 was fixed using only `isStale` / `allowedActions` already present in
the review summary: `ReviewScreen` renders a `Refresh review` action inside the
existing stale `StatePanel`; `ImporterReviewDecision` and `AgentReviews` pass a
reload callback and guard stale approval. API e2e stale tests were untouched.

## Verification after Phase 0

`pnpm verify` passes end to end (format:check, lint, build, typecheck, test).

- Tests: **301 passing** = 56 shared + 164 API + 81 web (baseline 295; +6 new
  guard/affordance cases). Cross-tenant, RLS and permission e2e suites pass.
- Web JS gzip: **138.70 kB** (baseline 138.64 kB; delta **+0.06 kB**), far below
  the ~25 KB added-JS budget for the whole job.
- `pnpm audit` (level high) exits 1 on 14 findings: 2 low, 12 moderate, all in
  dev tooling (vitest, vite, Nest CLI, supertest, `files-sdk`). None are
  high/critical. `package.json` and the lockfile are unchanged, so these are
  pre-existing at baseline, not introduced by Phase 0.
- `pnpm secrets:scan` could not run locally: `gitleaks` is not installed. CI is
  expected to run it. No secret or real customer data was added to any commit.

## Guardrails held

- No ZRA / ASYCUDA integration, scraping, automation or live status feed.
  `integrations/` remains **absent**, not merely empty.
- Importer `client_viewer` held `review:read` and `review:query` but not
  `review:approve` in Phase 0; live approval returned `403`. **Superseded by
  Task 2:** importers now hold `review:approve` for their own assigned case's
  current revision only, with stale/blocked revisions still rejected; staff keep
  tenant-wide approval.
- Loyalty / points / referrals remain read-only and inert. No earning values,
  redemption, expiry, rewards or incentives were introduced.
- AI remains behind `FEATURE_AI` with deterministic fallback; SMS mock sends
  nothing; no real provider is configured.
- Money stays integer minor units + ISO currency; tenant lookups use
  `(tenant_id, id)`; audit and shipment events stay append-only.

## Open decisions before further build

1. **Owner-blocked:** point earning/redemption/expiry rules and referral states;
   VAT 16% source confirmation (keep `NEEDS_VERIFICATION`); `expectedArrival`;
   handoff approval gate; SMS length policy.
2. **Validation gate:** the owner must interview agents and test a prototype
   before Phase 3. Phases 0-2 stay lean.
3. **Environment:** Render deploy (dashboard-only secrets), Docker/compose
   exercise, and `gitleaks` availability in CI.
4. **Human sign-off:** visual review on a small screen and refreshed screenshots
   remain outstanding.

## Branch plan

Create the next phase branch from this HEAD (`d039e57`), not from `master`.
Keep one local branch per phase; do not push phase branches to `master`.
