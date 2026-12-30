# Active knitting companion and ergonomics

How a knitter interacts with a garment simulation while planning from stash and while
actively knitting—often on a handheld device at the sofa—without losing their place or
triggering accidental mutations.

Cites: `docs/wiki/index.md`, [Garment and raglan model](garment-and-raglan-model.md),
[Stripe rhythm and yarn budget](stripe-rhythm-and-yarn-budget.md).

---

## 1. One step timeline, three derived views (`U`)

Just as a garment's construction phases are coupled mathematically, every user-facing view
of active knitting is a derived projection of the same ordered step list and current step
pointer (`1..N`):[^views]

1. **Garment visualization (Flat Front View):** Renders the ghost silhouette and all
   knitted rows up to the current step (or the full finished garment in Planning Mode),
   highlighting the active row with high-contrast visual cues, showing stitch fabric type
   (stockinette vs. rolled edge) and raglan lines, with toggleable dimension and keyhole
   guides positioned cleanly outside the sleeves.[^viz]
2. **Current Row Inspector:** Shows the active step's section title, working mode
   (`Flat · WS`, `Flat · RS`, `In the Round`, `RS · Turn at End`, `WS · In Round`), color
   role and stripe position, needle size and fabric type, change alerts, instruction text,
   and phase-specific stitch breakdown.[^insp]
3. **Row-by-Row Log:** Lists every step from cast-on to finishing with quick section-jump
   navigation (`Neck`, `Yoke Flat`, `Yoke Rnd`, `Body`, `Hem`, `Left Sleeve`, `Left Cuff`,
   `Right Sleeve`, `Right Cuff`) and automatically scrolls the active step into view.[^log]

[^views]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 1290–1295 (`rebuildAll`); `raw/ux-goldens/2026-12-30-lille-stribe-desktop-top.png`; `raw/ux-goldens/2026-12-30-lille-stribe-desktop-lower.png`.
[^viz]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 738–991; `raw/sources/2026-12-30-usability-audit.md`, `UX-12`, `UX-14`, `UX-16`.
[^insp]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 1031–1139; `raw/ux-goldens/2026-12-30-lille-stribe-desktop-lower.png`.
[^log]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 1140–1181; `raw/sources/2026-12-30-usability-audit.md`, `UX-08`, `UX-18`.

---

## 2. Two modes: Planning Mode vs. Active Knitting Mode (`U`)

The prototype usability audit demonstrated that combining stripe/stash editing with sofa
row-stepping on one flat screen creates two opposing failures: at Step 1 there is no
full-garment stripe preview for planning (`UX-12`), while during active knitting sticky
header presets and sidebar sliders bypass the touch lock (`UX-06`) and push the active row
inspector below the fold (`UX-03`).[^modes]

Neuloa separates the workflow cleanly into two modes over the same underlying model:[^modes]

- **Planning Mode:** Shows a full-garment stripe preview without altering the knitter's
  saved active row step, exposes stripe ratio presets/sliders, clean-ending validation,
  and yarn stash/budget inputs (updating live without ever destroying input focus or
  dismissing keyboards, `UX-01`), and clearly states the yarn meterage calibration (`m/g`)
  and coverage progress (`onHand / safeNeed`, `UX-10`, `UX-15`).
- **Active Knitting Mode:** Keeps compact top chrome so the garment view, Current Row
  Inspector, and `−`/`+` steppers are immediately usable above the fold on both laptop and
  mobile viewports (`UX-03`). Pattern-mutating controls are locked out while knitting.

[^modes]: `raw/sources/2026-12-30-usability-audit.md`, `UX-01`, `UX-03`, `UX-06`, `UX-10`, `UX-12`, `UX-15`, and §4 `Q8`.

---

## 3. Accidental-touch protection: comprehensive lock + zero-shift steppers + guarded resets (`U`)

Surveyed open-source row counters omit accidental-touch protection, yet real sofa knitting
on a handheld screen makes stray touches a constant hazard.[^ergo-gap]

- **Locked by default in Active Knitting Mode:** The timeline scrubber, Play/Pause
  animation, Reset, Finish, Row-by-Row Log jumping, and pattern-mutating stripe controls
  are **disabled both visually and functionally while locked**, with a clear `LOCKED` /
  `UNLOCKED` state indicator and toggle.[^lock]
- **Always-active `−` / `+` steppers:** Generously sized single-step backward and forward
  controls sit directly beside the active row instruction and remain enabled whether the
  scrubber is locked or unlocked.
- **Zero-shift control anchoring:** The `−` / `+` steppers sit above variable-height
  breakdown content with consistent spacing so they never jump under the knitter's thumb
  when stepping between phases.[^zero-shift]
- **Guarded destructive actions:** Resetting to Step 1 or jumping to Finish requires explicit
  confirmation or offers immediate single-action undo, and playback at the final step
  pauses rather than silently restarting at Step 1.[^guard]

[^ergo-gap]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Ecosystem Fragmentation and Capability Comparison" and § "Capability Gaps...", gap 4.
[^lock]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 380, 993–1030; `raw/sources/2026-12-30-usability-audit.md`, `UX-05`, `UX-06`.
[^zero-shift]: `raw/sources/2026-12-30-usability-audit.md`, §3 "What Works Well" #1; `raw/ux-goldens/2026-12-30-lille-stribe-desktop-lower.png`.
[^guard]: `raw/sources/2026-12-30-usability-audit.md`, `UX-07`.

---

## 4. Transition alerts, phase breakdowns, accessibility, and continuity (`U` / `S`)

- **Transition alerts (`U`):** Whenever a step introduces a yarn color change or needle
  size change compared to the immediately preceding step, the inspector raises an explicit
  change badge (`COLOR`, needle size) without clipping the section heading.[^alerts]
- **Phase-specific stitch breakdown (`U`):** Adapts to the active phase (Neck/Hem/Cuff
  totals, 5-section Yoke breakdown, Body + held sleeves + underarm cast-on, Sleeve active
  count + decreases done).[^breakdown]
- **Accessible & contrast-safe (`U`):** Every interactive control carries a programmatic
  label and accessible state; row changes announce cleanly; and the active-row marker
  maintains clear contrast against every yarn color (not hue alone).[^a11y]
- **Bilingual instructions & abbreviations (`S`):** The first configuration renders
  English instructions alongside Swedish pattern phrasing (`SE: ...`) and a quick-reference
  abbreviation legend (`rm`, `am`, `ölh`, `ölv`, `ödhpt`, `vändmaska`).[^lang]
- **Validated session continuity (`U`):** Active progress (`currentStep`), lock state,
  mode, stripe rhythm (`mainRows`, `stripeRows`), and on-hand yarn amounts persist across
  sessions with strict range validation on load and an explicit notice if storage is
  unavailable.[^persist]

[^alerts]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 454–455; `raw/sources/2026-12-30-usability-audit.md`, `UX-13`.
[^breakdown]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 1031–1139.
[^a11y]: `raw/sources/2026-12-30-usability-audit.md`, `UX-04`, `UX-14`, `UX-17`.
[^lang]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 475–483; `raw/ux-goldens/2026-12-30-lille-stribe-desktop-lower.png`.
[^persist]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 377–419; `raw/sources/2026-12-30-usability-audit.md`, `UX-02`.
