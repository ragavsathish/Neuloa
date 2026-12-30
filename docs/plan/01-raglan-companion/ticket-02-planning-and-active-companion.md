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
   Knitting Mode on both desktop and mobile viewports.
2. **Planning Mode workspace:**
   - Full-garment finished stripe preview without altering `currentStep`.
   - Stripe presets (`10/2`, `8/2`, `6/2`), Main (`2–14`) and Stripe (`1–6`) sliders,
     stripe count summary, and clean-ending status.
   - Yarn Budget cards disclosing `4.2 m/g` calibration, displaying coverage bars
     (`0%` at `0 g`), and updating in place without recreating input controls or dropping
     focus on multi-digit / decimal edits.
3. **Active Knitting Mode workspace:**
   - Locked by default: visually and programmatically disables timeline scrubber,
     playback, row-log jumping, and stripe mutations.
   - Generous (`≥44×44 px`) zero-shift `−` / `+` steppers anchored above the variable
     stitch breakdown grid; guarded `Reset` and `Finish` (confirmation or single-click
     Undo); playback pauses at Step 233.
4. **Derived views & accessibility:**
   - Garment Flat Front View with high-contrast dual-tone active-row indicator (`≥3:1` on
     Main, Stripe, and Trim), collision-free Guides toggle, and aligned sleeves.
   - Row-by-Row Log with section jump buttons covering all 9 sections (`Neck`, `Yoke
     Flat`, `Yoke Round`, `Body`, `Hem`, `Left Sleeve`, `Left Cuff`, `Right Sleeve`,
     `Right Cuff`) and reliable scroll-into-view on active row.
   - Programmatic labels, ARIA roles/states, polite live announcements, keyboard shortcut
     safety (no `Space` hijack or modifier conflicts), and self-contained offline assets.
