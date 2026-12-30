# Neuloa harness: regenerate, ratify, measure

This directory carries the shared Löyly Core harness modules (`measure`, `cleanroom`,
`gate`, `modules`, `check`) kept **byte-identical** with sibling repository `../loyly`,
plus Neuloa's three per-repository files (`config.sh`, `probe.sh`, `README.md`).

## Layout

| file(s) | ownership | role |
|---|---|---|
| `stamp_item_ids.clj`, `gen_checklist.clj`, `score.clj`, `scoreboard.clj`, `hjson.clj`, `spec.feature`, `oracle.sh` | `SHARED` (byte-identical with `../loyly`) | Stamp `@item-NN-SSS`, derive checklist, score verdicts honestly, compare cycles, and verify against goldens |
| `fence.sh` | `SHARED` (byte-identical with `../loyly`) | Create a single-commit clean room with `FENCED_PATHS` deleted from working tree and git object graph |
| `verify.sh` | `SHARED` (byte-identical with `../loyly`) | Ratifying gate: runs `check.sh --local`, checks port availability, runs `impl/test.sh`, boots `impl/start.sh PORT` within 10s, and runs `harness/probe.sh` |
| `modules.sh`, `check.sh` | `SHARED` (byte-identical with `../loyly`) | Verify sibling parity, configuration completeness, and oracle health (`--local`, `--strict`, `--install-hook`) |
| `config.sh` | `PER_REPO` | Neuloa-specific settings (`APP_DIR=impl`, `PORT=8902`, `PLAN_DIR=docs/plan`, `APP_MARKER=neuloa`, `APP_PROBE=harness/probe.sh`, `FENCED_PATHS="impl harness/cycles"`, `SIBLING_REPOS="../loyly"`) |
| `probe.sh` | `PER_REPO` | Neuloa's identity probe (initially thin `APP_MARKER` check; upgrade to real domain behaviour once Slice 01 exists) |
| `README.md` | `PER_REPO` | This file (and the change log for `harness/oracle/` goldens) |
| `cycles/` | Fenced runtime records | Per-cycle `checklist.json`, `scores.json`, and `score-receipt.json` (fenced by `fence.sh`) |
| `oracle/` | Recorded goldens | Holds `checklist.golden.json` (and `scoreboard-01.golden` once cycle 01 is scored) |

> **Important (`modules.sh` rule):** Every file directly inside `harness/` must be in
> `SHARED`, `PER_REPO`, or `LOCAL` in `harness/modules.sh`. Do not drop ad-hoc scripts
> directly into `harness/` — keep helper scripts in a dedicated directory or run them
> from `../loyly/bin/loyly-clj`.

## First-time bootstrap (after Slice 01 is authored)

Per `docs/wow/invariants.md` (INV-1), Neuloa starts with no invented slices, so
`harness/oracle/checklist.golden.json` is intentionally not recorded yet (`gen_checklist.clj`
refuses an empty `docs/plan/`).

Once discovery (`raw/` → `docs/wiki/`) yields Slice 01 (`docs/plan/01-<slug>/plan.md` +
`spec.feature` with `status: ready-for-development`):

```bash
# 1. Stamp @item-01-NNN tags on every scenario in Slice 01
bb harness/stamp_item_ids.clj

# 2. Record Neuloa's initial checklist golden and log the entry below
./harness/oracle.sh record

# 3. Verify the oracle and sibling parity against ../loyly
./harness/check.sh --strict

# 4. Install the local pre-commit hook (optional, once per clone)
./harness/check.sh --install-hook
```

## Routine commands

```bash
# Check sibling module parity and config completeness (works before Slice 01)
./harness/modules.sh --siblings ../loyly

# Full instrument + sibling check (once Slice 01 golden is recorded)
./harness/check.sh

# Derive cycle 01 checklist
bb harness/gen_checklist.clj --out harness/cycles/01/checklist.json

# Ratify the current impl/
./harness/verify.sh

# Build a fenced clean room
./harness/fence.sh /tmp/neuloa-clean-room

# Score cycle 01 verdicts and read the scoreboard
bb harness/score.clj 01 --verdicts /path/to/verdicts.json
bb harness/scoreboard.clj 01
```

## Extended capabilities via side-repo `../loyly`

For affordance validation, grading-room staging, runtime physics senses, Allure 3
reporting, OCI 1.1 packaging, or Bayesian posterior calibration, invoke `../loyly/bin/loyly-clj`
from the side repository rather than duplicating `loyly-clj` or `plugins/` into Neuloa.

## Golden change log (`harness/oracle/`)

Record every legitimate `harness/oracle.sh record` update here (spec growth must be
additions-only in `harness/oracle/checklist.golden.json`, removing only the previous
`"total"` line):

**2026-12-30: Slice 03 added (`03-projects-and-pattern-import`, 18 → 24 items).**
Slice `03-projects-and-pattern-import` authored from
`raw/sources/2026-12-30-pattern-sources-landscape.md` and
`docs/wiki/pages/projects-and-pattern-import.md` with 6 stamped scenarios
(`03-001`..`03-006`), and `harness/oracle.sh record` updated
`harness/oracle/checklist.golden.json` from 18 to 24 items (pure additions; all 18
Slice 01 + Slice 02 items and `scoreboard-01.golden` unchanged). No shared harness tool
changed.

**2026-12-30: Slice 02 added (`02-yarn-stash-and-backup`, 12 → 18 items).**
Slice `02-yarn-stash-and-backup` authored from `raw/sources/2026-12-21-yarn-stash-inventory.md`
and `docs/wiki/pages/yarn-stash-inventory.md` with 6 stamped scenarios (`02-001`..`02-006`),
and `harness/oracle.sh record` updated `harness/oracle/checklist.golden.json` from 12 to 18
items (pure additions; all 12 Slice 01 items and `scoreboard-01.golden` unchanged). No shared
harness tool changed.

**2026-12-30: Cycle 01 baseline scored (`10/12` pass) and `scoreboard-01.golden` recorded.**
First independent different-model clean-room cycle on `01-raglan-companion` (`source_commit`
`5a034a04659f7be4881d82f376bee1af687c2c7b`, `controller_commit`
`d13c1f02ff31802fc49f6c8d18695c00b058f4f8`) filed `harness/cycles/01/scores.json` (`10/12`),
and `harness/oracle.sh record` recorded `harness/oracle/scoreboard-01.golden`. No existing
checklist item moved and no shared harness tool changed.

**2026-12-30: initial Slice 01 golden recorded (`01-raglan-companion`, 12 items).**
Slice `01-raglan-companion` authored from `raw/` and `docs/wiki/` with 12 stamped scenarios
(`01-001`..`01-012`), and `harness/oracle.sh record` recorded the initial
`harness/oracle/checklist.golden.json`. No shared harness tool changed.
