# Visual foundation: photographic plates

Portlink uses AI-generated **illustrations** of a generic Southern African
freight and customs corridor as a decorative foundation behind the product UI.
They are not real locations, not live imagery, not camera/GPS feeds and not
ZRA or ASYCUDA material. The generation model was **not recorded** with the
supplied files, so no provider or model name is claimed here.

## Contract

1. The photo is a foundation only. Real text, icons and controls are never
   baked into an image; they always live on a surface layer
   (`photo -> scrim -> panel`). The only exception is one sign-in display
   headline, which is checked at ≥7:1.
2. Readability beats beauty. Hero screens show the plate prominently; dense
   screens use a heavily scrimmed ambient plate or no plate with solid panels.
   Text is never shrunk or thinned to fit.
3. Every plate is decorative (`aria-hidden="true"`), fixed behind the app at
   `100dvh`, with no `background-attachment: fixed`, parallax or video.

## Source pipeline

- Expected sources: `design/plates-src/{theme}_{scene}_{pc|mobile}.jpg`, with
  themes `light`, `dark`, `cocoa` and scenes `1-signin`, `2-dashboard`,
  `3-route`, `4-documents`, `5-checkin`, `6-empty`, `7-success`.
- The 14 supplied originals are copied into `design/plates-src/originals/`;
  `photos/` is left untouched. The reviewed mapping is
  `design/plates-src/source-map.json`; `design/plates-src/ORIGINS.md` explains
  why the earlier filename-based pairing was replaced. Landscape originals are
  PC-only and portrait originals are mobile-only.
- `pnpm plates:build` derives the three theme variants with a deterministic
  grade, then emits AVIF → WebP → JPEG at PC widths `1280/1920/2560` and mobile
  `750/1080/1440` into `apps/web/public/backgrounds/{theme}/`.
- It writes `apps/web/src/plates/plates.manifest.json` (full, CI-facing) and
  `apps/web/src/plates/plates.runtime.json` (slim, bundled into the client).
  The full manifest records sources, width lists, a ~20px blurred data-URI
  placeholder, dominant colour, mean/p05/p95/RMS luminance for each declared
  zone, subject-zone original-vs-graded visibility ratios, focal point, subject
  scrim strengths, and per-variant bytes.
- Missing originals produce a calm token-gradient placeholder instead of a
  broken build; provenance is marked in the manifest.
- Largest served variant budgets: **300 KB PC** at 2560w and **150 KB mobile**
  at 1440w. Builds fail rather than silently exceed them.
- Grades are explicit and versioned in the manifest: light is a 12% exposure
  lift with slightly cool/teal glazes and lower contrast; dark is a 10%
  reduction with deep-blue shadows and protected highlights; cocoa stays within
  1% of the original with warm and pale-blue lifts so the powder-blue sky
  survives. No grade may erase the photographic subject.
- `pnpm plates:check` verifies source mapping completeness, orientation
  (PC aspect ratio ≥1.5, mobile ≤0.65), subject-zone visibility, variants and
  budgets against the manifest without re-encoding. Both commands run in CI and
  write `docs/plate-visibility-report.md`. Worst case: hero 0.662, ambient
  0.558, dense 0.438 of original RMS, all above their gates.
- `pnpm plates:contact` writes `docs/plate-contact-sheet.jpg`, a labelled
  review sheet of every theme, scene and viewport class.

## Runtime system

- `apps/web/src/plates/plates.ts` maps route, role and state to a scene,
  intensity and band. Importer home, sign-in, driver check-in and every case
  tab use a corridor plate; case payments/settings use a 160px compact band;
  dense back-office routes use a 176px dashboard strip with solid panels;
  global settings uses the compact band. `setPlateState()` allows one-screen
  empty/success overrides (`6-empty`, `7-success`).
- `BackgroundPlate` is mounted once inside `AppRoutes` so it covers sign-in
  and the authenticated shell. It uses `picture`/`srcset` for AVIF → WebP →
  JPEG, `object-fit: cover`, the manifest focal point, a blurred placeholder
  underneath and one directional scrim above. On PC the scrim is strongest
  across the left 0–55% and fades to the light subject wash by 70%; on mobile
  it is strongest across the top 35% and bottom 15%, with a light middle. The
  first route plate is preloaded; swaps are lazy. A load error or Photo Off
  falls back to the token gradient.
- Theme switching swaps plate sources without a flash; opacity transitions are
  removed under `prefers-reduced-motion`.
- Plate layer uses `html` background so it is not hidden by an opaque `body`.

