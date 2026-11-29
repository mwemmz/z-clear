---
version: 1
slug: "apps-web-src"
primary_target: "apps/web/src"
related_targets: []
---

<!-- impeccable:surface-brief 1 -->

Scope: Operate product UI across `apps/web/src` (importer, agent, admin, driver and labelled mock surfaces). Mode: Operate.

Audience and job: importers and clearing agents need to see the current case, its honest manual stage, and the next permitted action; drivers need one narrow check-in; admins need setup. Proof is real API data where present and unmistakable “Mock-up, sample data” labels elsewhere. Constraints: pinned light/dark/cocoa palettes, semantic tokens only, no ASYCUDA integration or invented ZRA figures, phone-first 44px targets, English strings ready for Bemba/Nyanja.

## Direction contract

THESIS: A quiet case ledger, not a card gallery. The category default is a dashboard of equal cards and a long scroll of caveats; this refuses it with a persistent sidebar, a task-scoped page, a list-and-detail pair, and one dominant next action.

OWN-WORLD: Pinned light/dark/cocoa semantic tokens, system sans, 8px rhythm, hairline separation, neutral surfaces, one reserved accent, status colour only in chips. Flat at rest; overlays alone carry shadow. No eyebrows, no decorative cards, no repeated provenance paragraphs.

STORY: A user arrives at a URL, sees only the work for their role, scans a table, opens one case, and acts from a tab that owns that task. Demo honesty lives in a small Demo tag, per-feature pills and Status and limits, never in primary chrome.

FIRST VIEWPORT: At 1366x728, a 240px flat sidebar, a 56px top bar with title/search/bell/user menu, and a max-1200px content column. Dashboard shows compact counts and a needs-action list; Cases shows a table with visible rows. At 360px, the sidebar becomes a bottom bar and list/detail are separate hash routes.

FORM: Pinned conventional back-office console (extends the existing GitHub/Primer-influenced case console, rolled direction 6, seed key 6c1c8b35) with hash routing and task tabs inside case detail.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.
