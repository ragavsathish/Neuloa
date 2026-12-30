# C1 — System Context: Neuloa

Cites: `docs/wiki/index.md`, `docs/wow/discovery.md` §5.

## System boundary

Neuloa is a stash-aware top-down raglan knitting simulator and active row companion.
The primary human actor is a **Home Knitter** planning a striped garment from finite
drawer leftovers and stepping through every row hands-safely across multi-day sofa
sessions.

```mermaid
flowchart LR
    KNITTER["Home Knitter\n(Plans stripes from stash,\nsteps rows hands-safely)"]
    NEULOA["Neuloa\n(Garment Simulation, Yarn Budget,\n& Active Knitting Companion)"]
    CATALOG["Pattern & Yarn Specs\n(External reference specs,\ne.g. Filcolana Lille Stribe,\nNordic yarn lines)"]

    KNITTER -->|"Tunes stripes, enters stash grams,\nsteps rows & verifies progress"| NEULOA
    CATALOG -. "Offline configuration\n(gauges, stitch tables, meterage)" .-> NEULOA
```

## Key boundary rules

- **Self-contained runtime:** Active knitting and planning require zero external network
  calls once loaded (`docs/wiki/problem-statements-and-tensions.md`, `Q10`).
- **Configuration-driven patterns (`U/S`):** Pattern specs (such as Filcolana
  *Lille Stribe* Size 6m) enter as data configurations, never hardcoded exceptions.
