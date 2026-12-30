# Neuloa agent instructions

Start at `README.md`, then read `docs/wow/way-of-working.md`, `docs/wow/invariants.md`,
`docs/wow/discovery.md`, `docs/wow/harness.md`, and `docs/wiki/index.md` before proposing
slices or code.

Keep planning and implementation strictly separate:

- `raw/` is **append-only, immutable source evidence**. Agents may read it to verify
  citations and may add new dated captures when requested, but must never edit existing
  raw files.
- `docs/wiki/` and `docs/plan/` are **100% stack-free** (`INV-2`): never introduce
  programming language, framework, database, hosting vendor, or UI-toolkit names there.
- **Never invent domain rules** (`INV-1`): every rule in `docs/plan/` must trace to
  `docs/wiki/`, and every claim in `docs/wiki/` must footnote a source in `raw/`. Put
  unresolved questions in `docs/wiki/problem-statements-and-tensions.md`.
- Put stack-specific technical proofs and benchmarks under `spikes/`, outside the `docs/`
  firewall.
- `impl/` is a disposable build product. During a planning phase, update `docs/` only and
  do not write under `impl/`. During an implementation phase, write under `impl/` only
  and do not silently edit specs to fit the code.
- "Done" is ratified by `./harness/verify.sh` (`impl/test.sh`, `impl/start.sh PORT`, and
  `harness/probe.sh`), never self-asserted (`INV-4`).

The 11 `SHARED` files in `harness/` (`./harness/modules.sh --list-shared`) are a sibling
module shared byte-for-byte with `../loyly`. Never fork them in Neuloa alone; keep them
aligned across siblings and verify with `./harness/modules.sh --siblings ../loyly` (and
`./harness/check.sh --strict` once Slice 01's golden is recorded). Do not add undeclared
files directly inside `harness/`.

For extended cycle orchestration (affordances, grading rooms, Allure 3 runtime senses,
OCI 1.1 provenance, or Bayesian posterior), invoke `../loyly/bin/loyly-clj` from the
sibling repository rather than duplicating `loyly-clj` or `plugins/` here.
