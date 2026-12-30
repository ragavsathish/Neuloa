# harness/oracle/

Recorded byte-for-byte oracle goldens for Neuloa's harness tools:

- `checklist.golden.json` — recorded with `./harness/oracle.sh record` once the first
  ready slice (`docs/plan/01-<slug>/spec.feature`) exists and is stamped.
- `scoreboard-01.golden` — recorded once `harness/cycles/01/scores.json` is filed.

Never hand-edit files in this directory, and never re-record a golden merely to silence
a failing check without documenting the reason in `harness/README.md`.
