# Problem statements and tensions

Unresolved domain ambiguities, contradictions between captured sources, and scoping
trade-offs tracked before and across slices.

Cites: `docs/wiki/index.md`, `docs/wow/discovery.md` §2, `docs/wow/from-prototype.md`.

---

## Q1: Hardcoded *Lille Stribe* 6m preset vs. parametric multi-size / custom-gauge engine

**Status:** RESOLVED FOR SLICE 01 & SLICE 03 (2026-12-30 → `docs/plan/01-raglan-companion/decisions.md` D1, `docs/plan/03-projects-and-pattern-import/decisions.md` D1)

**Resolution.** Slice 01 reproduces *Lille Stribe* 6m through a **data-driven pattern
configuration** so the pinned prototype serves as an exact numerical oracle (`233` steps,
`22,124` stitches, `~81.5 g`), while fixing the verified UX defects (`UX-01`–`UX-21`).
Slice 03 adds a Neuloa-native **Parametric Top-Down Raglan** generator (`6m`, `12m`,
`2y`, `Adult S`, `Adult M`, `Adult L` presets plus custom stitch/row gauge, needle size,
and stripe rhythm) inside a multi-project workspace while keeping *Lille Stribe* 6m as
the pinned default starter project.

[^q1-proto]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 350–372.
[^q1-survey]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Parametric Raglan Generators..." and § "Capability Gaps...".
[^q1-patterns]: `raw/sources/2026-12-30-pattern-sources-landscape.md`, § 2 (Tin Can Knits Simple Collection) & § 4 item 1.

---

## Q2: Bridging skein-counted / unlabeled yarn stash with gram-based yarn budgeting

**Status:** RESOLVED FOR SLICE 02 (2026-12-30 → `docs/plan/02-yarn-stash-and-backup/decisions.md` D1)

**Context.** In the captured yarn stash inventory (`36` entries / `39` skeins), `24`
entries are unlabeled (`67%`), `5` have obscured labels, and quantities are tracked in
estimated skeins/balls—with exact gram weights and meterages unknown (`TBD` or `—`) for
most entries.[^q2-stash] By contrast, the prototype's Yarn Budget Calculator requires
numeric `On hand (g)` per color role and assumes `4.2 m/g` (Filcolana Arwetta).[^q2-proto]
Meanwhile, the 7 verified yarns in the stash span `2.00 m/g` (DROPS Karisma) to
`4.70 m/g` (Sandnes Garn Sunday).[^q2-catalog]

**Resolution.** Slice 02 adopts Option 1: each color role supports both direct manual gram
entry (preserving Slice 01 parity) and optional stash-linked assignment. Linking a verified
entry applies its known meterage (`m/g`), derives available grams from skein weight ×
quantity (or weighed grams), and flags gauge compatibility against the pattern's
`28 sts / 10 cm` (`3.0 mm`) target. Linking an unlabeled or unweighed entry never
fabricates weight or meterage: it keeps manual gram entry open, discloses the `4.2 m/g`
fallback, and flags the entry as needing a scale weight.

[^q2-stash]: `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Summary & Sources" → "Summary Metrics" and § "Sheet: Yarn Inventory".
[^q2-proto]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 346, 385–389, 1230–1275.
[^q2-catalog]: `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Summary & Sources" → "Verified Yarn Reference Table".

---

## Q3: Fixed meters-per-stitch constants vs. gauge- and yarn-weight-scaled consumption

**Status:** RESOLVED FOR SLICE 03 (`docs/plan/03-projects-and-pattern-import/decisions.md` D1; Slice 01 retains exact `0.0155` / `0.0150 m/st` constants for *Lille Stribe* 6m oracle parity while Slice 03 parametric projects scale per-stitch meterage inversely with custom stitch gauge)

