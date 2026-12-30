# Neuloa: The Way We Work

Adapted from the Löyly method: **documentation is the source of truth and code is a
disposable build product**.

---

## 0. The one-paragraph version

Domain knowledge is captured verbatim under `raw/` and distilled into a stack-free domain
wiki (`docs/wiki/`). Work is delivered in vertical **slices** (`docs/plan/NN-slug/`),
each specified as **Gherkin** acceptance criteria (`spec.feature`), optional formal
**Allium 3** models (`allium/*.allium`) and UX **affordances** (`affordances.yaml`),
broken into **tickets**, and driven by outer-loop BDD plus inner-loop TDD (red, green,
refactor). Every divergence from a plan is a **decision** recorded in `decisions.md`.
Because the spec—not any single codebase—is the durable asset, `impl/` can be deleted
and regenerated inside a physical fence (`harness/fence.sh`), and the delta between
generations measures the completeness of the spec.

---

## 1. The layer pipeline

Each layer feeds the next and nothing may drift from what precedes it.

```text
KNOWLEDGE          raw sources: interviews, UX goldens, attributed sources
   |               -> raw/  (immutable, append-only)
   v
SPECIFICATION      the domain model: terms, rules, actors, open tensions
   |               -> docs/wiki/  (start at docs/wiki/index.md)
   v
ARCHITECTURE       bounded contexts and C4 views (C1 Context, C2 Container, C3 Component)
   |               -> docs/architecture/
   v
PLANNING           a slice: one coherent increment of behaviour
   |               -> docs/plan/NN-slug/plan.md
   v
ACCEPTANCE         executable narratives in the domain language
   |               -> docs/plan/NN-slug/spec.feature (+ allium/, affordances.yaml)
   v
IMPLEMENTATION     tickets -> TDD: e2e red -> unit red -> green -> refactor
   |               -> docs/plan/NN-slug/ticket-*.md  +  impl/
   v
VERIFICATION       ratified "done" (real interface, fresh state) + decisions
                   -> harness/verify.sh  +  docs/plan/NN-slug/decisions.md
```

The anti-drift invariant: **the same domain names appear at every layer**, only re-cased
per layer. If a Gherkin scenario and an implementation symbol disagree about a domain
concept, that is a bug by construction.

For the full upstream discovery workflow—immutable `raw/` capture, Event Storming, Event
Modeling, Bounded Contexts, Functional DDD, C4 topology equivalence, open-standard specs,
and Technical Discovery spikes—see [`discovery.md`](discovery.md).

---

## 2. The gate: no plan entry, no code

Behaviour changes start in `docs/`, not in `impl/`. Before any implementation work:

1. A slice directory exists under `docs/plan/NN-slug/` with a `plan.md` naming the goal,
   status, scope, and the `docs/wiki/` pages it rests on.
2. `spec.feature` states the acceptance criteria in domain language, stamped with
   `@item-NN-SSS` IDs.
3. Tickets break the slice into coherent units, each naming the scenarios it satisfies.

An agent or human arriving with a feature idea and no slice writes the slice first. This
keeps the docs leading the implementation rather than describing it after the fact.

---

## 3. The minimum reference rule

**Every internal document cites at least one other document.** A wiki page cites the
`raw/` source it distills; a plan cites the `docs/wiki/` pages it rests on; a ticket
cites the `spec.feature` scenarios it implements; a decision cites the plan item it
diverged from. A page with no citations is not finished.

---

## 4. The spec/implementation firewall

`docs/wiki/` and `docs/plan/` are **implementation-agnostic**: no language, framework,
database, hosting, vendor, or UI-toolkit names appear in them, ever. A reader must be
able to build Neuloa on any target stack from the docs alone.

Anything stack-specific lives in `spikes/` (disposable technical discovery) or `impl/`
(disposable build product). `impl/` may cite `docs/`; `docs/` never depends on `impl/`.
When a spec turns out to be insufficient to build from, fix the spec, not only the code.

---

## 5. Regeneration as a validation instrument

Because `impl/` is a build product, deleting and regenerating it inside a clean room
(`harness/fence.sh`) is a measurement, not a disaster:

1. **Ratify** the current build with `./harness/verify.sh`.
2. **Derive** the checklist from `docs/plan/*/spec.feature` (`bb harness/gen_checklist.clj`)
   and score verdicts honestly (`bb harness/score.clj`, `bb harness/scoreboard.clj`).
3. **Fence** a clean room (`./harness/fence.sh /tmp/neuloa-clean-room`) where `impl/` and
   `harness/cycles/` are deleted from the working tree and git history.
4. **Regenerate** from the docs alone and **study the delta**: every divergence exposes a
   rule the docs failed to carry or an invention that crept into code.
5. **Fold the learning back** into `raw/`, `docs/wiki/`, or `docs/plan/`. Anything left
   only in `impl/` dies on the next regeneration.

---

## 6. Decisions

Every divergence between a slice's `plan.md` and what actually happened is recorded in
that slice's `decisions.md`, naming both the chosen branch and the pruned alternative.

---

## 7. Where the rules are enforced

Rules without enforcement points are wishes. See [`invariants.md`](invariants.md) for the
project invariants and [`harness.md`](harness.md) for the agent guardrails and workflow.
