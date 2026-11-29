# Back-office restructure evidence

Before/after evidence for the conventional back-office rebuild. Every synthetic
role was captured in Light, Dark and Cocoa Sky at 1366x728 and 360x800.

- `before/` — the state-based UI at `af0c6ed`, before the restructure.
- `after/` — the hash-routed shell, list/detail pages and in-case tabs.
- `audit-after.json` — layout, type, tap-target, label, contrast and chrome audit
  across the same 30 combinations. The earlier rescue audit remains in
  `docs/ui-redesign-screenshots/audit-before.json`.
- `critique-after-1.json` / `critique-after-2.json` — two focused passes after
  the restructure: keyboard focus, rail labels, phone labels, one header action
  and reduced motion.

The dev-only `role-shot.html` harness writes a role-only sample token and a
theme before opening the real app. It is served by Vite middleware and is not
part of the production bundle. All data is synthetic; no ASYCUDA or ZRA
integration is involved.

## What changed

The shell is now a persistent 240px sidebar at 1280px and above, a 72px icon
rail from 768–1279px, and a single bottom bar below 768px. Top bar chrome is
limited to the page title/breadcrumb, case search, notification bell and account
menu. Dashboard, Cases, case detail, reviews, directory, guidance, requirements,
notifications, settings, status and check-in are distinct hash routes. Demo
controls moved into the Demo tools drawer; the prototype banner, chrome mode
pills, sample toolbar and case switcher are no longer rendered in the shell.

## Reproduce

```bash
pnpm --filter @zclear/web dev -- --host 127.0.0.1 --port 5173 --strictPort
node scripts/capture-ui.mjs before
node scripts/audit-ui.mjs before
# apply the restructure
node scripts/capture-ui.mjs after
node scripts/audit-ui.mjs after
CRITIQUE_LABEL=after-1 node scripts/critique-ui.mjs
CRITIQUE_LABEL=after-2 node scripts/critique-ui.mjs
pnpm verify:queue
```

`UI_BASE_URL`, `UI_SHOT_DIR`, `UI_AUDIT_OUT`, `UI_CRITIQUE_OUT`,
`UI_AUDIT_TARGET`, `UI_CRITIQUE_TARGET` and `UI_SHOT_TARGET` override the
defaults. The default target is `/#/`, so driver routes land on `/#/check-in`.

## Audit result

The after audit is clean in all 30 combinations: body text 15px, no text below
13px, no interactive target below 44px, no unlabelled icon button, no contrast
failure and no horizontal overflow. The desktop rail is 240px, the top bar is
56px, exactly one navigation model is present, and the removed chrome is absent
(`caseSwitcher: false`, `prototypeBanner: false`, `modePills: 0`).
`pnpm verify:queue` also passes for staff roles in all three themes with rows
inside the viewport.

Two extra audits cover staff flows on the same route matrix:

- `cases-audit/audit-after.json` — `/#/cases`: the table is hidden and phone
  cards are shown at 360px, five case tabs are absent, and there are no small
  targets or overflow failures.
- `detail-audit/audit-after.json` — `/#/cases/s1/overview`: all five case tabs
  are present, at least 44px tall, and free of contrast and overflow failures.
- `requirements-audit/audit-after.json` — `/#/requirements`: the screenshot
  harness uses sample tokens, so all roles see the labelled no-live-calls notice
  without small targets or horizontal overflow. The live manager and its
  permission boundary are covered by `App.spec.tsx`.
- `settings-audit/audit-after.json` — `/#/settings`: the agency setup links sit
  beside the profile panel without crowding the single-column phone layout.

## Two critique passes

Both passes independently checked all 30 combinations. Each found minimum text
13px, minimum tap target 44px, a visible keyboard focus outline, zero meaningful
animations under `prefers-reduced-motion`, visible rail labels at 1366px and a
single labelled bottom bar at 360px. Phone labels resolved to Home/My cases/Find
an agent/Notifications/Profile for importers, Home/Cases/Reviews/Notifications/
Profile for agency roles, Home/Cases/Agents/Requirements/Guidance for the admin
and Check-in alone for the driver. No issue was found in the second pass that
required another change.

## Bundle delta

Measured from clean production builds of `af0c6ed` (before) and this branch
(after), gzip totals:

| Asset | Before | After | Delta |
| --- | ---: | ---: | ---: |
| JS | 141.33 kB | 157.93 kB | +16.60 kB |
| CSS | 8.01 kB | 9.28 kB | +1.27 kB |
| HTML | 0.54 kB | 0.54 kB | 0.00 kB |
| **Total** | **149.88 kB** | **167.75 kB** | **+17.87 kB** |

The increase is `react-router-dom` plus the routed page/layout code and stays
below the `~40 kB` budget from the design plan.
