# Decisions — Slice 03 (`03-projects-and-pattern-import`)

## D1: Resolve `Q1` and `Q3` with a Neuloa-owned Parametric Top-Down Raglan generator alongside pinned *Lille Stribe* 6m (2026-12-30)

Slice 01 intentionally kept Filcolana *Lille Stribe* Size 6m (`233` steps, `22,124`
stitches, `0.0155` / `0.0150 m/st` at `28 sts / 10 cm`) as a pinned numerical oracle.
Slice 03 resolves `Q1` (multi-size / custom-gauge generation) and `Q3` (gauge-scaled yarn
consumption) by adding a Neuloa-owned **Parametric Top-Down Raglan** generator (`6m`,
`12m`, `2y`, `Adult S`, `Adult M`, `Adult L` presets with custom stitch/row gauge, needle
size, and stripe rhythm) inside a multi-project workspace:

- *Lille Stribe* (Size 6m) stays pinned as the default active project on a fresh workspace,
  preserving 100% backward compatibility with all 18 Slice 01 and Slice 02 behaviors.
- Parametric raglans follow the stitch-conserved top-down pipeline (`neck → yoke (+8 sts)
  → underarm split → body & hem → tapered sleeves & cuffs` with seamless body-to-sleeve
  stripe alignment) and scale per-stitch meterage inversely with custom stitch gauge
  (`28 / gaugeSts`) so heavier DK/Worsted yarns (such as DROPS Karisma at `21 sts / 4.0 mm`)
  compute realistic yarn needs.

*Pruned:* replacing *Lille Stribe* 6m's exact oracle table with approximated parametric
numbers (would break Slice 01's exact `233`-step / `22,124`-stitch verification) and
forcing fixed fingering-weight meterage constants onto DK/Worsted parametric projects.

## D2: Resolve `Q11` copyright boundary with private user-initiated local import (never scraping or republishing) (2026-12-30)

Nordic and international publishers (DROPS Design, Novita, Filcolana, Järbo, House of
Yarn, Lankava, Titityy, Tin Can Knits, Hobbii, Purl Soho, Knitty) retain copyright over
their written instructions even when patterns are free to download, and Sandnes Garn sells
most patterns inside booklets bundled with yarn purchases
(`raw/sources/2026-12-30-pattern-sources-landscape.md` §§ 1–4). Slice 03 therefore
provides a private **Local Pattern Importer** where the knitter enters or pastes
structured metadata and ordered sections into their own local workspace, with optional
reference links back to the publisher.

*Pruned:* scraping, bundling, or republishing copyrighted third-party pattern text inside
Neuloa, or requiring remote third-party account authentication to import a pattern.

## D3: Bridge yarn stash to pattern catalogs via curated discovery links and one-action pre-linked project launch (2026-12-30)

Rather than leaving the 36-entry household yarn stash disconnected from external pattern
libraries, Slice 03 adds **Find Patterns for This Yarn** on every stash entry: matching
brand, DROPS Yarn Group (`A`–`F`), weight class, needle size, and gauge to curated
filtered reference links (DROPS Design, Novita, Filcolana, Järbo, House of Yarn, Ravelry)
while letting the knitter start a new Parametric Raglan or Local Pattern Import pre-filled
with that yarn's gauge/needle specs and pre-linked to `Main` in a single action.

*Pruned:* live automated scraping of external publisher search pages (breaks offline
resilience and risks brittle publisher markup coupling).

## D4: Extend `Q10` portable workspace snapshots and top-level navigation to cover multi-project state cleanly (2026-12-30)

Slice 03 adds `Projects` as a fourth top-level mode beside `Active Knitting`, `Planning`,
and `Stash`, keeping the touch-lock toggle hidden outside `Active Knitting` (`P1`) and
preserving the uncluttered above-the-fold sofa layout. Portable workspace snapshots are
extended atomically to carry all projects, active project selection, per-project progress
and role links, and the full yarn stash across reloads (while still accepting valid
Slice 02 single-project snapshots cleanly).

*Pruned:* putting project creation, import, or deletion controls inside Active Knitting
Mode (would re-introduce `UX-03` above-the-fold crowding).

## D5: Fold Cycle 05 4-specialist UX & visual craft audit (`UX2-01`–`UX2-12`) into Cycle 06 (2026-12-31)

Following operator feedback on the promoted Cycle 05 live surface, a 4-specialist UX audit
(`raw/sources/2026-12-30-cycle-05-ux-audit.md`) surfaced 12 visual-craft, layout, and
ergonomics findings (`UX2-01`–`UX2-12`) including narrow-viewport Row-by-Row Log clipping,
broken sticky header / shifting mode switcher, narrow garment silhouette with hollow sleeve
triangles, monochrome text-only stash cards with a permanent dead-void sidebar, inverted
mobile active ergonomics, Planning pill overload, and cold-load blank flash. All 12
findings and the upgraded **Nordic Knitwear Atelier** design tokens (`docs/plan/tokens.json`)
are folded into `docs/wiki/pages/active-knitting-companion.md` and `ticket-02` across
Slices 01–03 before Cycle 06 while keeping the 24-item checklist denominator fixed.

## D6: Cycle 06 accepted and promoted into `impl/` (2026-12-31)

Cycle 06 (`source_commit` `98d8f57fbbb86b90bee7bae1ac717de65a8d3d85`) passed the ratifying
gate (`./harness/verify.sh`), scored **`24/24`** (`100.0%`, `0` defects) under independent
different-model black-box grading (`harness/cycles/06/scores.json`), and visually closed
all twelve UX and visual-craft findings (`UX2-01`–`UX2-12`) across desktop, embedded
`900×650`, tablet, and mobile viewports. Per operator direction (`1 and 2`), Cycle 06 was
promoted into `impl/` as the accepted build product for Slices 01–03 (remaining disposable
on future clean-room regenerations via `./harness/fence.sh`).