## Photo-first layout

`styles/photo-layout.css` is imported last so it resolves the legacy
shell/rail cascade. The photo owns a top band: `clamp(280px, 44vh, 460px)` for
hero/ambient routes, `160px` for compact payments/settings, and `176px` for
dense strips. On phones the hero band is `44vh`.

Case work is capped at a `560px` cockpit inside a `1120px` content shell,
leaving roughly 35% of the wide layout panel-free. The active case panel lifts
`40px` into the band. At `>=80rem` the navigation rail floats `16px` from the
viewport edges and is `232px` wide. On phones, the case sheet is solid from
`44vh` with `28px` top corners and the bottom navigation becomes a pill.

## Surfaces and focus

`GlassPanel` has three variants:

| Variant | Use |
|---|---|
| `glass` | General text panels, at least 90% effective opacity |
| `solid` | Tables, forms, invoices, payment capture, review comparisons |
| `scrim-chip` | Labels, chips and status pills over a plate |

`backdrop-filter: blur(14px)` is only applied inside `@supports`, and is
disabled when `navigator.deviceMemory <= 4`, `hardwareConcurrency <= 4`,
`prefers-reduced-transparency` is set, or Photo is Dim/Off. Focus uses a
two-token ring: 2px inner surface colour plus 2px outer high-contrast colour.

## Photo backgrounds setting

Settings → Profile → **Photo backgrounds** offers `Full`, `Dim`, `Off`, saved
in `localStorage` with try/catch. Automatic overrides are visible to the user:

| Condition | Effective setting |
|---|---|
| `forced-colors: active` | Off |
| `prefers-contrast: more` | Off |
| Save-Data | Off |
| `prefers-reduced-transparency: reduce` | Dim |

`Off` disables the picture and scrim; `Dim` steps hero down to ambient and
ambient down to dense. Reduced motion removes transitions.

## Contrast automation

`pnpm plates:contrast` composites the strong end of `--plate-scrim-textzone`
and the panel opacity over each plate zone's p05/p95 luminance, checks
body/muted/link/chip at 4.5:1, icons at 3:1 and the sign-in display headline
at 7:1, and writes `docs/plate-contrast-report.md`. It fails CI and records
suggested minimums in the full manifest. `--plate-scrim-subject` is the light
end of the gradient and is checked separately by `pnpm plates:check`. Current
result: **213 regions, 0 failures**; the cocoa headline needs
`--text-on-plate: #1f1610` and the dark text zone needs a 0.67 scrim to clear
7:1 over the graded sky. Uniform 0.74–0.92 scrims have been removed.

## Browser audit

`node scripts/audit-plates-playwright.mjs <round>` runs while the Vite dev
server is up. It visits sign-in, importer, agent, admin and driver across all
three themes, Photo Full/Dim/Off and the required `1366x768`, `1920x1080` and
`390x844` viewports. For each case it saves a screenshot, runs axe-core, and
checks that the plate is `aria-hidden`, that Photo Off hides both picture and
scrim, that the double focus ring is present, and that visible text has a panel
ancestor. The final round is `pnpm plates:matrix`, writing to
`docs/ui-redesign-screenshots/plates/final/`. This is a dev-only harness and
does not add a production route. It also checks that the computed `body`
background stays transparent; an opaque `body` background hides the fixed
negative-z-index plate. Latest run: **135 scenarios, 0 failures, 0 axe
violations**.

`pnpm plates:geometry` runs a focused Playwright probe against the same harness.
It checks the 0.67/0.16 scrim tokens and their directional stops, the PC
subject/panel-free zone, the declared `-40px` case-panel overlap, mobile
hero/compact/strip band heights, the `44vh` sheet with `28px` corners, the pill
nav position and axe colour contrast. Latest run: **9 scenarios, 0 failures**.

`pnpm plates:report` combines the plate, contrast, browser and bundle evidence
into `docs/photo-redesign-verification.md` and fails if any gate regresses.
`pnpm plates:verify` runs the full chain after a production build.

`node scripts/lighthouse-plates.mjs` runs mobile Lighthouse audits against the
production build and writes reports to `docs/lighthouse/`. Lighthouse numbers
are **not recorded yet**: the CLI install was too slow on this host, so
`lighthouse` is not a committed dependency and the harness is not part of CI.
Install it locally before running the script. The production bundle at this
commit is `627.98 kB` JS raw / `176.04 kB` gzip: `+0.43 kB` gzip against the
pre-rebuild baseline, well inside the `~15 kB` budget.
