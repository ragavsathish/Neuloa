# docs/plan/

Vertical behavioural slices for Neuloa. Each slice lives in a numbered directory
`NN-slug/` (for example, `01-<slice-name>/`).

Cites: `docs/wow/way-of-working.md` (§2, §4), `docs/wow/invariants.md` (INV-1, INV-2).

## Slice directory layout

Each slice directory `docs/plan/NN-slug/` contains:

| file | role |
|---|---|
| `plan.md` | Goal, `status:` line (`planned`, `backlog`, or `ready-for-development`), `## References` citing `docs/wiki/` and `raw/`, scope (in/out), and ticket list |
| `spec.feature` | Executable Gherkin acceptance scenarios in domain language, stamped with `@item-NN-SSS` tags |
| `allium/*.allium` | Optional stack-free Allium 3 formal behavioural state and transitions |
| `affordances.yaml` | Optional framework-free UI and interaction contract (paired with `docs/plan/tokens.json` for W3C DTCG design tokens) |
| `ticket-NN-<name>.md` | Coherent implementation units, each citing the `spec.feature` scenarios it satisfies |
| `decisions.md` | Recorded divergences from `plan.md`, naming both the chosen branch and the pruned alternative |

## Firewall & derivation rules

- **No invented rules (INV-1):** Do not create Slice 01 until grounded in committed
  evidence under `raw/` and distilled pages under `docs/wiki/`.
- **Stack-agnostic (INV-2):** Nothing under `docs/plan/` may name a programming language,
  framework, database, hosting provider, or UI toolkit.
- **Derived checklist:** Scenarios in active slices (any status other than `planned` or
  `backlog`) are stamped and compiled into the cycle scoring checklist by the harness tools
  documented in `harness/README.md`.
