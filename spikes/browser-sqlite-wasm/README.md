# Spike: Browser SQLite WASM Storage for Static Hosting (GitHub Pages & Google Sites)

- **Date:** 2026-12-30
- **Scope:** Stack-specific technical proof outside `docs/` (`INV-2`). Evaluates running SQLite 3 in WebAssembly inside a static client-only build hosted on GitHub Pages (`https://ragavsathish.github.io/Neuloa/`) and embeddable via Google Sites (`Embed → By URL`).

## 1. Constraints Verified

1. **No custom HTTP response headers on GitHub Pages:**
   - GitHub Pages does not allow setting `Cross-Origin-Opener-Policy: same-origin` or `Cross-Origin-Embedder-Policy: require-corp`.
   - Therefore, OPFS `SyncAccessHandle` (`@sqlite.org/sqlite-wasm` OPFS VFS, which requires `SharedArrayBuffer`) cannot run natively on GitHub Pages without a Service Worker COOP/COEP shim—and COOP/COEP shims break cross-origin iframe embedding (e.g., Google Sites `Embed → By URL`).
2. **Offline / zero-CDN requirement (`Q10`):**
   - Both the JS loader and the `.wasm` binary must be served from relative paths (`./sql-wasm-browser.js`, `./sql-wasm-browser.wasm`) so multi-day offline knitting and subpath deployments (`/Neuloa/`) never hit external CDNs.
3. **Graceful degradation (`UX-02`):**
   - If IndexedDB is blocked (e.g., private browsing or strict sandboxed iframes), SQLite WASM continues operating in memory and surfaces a non-blocking persistence notice.

## 2. Chosen Stack & Bundle Footprint

- **Engine:** `sql.js@1.17.0` (MIT license), browser build (`sql-wasm-browser.js` + `sql-wasm-browser.wasm`), vendored under `impl/vendor/sql.js/`.
- **Persistence backend:** Browser `IndexedDB` (`neuloa-sqlite-v1`, object store `databases`, key `neuloa.sqlite`) storing the raw SQLite 3 binary (`db.export()`), awaited on every mutating `/api/*` request so reloads never race a pending write.
- **Asset footprint (uncompressed):**
  - `sql-wasm-browser.js`: `62.1 KB`
  - `sql-wasm-browser.wasm`: `688.3 KB` (~`359 KB` gzipped over HTTPS)
  - Total static bundle: 8 files (`.nojekyll`, `index.html`, `styles.css`, `app.js`, `static-api.js`, `sql-wasm-browser.js`, `sql-wasm-browser.wasm`, `favicon.ico`).

## 3. Relational Schema (`neuloa.sqlite`)

```sql
CREATE TABLE IF NOT EXISTS schema_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS session_state (
  id TEXT PRIMARY KEY CHECK (id = 'default'),
  pattern_id TEXT NOT NULL,
  mode TEXT NOT NULL,
  locked INTEGER NOT NULL,
  current_step INTEGER NOT NULL,
  main_rows INTEGER NOT NULL,
  stripe_rows INTEGER NOT NULL,
  on_hand_main REAL NOT NULL,
  on_hand_stripe REAL NOT NULL,
  on_hand_trim REAL NOT NULL,
  last_undo_step INTEGER,
  updated_at TEXT NOT NULL
);
```

This schema keeps Slice 01 session fields strongly typed and leaves room for Slice 02 tables (`yarn_stash`, `yarn_catalog`, `projects`) inside the same `.sqlite` file, which can be exported cleanly as a standard SQLite 3 binary (`SQLite format 3\0`).

## 4. Verification Summary

Verified via headless Chromium against `impl/dist/` served from a plain static HTTP server under subpath `/Neuloa/` (no Node API server, no COOP/COEP headers):

- SQLite 3 WASM boots offline from `./sql-wasm-browser.wasm` with `0` console errors and `0` failed requests.
- Writes commit valid SQLite 3 database bytes (`SQLite format 3\0`) to IndexedDB before `/api/*` responses resolve.
- Full page reload restores mode, active step, stripe ratio, and on-hand stash weights directly from `session_state` in IndexedDB.
- Legacy `localStorage` state (if present) migrates once into SQLite automatically.
