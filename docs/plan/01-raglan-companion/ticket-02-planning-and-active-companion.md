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
5. **Nordic Knitwear Atelier Visual Craft & Responsive Ergonomics (`UX2-01`–`UX2-12`):**
   - **Zero horizontal clipping on narrow viewports (`UX2-01`):** Row-by-Row Log and every
     card/panel must stay strictly within viewport width on `375 px`, `390 px`, `768 px`,
     and `900 px` viewports without clipping `+ Next Row`, section jumps, or instructions.
   - **Sticky header & fixed mode-bar position (`UX2-02`):** Keep the top navigation header
     truly sticky on vertical scroll (never broken by root clipping) and anchor the mode
     switcher horizontally so hiding Touch Lock in Planning/Stash/Projects never shifts the
     mode tabs sideways.
   - **True flat-lay garment silhouette (`UX2-03`):** Render *Lille Stribe* 6m in honest
     boxy baby-sweater proportions (`~0.92` flat width-to-height), centered cleanly with a
     unified continuous raglan shoulder flowing seamlessly into tapered sleeves—zero
     detached sleeve polygons and zero hollow ghost triangles above finished sleeves.
   - **Instruction-first mobile/tablet Active Knitting & `>= 44 px` targets (`UX2-05`,
     `UX2-08`, `UX2-10`, `UX2-12`):** Keep two-column layout down to `~740 px` (so `768–900 px`
     tablets and embedded frames stay two-column without pushing controls below the fold).
     On phones (`<= 740 px`), display the Current Row Inspector first (hero row number,
     arm's-length `16–18 px` primary instruction, `EN / SE / Both` toggle) ahead of a
     compact/collapsible garment preview, and pin a sticky bottom thumb stepper bar (`−` /
     `+ Next Row`). Collapse the locked Timeline into a single quiet progress/unlock strip
     until unlocked, render Reset confirmation near the Reset action, and keep all
     interactive controls `>= 44 px` tall with zero raw system emoji or unstyled OS controls.
   - **De-boxed editorial calm & Planning pill detox (`UX2-06`, `UX2-09`, `UX2-11`):** Follow
     `docs/plan/tokens.json` (muted Sage Moss / Warm Ochre / Terracotta status hues,
     editorial serif headings + hero step counter, calm weights banning `800`, generous card
     padding and whisper hairlines instead of 4-layer nested boxes). In Planning Mode,
     eliminate redundant badge stacks (show one crisp status signal per role + subtle inline
     warning only on gauge mismatch or unverified weight, never duplicating the selector
     label beneath the selector), stack the yarn selector cleanly above/beside grams on
     mobile so names never truncate at `168 px`, and indicate clearly when manual grams
     override a linked stash yarn's weight.
   - **Smooth initial load (`UX2-07`):** Reserve layout geometry and show a quiet loading
     state rather than flashing an empty diagram box and fake `Row 1 / 233` copy while
     saved session state initializes.

