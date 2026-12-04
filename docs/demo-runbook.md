# Demo runbook

Use this to set up and run the 5-minute prototype demo. The default path is the
in-browser **guided demo** (nine steps, no database, no network). Everything
shown must be synthetic. Say "this screen is a mock-up" whenever a screen is not
backed by the API. Real vs mocked vs roadmap is listed at the end; the co-pilot
is demo-only hardcoded copy, not a live model.

## 1. Reset and seed

```bash
corepack enable
pnpm install
pnpm build
cp .env.example .env          # set DATABASE_URL, DATABASE_MIGRATION_URL and DEMO_PASSWORD locally
pnpm --filter @zclear/api db:migrate
pnpm --filter @zclear/api build
node apps/api/dist/scripts/seed-review-demo.js
pnpm dev                      # API :3000, web :5173 (web proxies /api)
```

- The repo's migrations are the source of truth: `apps/api/migrations` runs
  through `node-pg-migrate` against `DATABASE_MIGRATION_URL`. They create the
  schema, RLS policies, versioned config tables and the `NEEDS_VERIFICATION`
  VAT seed.
- `seed-review-demo.ts` is the local reset/seed script. It upserts fixed
  synthetic tenants, four demo logins, one extra importer for isolation checks,
  a shipment, an in-flight review revision, a points entry and one issued
  invoice for a labelled synthetic agency service fee. It hashes
  `DEMO_PASSWORD` for the demo users, never logs it and refuses to run when
  `NODE_ENV=production`. The same data is created on Render's first deploy via
  the explicit hosted path using `HOSTED_DEMO_PASSWORD`; a DB marker skips later
  boots. See `docs/demo-accounts.md` for the sample emails.
- `smoke-review.ts` is the real-API smoke check for the importer review flow.
  It uses `DEMO_PASSWORD` (or `SMOKE_PASSWORD`) and sends no credential from source.
- To start clean locally, recreate an empty database you own, re-run
  `db:migrate`, then run the seed script. Never drop a database you do not own.
- API tests boot their own ephemeral PostgreSQL; Docker is not required for
  tests. Docker/compose has not been verified locally.

## 2. Launch each role at phone width

1. Open `http://localhost:5173` in a browser and set DevTools device emulation
   to a small phone width (for example 390 x 844).
2. The sign-in page has the form on the left and a short role guide on the right.
   Use one of the four synthetic logins in `docs/demo-accounts.md`; no email,
   password or autofill value is hardcoded in the app.
3. **Agent view:** sign in as the demo clearing agent (`agent_staff`). The header
   badge reads "Clearing agent".
4. **Importer view:** sign out, then sign in as the demo importer
   (`client_viewer`). The header badge reads "Importer / client".
5. **Admin and driver:** sign in as the demo admin (`platform_admin`) or driver
   (`driver`). The driver sees only the assigned shipment and can record a
   manual check-in.
6. To switch sample roles quickly, open the account menu → Demo tools → Switch
   sample role; no credentials or network request are involved. For a live API
   role, sign out and sign in again. The token stays in `sessionStorage`.
7. **Guided demo (default, no database).** From the sign-in page choose
   **Try a demo → Start guided demo**. The stepper switches synthetic roles,
   navigates the nine steps and keeps the total screen-time budget under 4:30.
   **Presentation mode** quiets the chrome; **Reset demo** restores the seed.
8. **Rehearse before recording.** `pnpm demo:rehearse` starts the web dev server
   when needed, walks all nine steps, opens the co-pilot on step 4, checks the
   honesty label and all three preset answers, and fails on browser errors or a
   budget over 4:30. Add `--live` with `DEMO_LIVE_EMAIL` and
   `DEMO_LIVE_PASSWORD` to append a seeded-API sign-in and case-queue check.
9. Agency staff and drivers now see real review-inbox and check-in cards backed
   by the API; staff and importers also see a notification status card reading
   recorded outcomes from `GET /notifications` (the SMS mock sends nothing).
   Registry guidance is also real: the agency configures its own steps and the
   UI labels anything without a current source as guidance only. The invoice
   card is real: staff record a payment observed off-platform; no money moves
   here and it is not a customs payment. The account-menu **Demo tools** drawer
   reveals eight static labelled screens (USSD-lite, SMS messages, cross check-in, ASYCUDA
   outage notice, cost check, agent reviews, signup/PIN and Zamtel Money payment).
   Each has a `MOCK`
   badge and says "Sample data only — no API calls. Controls are shown for layout
   only." Announce each one aloud as
   "this screen is a mock-up".

## 3. Exact click-by-click demo order

Follow this order. The spoken lines are in `docs/demo-script.md`; the stepper
shows the role, lens and budget for each step.

1. **Start with the importer (Simulated sample workspace).** Sign-in → **Try a
   demo** → **Start guided demo**. Step 1 opens the importer home. No API call
   is made.
2. **Assign an agent with consent (Simulated).** Step 2 opens the unassigned
   sample case and its next action. The directory licence lines are simulated;
   the appointment is explicit and audited in the sample data.
3. **The agent review inbox (Simulated).** Step 3 switches the synthetic role
   to `agent_staff` and opens `/reviews`.
4. **Read the draft comparison and open the co-pilot (Simulated).** Step 4
   opens the case review tab. Click **Explain this error** on the finding, then
   check the always-visible label **"Demo AI. Context-limited to this case. No
   live tax advice."** Click each preset chip:
   - **Explain this error** → the quantity mismatch is a Portlink draft-check
     finding, not a ZRA error.
   - **Explain this tax** → the K7,200 line is a sample cost-check figure, not a
     ZRA assessment; the official amount is in ASYCUDA World.
   - **What is this document?** → a Commercial Invoice is the seller's bill for
     the goods; Portlink stores it, it does not file it with ZRA.

   Free text is disabled, and the footer states the scope limit: **"I can only
   help explain the specific documents and errors on this case file."** Close
   the drawer and continue. There is no model, no network call and no live tax
   advice.
