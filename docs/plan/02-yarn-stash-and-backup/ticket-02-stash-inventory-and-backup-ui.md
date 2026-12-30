# Ticket 02: Stash inventory UI, Planning role-to-stash linking, and portable Backup & Restore

Slice: `02-yarn-stash-and-backup`
Covers scenarios in `spec.feature` (plus retaining all Slice 01 visual & perceptual rules
`P1`–`P6`):

- Seeded 36-entry Nordic yarn stash loads with exact confidence counts and supports filtering
- Adding an unlabeled yarn and identifying an obscured entry via the Nordic catalog persists across reloads
- Linking verified stash yarns to budget roles applies actual meterage and reports gauge compatibility
- Linking an unlabeled unweighed stash entry warns instead of fabricating weight and allows unlinking
- Exporting and importing a workspace snapshot restores knitting progress and stash edits across reloads
- Invalid snapshot files are rejected cleanly and Stash mode never disrupts Active Knitting ergonomics

## Requirements

1. **Top-Level Mode Switch (`Active Knitting | Planning | Stash`) & Slice 01 Parity:**
   - Extend the header mode radio group to three options: `Active Knitting`, `Planning`,
     and `Stash`.
   - Hide the touch-lock toggle whenever in `Planning` **or** `Stash` mode (`P1`), and
     restore it cleanly in `Active Knitting` without changing `locked` or `currentStep`.
   - Keep `Active Knitting` mode 100% free of stash or backup clutter above the fold on
     both `1280×800` desktop and `390×844` mobile.
   - Inactive mode panels must be strictly hidden from visual display and pointer/keyboard
     interaction.

2. **Stash Mode Workspace:**
   - **Live Summary Strip:** Shows derived counts for `Entries` (`36`), `Skeins` (`39`),
     `Confirmed` (`5`), `Partial` (`2`), `Obscured` (`5`), and `Unlabeled` (`24`), updating
     immediately on add, identify, edit, or snapshot import.
   - **Filter & Search Bar:**
     - Confidence filter pills (`All`, `Confirmed`, `Partial`, `Obscured`, `Unlabeled`)
       plus a `Gauge match (3.0 mm)` toggle and live text search matching ID, brand, yarn
       line, color, location, and notes.
   - **Add Yarn Form:**
     - Allows adding an unlabeled yarn with minimal fields (`Color`, `Texture / Weight`,
       `Location`, `Qty`), plus optional confidence, verified Nordic reference yarn
       selector, weighed grams, and notes.
     - Displays inline validation feedback on invalid inputs (negative qty / grams) without
       clearing valid user input.
   - **Stash List & Inline Identify / Weigh Editor:**
     - Each entry card/row shows its ID (`YRN-01`..), confidence badge, brand/line (or
       honest `Unlabeled` / `Labeled (obscured)`), color, texture/weight, quantity,
       location, known meterage/gauge (or `Unknown`), and deduplication/provenance notes.
     - Each entry has an `Edit / Identify` action allowing the knitter to pick one of the
       7 verified Nordic reference yarns (auto-populating meterage & gauge and promoting
       to `Confirmed`), record weighed grams (`knownGrams`), or edit quantity/location/notes.
   - **Portable Backup & Restore Panel (in Stash mode):**
     - Clear `Export Backup` button that triggers a real file download of the portable
       workspace snapshot (`neuloa-workspace-snapshot` file).
     - Clear `Import Backup` file input / button that uploads and restores a snapshot
       atomically, showing a confirmation banner on success or a clear inline alert on
       corrupted/invalid files while leaving existing state untouched.

3. **Planning Mode — Stash-Linked Yarn Budget Controls:**
   - Inside each of the 3 Yarn Budget role cards (`Main`, `Stripe`, `Trim`), add an
     accessible `Stash yarn` selector listing `Manual (unlinked)` plus all stash entries
     (showing ID, color, brand/line, and confidence).
   - When linked to a verified entry:
     - Show the linked entry badge, its active calibration (`4.70 m/g`, `2.00 m/g`, etc.),
       and a high-contrast gauge badge:
       - `Gauge match` (e.g., `28 sts / 3.0 mm`) in warm green/neutral success tone.
       - `Gauge mismatch` (e.g., `21 sts / 4.0 mm vs 28 sts / 3.0 mm`) in clear warning tone.
     - Provide a one-click `Unlink` action (or selecting `Manual (unlinked)`) returning
       cleanly to `4.2 m/g`.
   - When linked to an unlabeled/unweighed entry (like `YRN-16`):
     - Show a clear notice that weight & meterage are unverified and `4.2 m/g` fallback
       calibration is active; keep the `On hand (g)` numeric input editable without losing
       focus while typing.
   - Preserve compact vertical spacing on `1280×800` desktop (`P5`) and zero horizontal
     overflow or orphan unit wraps on `390×844` mobile (`P6`).

4. **Accessibility & Offline Self-Containment:**
   - Every filter, search input, stash selector, add/edit form field, and backup export/import
     control has a programmatic accessible name, label, and live status announcement.
   - Zero external font/script/CDN requests; works 100% offline.
