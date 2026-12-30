# Slice 03: Multi-project workspace, parametric top-down raglans, local pattern import, and stash-to-pattern discovery

status: ready-for-development

## Goal

A home knitter can manage multiple concurrent knitting projects in Neuloa while keeping
Filcolana *Lille Stribe* (Size 6m / 68 cl, `233` steps, `22,124` stitches) as the pinned
default starter project: create custom baby-to-adult top-down raglans from a Neuloa-owned
**Parametric Top-Down Raglan** generator (`Q1`) with custom gauge and needle size, import
structured external Nordic or personal booklet patterns (DROPS Design, Novita, Filcolana,
Järbo, House of Yarn, Sandnes Garn, Personal Notes) privately into the local workspace
without scraping or republishing copyrighted text (`Q11`), discover matching Nordic and
international pattern catalogs directly from any stash entry ("Find Patterns for This
Yarn") and launch a pre-linked project in one action, and export or restore the entire
multi-project workspace atomically inside portable snapshots (`Q10`).

All Slice 01 (`01-raglan-companion`, `12` scenarios) and Slice 02
(`02-yarn-stash-and-backup`, `6` scenarios) behaviors remain 100% intact, and Active
Knitting Mode keeps its uncluttered above-the-fold sofa layout.

## References

Per the minimum reference rule (`docs/wow/way-of-working.md` §3), this slice rests on:

- `docs/wiki/index.md`
- [Projects and pattern import](../../wiki/pages/projects-and-pattern-import.md)
  (multi-project workspace, Tier 1 Nordic & Tier 2 international pattern landscape,
  Sandnes Garn booklet caveat, copyright boundary and three clean ingestion paths,
  parametric multi-size raglan sizing and gauge scaling)
- [Garment and raglan model](../../wiki/pages/garment-and-raglan-model.md) (top-down
  raglan pipeline, stitch-count conservation, *Lille Stribe* 6m pinned configuration)
- [Stripe rhythm and yarn budget](../../wiki/pages/stripe-rhythm-and-yarn-budget.md)
  (periodic stripe rhythm, seamless sleeve-to-body stripe alignment, stitch-derived yarn
  math, `Pass` / `Tight` / `Short` tiers)
- [Yarn stash inventory](../../wiki/pages/yarn-stash-inventory.md) (36-entry home stash,
  7-line verified Nordic reference catalog, gauge/meterage matching)
- [Active knitting companion](../../wiki/pages/active-knitting-companion.md) (mode
  separation, hands-safe stepping, comprehensive touch lock, validated continuity)
- [Problem statements and tensions](../../wiki/problem-statements-and-tensions.md) (`Q1`
  and `Q3` resolved for multi-size custom-gauge raglans; `Q10` extended to multi-project
  snapshots; `Q11` resolved for copyright-safe local import and discovery)
- `docs/plan/01-raglan-companion/` and `docs/plan/02-yarn-stash-and-backup/` (retained
  contracts and design tokens)
- `raw/sources/2026-12-30-pattern-sources-landscape.md` (Nordic & international pattern
  publisher survey, copyright boundary, and 3 clean ingestion paths)
- `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md` (top-down raglan
  pipeline, multi-project row tracking, stitch-count conservation)

## Scope

**In:**

- **Multi-Project Workspace:** Concurrent projects each retaining independent `currentStep`,
  `locked` state, `mainRows` / `stripeRows`, per-role `onHand` grams, per-role stash links
  (`Main`, `Stripe`, `Trim`), and progress percentage; *Lille Stribe* (Size 6m / 68 cl,
  `233` steps, `22,124` stitches) pinned as the default active starter project on a fresh
  workspace; switching projects without losing row progress; confirmation-guarded deletion
  of custom projects (with pinned default deletion refused)
- **Parametric Top-Down Raglan Generator (`Q1`, `Q3`):** Neuloa-owned generator with `6`
  size presets (`6m`, `12m`, `2y`, `Adult S`, `Adult M`, `Adult L`), custom stitch and row
  gauge (`sts` and `rows` per `10 cm`), needle size (`mm`), and stripe rhythm (`mainRows` /
  `stripeRows`), emitting a deterministic, stitch-conserved step-by-step construction
  timeline (neck cast-on, `+8` raglan yoke increases, underarm body/sleeve split, body
  rounds, tapered sleeve rounds, and edges) and gauge-scaled stitch-derived yarn
  requirements; clean refusal of non-positive or invalid gauge, needle size, or dimensions
- **User-Initiated Local Pattern Import (`Q11`):** Private local importer accepting
  structured pattern metadata (title, publisher/source such as DROPS Design, Novita,
  Filcolana, Järbo, House of Yarn, Sandnes Garn, or Personal Notes, optional source
  reference link, yarn weight/group, gauge `sts × rows / 10 cm`, needle size `mm`) and
  ordered sections (name, row/round count, optional stitch count, color role, instructions)
  producing an ordered step timeline playable in Active Knitting Mode and gauge-matched
  against the yarn stash in Planning Mode; never scrapes or republishes copyrighted
  external pattern text; refuses blank titles or empty/invalid section lists cleanly
- **Stash-to-Pattern Discovery ("Find Patterns for This Yarn"):** From any stash entry
  (e.g., `YRN-02` DROPS Karisma Group B `21 sts / 4.0 mm`, `YRN-01` Järbo Alpacka Solo
  `23–24 sts / 3.5 mm`, `YRN-05` Sandnes Garn Sunday `28 sts / 3.0 mm`), expose curated,
  filtered outbound catalog links across Nordic and international sources (DROPS Design,
  Novita, Filcolana, Järbo, House of Yarn, Ravelry) matched by brand, Yarn Group, weight,
  and gauge, plus one-action launch into a new Parametric Raglan or Local Pattern Import
  pre-filled with that yarn's gauge/needle specs and pre-linked to that stash entry
- **Projects Mode Ergonomics & Multi-Project Snapshots (`Q10`):** Top-level `Projects`
  mode alongside `Active Knitting`, `Planning`, and `Stash`; touch lock remains hidden in
  `Planning`, `Stash`, and `Projects` and stays intact in `Active Knitting`; portable
  workspace snapshots carry all projects, active project selection, per-project progress
  and role links, and the full yarn stash atomically across reloads

**Out:**

- Automatic scraping, fetching, or re-hosting of copyrighted third-party pattern text
- Stranded/Fair Isle motif charts (`Q5`) or Finnish/Norwegian instruction translation (`Q6`)
- Remote user accounts, third-party sign-in, or cloud synchronization
- Automated document optical character recognition

## Acceptance

`spec.feature` in this directory (paired with `allium/projects-and-pattern-import.allium`
and `affordances.yaml`). Every stamped scenario across Slice 01, Slice 02, and Slice 03
must pass against the running interface and ratifying gate (`./harness/verify.sh`).

## Tickets

- `ticket-01-project-library-and-pattern-engine.md`: multi-project store (preserving
  pinned *Lille Stribe* 6m), deterministic Parametric Top-Down Raglan generator (`Q1`/`Q3`),
  user-initiated local pattern importer (`Q11`), stash-to-pattern catalog matcher, and
  multi-project portable snapshot export/import boundary
- `ticket-02-projects-import-and-discovery-ui.md`: `Projects` mode workspace (project
  cards, switcher, confirmation-guarded deletion, Parametric Raglan builder, Local Pattern
  Importer), Stash "Find Patterns for This Yarn" discovery panel with one-action pre-linked
  project launch, and Active Knitting ergonomics preservation
