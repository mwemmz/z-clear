# Visual-first unification

Status: implemented on `master` (December 2026). Supersedes the partial
Phases B-G in `docs/ui-unification-audit.md`.

## Goal

Every signed-in screen should read as the same product as the sign-in page:
a photographic stage, a floating sheet that overlaps it, and a cockpit holding
the one durable fact for that screen. Before this pass the sign-in screen was
the only route with that composition; the console still used flat page headers.

## Architecture

| Piece | File | Role |
|---|---|---|
| Stage + Sheet + Cockpit | `apps/web/src/photo/Frame.tsx` | The single composition primitive. Picks a PC/mobile crop for the viewport. |
| Page wrapper | `apps/web/src/visuals/VisualPageFrame.tsx` | Wraps secondary routes in `Frame` and supplies eyebrow, title, description, photo, status badges and actions. |
| Bespoke art | `apps/web/src/visuals/LogisticsVisuals.tsx` | Isometric parcel, docs folder, delivery truck and fleet thumbnails, drawn as SVG so they stay crisp and themable. |
| Visual layer | `apps/web/src/styles/visual-first.css` | Elevated rail, floating nav, `.page-frame` geometry, quick-action tiles, truck hero, corridor map, cargo card and stage banner. |

Rules kept from `docs/visual-foundation.md`:

- Imagery is decorative (`aria-hidden`); no text or controls are baked in.
- Text sits on a scrim or a solid sheet, never directly on a busy photo.
- `Real` / `Simulated` / `Mock` / `Roadmap` badges and the photo disclosure
  remain visible. The visual pass changes layout only, not claims.
- No API or route contract changed.

Sign-in stays outside the shell by design: it is the one screen that owns the
stage outright (`login-home` markup in `screens.css`), which is what every
console route now echoes rather than copies.

## Token work

The sign-in palette used to be inline hex in `screens.css`. It now lives as
`--login-*` tokens in `tokens.css`, so:

- `forbidden-patterns.spec.ts` (no raw hex outside `tokens.css`) passes.
- The entry screen's teal world is declared once and cannot drift per rule.
- `--radius-card` is defined explicitly instead of only as a fallback.

## Verification

Two scripts make the result checkable without eyeballing screenshots.

```powershell
# 17 screens x 2 themes x 2 viewports = 68 captures + objective checks
node scripts/audit-visual-first.mjs round1

# Confirms each authenticated route has one .frame, a cockpit and a 24px sheet overlap
node scripts/probe-frame-geometry.mjs
```

`scripts/audit-visual-first.mjs` fails a screen when the document overflows
horizontally by more than 2px, renders fewer than 40 characters of text, or
logs a console/page error. Output goes to
`docs/ui-redesign-screenshots/visual-first/<round>/`.

Latest run: **68/68 clean** — no horizontal overflow, no console errors, all
17 screens render real content in light and dark, at 1440x900 and 390x844.
`scripts/probe-frame-geometry.mjs` reports exactly one `.frame`, one cockpit
and a 24px overlap on every authenticated route at both widths.

Because the reviewing model cannot read images, these screenshots were judged
by DOM text volume, overflow measurements and geometry probes rather than by
looking at the pixels. The captures are kept as evidence for a human reviewer.
