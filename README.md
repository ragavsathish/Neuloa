# Neuloa

*Knit happens.*

Neuloa follows the **Löyly** way of working: **documentation is the source of truth and
code is a disposable build product**. Domain knowledge starts as immutable evidence under
`raw/`, distills into a stack-free domain wiki (`docs/wiki/`), shapes bounded contexts
(`docs/architecture/`) and executable vertical slices (`docs/plan/`), and is built into
`impl/` behind a ratifying gate (`harness/verify.sh`) and a physical clean-room fence
(`harness/fence.sh`).

## How to read this repository

Read top-down. Each layer derives from the one above it and must never drift from it:

| order | path | what it is |
|---|---|---|
| 1 | `raw/` | Immutable source evidence (`interviews/`, `ux-goldens/`, `sources/`, `qda/`). Never edited, only appended and cited. |
| 2 | `docs/wiki/` | Stack-free domain knowledge distilled from `raw/`. Every claim footnotes its source; unresolved tensions live in `problem-statements-and-tensions.md`. Start at `docs/wiki/index.md`. |
| 3 | `docs/wow/` | The method: `way-of-working.md`, `invariants.md`, `discovery.md`, `from-prototype.md`, and `harness.md`. |
| 4 | `docs/architecture/` | Bounded contexts and C4 views (`C1` Context, `C2` Container, `C3` Component). |
| 5 | `docs/plan/` | Vertical behavioural slices (`NN-slug/`): `plan.md`, stamped Gherkin `spec.feature`, optional Allium 3 models and `affordances.yaml`, tickets, and recorded `decisions.md`. |
| 6 | `spikes/` | Disposable technical discovery proofs & benchmarks (strictly outside the `docs/` stack firewall). |
| 7 | `harness/` | Shared Löyly Core harness modules (byte-identical with `../loyly`) plus Neuloa's `config.sh`, `probe.sh`, `cycles/`, and `oracle/`. |
| 8 | `impl/` | Disposable build product. Intentionally empty until generated from `docs/plan/`. |

Two rules apply everywhere:

- **Every document cites another document.** Wiki pages footnote `raw/`; slice plans cite
  `docs/wiki/`; tickets cite `spec.feature` scenarios; decisions cite the plan item they
  diverged from (`docs/wow/invariants.md`, INV-1).
- **The specs never name a stack.** No programming language, framework, database, hosting
  provider, or UI toolkit appears anywhere under `docs/wiki/` or `docs/plan/` (`INV-2`).

## Getting started (Discovery → Slice 01 → First Gate)

1. **Capture raw evidence** under `raw/interviews/`, `raw/ux-goldens/`, and `raw/sources/`,
   recording `SHA256SUMS`.
2. **Distill into `docs/wiki/`** (pages under `docs/wiki/pages/` + open tensions in
   `docs/wiki/problem-statements-and-tensions.md`) with footnotes back to `raw/`.
3. **Model Bounded Contexts & C4 views** under `docs/architecture/` (and test risky
   infrastructure assumptions in `spikes/`).
4. **Author Slice 01** under `docs/plan/01-<slug>/` (`plan.md`, `spec.feature`, tickets,
   `decisions.md`), then stamp and record Neuloa's initial oracle golden:

```sh
bb harness/stamp_item_ids.clj
./harness/oracle.sh record
./harness/check.sh --strict
```

5. **Build & ratify** under `impl/` implementing `impl/test.sh` and `impl/start.sh PORT`,
   then run `./harness/verify.sh` and upgrade `harness/probe.sh` to verify real domain
   behaviour.

## Side-repo integration with `../loyly`

Neuloa vendors the 11 shared Core harness scripts directly in `harness/` (verified by
`./harness/modules.sh --siblings ../loyly`). For extended capabilities—affordance checks,
grading-room staging, runtime physics senses, Allure 3 reports, OCI 1.1 supply-chain
packaging, and Bayesian posterior calibration—invoke `../loyly/bin/loyly-clj` with
`--root .` (see `harness/README.md` and `docs/wow/harness.md`).
