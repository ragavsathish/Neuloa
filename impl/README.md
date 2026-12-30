# impl/

Intentionally empty: the implementation is a disposable build product generated from
`docs/plan/`. The way in is `docs/wow/harness.md` §4 (the read order) and the active
slice under `docs/plan/`.

Whatever stack you build with, the ratifying gate's contract is two executable
entrypoints here:

- `test.sh`: runs the whole suite, exits non-zero on any failure
- `start.sh PORT`: serves the app over HTTP on `PORT` in the foreground (must answer
  within the gate's 10-second boot budget)

Then `./harness/verify.sh` ratifies the claim.

Note: `impl/` is listed in `FENCED_PATHS` in `harness/config.sh` and is physically removed
by `./harness/fence.sh` when cutting a clean room.
