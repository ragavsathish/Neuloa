# Decisions: slice 01-raglan-companion

A decision selects one branch and prunes the rest (`docs/wow/way-of-working.md` §6).

## D1: Slice 01 models Lille Stribe 6m as data configuration; parametric sizes & stash catalog move to Slice 02

Per operator decision (2026-12-30, resolving `Q1`), Slice 01 keeps the exact Filcolana
*Lille Stribe* Size 6m (`6 mån / 68 cl`) garment geometry as a data-driven configuration
so that the pinned prototype (`raw/sources/2026-12-30-lille-stribe-6m-prototype.html`)
serves as a direct numerical oracle (`233` steps, `22,124` stitches, `~81.5 g`) per
`docs/wow/from-prototype.md`. *Pruned from Slice 01:* arbitrary size/ease calculators
and the 36-entry home Yarn Stash Inventory manager (both become Slice 02).

## D2: Planning Mode and Active Knitting Mode are separated; touch lock covers all pattern-mutating controls

Per operator decision (2026-12-30, resolving `Q8` from `UX-01`, `UX-03`, `UX-05`, `UX-06`,
`UX-07`, `UX-12`), Neuloa separates **Planning Mode** (full-garment stripe preview without
altering `currentStep`, stripe ratio editing, in-place yarn budget editing) from **Active
Knitting Mode** (compact header keeping garment view + Row Inspector + zero-shift `−`/`+`
above the fold, touch lock enabled by default disabling scrubber, playback, row-log
jumping, and stripe mutations, plus confirmation or immediate undo on `Reset`/`Finish`).
*Pruned:* single-screen layout where stripe presets stay clickable while locked and
Step 1 offers no full-garment stripe preview.

## D3: Self-contained offline runtime with validated durable persistence

Per `Q10` and `UX-02`/`UX-20`, Slice 01 runs self-contained with zero runtime external
dependency failures, persists session state reliably across reloads, validates/clamps
loaded values strictly, and warns explicitly if persistence is unavailable. *Pruned:*
silent `catch {}` persistence failure inside third-party embeds and external runtime asset
blocking.

## D4: Preserve prototype's 233-step & 4.2 m/g baseline math while disclosing assumptions and fixing coverage inversion

To preserve exact numerical oracle parity with the pinned prototype on Slice 01, the
baseline stitch count (`233` steps, `22,124` sts), stitch consumption (`0.0155` / `0.0150
m/st`), and Arwetta meterage (`4.2 m/g`) remain the calibrated defaults—while explicitly
disclosing `4.2 m/g` on screen (`UX-10`) and inverting the misleading budget bar into a
clear coverage bar (`onHand / safeNeed`, `0%` at `0 g`, `UX-15`). *Pruned for Slice 01:*
custom per-role meterage selectors, cast-on/bind-off/tail trim additions, and Step 234
dedicated Finishing phase (kept open in `Q2`, `Q3`, `Q4`, `Q9` for Slice 02).

## D5: Preserve prototype clean-ending color check (`lastColor == main`) while removing false hardcoded `±2` advice

Slice 01 matches the prototype's clean-ending pass/warn verdicts (`10/2` passes both Body
and Sleeves; `8/2` warns on Sleeves) for oracle parity, while removing the mathematically
wrong hardcoded `"adjust by ±2 rounds"` message (`UX-09`). Requiring a `≥2`-row Main
buffer and editable body/sleeve round counts stays open in `Q7` for Slice 02.

## D6: Cycle 01 findings folded back before Cycle 02 (2026-12-30)

Cycle 01 (`source_commit` `5a034a04659f7be4881d82f376bee1af687c2c7b`) passed the ratifying
gate (`12/12` builder tests, live domain probe green) and scored **`10/12`** under
independent different-model black-box grading (`harness/cycles/01/scores.json`). Two UI
defects and three spec/instrument clarifications were folded back before Cycle 02 while
holding the 12-item checklist denominator fixed:

1. **Inactive mode & banner hiding (`01-008` fail):** Inactive Planning panels and
   inactive confirmation banners leaked visually into Active Locked Mode, leaving stripe
   presets/sliders clickable and pushing the mobile garment view far below the fold.
   `affordances.yaml` and `ticket-02` now require inactive mode panels and banners to be
   strictly hidden from both visual display and interaction.
