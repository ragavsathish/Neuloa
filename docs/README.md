# docs/

The authoritative specification layers for Neuloa, read top-down:

| path | role |
|---|---|
| `docs/wow/` | The method: [way-of-working.md](wow/way-of-working.md), [invariants.md](wow/invariants.md), [discovery.md](wow/discovery.md), [from-prototype.md](wow/from-prototype.md), and [harness.md](wow/harness.md) |
| `docs/wiki/` | Curated, stack-free domain knowledge distilled from `raw/` (start at [wiki/index.md](wiki/index.md)) |
| `docs/architecture/` | Bounded contexts and C4 software architecture views (C1 Context, C2 Container, C3 Component) |
| `docs/plan/` | Vertical behavioural slices (`NN-slug/`), executable Gherkin specs, Allium models, affordances, tickets, and recorded decisions |

Every layer cites the one above it (`docs/wow/way-of-working.md` §3). Nothing under
`docs/wiki/` or `docs/plan/` references a programming language, framework, database, or
hosting vendor (`docs/wow/invariants.md`, INV-2).
