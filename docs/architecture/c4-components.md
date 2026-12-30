# C3 — Component View (Bounded Contexts): Neuloa

Cites: `docs/architecture/c4-containers.md`, `docs/wiki/pages/garment-and-raglan-model.md`,
`docs/wiki/pages/stripe-rhythm-and-yarn-budget.md`,
`docs/wiki/pages/active-knitting-companion.md`,
`docs/wiki/pages/yarn-stash-inventory.md`.

## Bounded Contexts

| context | owns | Slice 01 status |
|---|---|---|
| **Garment Construction Engine** | Pattern configuration (`SPEC`), 7-phase top-down raglan step generation (`233` steps), stitch counts, color/needle change detection, EN/SE instructions | **In Slice 01** |
| **Stripe & Yarn Budget** | Periodic `mainRows` / `stripeRows` cycle, seamless sleeve alignment, clean-ending check, stitch-summed meters/grams (`+10%` buffer), `Pass`/`Tight`/`Short` tiers, coverage ratio | **In Slice 01** |
| **Active Knitting Session** | Current step (`1..233`), mode (`planning` vs `active`), comprehensive touch lock, guarded destructive jumps (`Reset`/`Finish`), validated persistence & save-status reporting | **In Slice 01** |
| **Derived Projections** | Flat Front garment visualization (with full-garment planning preview & collision-free guides), Current Row Inspector (zero-shift `−`/`+` steppers & phase breakdowns), Row-by-Row Log (section jumps + auto-scroll) | **In Slice 01** |
| **Yarn Stash Catalog** | 36-entry home stash inventory, 5 confidence tiers, cross-photo deduplication, verified Nordic yarn reference catalog linked into project budgets | *Deferred to Slice 02* |

```mermaid
flowchart LR
    CFG["Pattern Config\n(Lille Stribe 6m)"] --> ENG["Garment Construction\nEngine"]
    SESSION["Active Knitting Session\n(step, mode, lock,\nstripe ratio, stash g)"] --> ENG
    SESSION --> BUDGET["Stripe & Yarn Budget\nCalculator"]
    ENG -->|"Ordered 233-step timeline"| BUDGET
    ENG -->|"Ordered 233-step timeline"| PROJ["Derived Projections\n(Garment View, Row Inspector,\nRow-by-Row Log)"]
    BUDGET -->|"Totals, coverage,\nclean-ending status"| PROJ
    SESSION -->|"Active pointer, mode,\nlock state"| PROJ
```

## Anti-drift invariant

The **Garment Construction Engine** and **Stripe & Yarn Budget** are pure functions of
`(patternConfig, stripeRatio, yarnOnHand)`. Every UI view—Garment View, Row Inspector,
Row-by-Row Log, and Budget Summary—is a derived projection of that single timeline and
session state, never a hand-kept duplicate.
