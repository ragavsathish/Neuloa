# Neuloa Discovery Process: From Raw Intent to Verified DNA

**Scope:** The upstream discovery workflow that turns stakeholder intent into
stack-agnostic, verifiable specifications (`raw/`, `docs/wiki/`, `docs/architecture/`,
`docs/plan/`) and infrastructure-validated technical spikes (`spikes/`), ready for
incremental delivery or clean-room cycles.

Cites: [`way-of-working.md`](way-of-working.md), [`invariants.md`](invariants.md).

---

## 1. Immutable Raw Capture (`raw/`)

Never synthesize directly into specs without preserving the raw evidence first:

- **Verbatim interviews & workshops** live under `raw/interviews/` (dated markdown files)
  with `SHA256SUMS`.
- **UX goldens & visual references** live under `raw/ux-goldens/` (desktop + mobile
  screenshots or wireframes) to ground Event Modeling and `affordances.yaml`.
- **Attributed sources** live under `raw/sources/` when domain concepts trace to external
  references, documents, or talks.
- **Qualitative coding exports** live under `raw/qda/` when using dual-coder synthesis.

`raw/` is **append-only and immutable**. Every distilled rule in `docs/wiki/` footnotes
its source in `raw/`.

---

## 2. Multi-Mental-Model Synthesis & Problem Tensions

Before cutting slices, expose contradictions explicitly in
`docs/wiki/problem-statements-and-tensions.md`:

- Record every unresolved ambiguity (`Q1`, `Q2`, …) as a **red hotspot** with concrete
  options and trade-offs.
- Resolve each hotspot with the domain owner and record the decision in `docs/wiki/`
  before cutting slices.
- Keep `docs/wiki/` **100% stack-free** (`INV-2`).

---

## 3. Event Storming → Event Modeling

1. **Big-Picture Event Storming:** Capture past-tense Domain Events along a timeline,
   then add Commands, Actors, automated Policies, and Red Hotspots. Optionally run a
   read-only clean-room facilitator agent fenced strictly to `docs/wiki/` and
   `raw/ux-goldens/` to expose hidden assumptions before building.
2. **Process-Level Event Modeling:** Map each vertical flow across swimlanes:
   - UI screens / wireframes (grounded in `raw/ux-goldens/`)
   - Commands → Domain Events → Read Models (projections)
   - Given-When-Then scenarios verifying prior events + command → new events or refusals.

Every vertical slice in `docs/plan/NN-slug/` maps cleanly to one coherent slice of the
Event Model.

---

## 4. Bounded Contexts & Functional DDD

Group cohesive commands, events, invariants, and read models into **Bounded Contexts**:

- Each Bounded Context owns its ubiquitous language, invariants, and state transitions.
- Model core behaviour as a pure functional decider:
  - `decide(state, command) -> [events] | rejection`
  - `evolve(state, event) -> next_state`
- Make illegal states unrepresentable and keep I/O strictly at the boundary.

---

## 5. C4 Architecture & Topology Equivalence (`docs/architecture/`)

Map Bounded Contexts into C4 views under `docs/architecture/`:

- **C1 (System Context):** Neuloa as one system box, its human actors, and external
  systems.
- **C2 (Container):** Deployable runtime units and explicit protocols.
- **C3 (Component):** Internal modules mirroring Bounded Contexts and cross-context
  ports/events.

Whether deployed as a **Modular Monolith** (Bounded Contexts as C3 components over an
in-process bus) or a **Distributed System** (Bounded Contexts as C2 containers over a
broker), the domain model, events, and invariants stay identical.

---

## 6. Open-Standard Specifications Only

Avoid custom ad-hoc spec schemas when open standards apply:

| Concern | Open Standard | Location |
|---|---|---|
| Acceptance criteria & NFRs | **Gherkin + EARS** (`.feature`) | `docs/plan/NN-slug/spec.feature` |
| Formal behavioural state & transitions | **Allium 3** (`.allium`) | `docs/plan/NN-slug/allium/*.allium` |
| Software architecture views | **C4 Model** (Mermaid) | `docs/architecture/` |
| Framework-agnostic UI & tool contracts | **Affordances** (`affordances.yaml`) | `docs/plan/NN-slug/affordances.yaml` |
| Visual design tokens | **W3C DTCG 2025.10** (`tokens.json`) | `docs/plan/tokens.json` |

---

## 7. Technical Discovery & Disposable Spikes (`spikes/`)

Infrastructure questions—storage engines, latency budgets, offline sync, rendering
pipelines, media handling—belong in `spikes/`:

1. **Respect the firewall:** `spikes/` sits outside `docs/wiki/` and `docs/plan/` so
   stack choices never leak into domain specs.
2. **Prove with executable scripts:** Each spike answers a concrete technical risk with a
   runnable benchmark or prototype.
3. **Graduate measurable NFRs:** When a spike succeeds, graduate its measurable
   constraints (budgets, recovery guarantees, protocol boundaries) into `docs/plan/` NFRs
   while keeping the spike script disposable.

---

## 7b. Qualitative Coding Synthesis (`raw/ → docs/wiki/`)

When synthesizing open-ended discovery interviews into `docs/wiki/`, keep human quotes
verbatim, count distinct human voices separately from excerpt counts, separate human
turns from machine/agent verification records, and archive REFI-QDA exports under
`raw/qda/` if used.
