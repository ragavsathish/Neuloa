# Ticket 02: Planning Mode, Active Knitting Mode, derived views & accessibility

Cites: `docs/plan/01-raglan-companion/plan.md`, `docs/plan/01-raglan-companion/spec.feature`,
`docs/plan/01-raglan-companion/affordances.yaml`,
`docs/wiki/pages/active-knitting-companion.md`.

## Scenarios satisfied

- Stash gram updates classify Pass, Tight, and Short accurately with intuitive coverage and stable input focus
- Planning Mode previews the full finished garment without altering the saved active row step
- Active Knitting Mode starts locked against accidental touches while keeping single-step controls active
- Destructive jumps require confirmation or undo and playback pauses cleanly at step 233
- Stepping and section jumps keep all derived views synchronized and cover every section
- Controls expose accessible names and states and the active-row marker stands out on every yarn color

## Deliverables

1. **Mode switcher (`Active Knitting` vs `Planning`)** with compact top chrome keeping
   garment preview, Current Row Inspector, and `−`/`+` steppers above the fold in Active
   Knitting Mode on both desktop and mobile viewports (preserving a compact `6m (68 cl)`
   pattern badge beside `Neuloa` on mobile, `P6`). Inactive mode panels and inactive
   confirmation banners must be strictly hidden from display and interaction (never
   leaking Planning stripe presets/sliders or empty confirm banners into Active Knitting
   Mode). Hide the Active Knitting touch-lock toggle while in Planning Mode so header
   state never contradicts editable Planning controls (`P1`).
2. **Planning Mode workspace:**
   - Full-garment finished stripe preview without altering `currentStep`.
   - Stripe presets (`10/2`, `8/2`, `6/2`), Main (`2–14`) and Stripe (`1–6`) sliders,
     stripe count summary, and clean-ending status.
   - Yarn Budget cards disclosing `4.2 m/g` calibration, displaying coverage bars
     (`0%` at `0 g`), updating in place without recreating input controls or dropping
     focus on multi-digit / decimal edits, binding numeric+unit pairs (`12.9 g`, `54 m`)
     so unit symbols never orphan onto a new line on `390 px` mobile (`P6`), and using
     compact vertical rhythm so Stripe Rhythm plus all 3 color cards (`Main`, `Stripe`,
     `Trim`) fit cleanly inside a `1280×800` laptop viewport (`P5`).
3. **Active Knitting Mode workspace:**
   - Locked by default: visually and programmatically disables timeline scrubber,
     playback, row-log jumping, and stripe mutations (and keeps Planning controls hidden
     while in Active Knitting Mode).
   - Generous (`≥44×44 px`) zero-shift `−` / `+` steppers anchored above the variable
     stitch breakdown grid; guarded `Reset` and `Finish` (confirmation before overwriting,
     plus single-click Undo); unlocked Row-by-Row Log section jumps (including `Neck`)
     jump directly and surface `Undo`; destructive confirmation and `Undo` banners never
     stack simultaneously; `Undo` includes an explicit dismiss control and auto-clears
     after a subsequent single step (`−`/`+`, `P3`); playback pauses at Step 233;
     monotonic phase numbering (`Phase 6` Left Sleeve & Cuff, `Phase 7` Right Sleeve &
     Cuff).
4. **Derived views & accessibility:**
   - Garment Flat Front View with high-contrast dual-tone active-row indicator (`≥3:1` on
     Main, Stripe, and Trim), collision-free Guides toggle (with `R Sleeve` / `L Sleeve`
     labels placed cleanly outside the outer edges of the knitted sleeves with clear visual
     separation from both the sleeve fabric AND the vertical `Length 28 cm (107 rows)`
     dimension line, toggled with `Guides`, `P2`/`P7`), and aligned sleeves. Hide the
     `Guides` control whenever the `Row-by-Row Log` tab is active (`P4`).
   - In-place gram inputs across `Main`, `Stripe`, and `Trim` preserve focus while typing
     and commit every edited role cleanly even when multiple gram fields are updated in
     rapid back-to-back sequence without an earlier field being dropped or overwritten by
     a subsequent sync (`P8`).
   - Row-by-Row Log with section jump buttons covering all 9 sections (`Neck`, `Yoke
     Flat`, `Yoke Round`, `Body`, `Hem`, `Left Sleeve`, `Left Cuff`, `Right Sleeve`,
     `Right Cuff`) and verified scroll-into-view that places the target step visibly
     inside the log container's viewport for every single section jump (never overshooting
     above or clipping below the visible scroll area).
   - Programmatic labels, ARIA roles/states, polite live announcements, keyboard shortcut
     safety (no `Space` hijack or modifier conflicts), zero missing-asset errors on initial
     load, and self-contained offline assets.