5. **The importer asks a question (Simulated).** Step 5 switches back to
   `client_viewer` and opens the review decision.
6. **The agent corrects and resends (Simulated).** Step 6 switches to
   `agent_staff`; the review row shows the revision and stale-approval rule.
7. **The importer approves the current revision (Simulated).** Step 7 switches
   to `client_viewer`. In the real API, approval is scoped to the assigned
   importer, the current revision and a clear draft check (`404`/`409`
   otherwise), and the importer is the audited actor.
8. **One case file (Simulated).** Step 8 opens the case overview, invoice,
   anomaly flag and consent export. Nothing is filed with ZRA.
9. **Close with the feature phone (Simulated).** Step 9 opens the USSD
   simulator and SMS receipt. Zamtel integration is not live.

**Seeded-API pass (optional).** The sample workspace is the default because it
is deterministic. To rehearse against the seeded API, sign in with the demo
credentials from `docs/demo-accounts.md` and repeat steps 3–8 on the real case.
The same endpoints are exercised by `docs/demo-runbook.md` §1 and
`pnpm demo:rehearse --live`. Do not show the dev-gallery rating card in this
pass; if it is shown, announce it as a mock-up.


## 4. What is real, mocked and roadmap

**Real (backed by code in this repo):**

- Tenant-scoped sign-in, JWT access token, rotating refresh and RBAC from
  `GET /api/v1/auth/me`; the signed-in role appears in the account menu.
- Shipments list and case-file detail from `GET /api/v1/shipments` and
  `GET /api/v1/shipments/:id`.
- Append-only stage timeline from `GET /api/v1/shipments/:id/events` (embedded
  in the detail response). Stage updates are manual and one-tap.
- Document checklists/uploads behind private storage, with a scan-status gate.
  Default scanner is a no-op (`skipped`); `SCAN_PROVIDER=clamav` talks to an
  external daemon and fails closed when it is unreachable.
- Quotes, invoices, recorded payments and per-tenant invoice numbering in the
  API. The 16% standard VAT rate cites the
  [ZRA VAT information page](https://www.zra.org.zm/tax-information/#VAT);
  the agency confirmed its service fee is standard-rated. Invoices have an
  authenticated PDF snapshot download (`GET /api/v1/invoices/:id/pdf`).
- Importer review: agency send → importer query/approve → agency revise,
  deterministic draft check, stale-approval rejection, append-only points
  ledger. Importers hold `review:query` and `review:approve` for their own
  assigned case only; staff keep tenant-wide approval.
- One-way handoff artifact: `POST /api/v1/shipments/:id/handoff-export` returns
  versioned JSON for an agent to key into ASYCUDA World by hand, with an audit
  entry. It is not a submission and there is no live link.
- Notification outbox: events from invoice issue/payment and review
  send/query/approve append delivery outcomes; the pilot channel is email via a
  configurable webhook. Default provider is `mock` and nothing is sent.
  `GET /api/v1/notifications` returns those recorded outcomes without recipient
  addresses, and the UI states that the SMS mock sends nothing.
- Agency-owned document-requirement configuration endpoints with RLS and audit.
- Agency-owned registry guidance via `GET /api/v1/guidance`; no official list is
  seeded, and unverified steps are labelled as guidance only.
- Manual invoice payment capture over `GET /api/v1/invoices` and
  `POST /api/v1/invoices/:id/payments`: staff record a
  payment already made off-platform; balances are derived, payments are
  append-only, and invoice/quote reads are scoped to the assigned importer. No
  Zamtel Money, bank or card provider is called. See
  `docs/api/invoice-payment.json`.
- Hash-routed case header, stage track and read-only Activity timeline in
  `apps/web`, with a flat sidebar on desktop and one bottom bar on phones.

**Mocked (sample data, not built):**

- The nine screens behind the Demo tools drawer in `apps/web/src/mockups/`:
  USSD-lite, SMS messages, cross check-in, ASYCUDA outage notice, cost check,
  agent reviews, signup/PIN, Zamtel Money payment and airtime incentive. The
  dev-gallery agent directory rating card is also a mock. All carry a `MOCK`
  badge and use sample data only.
- Use the exact on-screen label `MOCK` with "Sample data only — no API calls"
  and say "this screen is a mock-up" aloud.

- **Ask Portlink Co-Pilot.** The right-hand drawer is demo-only UI. Its three
  replies and the scope fallback are hardcoded in
  `apps/web/src/demo/copilot/copilotContent.ts`; there is no model, no network
  request and no tax engine. It must always show **"Demo AI. Context-limited to
  this case. No live tax advice."** and must never present the sample K7,200
  line as a ZRA assessment.

**Roadmap, not built:**

- Every row in `docs/roadmap.md`, including a polished downloadable handoff
  file/UI, cell-tower tracking, Zamtel Money integration and real SIM
  verification. The manual driver check-in UI is Real, not roadmap.

## 5. Before you record

- Confirm the deadline, portal, upload method, file limits and submitter with
  the organisers (draft in `docs/organisers-email.md`).
- Check audio: audible, 5 minutes or less, no background noise.
- Run `pnpm demo:rehearse`. It checks the 4:30 budget, all nine guided steps,
  the co-pilot honesty label and three preset answers, and fails on browser
  errors. For the seeded API pass, set `DEMO_LIVE_EMAIL`/`DEMO_LIVE_PASSWORD`
  and add `--live`.
- Confirm the commit or tag being demonstrated and paste the test results into
  `docs/submission-checklist.md`.
- Save the submission confirmation and record where it was saved.
