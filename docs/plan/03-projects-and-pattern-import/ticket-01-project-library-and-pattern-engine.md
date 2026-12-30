# Ticket 01: Multi-project library, parametric top-down raglan engine, local pattern importer, stash discovery matcher, and multi-project snapshots

Slice: `03-projects-and-pattern-import`
Covers scenarios in `spec.feature` (plus retaining all Slice 01 and Slice 02 behaviors):

- Default pinned Lille Stribe 6m project loads and switching across multiple projects preserves independent progress
- Parametric top-down raglan generator builds a valid multi-size custom-gauge timeline and refuses invalid dimensions
- Importing a structured external Nordic pattern creates a private multi-section project playable in Active Knitting Mode
- Sandnes Garn booklet or personal pattern notes can be imported locally and linked to matching stash yarns
- Find Patterns for This Yarn surfaces curated Nordic catalog links and launches a pre-linked project in one action
- Custom project deletion requires confirmation, Projects mode preserves Active Knitting ergonomics, and workspace snapshots restore all projects atomically

## Requirements

1. **Multi-Project Workspace Store (Preserving Pinned *Lille Stribe* 6m):**
   - Extend the workspace model to hold an ordered list of projects (`projects`), an
     `activeProjectId` (defaulting to `"lille-stribe-6m"` on a fresh workspace), and an
     expanded top-level `mode` accepting `active | planning | stash | projects`.
   - Seed `"lille-stribe-6m"` as the pinned default project (`pinned: true`, `kind:
     pinned_preset`, title `"Lille Stribe (6m)"`, publisher `"Filcolana"`, gauge `28 sts ×
     36 rows / 10 cm`, needles `3.0 mm` / `2.5 mm`, exact `233` steps, `22,124` stitches,
     `~81.5 g` at default `10/2` stripes, `80 / 20 / 15 g` on hand, `locked: true`).
   - Every project owns its own isolated runtime state: `currentStep` (`1..totalSteps`),
     `locked`, `mainRows`, `stripeRows`, `onHand` (`main`, `stripe`, `trim`), `roleLinks`
     (`main`, `stripe`, `trim`), and `lastUndoStep`.
   - `SelectProject` changes `activeProjectId` without altering any other project's step
     position, lock state, stripe rhythm, or role links, and all existing state/step/budget
     queries and commands (`ReadSimulationState`, `ReadConstructionSteps`, `StepRow`,
     `ToggleLock`, `JumpToStep`, `UndoJump`, `SetStripeRhythm`, `SetStashOnHand`,
     `LinkRoleToStash`) operate seamlessly against the currently active project.
   - `DeleteProject` requires `confirmed: true`, refuses deletion of any pinned project
     (`"lille-stribe-6m"`), removes the custom project when confirmed, and falls back to
     `"lille-stribe-6m"` if the deleted project was active.
   - Compute `progressPercent` per project (`0%` at step `1`, `100%` at `totalSteps`).

2. **Deterministic Parametric Top-Down Raglan Generator (`Q1`, `Q3`):**
   - Support `6` built-in baby-to-adult size presets derived from seamless top-down raglan
     proportions (`docs/wiki/pages/projects-and-pattern-import.md` §4):
     - `6m`: chest `52 cm`, neck `29 cm`, yoke depth `11.5 cm`, body `15.5 cm`, sleeve `16 cm`, edge `1.5 cm`
     - `12m`: chest `56 cm`, neck `31 cm`, yoke depth `12.5 cm`, body `18 cm`, sleeve `19 cm`, edge `2.0 cm`
     - `2y`: chest `60 cm`, neck `33 cm`, yoke depth `14 cm`, body `21 cm`, sleeve `22 cm`, edge `2.0 cm`
     - `Adult S` (`adult_s`): chest `94 cm`, neck `42 cm`, yoke depth `21 cm`, body `34 cm`, sleeve `44 cm`, edge `4.0 cm`
     - `Adult M` (`adult_m`): chest `104 cm`, neck `44 cm`, yoke depth `22.5 cm`, body `36 cm`, sleeve `45 cm`, edge `4.0 cm`
     - `Adult L` (`adult_l`): chest `114 cm`, neck `46 cm`, yoke depth `24 cm`, body `38 cm`, sleeve `46 cm`, edge `4.5 cm`
   - Validate inputs strictly before creating any project: non-empty `title`, `gaugeStsPer10cm`
     in `[8, 50]`, `gaugeRowsPer10cm` in `[10, 70]`, `needleMm` in `[1.5, 15.0]`, optional
     `edgeNeedleMm` in `[1.5, 15.0]` (defaulting to `max(1.5, needleMm - 0.5)`), `mainRows`
     in `[2, 14]` (default `10`), `stripeRows` in `[1, 6]` (default `2`), and positive
     dimensions if custom measurements are passed. Refuse invalid or non-positive inputs
     cleanly with an error without mutating existing projects.
   - Generate a stitch-conserved ordered step timeline across all raglan phases:
     1. `neck`: `neckSts = max(36, roundToMultiple(neckCm * stsPerCm, 4))`, `neckRows = max(4, round(edgeHeightCm * rowsPerCm))` on `edgeNeedleMm` in Trim color, plus 4-marker split (`rightBack + rightSleeve + front + leftSleeve + leftBack == neckSts`).
     2. `yoke_round`: compute `underarmCastOn` (`>= 2`, even), target chest stitches, and `raglanIncreases` (`>= 6`), placing `+8` raglan increase rounds (`+1` R Back, `+2` R Sleeve, `+2` Front, `+2` L Sleeve, `+1` L Back) on odd rounds followed by plain rounds to reach `yokeRounds`. Verify exact conservation: `yokeEndSts == neckSts + 8 * raglanIncreases`.
     3. `body` & `hem`: hold both sleeves (`sleeveHeld`), cast on `underarmCastOn` under each arm (`bodySts = frontYokeEnd + backYokeEnd + 2 * underarmCastOn`), work `bodyRounds` continuing stripe index from `yokeRounds`, then finish with `hemRows` on `edgeNeedleMm` in Trim color.
     4. `left_sleeve`, `left_cuff`, `right_sleeve`, `right_cuff`: each sleeve resumes at stripe index `yokeRounds` (seamless body-to-sleeve stripe alignment) with `sleeveStartSts = sleeveHeld + underarmCastOn`, schedules `-2` taper decrease rounds down toward cuff width, and finishes with `cuffRows` on `edgeNeedleMm` in Trim color.
   - Verify stitch-count conservation across every generated step and compute stitch-derived
     yarn requirements scaled to the project's gauge (`metersPerSt = 0.0155 * (28 / gaugeSts)`
     for stockinette, `0.0150 * (28 / gaugeSts)` for edge rows), keeping exact `0.0155` /
     `0.0150` on pinned *Lille Stribe* 6m.
   - When `prelinkStashEntryId` is supplied, pre-link that stash entry to the new project's
     `Main` role and derive its available grams / meterage immediately.

