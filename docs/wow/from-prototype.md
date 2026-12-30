# From prototype: the prototype as the oracle

> Extends [`way-of-working.md` §5](way-of-working.md#5-regeneration-as-a-validation-instrument).
> Instead of comparing against a vibe-coded prototype only once at the end, the pinned
> prototype runs beside Neuloa's rebuild as a read-only oracle and every slice is checked
> against it before acceptance.

Neuloa starts with real running prior art: a vibe-coded single-file prototype for
Filcolana *Lille Stribe* Size 6m (`raw/sources/2026-12-30-lille-stribe-6m-prototype.html`)
and a spiked yarn stash spreadsheet (`raw/sources/2026-12-21-yarn-stash-inventory.xlsx`).
That running prototype is the best evidence of current behaviour we have, and also full of
hardcoded choices nobody generalized yet (`INV-1`).

The prototype is **evidence, not authority**. What it does is recorded in `raw/`; what
Neuloa should do is decided in `docs/wiki/` and `docs/plan/`. Where the two differ (for
example, generalizing from hardcoded Size 6m to parametric sizes/gauges, or integrating
stash inventory), the difference is a recorded decision (`decisions.md`), never a silent
copy.

Cites: [`way-of-working.md`](way-of-working.md), [`invariants.md`](invariants.md).

---

## 1. Run the prototype as an oracle

For each slice that overlaps the prototype, write a small, read-only driver that executes
the pinned prototype logic on a fixed set of **neutral cases** and stores what comes back
as a **reference** (exact outputs) and a **golden** (the subset the slice promises):

- Neutral means the cases are written in the slice's domain terms, not the prototype's
  internal variable names.
- The driver never edits `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`.
- Cases cover the slice's core rules, refusals/warnings (e.g., short yarn, non-yellow
  stripe ending, locked slider), and edge cases. Any case exercising a prototype quirk is
  labelled as such.
- The verifier reports per case: identical, different (naming the field), or refused by
  one side only.

## 2. Trust the oracle only after it reproduces stored runs

Before an oracle judges any rebuild, confirm it reproduces the prototype's own baseline
outputs (for example, the `10 / 2` default configuration: 233 steps, `17,154` Yellow /
`3,500` Light Blue / `1,470` Red = `22,124` total stitches, `~81.5 g`, clean Yellow
endings on Body 56 rnds and Sleeves 58 rnds). Every mismatch is a fact about the prototype
and goes into `raw/` before anything else.

## 3. Findings go into the spec before the build

Run the oracle **before** a builder sees the slice:

1. Record each oracle finding as an append-only raw capture with exact source locators and
   checksums in `SHA256SUMS`.
2. Carry every finding into the specification layers: `docs/wiki/` (footnoted to `raw/`),
   the slice's `plan.md`, `spec.feature`, optional `allium/*.allium` / `affordances.yaml`,
   and `decisions.md` whenever Neuloa intentionally keeps, drops, or changes a prototype
   behaviour.
3. Only then cut the clean room (`./harness/fence.sh`) and build under `impl/`.

Builder gaps (`SPEC-GAP` places a builder had to guess around) follow the exact same path:
fix the spec first, then rebuild. A finding that lives only in chat or code dies on the
next regeneration.

## 4. End-to-end prototype-to-spec loop

```text
pinned prototype in raw/ (read-only)
   │  baseline check ──► oracle reproduces known outputs (§2)
   ▼
oracle cases + goldens ──► findings ──► raw/ ──► docs/wiki/ + docs/plan/ (§3)
   │                                                       │
   │                                                       ▼
   │                                      fence.sh ──► build ──► verify.sh ──► grade
   │                                                       │
   └──────────────── verify rebuild against goldens ◄──────┘
                         │
                 gap? ──► spec fix ──► rebuild (§3)
```

A slice is done when `./harness/verify.sh` passes, the grader signs off, and the oracle
reports every case identical or explained by a recorded entry in `decisions.md`.
