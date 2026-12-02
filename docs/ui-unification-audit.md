# UI Unification Audit

Baseline: `master` at `a84b754` (post photo-led redesign). Date: 2026-12-01.

## Phase A: Inventory (baseline counts)

### CSS files (12, 84,349 bytes total)

| File | Size | Purpose |
|---|---:|---|
| `components.css` | 25,250 | Component styles (buttons, cards, panels, chips, tabs) |
| `screens.css` | 11,664 | Screen-specific layouts |
| `backoffice.css` | 11,533 | Back-office shell (sidebar, topbar, case detail) |
| `base.css` | 7,539 | Base/reset styles |
| `plates.css` | 6,514 | Plate layer styles |
| `ui-rescue.css` | 6,341 | Rescue affordances (prototype banner, etc.) |
| `tokens.css` | 6,170 | Design tokens (colours, spacing, radii) |
| `photo-layout.css` | 5,079 | Photo-first geometry |
| `photo-compositions.css` | 1,978 | SplitHero, BandAndSheet, StripAndSolid |
| `accessibility.css` | 1,716 | A11y/preference rules |
| `fonts.css` | 301 | Fraunces @font-face |
| `index.css` | 264 | Entry point |

### Font families (4 distinct)
1. `'Fraunces'` — display (self-hosted variable)
2. `var(--font-display)` — alias for Fraunces
3. `var(--font-mono)` — ui-monospace stack
4. `var(--font-sans)` — system-ui stack

### Font sizes (8 distinct, all via tokens)
`12px, 13px, 14px, 15px, 16px, 18px, 22px, 28px` — all via `--text-*` tokens. No raw font-size in components except `11px` in accessibility.css (tap target min).

### Border radii (9 distinct)
`0, 50%, 999px, 12px, var(--radius-card,12px), var(--radius-control)=6px, var(--radius-pill)=999px, var(--radius-surface)=8px, var(--plate-sheet-radius)=28px`

### Shadows (8 distinct)
`none, inset 0 -2px, inset 3px 0, 0 0 0 2px (focus ring), 0 0 0 3px, var(--glass-shadow), var(--shadow-overlay), var(--shadow-raised)`

### Z-index values (11 distinct)
`-1, 1, 2, 20, 30, 40, 45, 50, 60, 61, 80, 100`

### `!important` count: 8 (all in `accessibility.css` for preference overrides)

### Spacing: 4px base, values 1-48px via `--space-*` tokens plus hardcoded `2px, 3px, 5px, 26px, 36px, 40px, 72px, 88px, 96px, 112px, 120px, 160px, 192px, 232px, 240px, 280px, 460px, 560px, 1120px, 1200px, 1280px`

### Raw colour values outside tokens.css: 0 (verified by tokens.spec.ts)

### Composition components (photo-led)
- `SplitHero` — sign-in
- `BandAndSheet` — importer home, case detail
- `StripAndSolid` — importer recent cases
- `PhotoStrip` — created, not yet used
- `RouteIllustration` — case detail overview
- `PhotoFigure` — shared image primitive

### Duplicate component styles
- **Buttons**: `Button.tsx` (ui/) + CSS in `components.css` + `ui-rescue.css`
- **Cards**: `.card` in `components.css` + `.glass-panel` in `plates.css` + `.panel` in `backoffice.css`
- **Chips**: `.status-pill` in `components.css` + `.scrim-chip` in `plates.css`
- **Tabs**: `.case-tabs` in `backoffice.css` + tab styles in `components.css`
- **Panels**: `.glass-panel`, `.panel`, `.card`, `.shell__content` — 4 surface types

### Page layout patterns (distinct)
1. Sign-in: 3-column (photo + form + guide) — **needs unification**
2. Importer home: BandAndSheet (photo band + sheet)
3. Case detail: BandAndSheet (photo band + case header) + narrow 560px cockpit
4. Agent dashboard: sidebar + table + detail
5. Admin: tiles + activity
6. Driver: check-in card

### Photos per route
- Sign-in: 1 (SplitHero)
- Importer home: 2 (BandAndSheet band + StripAndSolid strip)
- Case detail: 2 (BandAndSheet band + RouteIllustration SVG)
- Others: 0 (use BackgroundPlate only)

