# Plate visual evidence

Two critique rounds were run against the dev harness at
`1366x768` and `390x844`, across Light, Dark and Cocoa Sky and Photo
Full/Dim/Off.

- `before/` and `before2/` — captures from the first pass. The computed-style
  audit found text in `.shell__content` sitting on the bare plate.
- `after/` — captures from the second pass after `.shell__content` received a
  glass surface and the focus rings were upgraded to two tokens.
- `plate-audit-after.json` — second-pass Chrome DevTools audit: 12 scenarios,
  0 failures. It checks that the layer exists, is `aria-hidden`, switches
  picture visibility with Photo Off, and that visible text has a panel
  ancestor.

**Limitation:** this session could not inspect image pixels, so these captures
are evidence that the DOM and computed styles are correct, not a human visual
sign-off. The full screenshot matrix is slow on this Windows host and only a
partial set was written. A human should review the plates at real device sizes
before release.

Reproduce:

```bash
pnpm --filter @zclear/web dev -- --host 127.0.0.1 --port 5173 --strictPort
node scripts/audit-plates.mjs after
node scripts/capture-plates.mjs after
```
