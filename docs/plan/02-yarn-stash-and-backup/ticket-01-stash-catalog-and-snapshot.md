# Ticket 01: Stash inventory corpus, Nordic reference catalog, stash-linked budgeting, and portable snapshot API

Slice: `02-yarn-stash-and-backup`
Covers scenarios in `spec.feature` (plus retaining all Slice 01 behaviors):

- Seeded 36-entry Nordic yarn stash loads with exact confidence counts and supports filtering
- Adding an unlabeled yarn and identifying an obscured entry via the Nordic catalog persists across reloads
- Linking verified stash yarns to budget roles applies actual meterage and reports gauge compatibility
- Linking an unlabeled unweighed stash entry warns instead of fabricating weight and allows unlinking
- Exporting and importing a workspace snapshot restores knitting progress and stash edits across reloads
- Invalid snapshot files are rejected cleanly and Stash mode never disrupts Active Knitting ergonomics

## Requirements

1. **Seeded 36-Entry / 39-Skein Home Yarn Stash & 7-Line Nordic Reference Catalog:**
   - Seed the workspace on first initialization with the exact 36 entries (`YRN-01`–`YRN-36`)
     from `raw/sources/2026-12-21-yarn-stash-inventory.md` totaling `39.0` skeins/balls:
     - `5` `confirmed`: `YRN-01` (Järbo Alpacka Solo, 50 g / 167 m, `3.34 m/g`, `23–24 sts x 31 rows`, `3.5 mm`),
       `YRN-02` (DROPS Karisma, 50 g / 100 m, `2.00 m/g`, `21 sts x 28 rows`, `4.0 mm`),
       `YRN-03` (DROPS Merino Extra Fine, 50 g / 105 m, `2.10 m/g`, `21 sts x 28 rows`, `4.0 mm`),
       `YRN-04` (Sandnes Garn Double Sunday, 50 g / 108 m, `2.16 m/g`, `20–22 sts`, `3.5–4.0 mm`),
       `YRN-05` (Sandnes Garn Sunday, 50 g / 235 m, `4.70 m/g`, `28 sts`, `3.0 mm`).
     - `2` `partial`: `YRN-06` (Sandnes Garn, White / cream, `50 g (est.)`),
       `YRN-07` (Likely Sandnes Garn, `"ALPAKK..."`, Pale / blush pink, `50 g (est.)`).
     - `5` `obscured`: `YRN-12`, `YRN-19`, `YRN-24`, `YRN-29`, `YRN-31`.
     - `24` `unlabeled`: `YRN-08`–`YRN-11`, `YRN-13`–`YRN-18`, `YRN-20`–`YRN-23`,
       `YRN-25`–`YRN-28`, `YRN-30`, `YRN-32`–`YRN-36` (note `YRN-17`, `YRN-27`, `YRN-32`
       each have quantity `2.0`, bringing total skeins to `39`).
   - Include all `7` verified Nordic reference yarn lines from `docs/wiki/pages/yarn-stash-inventory.md`
     §4 (`Järbo Alpacka Solo`, `DROPS Karisma (Uni Colour)`, `DROPS Merino Extra Fine`,
     `Sandnes Garn Double Sunday`, `Sandnes Garn Sunday`, `Sandnes Garn Alpakka`,
     `Sandnes Garn Mini Alpakka`) so obscured/partial/unlabeled entries can be upgraded
     with one selection.
   - Always compute summary metrics (`totalEntries`, `totalSkeins`, `confirmed`, `partial`,
     `obscured`, `unlabeled`) dynamically from the current stash entries.

2. **Add & Update Stash Entries with Honest Validation:**
   - `AddStashEntry` creates the next sequential ID (`YRN-37`, `YRN-38`, …) accepting
     minimal unlabeled metadata (`color`, `textureWeight`, `location`, `quantity`),
     defaulting confidence to `unlabeled` (unless a verified reference yarn or explicit
     confidence is supplied), and leaving unknown technical fields null/`Unknown`.
   - `UpdateStashEntry` supports editing `confidence`, `brand`, `yarnLine`, `color`,
     `textureWeight`, `location`, `quantity`, `knownGrams`, `notes`, and applying a
     `referenceId` from the 7-yarn catalog (which sets `confidence = confirmed` and
     populates verified brand, yarn line, fiber, skein weight/length, `m/g`, needle size,
     gauge, and care instructions).
   - Reject missing required text on add, non-positive `quantity` (`<= 0`), or negative
     `knownGrams` (`< 0`) with a clear validation error without mutating stored data.

3. **Stash-Linked Project Yarn Budget (`Q2` Resolution):**
   - Extend session state with `mode` accepting `active | planning | stash` (still
     defaulting to `active` with `locked: true` and preserving `currentStep` across all
     mode switches) and `roleLinks: { main: null, stripe: null, trim: null }`.
   - In yarn budget calculation per role (`main`, `stripe`, `trim`):
     - If unlinked: keep exact Slice 01 behavior (`4.2 m/g` calibration, manual `onHand[role]`).
     - If linked to a stash entry with verified `metersPerGram`: compute
       `grams = meters / entry.metersPerGram` and `safeNeed = grams * 1.10`, disclose the
       role's actual `m/g` (e.g., `4.70 m/g` for `YRN-05`, `2.00 m/g` for `YRN-02`), and
       derive available grams from `knownGrams ?? (skeinGrams * quantity)` when linked
       (while still letting the knitter override manually).
     - Compute gauge compatibility against *Lille Stribe*'s `28 sts / 10 cm` on `3.0 mm`:
       - `match` when `|entry.gaugeSts - 28| <= 1.5` (e.g., `YRN-05` Sandnes Garn Sunday
         `28 sts / 3.0 mm`, `Sandnes Garn Mini Alpakka` `27 sts / 3.0 mm`).
       - `mismatch` when `|entry.gaugeSts - 28| > 1.5` (e.g., `YRN-02` DROPS Karisma
         `21 sts / 4.0 mm`), returning a clear human-readable comparison string.
       - `unknown` when gauge is unknown/unlabeled.
     - If linked to an unlabeled or unweighed entry (`knownGrams == null && skeinGrams == null`,
       such as `YRN-16`): do **not** overwrite or fabricate `onHand[role]`; flag
       `weightUnverified: true` and `meterageFallback: true` (`4.2 m/g` disclosed).
     - Unlinking (`entryId: null`) clears the role link cleanly back to unlinked manual
       gram budgeting at `4.2 m/g`.

4. **Atomic Portable Workspace Snapshot Export & Import (`Q10`):**
   - `ExportWorkspaceSnapshot` returns a self-contained portable snapshot payload carrying
     format version, export timestamp, full `session` state (including `currentStep`,
     `mode`, `locked`, `mainRows`, `stripeRows`, `onHand`, `roleLinks`), and all
     `stashEntries`.
   - `ImportWorkspaceSnapshot` validates the entire payload strictly **before** committing:
     verify format version, valid session fields/bounds, valid array of stash entries with
     unique IDs, valid confidence levels, positive quantities, and valid role links.
   - If valid, replace session + role links + stash atomically and persist durably so a
     subsequent reload restores the exact imported state.
   - If malformed, truncated, or failing any validation check, return an error response
     and leave the existing session, role links, and stash entries 100% unchanged.