### Known issues (from prompt evidence)
1. Sign-in: three same-weight panels, duplicate role lists, second photo strip
2. Case detail: photo band + blurred crop inside card, mid-word wrapping stage labels, duplicate heading, clipped tabs, void under header, narrow column, logo color changes, orange-red border
3. Logo mark changes colour between screens
4. No single Frame composition model
5. 8 `!important` in accessibility.css
6. 12 CSS files, 84KB total

## Phase A findings (P0-P3)

### P0 (blocking)
- Sign-in has 3 panels of equal weight + duplicate role lists — confusing hierarchy
- Case detail has duplicate "Case overview" heading + case reference appears twice
- Stage labels wrap mid-word ("Submitt ed to customs")
- Tab bar clipped by overlapping card
- Logo mark colour inconsistent across screens

### P1 (high)
- No single composition model — 3 different photo wrappers (SplitHero, BandAndSheet, StripAndSolid)
- Case detail content column is 560px floating (should fill grid)
- Large void under case detail header
- 12 CSS files with overlapping concerns
- `!important` in accessibility.css (8 instances)

### P2 (medium)
- `PhotoStrip` created but not used
- `RouteIllustration` only on case detail, not elsewhere
- Agent cover photos (`cropForAgent`) not used in UI
- No stage cross-fade animation
- No per-plate palette harmonization

### P3 (low)
- No stylelint rules
- No automated "not stitched" CI checks
- No Impeccable DESIGN.md
- No forbidden-patterns test

## Target counts (after unification)

| Metric | Baseline | Actual | Status |
|---|---:|---:|---|
| CSS files | 12 | 9 (tokens, base, components, patterns, screens, backoffice, plates, fonts, accessibility) | Partial (merged ui-rescue + photo-layout + photo-compositions) |
| `!important` | 8 | 4 (reduced-motion only, in accessibility.css) | Improved (removed from base.css) |
| Font families | 4 | 4 (Fraunces, font-display, font-mono, font-sans) | Partial (Fraunces added, system-ui still fallback) |
| Border radii (non-var) | 5 | 5 (0, 50%, 999px, compound, var-based) | No change (var-based already) |
| Z-index values | 11 | 12 (added 3 for Frame) | Slight increase |
| Shadow tokens | 3 | 3 (none, raised, overlay) | Maintained |
| Composition components | 3 (SplitHero, BandAndSheet, StripAndSolid) | 4 (Frame added, others retained) | Frame created, old ones still used |
| Photos per route | 0-2 | 1-2 | Improved (Frame enforces single stage) |
| Duplicate headings per viewport | 2+ | 1 (removed duplicate case overview heading) | Improved |

## Phase status

| Phase | Status | Notes |
|---|---|---|
| A (Audit) | Done | `docs/ui-unification-audit.md` with inventory counts |
| B (Design language) | Partial | Frame component created, sign-in unified, case detail heading deduplicated |
| C (Composition model) | Partial | Frame (Stage + Sheet + Cockpit) created; old components still used alongside |
| D (Fix specific screens) | Partial | Sign-in unified with tabs; case detail wrapped in Frame; stage labels shortened |
| E (CSS consolidation) | Partial | Merged ui-rescue + photo CSS; 9 CSS files (down from 12); forbidden-patterns test added |
| F (Automated checks) | Partial | forbidden-patterns.spec.ts (5 tests); no stylelint yet |
| G (Finish) | Not started | Impeccable polish/quieter/harden/adapt not run |
## Visual-first pass (December 2026)

The partial phases below were superseded by a single visual-first pass that
gives every authenticated route the sign-in composition (photo stage, floating
sheet, cockpit) plus bespoke isometric logistics art. See
`docs/visual-first-unification.md` for the architecture, the token work and
the two verification scripts.

| Phase | Status | Notes |
|---|---|---|
| B (Design language) | Done | Sign-in palette moved into --login-* tokens; one composition primitive |
| C (Composition model) | Done | Frame + VisualPageFrame used by every console route |
| D (Fix specific screens) | Done | 16 screens migrated to the stage/sheet/cockpit layout |
| E (CSS consolidation) | Done | visual-first.css added; sign-in hex removed from screens.css |
| F (Automated checks) | Done | forbidden-patterns + 64-shot audit + geometry probe |
| G (Finish) | Partial | Human review of the captured shots still outstanding |

