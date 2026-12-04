# Demo script (under 5 minutes)

Total runtime: about **4 minutes 40 seconds**. Read the lines in order. Every
mock screen is announced aloud as "this screen is a mock-up". Stage directions
are in brackets and are not spoken.

---

**[0:00-0:15 — show the Portlink sign-in at phone width; sign in as importer.]**

"Portlink keeps a clearing agent and their importer client on one shipment
record. I'll show the review flow first. The case header and stage track are
real, from the API. Only the screens I explicitly call out are mock-ups."

**[0:15-0:40 — importer picks an agent. Show the live directory.]**

"The importer opens the agent directory and appoints a clearing agent with
explicit consent. This is real, API-backed data — no rating line and no mock
registry."

**[0:40-1:15 — agent sends a draft. Show the real review summary from the API.]**

"The agent sends the shipment details for review. This is the real API: it
creates a review revision, runs a deterministic draft check and records an
append-only points entry. Nothing is sent to ZRA — customs happens in ASYCUDA
World."

**[1:15-1:45 — Draft check flags the quantity. Show the real draftFindings.]**

"The draft check flags a quantity mismatch before anything is filed. This is
real code in the API, not a customs validation. A blocked draft stays a draft:
nothing was sent and no points are earned."

**[1:45-2:15 — importer queries. Show the real query response.]**

"The importer queries the mismatch and asks the agent to confirm the cargo
details. This is a real, tenant-scoped API call with an audit entry."

**[2:15-2:45 — agent corrects. Show the real revise then send response.]**

"The agent corrects the quantity and raises a new revision. Material edits bump
review freshness, so a stale approval is rejected. This is real."

**[2:45-3:15 — importer approves. Show the real approval response.]**

"The importer approves the current revision of their own assigned case. The API
scopes approval to that importer, rejects a superseded revision, a stale baseline
or a blocking draft finding with a 409, and records the importer as the audited
actor. Agency staff can approve too. This is real: one append-only points entry
is written per earned event. No approval is transmitted to ASYCUDA World."

**[3:15-4:00 — points ledger; mention the API extras.]**

"The review points ledger is real in the API, though there is no live Clear
Points screen yet. If we show the dev-gallery directory rating card: **this
screen is a mock-up** and uses sample data. Behind the flow is one
case file with a manual one-tap stage pipeline, documents, quotes and invoices.
The invoice card is real: staff record a payment already made off-platform, and
nothing in this app moves money or pays customs. We also added a one-way handoff
artifact for an agent to key into ASYCUDA by hand, an invoice PDF snapshot, and
an append-only notification outbox with the email provider off by default. We do
not integrate with ASYCUDA."

**[4:00-4:35 — dial-pad emotional close.]**

"This final screen is a simulation. At phone width or on the demo laptop, the importer dials the documented placeholder shortcode and watches the sample case status, next step and invoice amount appear. Replying 1 queues a simulated SMS. There is no live Zamtel integration. This is the experience of a feature phone: an agent can help, the importer needs no app, and everyone sees the same record.

**[4:35-4:50 — 15-second roadmap close; show docs/roadmap.md.]**

"Roadmap, not built: a polished downloadable handoff file and agency review UI;
the border-ready flag — the manual driver check-in is already real; cell-tower
tracking, which needs legal
authority and driver consent; Deliver forecasts from aggregate, approved ZRA
data; Zamtel Money payments; local languages; and real SIM verification. Every
one is roadmap, not built. Portlink is the workflow around customs, not a
replacement for it."

---

## Rules for the recording

- Keep the video 5 minutes or less; this script targets 4:40.
- Audio must be audible with no background noise.
- Say "this screen is a mock-up" on every mock screen shown (the dev-gallery
  directory rating card, and any of the nine static screens from the Demo tools
  drawer).
- Every mock shows exactly `MOCK` and "Sample data only — no API calls. Controls
  are shown for layout only." Use that wording on screen, not `Mock-up, sample
  data`.
- Do not say "integrated", "live" or "real-time" about any mock or roadmap item.
