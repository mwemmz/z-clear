# Portlink - solution overview (one page)

## The single problem

A Zambian clearing agent and their importer client have no shared, trustworthy
view of a consignment: documents go missing, stage changes are relayed by call
or WhatsApp, and nobody agrees on what is owed. Customs itself happens in
ASYCUDA World; the workflow *around* customs is where the confusion lives.

## How Portlink solves it

One tenant-scoped shipment record is the case file. The agent records manual,
one-tap stage changes; the importer sees the same reference, client, route,
goods summary, current stage and a read-only stage timeline on a phone. Around
that record sit document checklists with private storage, quotes, invoices and
recorded payments. Data can be exported one way for the agent to key into
ASYCUDA — Portlink does not integrate with, scrape or replace it.

## Portlink in one pitch

**Portlink records source-cited agency invoices — cleaner data on the agent's side, fewer corrections after submission, and a one-way handoff export the agent initiates.** The active standard VAT rate is 16%, cited to the [ZRA VAT information page](https://www.zra.org.zm/tax-information/#VAT); the agency confirmed its service fee is standard-rated. The rate and citation are snapshotted on invoices. Portlink does not assess customs duty or replace tax advice.

Valuation anomaly detection is not implemented yet; it remains a roadmap item until its history source, category model and audited agent actions are available.

## Built vs mocked vs roadmap

**Built (Real):** NestJS API with tenant isolation and RLS; Argon2id passwords,
JWT access + rotating refresh, RBAC; append-only audit log and shipment-event
timeline; shipments with one-tap stage updates; document checklists, private
tenant-scoped uploads and signed downloads behind a storage provider; quotes,
ZMW invoices (immutable once issued), recorded payments and per-tenant invoice
numbers; importer review (send/query/revise/approve, deterministic draft check,
stale-approval rejection, append-only points ledger); a one-way handoff artifact
and audit entry; authenticated invoice PDF snapshots; an append-only notification
outbox behind a provider seam (email off by default); an agency action can add
a stage-status SMS to the outbox as `sms_mock`, explicitly skipped, with no
provider call; agency-owned document
requirements with RLS; a configurable ClamAV provider that fails closed; an
importer compliance assistant and VERIFIED-only illustrative estimator; a
tenant-scoped driver role with manual, append-only check-ins that never change
the stage or touch ASYCUDA; a real staff review inbox over `GET /reviews`; four
local-only synthetic demo logins seeded with `DEMO_PASSWORD`; and a React/Vite
hash-routed case header, stage track and split sign-in page with a role guide
and no embedded credentials. The SMS notification interface is
a local mock that sends nothing; `GET /notifications` exposes only recorded
outcomes, and the UI states that no message was transmitted. Registry guidance
is tenant-configured through `GET /guidance`; nothing is seeded and unverified
steps are labelled as guidance only. `PaymentCapture.tsx` lets staff record a
payment already made off-platform against an issued agency invoice; no provider
is called, no money moves, and invoice/quote reads are scoped to the assigned
importer. A built-in set of AI-generated **illustrations** of a generic Southern
African freight corridor provides decorative photo plates behind the UI;
generation model was not recorded with the files, so none is claimed. They are
not real locations, live imagery, or ZRA/ASYCUDA data. See
`docs/visual-foundation.md`.

**Simulated (sample data):** the browser-rendered feature-phone dial pad at `/ussd` and agent-assisted check at `/agent-check`; the keypad script and SMS-copy response use synthetic sample data. The separate stage SMS outbox action appends a skipped record and transmits nothing. **Mock (static, disabled):** airtime incentive and workflow screens behind the account-menu
Demo tools drawer in `apps/web/src/mockups/` (USSD-lite, SMS messages, cross check-in,
ASYCUDA outage notice, cost check, agent reviews, signup/PIN and Zamtel Money
payment), plus one dev-gallery-only agent-directory rating card. They carry a
`MOCK` badge, say "Sample data only — no API calls. Controls are shown for
layout only.", and are announced aloud in the demo.

**Roadmap, not built:** valuation anomaly detection for real agent history,
TIN capture and consent-export audit; border-ready arrival/congestion
UI (the manual check-in API is Real), cell-tower tracking, Deliver
forecasts/trade indicators, Zamtel Money integration, local languages and real
SIM verification. See `docs/roadmap.md`.

## Tools used

**Runtime and data:** Node.js >= 22, pnpm 10, TypeScript, PostgreSQL 15+,
S3-compatible object storage, Docker, GitHub Actions.

**API third-party libraries:** `@nestjs/common`, `@nestjs/core`, `@nestjs/jwt`,
`@nestjs/platform-express`, `@nestjs/swagger`, `@nestjs/throttler`,
`@node-rs/argon2`, `@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`,
`kysely`, `pg`, `node-pg-migrate`, `zod`, `helmet`, `pino`, `pino-http`,
`compression`, `cookie-parser`, `dotenv`, `multer`, `reflect-metadata`, `rxjs`.

**Web third-party libraries:** `react`, `react-dom`, `@phosphor-icons/react`,
`@tabler/icons-react`.

**Dev/test third-party libraries:** `vite`, `@vitejs/plugin-react`, `vitest`,
`@vitest/coverage-v8`, `@testing-library/react`, `@testing-library/jest-dom`,
`jsdom`, `supertest`, `embedded-postgres`, `@nestjs/cli`, `@nestjs/schematics`,
`@nestjs/testing`, `@swc/core`, `unplugin-swc`, `eslint`, `@eslint/js`,
`typescript-eslint`, `eslint-config-prettier`, `eslint-plugin-react-hooks`,
`eslint-plugin-react-refresh`, `globals`, `prettier`, `pino-pretty`,
`gitleaks` (CI secret scan), `sharp` (plate image pipeline). `@types/*`
packages provide TypeScript types only.
`@zclear/shared` is an internal workspace package, not third-party.

**AI model:** No AI model is called by the application code. These submission
documents and the web case-file scaffold were prepared with the OpenCode coding
agent using the **Big Pickle** model; it is a drafting tool, not a runtime or
product dependency. No customer data was supplied to it. Full runtime AI and
tool disclosure is in `docs/ai-safety.md`.

## Synthetic-data statement

Every name, reference, amount, route and event used in the prototype and demo
is synthetic. No real customer, cargo, customs, payment, SIM or device data is
in the repository, logs, tests or demo. The VAT rate is sourced from the
public ZRA page cited above; demo invoice amounts remain synthetic and are not
customs assessments.

## Next steps

Add a downloadable handoff file and agency review UI, and real email
credentials/webhook configuration; exercise
Docker and a live ClamAV daemon. The document-requirements management UI is
already built for agency roles. A
web view for the review flow already exists (`ImporterReviewDecision.tsx`,
`AgentReviews.tsx`); the remaining gaps are an agency-side approve control and
the four affordances in `docs/gap-report.md`. Keep phases 0-2 lean until the
owner validation gate passes.
