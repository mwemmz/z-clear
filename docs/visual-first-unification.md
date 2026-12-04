# Visual-first unification

Status: shared shell retained; authenticated photo backgrounds subsequently
removed.

## Goal

Every signed-in screen shares one shell and frame structure, but uses solid
surfaces. Decorative background imagery is reserved for the sign-in screen.
The left navigation rail begins at the viewport top and overlays the header.

## Architecture

| Piece | File | Role |
|---|---|---|
| Stage + Sheet + Cockpit | `apps/web/src/photo/Frame.tsx` | Shared composition primitive; authenticated pages use its solid, compact stage. Photo display is opt-in. |
| Page wrapper | `apps/web/src/visuals/VisualPageFrame.tsx` | Wraps secondary routes in `Frame` and supplies eyebrow, title, description, photo, status badges and actions. |
| Bespoke art | `apps/web/src/visuals/LogisticsVisuals.tsx` | Isometric parcel, docs folder, delivery truck, fleet thumbnails and shipment summaries. |
| Visual layer | `apps/web/src/styles/visual-first.css` | Elevated rail, solid quick-action and shipment cards, corridor map and stage banner. |

Current rules:

- Only the sign-in screen renders background photographs.
- Authenticated frame and shipment-summary content uses inset solid panels.
- OpenStreetMap route maps remain map content, not decorative backgrounds.
- `Real` / `Simulated` / `Mock` / `Roadmap` badges and the photo disclosure
  remain visible. The visual pass changes layout only, not claims.
- No API or route contract changed.

Sign-in stays outside the shell by design and retains its hero image and
optional backdrop plate (`login-home` markup in `screens.css`).

## Token work

The sign-in palette used to be inline hex in `screens.css`. It now lives as
`--login-*` tokens in `tokens.css`, so:

- `forbidden-patterns.spec.ts` (no raw hex outside `tokens.css`) passes.
- The entry screen's teal world is declared once and cannot drift per rule.
- `--radius-card` is defined explicitly instead of only as a fallback.

## Verification

Focused web tests cover the sign-in backdrop, photo-free authenticated frame,
and solid shipment-summary panels. Browser checks at desktop, tablet and phone
widths verify that the rail starts at the viewport top and that the document
does not overflow horizontally.

The photo-first audit results from the original implementation are historical
and should not be used as current geometry expectations.
