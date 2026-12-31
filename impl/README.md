# impl/

Disposable build product generated from `docs/plan/`. Currently holds the operator-accepted
**Cycle 06** build covering all three slices (`01-raglan-companion`,
`02-yarn-stash-and-backup`, `03-projects-and-pattern-import`) with the **Nordic Knitwear
Atelier** UX redesign (`source_commit` `98d8f57`, `24/24` independent `flash` pass +
`P1`–`P8` + `UX2-01`–`UX2-12`).

Whatever stack a regeneration uses, the ratifying gate's contract is two executable
entrypoints here:

- `test.sh`: runs the whole suite, exits non-zero on any failure
- `start.sh PORT`: serves the app over HTTP on `PORT` in the foreground (must answer
  within the gate's 10-second boot budget)

Run `./harness/verify.sh` from the repository root to ratify this build at any time.
Run `node impl/build-static.js` to emit a client-only static bundle into `impl/dist/`
(backed by offline browser SQLite 3 WASM via `sql.js` persisted to `IndexedDB` with
`schema_version = 3`: `workspace_state`, `projects`, and `stash_entries`, plus WASM
preload and automatic migration from earlier cycles; see `spikes/browser-sqlite-wasm/`).

Note: `impl/` is listed in `FENCED_PATHS` in `harness/config.sh` and is physically removed
by `./harness/fence.sh` when cutting a fresh clean room.
