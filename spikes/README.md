# spikes/ — Technical Discovery

Disposable, executable technical proofs and benchmarks exploring infrastructure questions
(storage engines, latency budgets, offline sync, rendering/export pipelines, etc.).

Cites: `docs/wow/discovery.md` §7, `docs/wow/invariants.md` (INV-2).

## Rules

1. **Outside the firewall:** `spikes/` may freely name and test concrete languages,
   libraries, and runtimes so that `docs/wiki/` and `docs/plan/` stay 100% stack-free.
2. **Executable answers:** Every spike lives in its own dated or named subfolder
   (`spikes/YYYY-MM-DD-<question>/`) with a short `README.md` stating the question,
   measured result, and conclusion.
3. **Graduate measurable constraints:** When a spike validates a capability, record only
   the measurable non-functional requirement (latency budget, recovery bound, protocol
   boundary) back into `docs/plan/`; never import spike code directly as the specification.
