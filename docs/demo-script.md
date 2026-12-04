# Demo script (under 5 minutes)

Total screen-time budget: **4:10 of 4:30** across nine guided steps. The
in-app stepper shows each step, its role, its lens (Real / Simulated / Mock /
Roadmap) and its budget. Read the narration in order; stage directions are in
brackets and are not spoken.

Run the default demo from the sign-in page: **Try a demo → Start guided demo**.
It uses the in-browser sample workspace, makes no network requests and can be
reset from the stepper. The seeded-API pass is optional and described in
`docs/demo-runbook.md`.

---

**[Step 1 · 0:00–0:15 · Importer home · Simulated]**

"Portlink keeps a clearing agent and their importer client on one shipment
record. This is the sample workspace: synthetic data in this browser, no network
request. The same screens are real in the API when signed in."

**[Step 2 · 0:15–0:40 · Importer appoints an agent · Simulated]**

"The importer opens a case with no agent. The directory and its licence lines
are simulated until a verified source is connected; the appointment itself is an
explicit, audited choice."

**[Step 3 · 0:40–1:10 · Agent review inbox · Simulated]**

"The agent works from one review inbox. Sending a review creates a numbered
revision, runs a deterministic draft check and records an append-only points
entry. Nothing is sent to ZRA: customs happens in ASYCUDA World."

**[Step 4 · 1:10–1:40 · Draft comparison and co-pilot · Simulated]**

"The draft check compares the draft with the case record. It is our own code,
not a customs validation."

[Click **Explain this error** on the finding. The right drawer opens.]

"This is the Portlink Co-Pilot. It is a demo: every reply is hardcoded, there is
no model, no network call and no tax engine. It can only explain the documents
and errors on this case file. Free typing is deliberately off."

[Point at the honesty label, then click the three chips in order.]

- **Explain this error:** "The quantity mismatch is a Portlink draft-check
  finding, not a ZRA error. Correct the draft before anyone approves it."
- **Explain this tax:** "The K7,200 line is a sample figure in the cost-check
  mock. It is not a ZRA assessment. The official amount is assessed in ASYCUDA
  World."
- **What is this document?:** "A Commercial Invoice is the seller's bill for
  the goods. Portlink keeps it with the case file; it does not file it with
  ZRA."

[Close the drawer and continue.]

**[Step 5 · 1:40–2:10 · Importer asks a question · Simulated]**

"The importer questions a detail on the current revision. This is a
tenant-scoped sample transition with an audit entry and a recorded notification
outcome; the SMS mock sends nothing."

**[Step 6 · 2:10–2:45 · Agent corrects and resends · Simulated]**

"The agent corrects the case and raises a new revision. Material edits bump
review freshness, so a superseded or stale approval is rejected. In the real API
both cases return 409."

**[Step 7 · 2:45–3:20 · Importer approves · Simulated]**

"The importer approves only their own assigned case, on the current revision,
with a clear draft check. The API rejects an unassigned importer with 404 and a
stale or blocked revision with 409, and audits the importer as actor. No
approval is transmitted to ASYCUDA World."

**[Step 8 · 3:20–3:50 · One case file · Simulated]**

"Documents, manual stages, quotes, invoices and recorded payments sit on the
same case. The VAT invoice shows its configured source and verification state.
Consent export is downloaded only when the agent chooses it; nothing is filed
with ZRA."

**[Step 9 · 3:50–4:10 · Feature phone close · Simulated]**

"The importer needs no app. In the simulated USSD flow they dial the documented
shortcode, see the one case, the next step and the invoice amount, and can
request an SMS copy. Zamtel integration is not live. This is Portlink as
familiar, low-friction trade support."

[Finish demo. The stepper can reset to step 1.]

---

## Rules for the recording

- Keep the video 5 minutes or less. The stepper budget is 4:10, leaving 20
  seconds inside the 4:30 target and 50 seconds inside the five-minute slot.
- Say the co-pilot honesty line as written: **"Demo AI. Context-limited to this
  case. No live tax advice."** Do not call it an assistant that knows customs
  law.
- Never say "integrated", "live" or "real-time" about the co-pilot, any mock
  screen, USSD/SMS or Zamtel.
- Announce each static mock screen in the Demo tools drawer as **"this screen is
  a mock-up"**. Every mock carries `MOCK` and "Sample data only — no API calls".
- Do not read a duty, VAT or advance-tax figure as payable. The K7,200 line is
  labelled sample data in a mock screen; ASYCUDA World assesses the official
  amount.
- Run `pnpm demo:rehearse` before recording. It walks all nine steps, checks the
  co-pilot, and fails on browser errors or a budget over 4:30.
