# The Agent Harness

How an AI agent executes the Löyly method in Neuloa without drifting. Two rules carry it:
**planning and implementation are separate invocations**, and **"done" is ratified by
`harness/verify.sh`, never self-asserted**.

Cites: [`way-of-working.md`](way-of-working.md) (the gate), [`invariants.md`](invariants.md)
(INV-1 through INV-4), and `harness/README.md`.

---

## 1. Two-phase prompting: plan, then implement

Never combine planning and implementation in one prompt:

- **Planning phase:** Study the docs in the read order below, reconcile against `raw/`
  and `docs/wiki/`, and author or update `docs/plan/NN-slug/` (`plan.md`, `spec.feature`,
  tickets, decisions). **Plan only; do not write under `impl/`.**
- **Implementation phase:** A separate invocation receives the slice plan as input and
  works one ticket at a time under `impl/` only. Splitting phases prevents specs from
  being retro-fitted to whatever code happened to be written.

---

## 2. RED/GREEN discipline

The implementation loop runs under explicit TDD state:

- **GREEN state:** Write the next failing test derived directly from `spec.feature`
  (`@item-NN-SSS`). Do not implement features yet.
- **RED state:** Write the minimum implementation under `impl/` to turn the test green.
  Do not add new tests while red.
- **Refactor** only when green, then verify with `./harness/verify.sh`.
- **Retroactive tests are forbidden** (`INV-3`).

---

## 3. Guardrails

| Guardrail | What it enforces |
|---|---|
| Spec-lock | Edits to `docs/wiki/` or `docs/plan/` during a build round are reverted; specs move only in planning rounds. |
| Orient step | Every round begins by re-reading the sources of truth rather than relying on memory. |
| Ratified DONE | A DONE claim counts only when `./harness/verify.sh` exits 0 (`impl/test.sh` + `impl/start.sh PORT` + `harness/probe.sh`). |
| Scope fence | A clean-room rebuild runs inside `./harness/fence.sh <target>` where `impl/` and `harness/cycles/` are physically absent from working tree and git history. |
| Independent grading | Black-box grading uses a distinct model from the builder and sees only `docs/` + running app + `checklist.json`, never `impl/` source. |

---

## 4. Read order for agents

Give any agent this read order before starting a task:

1. `README.md` (what Neuloa is and where layers live)
2. `AGENTS.md` (repository rules and sibling harness alignment)
3. `docs/wow/` (`way-of-working.md`, `invariants.md`, `discovery.md`, `harness.md`)
4. `docs/wiki/index.md` (curated domain truth and open tensions)
5. `docs/architecture/` (bounded contexts and C4 views)
6. `docs/plan/` (the vertical slices; the active slice is what you work on)

`raw/` is read-only background: agents may read it to verify citations, and must never
edit committed files there.

---

## 5. Sibling harness & side-repo `loyly-clj` orchestration

Neuloa carries the shared Core harness directly in `harness/` (kept byte-identical with
sibling `../loyly/harness/` via `./harness/modules.sh --siblings ../loyly`).

For extended capabilities (affordance validation, grading-room staging, runtime physics
senses, Allure 3 reports, OCI 1.1 supply-chain packaging, or Scicloj Bayesian posterior),
invoke the side-repo `../loyly/bin/loyly-clj` CLI against Neuloa (`--root`):

```sh
../loyly/bin/loyly-clj stamp --root .
../loyly/bin/loyly-clj gen-checklist --root . --out /tmp/neuloa/checklist.json
../loyly/bin/loyly-clj affordances check docs/plan/01-<slug>/affordances.yaml
```
