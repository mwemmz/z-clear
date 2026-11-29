# UI rescue screenshots

Before/after evidence for the Phase 1 UI rescue. Every synthetic role was
captured in Light, Dark and Cocoa Sky at 1366x728 and 360x800.

- `before/` — unmodified Phase 1 build (`226cee9`).
- `after/` — the rescued shell.
- `manifest.json` — the 30 screenshot pairs, the harness URL and the diagnostics
  files. The earlier design-gallery manifest is kept as
  `manifest-design-gallery.json`.
- `audit-before.json` / `audit-after.json` — pass 1 layout, type, tap-target,
  label, contrast and chrome audit.
- `critique-after.json` — pass 2 keyboard-focus, raised phone action, reduced
  motion, rail-label and Cocoa Sky token checks.

The dev-only `role-shot.html` harness sets a synthetic sample token and theme,
then opens the real app. It is served only by Vite dev middleware. At the time
of this pass no production router or ZRA/ASYCUDA integration was added; hash
routing arrived later in the back-office restructure documented in
`docs/backoffice-screenshots`. All data is synthetic.

## How to reproduce

```bash
pnpm --filter @zclear/web dev -- --host 127.0.0.1 --port 5173 --strictPort
node scripts/capture-ui.mjs before
node scripts/audit-ui.mjs before
# apply the rescue build to the dev server
node scripts/audit-ui.mjs after
node scripts/critique-ui.mjs
node scripts/capture-ui.mjs after
```

The `before` set was captured from a clean detached worktree at `226cee9` to
avoid mixing pre- and post-edit evidence. These commands describe that history:
the visual scripts now default to `docs/backoffice-screenshots`, so reproducing
this folder requires the `UI_SHOT_DIR`, `UI_AUDIT_OUT` and `UI_CRITIQUE_OUT`
overrides.

## What the two critique passes checked

1. **Broad audit.** Zero text below 13px, zero interactive targets below 44px,
   no unlabelled icon buttons, no WCAG AA contrast failures, one brand, no
   duplicated navigation, no "Points & referrals" in primary chrome, one case
   switcher, one dismissible prototype banner, four explanatory mode pills, a
   Status-and-limits page, a 192px labelled rail at 1366 and a phone bar with no
   rail at 360.
2. **Targeted critique.** A real Tab keypress produces a visible focus outline;
   the centre phone action is raised above the other four items; reduced motion
   leaves zero meaningful animations; Cocoa Sky uses `--accent-fill: #bfd9ec`
   with `--on-accent-fill: #3b2a20`; rail labels are visible at 1366 and hidden
   at 360.

The original component-gallery captures and their animation sampling notes are
no longer the primary evidence for this rescue; they remain in
`manifest-design-gallery.json`.
