# Slice 01: Raglan companion core

status: ready-for-development

## Goal

A home knitter can plan horizontal stripe ratios and stash yarn budgets for the
data-driven Filcolana *Lille Stribe* (Size 6m / 68 cl) top-down raglan configuration in
**Planning Mode** (with a full-garment stripe preview and non-disruptive gram editing),
then switch to **Active Knitting Mode** to step hands-safely across all `233` ordered
rows with a locked-by-default scrubber, zero-shift `−`/`+` steppers, guarded destructive
jumps, bilingual English/Swedish instructions, high-contrast visual progress, and
validated session persistence.

All views (Garment View, Current Row Inspector, Row-by-Row Log, Clean-Ending Validator,
and Yarn Budget) are derived from one deterministic simulation timeline and one validated
session state.

## References

Per the minimum reference rule (`docs/wow/way-of-working.md` §3), this slice rests on:

- `docs/wiki/index.md`
- [Garment and raglan model](../../wiki/pages/garment-and-raglan-model.md) (7-phase
  top-down raglan pipeline, flat-to-round keyhole join, asymmetric underarm cast-on `3` vs
  sleeve pickup `4`, German short-row rolled edges, *Lille Stribe* 6m configuration)
- [Stripe rhythm and yarn budget](../../wiki/pages/stripe-rhythm-and-yarn-budget.md)
  (periodic `mainRows` / `stripeRows` cycle, sleeve-to-body stripe alignment, clean
  main-color ending validation, stitch-summed yarn meters/grams at `4.2 m/g`, `+10%`
  safety buffer, `Pass` / `Tight` / `Short` tiers)
- [Active knitting companion](../../wiki/pages/active-knitting-companion.md) (Planning vs
  Active Knitting Mode, comprehensive touch lock, zero-shift steppers, guarded Reset and
  Finish, accessibility, validated persistence)
- [Problem statements and tensions](../../wiki/problem-statements-and-tensions.md) (`Q1`,
  `Q8`, `Q10` resolved for Slice 01; `Q2`–`Q7`, `Q9` explicitly scoped to Slice 02)
- `docs/architecture/c4-context.md`, `docs/architecture/c4-containers.md`,
  `docs/architecture/c4-components.md`
- `raw/sources/2026-12-30-lille-stribe-6m-prototype.html` (pinned read-only numerical
  oracle, per `docs/wow/from-prototype.md`)
- `raw/sources/2026-12-30-usability-audit.md` (`UX-01`–`UX-21`)
- `raw/ux-goldens/2026-12-30-lille-stribe-*.png`

## Scope

**In:**

- Data-driven *Lille Stribe* Size 6m (`6 mån / 68 cl`) configuration generating `233`
  ordered construction steps matching the prototype oracle stitch counts (`82 → 138 → 242
  → 146` body; `55 → 47 → 40` per sleeve; `22,124` total stitches; `~81.5 g` at `10/2`)
- Periodic stripe rhythm (`mainRows` `2..14`, `stripeRows` `1..6`, quick presets `10/2`,
  `8/2`, `6/2`), seamless sleeve-to-body stripe alignment (`yokeTotalRows + r - 1`), and
  clean-ending validation for Body (`56` rnds) and Sleeves (`58` rnds)
- Stitch-derived yarn budget (`0.0155 m/st` stockinette, `0.0150 m/st` rolled edge,
  explicitly disclosed `4.2 m/g` calibration, `+10%` safety buffer), `Pass` / `Tight` /
  `Short` status, intuitive coverage bar (`onHand / safeNeed`, `0%` at `0 g`), and
  in-place gram inputs that never lose focus on edit
- **Planning Mode** (full-garment stripe preview without changing active step, stripe
  tuning, yarn budget) vs **Active Knitting Mode** (compact above-the-fold layout, locked
  by default blocking scrubber, playback, row-log jumping, and stripe mutations; always-
  active zero-shift `−`/`+` steppers; confirmation or undo on `Reset`/`Finish`; pause at
  Step 233)
- Derived views: Flat Front garment view (collision-free guides, anatomical sleeve
  alignment, high-contrast active row marker), Current Row Inspector (transition alerts,
  bilingual EN/SE instructions, phase-specific stitch breakdown), and Row-by-Row Log
  (section jumps including Right Sleeve and Cuffs, auto-scrolling active row into view)
- Validated session persistence across reloads with clamping/refusal of out-of-range
  values and explicit accessibility semantics (programmatic labels, roles, live updates)

**Out:**

- Parametric multi-size and custom-gauge garment generation (Slice 02, see `decisions.md` D1)
- Full 36-entry home Yarn Stash Inventory & per-yarn meterage catalog (Slice 02, see D1/D4)
- Stranded/Fair Isle motif charts and configurable Finnish/Norwegian locales (Slice 02+)
- Dedicated Step 234 Finishing phase and `≥2` main-row clean-ending buffer (deferred to
  preserve exact 233-step prototype oracle parity; see `decisions.md` D4, D5)

## Acceptance

`spec.feature` in this directory (paired with `allium/raglan-companion.allium` and
`affordances.yaml`). Every stamped scenario must pass against the running interface and
ratifying gate (`./harness/verify.sh`).

## Tickets

- `ticket-01-raglan-and-budget-engine.md`: pure data-driven 233-step raglan engine, stripe
  alignment, clean-ending check, stitch-summed yarn budget, and state validation API
- `ticket-02-planning-and-active-companion.md`: Planning Mode vs Active Knitting Mode UI,
  comprehensive touch lock, guarded Reset/Finish, derived garment/inspector/log views,
  in-place gram inputs, and accessibility
