# docs/architecture/

Software architecture views for Neuloa using the **C4 Model** (Mermaid diagrams + prose),
derived from Bounded Contexts distilled in `docs/wiki/` (`docs/wow/discovery.md` §4–5).

## Views

- [c4-context.md](c4-context.md) — **C1 System Context:** Neuloa, the Home Knitter actor,
  and offline pattern/yarn reference inputs.
- [c4-containers.md](c4-containers.md) — **C2 Container:** Single self-contained
  interactive container topology and Modular Monolith equivalence.
- [c4-components.md](c4-components.md) — **C3 Component (Bounded Contexts):** Garment
  Construction Engine, Stripe & Yarn Budget, Active Knitting Session, Derived Projections,
  and the Slice 02 Yarn Stash Catalog boundary.