**Context.** The prototype estimates yarn length using two fixed constants calibrated for
fingering-weight yarn at `28 sts × 36 rows / 10 cm` (`0.0155 m/st` stockinette on `3 mm`,
`0.0150 m/st` rolled edge on `2.5 mm`).[^q3-proto] Those constants under-predict heavier
DK/Worsted yarns in the stash (such as DROPS Karisma at `21 sts × 28 rows / 10 cm` on
`4.0 mm`).[^q3-stash]

[^q3-proto]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 346–348, 710–718.
[^q3-stash]: `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Summary & Sources" → "Verified Yarn Reference Table".

---

## Q4: Stitch-count accounting on decrease rounds (pre-decrease vs. post-decrease)

**Status:** OPEN (Slice 01 matches prototype post-decrease `activeSts` for oracle parity; explicit `(startSts, delta, endSts)` billing policy open for Slice 02)

**Context.** In the prototype's rolled hem (`Phase 5`, Round 1: `146 → 132 sts`), sleeve
decrease rounds (`Phase 6`, `-2 sts`), and sleeve cuffs (`Phase 7`, Round 1: `47 → 40 sts`),
`activeSts` records the post-decrease stitch count and feeds yarn math directly.[^q4-proto]

[^q4-proto]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 599–602, 633–650, 679–682, 710–715.

---

## Q5: Scope of colorwork beyond horizontal stripes

**Status:** OPEN (Slice 01 stays focused on 3-role horizontal stripes; stranded/intarsia charts deferred)

**Context.** The landscape survey compares horizontal stash-tuned stripes against stranded
colorwork / Fair Isle chart editors.[^q5-survey] The prototype focuses on 3-role
horizontal striping (`Main`, `Stripe`, `Trim`) with clean-ending validation and yarn-gram
budgeting.[^q5-proto]

[^q5-survey]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Interactive Knitting Simulators and Visualizers" and § "Capability Gaps...".
[^q5-proto]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 338–343, 424–442.

---

## Q6: Multilingual pattern terminology (English, Swedish, Finnish, Norwegian)

**Status:** OPEN (Slice 01 preserves EN + Filcolana SE instructions; configurable Nordic locale dictionary deferred to Slice 02)

**Context.** The prototype displays English alongside Swedish pattern phrasing (`rm`,
`am`, `ölh`, `ölv`, `ödhpt`, `vändmaska`),[^q6-proto] while the yarn stash spans Finnish
retailers and Norwegian/Swedish yarn brands.[^q6-stash]

[^q6-proto]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 475–483; `raw/ux-goldens/2026-12-30-lille-stribe-desktop-lower.png`.
[^q6-stash]: `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Summary & Sources" → "Verified Yarn Reference Table".

---

## Q7: Clean-ending minimum row buffer & actionable round adjustment

