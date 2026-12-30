# C2 — Container View: Neuloa

Cites: `docs/architecture/c4-context.md`, `docs/wiki/pages/active-knitting-companion.md`,
`docs/wow/discovery.md` §5.

## Modular Monolith topology (Slice 01)

Slice 01 ships as a single self-contained interactive application served over HTTP with
one domain state store and derived views—keeping zero runtime external dependencies while
exposing a clean HTTP/domain boundary for verification and black-box grading.

```mermaid
flowchart TB
    KNITTER["Home Knitter\n(Desktop or Mobile Device)"]

    subgraph NEULOA["Neuloa System (Single Deployable Container)"]
        UI["Interactive Surface\n(Planning Mode + Active Knitting Mode:\nFlat Front View, Row Inspector, Row Log, Budget)"]
        API["Application Boundary\n(Commands & Derived Read Views)"]
        STORE["Local Durable State\n(Validated Session & Project Persistence)"]
    end

    KNITTER -->|"Interact (touch / keyboard / pointer)"| UI
    UI -->|"Commands & queries"| API
    API -->|"Read / validated write"| STORE
```

## Topology equivalence

Because every bounded context communicates through pure domain structures (pattern config,
stripe rhythm, stitch timeline, yarn budget, session state), the same domain core can run
in-process inside one container (Slice 01) or split across client and sync services in
later slices without altering a single domain rule (`docs/wow/discovery.md` §5).
