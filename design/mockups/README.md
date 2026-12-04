# Portlink UI mockups

Static, self-contained HTML design explorations for the Portlink (Z Clear)
front-end. Open each file directly in a browser — images are inlined, no build
or assets folder required. These are **design references**, not app code.

## Files

- **portlink-ops-themes.html** — Agent operations dashboard (visual-first:
  vehicle render as the centrepiece, stat tiles on the trailer, collapsible
  shipments list, honest "estimate / sample / manual record / no live GPS"
  labelling). Includes a theme switcher (swatches, top-right) with five themes
  aligned to `apps/web/src/styles/tokens.css`:
  - **Warm** — orange / kraft / cream
  - **Light** — `#f6f4f0` surface, `#c94318` primary
  - **Dark** — `#0d1117` canvas, blue/gray accents
  - **Cocoa** — cream + brown + ice-blue
  - **Login** — deep-teal sign-in world (`#0b2e33` + `#b8e3e9`)
- **portlink-importer-home.html** — Importer phone-first home (warm theme).

## Notes

- Image/media areas (truck stage, route map, cargo photos) stay light in every
  theme so the renders remain legible; app chrome follows the theme.
- Nothing here claims a live ZRA/ASYCUDA feed — all figures are labelled as
  agency-entered estimates or sample data.
