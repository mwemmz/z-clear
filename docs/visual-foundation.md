# Visual foundation: photographic plates

Z Clear uses AI-generated **illustrations** of a generic Southern African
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

- `apps/web/src/plates/plates.ts` retains the generated scene registry and
  route-selection helpers for the photo asset tooling.
- `BackgroundPlate` renders only on `/sign-in` when no user is authenticated.
  It uses `picture`/`srcset` for AVIF → WebP → JPEG, the manifest focal point,
  a blurred placeholder and a directional scrim. Authenticated screens do not
  render or preload a plate.
- The sign-in page keeps its hero artwork. Authenticated frames and shipment
  summary panels use solid surfaces; corridor maps remain interactive
  OpenStreetMap content, not decorative backgrounds.
- Theme switching swaps plate sources without a flash; opacity transitions are
  removed under `prefers-reduced-motion`.

## Authenticated layout

Authenticated pages use solid surfaces rather than decorative photo bands.
`Frame` keeps the shared stage, cockpit and sheet structure, but photo display
is opt-in and off for authenticated pages; its compact cockpit sits inside a
solid card without a photo-band overlap. The desktop rail is fixed from the
viewport top, overlays the header, and fills the viewport. It is 72px wide at
tablet sizes and 232px on wide desktops; content reserves space beside it.
Phones keep the solid case sheet and pill navigation.

## Surfaces and focus

`GlassPanel` has three variants:

| Variant | Use |
|---|---|
| `glass` | General text panels, at least 90% effective opacity |
| `solid` | Tables, forms, invoices, payment capture, review comparisons |
| `scrim-chip` | Labels and status pills over sign-in artwork |

`backdrop-filter: blur(14px)` is only applied inside `@supports`, and is
disabled when `navigator.deviceMemory <= 4`, `hardwareConcurrency <= 4`,
`prefers-reduced-transparency` is set, or Photo is Dim/Off. Focus uses a
two-token ring: 2px inner surface colour plus 2px outer high-contrast colour.

## Sign-in backdrop setting

Settings → Profile → **Login backdrop** offers `Full`, `Dim`, `Off`, saved in
`localStorage` with try/catch. It controls the decorative plate behind the
sign-in content; the sign-in hero image remains visible. Authenticated screens
always use solid backgrounds. Automatic overrides are visible to the user:

| Condition | Effective setting |
|---|---|
| `forced-colors: active` | Off |
| `prefers-contrast: more` | Off |
| Save-Data | Off |
| `prefers-reduced-transparency: reduce` | Dim |

`Off` disables the plate picture and scrim; `Dim` steps hero down to ambient.
Reduced motion removes transitions.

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

## Runtime verification

The historical multi-route plate screenshots and geometry reports describe
the previous photo-first shell. They are not current expectations for
authenticated screens. Focused web tests now check that sign-in retains its
plate, authenticated routes omit it, and frame and shipment-summary panels do
not render decorative photos. Plate-generation and contrast checks continue
to validate the sign-in assets.

The photo-era browser and geometry reports should be refreshed before using
`pnpm plates:report` or `pnpm plates:verify` as current runtime evidence.

`node scripts/lighthouse-plates.mjs` runs mobile Lighthouse audits against the
production build and writes reports to `docs/lighthouse/`. Lighthouse numbers
are **not recorded yet**: the CLI install was too slow on this host, so
`lighthouse` is not a committed dependency and the harness is not part of CI.
Install it locally before running the script. The production bundle at this
commit is `627.98 kB` JS raw / `176.04 kB` gzip: `+0.43 kB` gzip against the
pre-rebuild baseline, well inside the `~15 kB` budget.
