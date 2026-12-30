# Spike: Browser SQLite WASM Storage for Static Hosting (GitHub Pages & Google Sites)

- **Date:** 2026-12-30
- **Scope:** Stack-specific technical proof outside `docs/` (`INV-2`). Evaluates running SQLite 3 in WebAssembly inside a static client-only build covering Slices `01-raglan-companion` and `02-yarn-stash-and-backup`, hosted on GitHub Pages (`https://ragavsathish.github.io/Neuloa/`) and embeddable via Google Sites (`Embed → By URL`).

## 1. Constraints Verified

1. **No custom HTTP response headers on GitHub Pages:**
   - GitHub Pages does not allow setting `Cross-Origin-Opener-Policy: same-origin` or `Cross-Origin-Embedder-Policy: require-corp`.
   - Therefore, OPFS `SyncAccessHandle` (`@sqlite.org/sqlite-wasm` OPFS VFS, which requires `SharedArrayBuffer`) cannot run natively on GitHub Pages without a Service Worker COOP/COEP shim—and COOP/COEP shims break cross-origin iframe embedding (e.g., Google Sites `Embed → By URL`).
2. **Offline / zero-CDN requirement (`Q10`):**
   - Both the JS loader and the `.wasm` binary must be served from relative paths (`./sql-wasm-browser.js`, `./sql-wasm-browser.wasm`) so multi-day offline knitting and subpath deployments (`/Neuloa/`) never hit external CDNs.
3. **Graceful degradation (`UX-02`):**
   - If IndexedDB is blocked (e.g., private browsing or strict sandboxed iframes), SQLite WASM continues operating in memory and surfaces a non-blocking persistence warning banner.

## 2. Chosen Stack & Bundle Footprint

- **Engine:** `sql.js@1.17.0` (MIT license, SQLite `3.54.1`), browser build (`sql-wasm-browser.js` + `sql-wasm-browser.wasm`), vendored under `impl/vendor/sql.js/`.
- **Persistence backend:** Browser `IndexedDB` (`neuloa-sqlite-v1`, object store `databases`, key `neuloa.sqlite`) storing the raw SQLite 3 binary (`db.export()`), serialized through an ordered write chain and awaited on every mutating `/api/*` request so reloads and rapid `0ms` sequential multi-field edits (`P8`) never race a pending write.
- **Asset footprint (uncompressed):**
  - `sql-wasm-browser.js`: `62.1 KB`
  - `sql-wasm-browser.wasm`: `688.3 KB` (~`359 KB` gzipped over HTTPS)
  - Total static bundle: 8 files (`.nojekyll`, `index.html`, `styles.css`, `app.js`, `static-api.js`, `sql-wasm-browser.js`, `sql-wasm-browser.wasm`, `favicon.ico`).

## 3. Relational Schema (`neuloa.sqlite`, `schema_version = 2`)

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

CREATE TABLE IF NOT EXISTS role_links (
  role TEXT PRIMARY KEY CHECK (role IN ('main', 'stripe', 'trim')),
  entry_id TEXT
);

CREATE TABLE IF NOT EXISTS stash_entries (
  id TEXT PRIMARY KEY,
  sort_order INTEGER NOT NULL,
  confidence TEXT NOT NULL,
  brand TEXT NOT NULL,
  yarn_line TEXT NOT NULL,
  color TEXT NOT NULL,
  texture_weight TEXT NOT NULL,
  fiber_content TEXT NOT NULL,
  skein_grams REAL,
  skein_meters REAL,
  meters_per_gram REAL,
  weight_length_label TEXT,
  known_grams REAL,
  needle_label TEXT,
  gauge_sts_per_10cm REAL,
  gauge_label TEXT,
  care_instructions TEXT,
  quantity REAL NOT NULL,
  location TEXT NOT NULL,
  reference_catalog_id TEXT,
  source_url TEXT,
  retailer_url TEXT,
  notes TEXT NOT NULL
);
```

All workspace mutations commit `session_state`, `role_links`, and `stash_entries` inside a single SQLite transaction (`BEGIN TRANSACTION` … `COMMIT`) and export valid SQLite 3 bytes (`SQLite format 3\0`).

### Schema Migration & Compatibility

- **Cycle 03 → Cycle 05 upgrade:** When an existing browser opens a Cycle 03 `neuloa.sqlite` (`schema_version = 1`, containing only `session_state`), startup creates `role_links` and `stash_entries`, preserves the existing `session_state` row verbatim, seeds the 36-entry (`39`-skein) yarn stash corpus, bumps `schema_version` to `2`, and flushes the upgraded database to IndexedDB.
- **Legacy `localStorage` migration:** If no `session_state` row exists in SQLite yet, any legacy `neuloa.lille-stribe-6m.session.v1` entry in `localStorage` migrates once automatically alongside the seeded stash.
- **Inspection & portable export helper:** `window.neuloaSqlite` exposes `ready()`, `status()`, `exportBytes()`, `downloadBackup(filename)`, and `query(sql, params)`.

## 4. Verification Summary

Verified via headless Chromium against `impl/dist/` served from a plain static HTTP server under subpath `/Neuloa/` (zero backend API server, no COOP/COEP headers):

- SQLite `3.54.1` WASM boots offline from `./sql-wasm-browser.wasm` with `SQLite format 3\0` header, `0` console errors, and `0` 404s.
- Initial relational state seeds `36` rows (`39` skeins) in `stash_entries`, `3` rows in `role_links`, and `1` row in `session_state`.
- End-to-end mutations—adding `YRN-37`, identifying `YRN-12` as DROPS Karisma + `50g`, linking `YRN-05` to `Stripe`, `YRN-02` to `Trim`, and `YRN-16` to `Main`, rapid `0ms` `Main`/`Stripe`/`Trim` gram edits, exporting & atomically re-importing a workspace snapshot, and reloading after `localStorage.clear()`—all persist directly from IndexedDB SQLite.
- Upgrading a Cycle 03 `schema_version = 1` SQLite binary preserves prior `session_state` while seeding `stash_entries` and `role_links`.
- Desktop (`1280×800`) and mobile (`390×844`) viewports pass with `0` console errors, `0` 404s, and `0` horizontal overflow.