3. **Private User-Initiated Local Pattern Importer (`Q11`):**
   - `ImportLocalPattern` validates non-empty `title`, non-empty `publisher` (supporting
     presets `DROPS Design`, `Novita`, `Filcolana`, `Järbo`, `House of Yarn`, `Sandnes Garn`,
     `Lankava`, `Titityy`, `Tin Can Knits`, `Hobbii`, `Purl Soho`, `Knitty`, `Personal Notes`,
     or custom publisher text), optional `sourceLink` (stored strictly as a user reference
     link, never fetched or scraped), optional `yarnWeightGroup`, positive `gaugeStsPer10cm`,
     positive `gaugeRowsPer10cm`, positive `needleMm`, and an ordered non-empty `sections`
     list where every section has a non-empty `name`, integer `rowCount >= 1`, optional
     positive `stitchesPerRow`, `colorRole` (`main | stripe | trim`, defaulting to `main`),
     optional `needleMm`, and `instructions` text.
   - Expand ordered sections deterministically into `sum(section.rowCount)` construction
     steps carrying step number, section name, within-section row/round number, color role,
     needle size, color/needle transition alerts, instructions, and live stitch count
     (derived from `stitchesPerRow` when provided).
   - Evaluate stash role linking and gauge compatibility (`|entry.gaugeSts - project.gaugeSts| <= 1.5`)
     against the imported project's own target gauge (`gaugeStsPer10cm`, `needleMm`) in
     Planning Mode rather than hardcoding `28 sts / 3.0 mm`.
   - When `prelinkStashEntryId` is supplied, pre-link that stash entry to `Main`.

4. **Stash-to-Pattern Discovery Matcher:**
   - `DiscoverPatternsForYarn(entryId)` inspects the stash entry's brand, yarn line,
     weight/texture class, needle size, and stitch gauge (`sts / 10 cm`), maps it to the
     matching DROPS Yarn Group (`A` for `>= 23 sts`, `B` for `20–22 sts`, `C` for
     `16–19 sts`, `D` for `14–15 sts`, `E`/`F` for `<= 13 sts`), and returns curated,
     deterministic discovery links for `DROPS Design`, `Novita`, `Filcolana`, `Järbo`,
     `House of Yarn`, and `Ravelry`—ordered with direct brand/group matches first and clear
     human-readable match reasons (for example, highlighting DROPS Design Yarn Group B
     `21 sts / 4.0 mm` for `YRN-02`, Järbo for `YRN-01`, and Filcolana `28 sts / 3.0 mm`
     for `YRN-05`).
   - Return pre-filled project launch defaults (`gaugeStsPer10cm`, `gaugeRowsPer10cm`,
     `needleMm`, `yarnWeightGroup`, `suggestedPublisher`, `prelinkStashEntryId`) so the UI
     can launch either Parametric Raglan creation or Local Pattern Import pre-linked to
     that yarn in one action.

5. **Multi-Project Portable Workspace Snapshot (`Q10`):**
   - Extend `ExportWorkspaceSnapshot` and `ImportWorkspaceSnapshot` to include the full
     `projects` collection (pinned *Lille Stribe* 6m, custom parametric raglans, and
     privately imported patterns with all per-project state and role links),
     `activeProjectId`, `activeMode`, and all `stashEntries`, while remaining backward-
     compatible with Slice 02 single-project snapshots (migrating a Slice 02 snapshot into
     the pinned *Lille Stribe* 6m project cleanly).
   - Reject malformed, truncated, or invalid snapshots atomically without altering existing
     projects, active selection, or stash entries.
