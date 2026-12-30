# Invariants

Rules that must hold in Neuloa, and **what enforces each one**. A principle without a
named enforcement point is a wish: the sentence stays in the document while quietly
ceasing to be true.

Cites: `docs/wow/way-of-working.md` (the gate, the firewall, the minimum reference rule).

---

## Method invariants

### INV-1: The app never invents domain rules

**Rule.** Every behavioural rule in Neuloa traces to a page under `docs/wiki/`, and every
wiki page traces to a source under `raw/`. If a rule cannot be traced, it does not go
into `docs/plan/` or `impl/`; it goes into `docs/wiki/problem-statements-and-tensions.md`
and back to discovery.

**Enforced by.** The minimum reference rule, checked at two gates: a slice `plan.md` must
list the `docs/wiki/` pages it rests on, and each wiki page must footnote its `raw/`
source. `raw/` is append-only and immutable: agents never edit committed raw captures.

**Without it.** Plausible invented rules creep into specs and code and become
indistinguishable from real domain requirements.

---

### INV-2: Specs never reference implementation

**Rule.** `docs/wiki/` and `docs/plan/` contain no programming language, framework,
database, storage engine, hosting provider, vendor, or UI-toolkit names. This is the
spec/implementation firewall.

**Enforced by.** Pre-commit review and stack-vocabulary checks over `docs/wiki/` and
`docs/plan/`. `impl/` and `spikes/` may cite `docs/`; nothing under `docs/wiki/` or
`docs/plan/` cites `impl/` or `spikes/`.

**Without it.** The docs quietly collapse into a description of one codebase, and
clean-room regeneration stops measuring the specification.

---

### INV-3: Tests derive from `spec.feature`, not from code

**Rule.** Every end-to-end test names the `spec.feature` scenario (`@item-NN-SSS`) it
implements. Tests are written from the spec while the implementation is still red;
retroactive tests written to match existing code are forbidden.

**Enforced by.** The RED/GREEN discipline (`docs/wow/harness.md`) and review: any test
whose scenario cannot be traced back to `docs/plan/*/spec.feature` is rejected.

**Without it.** Tests mirror the implementation and pass by construction, turning a green
gate into a meaningless signal.

---

### INV-4: Measurements and "done" claims are ratified by the instrument

**Rule.** A "done" claim is ratified only by `./harness/verify.sh` passing against a
freshly booted app (`impl/test.sh` + `impl/start.sh PORT` + `harness/probe.sh`), and
every cycle's scoring checklist is derived from `docs/plan/*/spec.feature` by
`harness/gen_checklist.clj` (never hand-written). Zero verdicts refuse to score; unreached
items are filed as `fail`, never dropped from the denominator.

**Enforced by.** `harness/check.sh`, `harness/verify.sh`, `harness/gen_checklist.clj`,
and `harness/score.clj`, kept byte-identical with sibling repositories via
`harness/modules.sh`.

**Without it.** Denominators drift silently, unexercised suites look green, and cycle
comparisons lose integrity.

---

## Domain invariants

*None declared yet.* Add Neuloa's domain invariants here (`INV-5`, `INV-6`, …) once
grounded in `raw/` and distilled into `docs/wiki/`, each with its rule, concrete
enforcement point, and failure mode.
