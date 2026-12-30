# impl/

Disposable build product generated from `docs/plan/`. Currently holds the operator-accepted
**Cycle 05** build of Slices `01-raglan-companion` + `02-yarn-stash-and-backup`
(`source_commit` `c08e057`, `18/18` pass + `P1`–`P8` verified on Contact Sheet).

Whatever stack a regeneration uses, the ratifying gate's contract is two executable
entrypoints here:

- `test.sh`: runs the whole suite, exits non-zero on any failure
- `start.sh PORT`: serves the app over HTTP on `PORT` in the foreground (must answer
  within the gate's 10-second boot budget)

Run `./harness/verify.sh` from the repository root to ratify this build at any time.
Run `node impl/build-static.js` to emit a client-only static bundle into `impl/dist/`
(backed by offline browser SQLite 3 WASM via `sql.js` with typed relational tables
`session_state`, `role_links`, and `stash_entries` persisted to `IndexedDB`, suitable
for GitHub Pages and Google Sites `By URL` embeds; see `spikes/browser-sqlite-wasm/`).

Note: `impl/` is listed in `FENCED_PATHS` in `harness/config.sh` and is physically removed
by `./harness/fence.sh` when cutting a fresh clean room.