2. **Row-by-Row Log viewport scroll alignment (`01-010` fail):** Section jumps overshot
   the log viewport on 7 of 9 sections, leaving the target row above the visible scroll
   area. `affordances.yaml` and `ticket-02` now require every section jump to land the
   target row visibly inside the log container's viewport.
3. **API split & probe transport:** Added `ReadConstructionSteps` (`GET /api/steps`)
   beside compact `ReadSimulationState` (`GET /api/state`) in `affordances.yaml`, and
   updated `harness/probe.sh` to read `/api/state` via standard input rather than a
   command-line argument (preventing OS argument-length limits on full payloads).
4. **Monotonic sleeve phase numbering & straddling-stripe count:** Adopted monotonic phase
   numbering (`Phase 6` Left Sleeve & Cuff, `Phase 7` Right Sleeve & Cuff) per `UX-18`,
   and documented the straddling-stripe count rule in
   `docs/wiki/pages/stripe-rhythm-and-yarn-budget.md` so contrast stripes starting at or
   continuing into round 1 of Body/Sleeves are counted consistently. *Pruned:* altering
   existing `@item-01-001`..`@item-01-012` scenario lines (kept intact so Cycle 02 diffs
   cleanly against Cycle 01 on the same 12 shared items).

## D7: Cycle 02 Contact Sheet perceptual findings (`P1`–`P6`) folded back before Cycle 03 (2026-12-30)

Cycle 02 (`source_commit` `5c923522dd6d46fdf691c9b0fff3aa8223bf841d`) scored **`12/12`**
under independent different-model black-box grading (`harness/cycles/02/scores.json`,
`+2` repaired vs. Cycle 01, `0` regressed). A 10-frame visual Contact Sheet inspection
(`raw/sources/2026-12-30-cycle-02-contact-sheet-audit.md`) then surfaced 6 perceptual UX
polish findings (`P1`–`P6`) plus one builder spec-gap (`SPEC-GAP-01`). Per operator
direction, all 6 perceptual findings are folded into `affordances.yaml` and `ticket-02`
before running Cycle 03 while keeping the 12-item checklist denominator fixed:

- **P1:** Hide the Active Knitting touch-lock toggle while in Planning Mode so header
  state never contradicts editable Planning stripe/stash controls.
- **P2 & P4:** Place `R Sleeve` / `L Sleeve` labels cleanly outside the knitted sleeve
  edges tied to `Guides`, and hide the `Guides` toggle whenever `Row-by-Row Log` is open.
- **P3 & SPEC-GAP-01:** Never stack destructive confirmation and `Undo` banners at the
  same time; give `Undo` an explicit dismiss control and auto-clear it on a subsequent
  single step (`−`/`+`); unlocked section jumps (including `Neck`) jump immediately with
  `Undo`, while `Reset`/`Finish` require confirmation.
- **P5 & P6:** Tighten Planning Mode vertical padding so Stripe Rhythm + all 3 Yarn
  Budget cards fit cleanly on `1280×800`, bind numeric+unit pairs (`12.9 g`) against
  orphan unit wraps on `390 px` mobile, and retain a compact `6m (68 cl)` pattern badge
  on mobile. *Pruned:* adding new scenarios to `spec.feature` (kept at 12 items so Cycle
  03 diffs cleanly against Cycle 02 on the identical denominator).

## D8: Cycle 03 accepted and promoted into `impl/` (2026-12-30)

Cycle 03 (`source_commit` `6b55400cddcdcf43d5643cceb933679d9c970c9e`) passed the ratifying
gate (`./harness/verify.sh`), scored **`12/12`** under independent different-model
black-box grading (`harness/cycles/03/scores.json`), and closed all six visual Contact
Sheet findings (`P1`–`P6`). Per explicit operator acceptance (2026-12-30), Cycle 03 was
promoted into `impl/` as the current accepted build product for Slice 01 (remaining
disposable on future clean-room regenerations via `./harness/fence.sh`).
