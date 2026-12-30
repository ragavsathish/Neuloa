# Neuloa domain wiki

This wiki is the curated, implementation-agnostic domain knowledge for Neuloa: a
stash-aware knitting simulator, garment-shaping engine, and active row companion whose
first real configuration is Filcolana *Lille Stribe* (Size 6m / 68 cl) paired with a
36-entry Nordic household yarn stash.

## The two layers (source-docs convention)

**Sources are authoritative; this wiki is derived.** The wiki is one representation of the
evidence under `raw/`: it can be rebuilt from those sources at any time, and whenever a
wiki page and a source disagree, the source wins and the page is the bug.

The captured sources are:

- `raw/sources/2026-12-30-lille-stribe-6m-prototype.html` (with provenance note
  `raw/sources/2026-12-30-lille-stribe-6m-prototype-provenance.md`): verbatim capture of
  the running vibe-coded *Lille Stribe* Size 6m simulator (**evidence, not authority**,
  per `docs/wow/from-prototype.md`).
- `raw/ux-goldens/2026-12-30-lille-stribe-*.png`: desktop (top and lower) and mobile
  (`390×844`) UX goldens captured from the live prototype.
- `raw/sources/2026-12-21-yarn-stash-inventory.xlsx` and
  `raw/sources/2026-12-21-yarn-stash-inventory.md`: real 36-entry / 39-skein home yarn
  stash inventory with photo-provenance notes and a 7-line verified Nordic yarn reference
  table.
- `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`: landscape survey
  comparing the prototype against 13 open-source knitting visualizers, raglan calculators,
  knitting languages, row counters, and yarn-budget tools (44 works cited).
- `raw/sources/2026-12-30-usability-audit.md`: verified desktop, mobile, domain, and
  accessibility usability audit of the live *Lille Stribe* 6m prototype grounded in a
  Nordic home-knitter persona (`UX-01`–`UX-21`).
- `raw/sources/2026-12-30-pattern-sources-landscape.md`: discovery capture of Nordic and
  international pattern publishers (DROPS Design, Novita, Filcolana, Järbo, House of Yarn,
  Lankava, Titityy, Tin Can Knits, Hobbii, Purl Soho, Knitty, Sandnes Garn, Ravelry),
  copyright boundaries, and three clean project-ingestion paths.

Every factual claim in a wiki page carries a footnote naming the specific source and
section or line range it comes from. When sources conflict, the page says so explicitly
and records the tension in [Problem statements and tensions](problem-statements-and-tensions.md).

## The spec/implementation firewall

Nothing in `docs/wiki/` names a programming language, framework, storage engine, hosting
provider, or interface toolkit. See `docs/wow/invariants.md` (INV-2).

## The U/S tagging convention

- **U** marks a candidate rule for the universal core domain model.
- **S** marks configurable pattern, garment, yarn, or locale policy that the model must
  express without hard-coding exceptions.

The tags are claims to be falsified: the first documented pattern or home yarn whose rules
cannot be expressed as configuration is a design bug, not an exception to hard-code.

## Pages

- [Garment and raglan model](pages/garment-and-raglan-model.md): the top-down raglan
  construction pipeline, real-world hand-knitting mechanics (flat back-neck keyhole join,
  asymmetric underarm cast-on vs. pickup, German short-row rolled edges, stitch-count
  conservation), and Filcolana *Lille Stribe* Size 6m as the first real configuration.
- [Stripe rhythm and yarn budget](pages/stripe-rhythm-and-yarn-budget.md): periodic
  Main/Stripe color cycles, seamless sleeve-to-body stripe alignment, clean main-color
  ending validation before contrasting trim, stitch-derived yarn math, and three-tier
  stash adequacy (`Pass`, `Tight`, `Short`).
- [Yarn stash inventory](pages/yarn-stash-inventory.md): modeling real home stashes where
  two-thirds of skeins are unlabeled, identification confidence tiers, cross-photo
  deduplication, and the verified Nordic yarn reference catalog.
- [Active knitting companion](pages/active-knitting-companion.md): one step timeline
  projecting into Flat Front View, Current Row Inspector, and Row-by-Row Log; accidental-
  touch scrubber locking with zero-shift `−`/`+` steppers; color/needle transition alerts;
  phase-specific stitch breakdowns; and bilingual abbreviations.
- [Projects and pattern import](pages/projects-and-pattern-import.md): multi-project
  knitting workspaces, Neuloa-owned parametric top-down raglan generation across baby and
  adult sizes with custom gauge, copyright-safe user-initiated local pattern import from
  Nordic and international publishers or personal booklets, and stash-matched pattern
  discovery.

## Open tensions

Unresolved domain questions and trade-offs surfaced by the captured sources live in
[Problem statements and tensions](problem-statements-and-tensions.md).

## The unifying lesson

Existing knitting tools split into disconnected islands: garment calculators emit static
text, chart tools ignore raglan shaping and stash grams, row counters lack accidental-
touch locks, and real yarn stashes contain mostly unlabeled balls tracked by skein count
rather than exact grams.[^gap-summary] Neuloa unites one garment step timeline, one
stash-aware yarn budget, and one accidental-touch-safe active companion so every view
stays derived from a single source of truth.

[^gap-summary]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Ecosystem Fragmentation and Capability Comparison" & § "Capability Gaps..."; `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Summary & Sources".
