# Decisions — Slice 02 (`02-yarn-stash-and-backup`)

## D1: Resolve `Q2` with hybrid manual grams + optional stash-linked budgeting (2026-12-30)

In the captured home stash (`raw/sources/2026-12-21-yarn-stash-inventory.md`), `24` of `36`
entries (`67%`) are unlabeled and unweighed, while the `7` verified Nordic yarn lines span
`2.00 m/g` (DROPS Karisma) to `4.70 m/g` (Sandnes Garn Sunday). Slice 02 therefore keeps
direct manual gram entry working identically to Slice 01 while allowing each budget role
(`Main`, `Stripe`, `Trim`) to link an entry from the stash:

- Verified linked yarns supply their actual `m/g`, derive available grams from skein weight
  × quantity (or weighed grams), and evaluate gauge compatibility against *Lille Stribe*'s
  `28 sts / 10 cm` (`3.0 mm`) target (`±1.5 sts` tolerance for match vs mismatch warning).
- Unlabeled or unweighed linked yarns never fabricate grams or meterage: they surface an
  explicit unverified-weight notice, fall back transparently to the disclosed `4.2 m/g`
  calibration, and keep manual gram entry editable.

*Pruned:* requiring knitters to weigh every unlabeled ball before linking it (blocks real
home stashes where 67% of entries start unweighed) and changing *Lille Stribe*'s
meters-per-stitch constants (`Q3`, still deferred until parametric custom-gauge generation).

## D2: Extend `Q10` with atomic portable workspace snapshot export & import (2026-12-30)

To support multi-device sofa/cabin knitting and user-controlled backups without introducing
cloud login or violating `INV-2` (stack-free specs), Slice 02 adds single-file portable
workspace snapshot export and atomic import covering session progress, stripe settings,
role links, and the full yarn stash. Corrupted or invalid snapshot files must be rejected
cleanly before touching stored state.

*Pruned:* naming a specific client storage engine or serialization format inside
`docs/plan/` (stack-specific storage proofs remain outside `docs/` under `spikes/`).

## D3: Top-level `Stash` mode keeps Active Knitting Mode uncluttered (2026-12-30)

Rather than adding stash tables or backup widgets into Active Knitting Mode (which would
violate `UX-01` above-the-fold sofa ergonomics), Slice 02 adds a third top-level mode
(`Stash`) beside `Active Knitting` and `Planning`. The touch lock toggle stays hidden in
both `Planning` and `Stash` modes (`P1`), and switching between all three modes preserves
`currentStep` and `locked`.

*Pruned:* embedding stash CRUD or backup forms inside the Active Knitting workspace.

## D4: Cycle 04 visual & input polish notes (`P7`–`P8`) folded back before Cycle 05 (2026-12-30)

Cycle 04 (`source_commit` `d0132345d53329700b0e6a7da6c463137f129ce6`) passed **`18/18`**
under independent different-model black-box grading (`harness/cycles/04/scores.json`).
Two minor non-blocking polish items surfaced during independent grading and Contact Sheet
review are folded back into `docs/plan/01-raglan-companion/ticket-02-planning-and-active-companion.md`
before Cycle 05 while keeping the 18-item checklist denominator fixed:

- **P7:** Maintain clear horizontal separation between the `R Sleeve` label and the
  vertical `Length 28 cm (107 rows)` dimension line in the Flat Front garment view.
- **P8:** Ensure rapid sequential edits across `Main`, `Stripe`, and `Trim` on-hand gram
  inputs commit every role cleanly without an in-flight sync dropping or reverting an
  earlier field's edit.

## D5: Cycle 05 accepted and promoted into `impl/` (2026-12-30)

Cycle 05 (`source_commit` `c08e05743db163d72d62e61449db86d81e1e1440`) passed **`18/18`**
functional and behavioral checks across Slices `01-raglan-companion` and
`02-yarn-stash-and-backup` under independent different-model black-box grading, with all
eight perceptual and ergonomics checks (`P1`–`P8`) passing with zero observed defects
(including `P7` `R Sleeve` / vertical dimension-line clearance and `P8` rapid sequential
`Main`/`Stripe`/`Trim` gram commits). By operator decision on 2026-12-30, Cycle 05 is
accepted and promoted into `impl/` and ratified by `./harness/verify.sh`.