**Status:** OPEN (Slice 01 retains prototype's `lastColor == main` check for oracle parity while avoiding wrong hardcoded `±2` advice; configurable `≥2` main-row buffer and editable body/sleeve round counts deferred to Slice 02)

**Context.** The usability audit (`UX-09`) found that default `10/2` and `6/2` end the
Body on a 1-row Main sliver (`Row 1 of 10` immediately after a Blue stripe, right before
the Red hem), built-in `8/2` fails on Sleeves, and the hardcoded `"adjust by ±2 rounds"`
hint still lands on Blue for 7 valid slider settings.[^q7-audit]

[^q7-audit]: `raw/sources/2026-12-30-usability-audit.md`, `UX-09` and §4 `Q7`.

---

## Q8: Planning Mode vs. Active Knitting Mode & comprehensive touch lock

**Status:** RESOLVED (2026-12-30, operator decision → `docs/plan/01-raglan-companion/decisions.md` D2)

**Resolution.** Slice 01 separates **Planning Mode** (full-garment stripe preview without
altering active row progress, stripe ratio presets/sliders, clean-ending check, and
in-place yarn budget editing) from **Active Knitting Mode** (compact header keeping the
garment view, Current Row Inspector, and `−`/`+` steppers above the fold, with the lock
disabling **all** pattern-mutating controls, scrubber, log jumps, and playback, and with
explicit confirmation or undo guarding `Reset` and `Finish`).[^q8-audit]

[^q8-audit]: `raw/sources/2026-12-30-usability-audit.md`, `UX-01`, `UX-03`, `UX-05`, `UX-06`, `UX-07`, `UX-12`, and §4 `Q8`.

---

## Q9: Canonical instruction model, dedicated Finishing phase, & GSR stitch accounting

**Status:** OPEN (Slice 01 preserves 233-step oracle count while cleaning obvious omissions; dedicated step 234 Finishing phase and canonical multi-locale generator deferred to Slice 02)

**Context.** The usability audit (`UX-11`, `UX-20`) found unreachable `finish` step code,
EN vs. SE instruction discrepancies, and an ambiguous German short-row double-stitch
resolution instruction on rolled hem and cuff rounds.[^q9-audit]

[^q9-audit]: `raw/sources/2026-12-30-usability-audit.md`, `UX-11`, `UX-20`, and §4 `Q9`.

---

## Q10: Standalone persistence & offline resilience

**Status:** RESOLVED FOR SLICE 01, SLICE 02 & SLICE 03 (2026-12-30 → `01-raglan-companion/decisions.md` D3, `02-yarn-stash-and-backup/decisions.md` D2, `03-projects-and-pattern-import/decisions.md` D4)

**Resolution.** Slice 01 validates and clamps all restored state values on load, persists
knitting progress (`currentStep`, lock state, mode, stripe ratio, and on-hand yarn
weights) reliably across reloads, surfaces an explicit warning if persistence is
unavailable, and runs self-contained with zero required third-party runtime dependencies
so multi-day sofa or cabin knitting works offline.[^q10-audit] Slice 02 extends this with
a single-file **portable workspace snapshot** export and atomic import (carrying session
progress, role-to-stash links, and the full yarn stash inventory) while rejecting
corrupted or malformed snapshot files cleanly without altering active state. Slice 03
extends the portable workspace snapshot to carry the complete multi-project library
(pinned *Lille Stribe* 6m, custom parametric raglans, and privately imported patterns),
active project selection, and per-project progress and role links atomically across
reloads.

[^q10-audit]: `raw/sources/2026-12-30-usability-audit.md`, `UX-02`, `UX-20`, and §4 `Q10`.

---

## Q11: Third-party pattern copyright, Sandnes Garn booklets, and local project ingestion

**Status:** RESOLVED FOR SLICE 03 (2026-12-30 → `docs/plan/03-projects-and-pattern-import/decisions.md` D2 & D3)

**Context.** Nordic pattern publishers (DROPS Design, Novita, Filcolana, Järbo, House of
Yarn, Lankava, Titityy, Viking Garn) and international catalogs (Tin Can Knits, Hobbii,
Purl Soho, Knitty, Ravelry) offer thousands of free patterns matching the captured stash,
while Sandnes Garn—heavily represented in the household stash (`YRN-04`–`YRN-07`)—sells
most patterns inside booklets bundled with yarn purchases.[^q11-landscape] Every publisher
retains copyright over its written pattern instructions even when patterns are free for
personal use.

**Resolution.** Neuloa never scrapes or republishes copyrighted third-party pattern text.
Slice 03 combines three clean ingestion paths: (1) Neuloa-owned **Parametric Top-Down
Raglan** templates (`Q1`), (2) **user-initiated private local pattern import** for
structured metadata and ordered sections from any free catalog, purchased booklet (such as
Sandnes Garn), or personal notes, and (3) **stash-matched pattern discovery** surfacing
curated filtered links to matching Nordic and international catalogs plus one-action
creation of a new parametric or imported project pre-linked to that stash yarn.

[^q11-landscape]: `raw/sources/2026-12-30-pattern-sources-landscape.md`, §§ 1–4.
