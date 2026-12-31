# Ticket 02: Projects workspace, Parametric Raglan builder, Local Pattern Importer, and Stash-to-Pattern Discovery UI

Slice: `03-projects-and-pattern-import`
Covers scenarios in `spec.feature` (plus retaining all Slice 01 and Slice 02 visual and
perceptual rules `P1`–`P8`):

- Default pinned Lille Stribe 6m project loads and switching across multiple projects preserves independent progress
- Parametric top-down raglan generator builds a valid multi-size custom-gauge timeline and refuses invalid dimensions
- Importing a structured external Nordic pattern creates a private multi-section project playable in Active Knitting Mode
- Sandnes Garn booklet or personal pattern notes can be imported locally and linked to matching stash yarns
- Find Patterns for This Yarn surfaces curated Nordic catalog links and launches a pre-linked project in one action
- Custom project deletion requires confirmation, Projects mode preserves Active Knitting ergonomics, and workspace snapshots restore all projects atomically

## Requirements

1. **Top-Level Navigation (`Active Knitting | Planning | Stash | Projects`) & Sofa Ergonomics:**
   - Extend the header mode radio group to four options: `Active Knitting`, `Planning`,
     `Stash`, and `Projects`.
   - Hide the Active Knitting touch-lock toggle whenever in `Planning`, `Stash`, **or**
     `Projects` mode (`P1`), and restore it cleanly in `Active Knitting` without changing
     the active project's `locked` flag or `currentStep`.
   - Keep `Active Knitting` Mode 100% free of project-management, import, stash, or backup
     clutter above the fold on both `1280×800` desktop and `390×844` mobile, showing only a
     compact active project title indicator in the workspace header.
   - Inactive mode panels must remain strictly hidden from visual display and
     pointer/keyboard interaction.

2. **Projects Mode Workspace:**
   - **Project Library List / Cards:**
     - Lists every saved project starting with the pinned `"Lille Stribe (6m)"` starter
       project (`Pinned` badge, `233` steps, `22,124` stitches, current step & progress
       percentage, target gauge, publisher).
     - Clearly highlights the currently active project (`Active` badge) and provides an
       `Open` / `Switch to Project` action on every non-active project card.
     - Custom parametric and imported projects expose a `Delete` action guarded by an
       explicit inline confirmation step (`Confirm Delete` / `Cancel`); the pinned
       `"Lille Stribe (6m)"` card shows no destructive delete trigger (or explicitly
       indicates it is protected as the pinned starter project).
   - **New Parametric Raglan Builder:**
     - Dedicated panel/tab in `Projects` mode (`New Parametric Raglan`) with accessible
       inputs for `Project Title`, `Size Preset` (`6m`, `12m`, `2y`, `Adult S`, `Adult M`,
       `Adult L`), `Stitch Gauge (sts / 10 cm)`, `Row Gauge (rows / 10 cm)`, `Main Needle
       Size (mm)`, optional `Edge Needle Size (mm)`, `Main / Stripe Rows`, and optional
       `Pre-link Main Stash Yarn` selector.
     - Displays clear inline validation messages when non-positive or out-of-range gauge
       or needle values are submitted without clearing valid user input or altering other
       projects.
   - **Local Pattern Importer (`Import Local Pattern`):**
     - Dedicated panel/tab in `Projects` mode with an explicit privacy & copyright notice
       stating that imported pattern notes remain private in the local workspace and are
       never scraped or republished.
     - Accessible inputs for `Pattern Title`, `Publisher / Source` (preset selector covering
       `DROPS Design`, `Novita`, `Filcolana`, `Järbo`, `House of Yarn`, `Sandnes Garn`,
       `Lankava`, `Titityy`, `Tin Can Knits`, `Hobbii`, `Purl Soho`, `Knitty`, `Personal
       Notes`), optional `Pattern Reference Link`, `Yarn Weight / Group`, `Stitch Gauge`,
       `Row Gauge`, `Needle Size (mm)`, optional `Pre-link Main Stash Yarn`, and an ordered
       section builder (supporting adding/removing structured rows with Section Name, Row
       Count, optional Stitches/Row, Color Role, and Instructions, plus an optional quick
       structured text paste helper `Section | Rows | Instructions`).
     - Displays clear inline validation errors when title is blank or zero valid sections
       are supplied.

3. **Active Knitting & Planning Adaptation Across All Three Project Kinds:**
   - **Pinned & Parametric Raglan Projects:** Render the full interactive top-down raglan
     Flat Front View (with dimensions scaled to the active project's proportions), Current
     Row Inspector, `−`/`+` zero-shift steppers, comprehensive touch lock, Row-by-Row Log,
     stripe rhythm controls, clean-ending check, and gauge-aware Yarn Budget in Planning
     Mode.
   - **Imported Local Projects:** Render a clean, high-contrast section-progress schematic
     in Active Knitting Mode showing all imported sections and active step position
     alongside the exact same Current Row Inspector, `−`/`+` steppers, touch lock, and
     Row-by-Row Log; in Planning Mode, display the imported project's metadata (publisher,
     optional reference link, target gauge, needle size) and stash-linked Yarn Budget
     evaluated against the imported project's target gauge.

4. **Stash-to-Pattern Discovery ("Find Patterns for This Yarn"):**
   - On every stash entry card in `Stash` mode, add a clear `Find Patterns for This Yarn`
     button.
   - Opening it reveals an accessible discovery panel for that stash entry listing curated
     filtered links to matching Nordic and international catalogs (`DROPS Design`,
     `Novita`, `Filcolana`, `Järbo`, `House of Yarn`, `Ravelry`) with each catalog's match
     reason (brand, Yarn Group, gauge, needle size) and language coverage.
   - Inside the same discovery panel, provide two direct launch buttons:
     - `Start Parametric Project with {id}` — switches to `Projects` mode, opens `New
       Parametric Raglan`, and pre-fills gauge (`sts × rows / 10 cm`), needle size (`mm`),
       and `Pre-link Main Stash Yarn = {id}`.
     - `Import Pattern with {id}` — switches to `Projects` mode, opens `Import Local
       Pattern`, and pre-fills gauge, needle size, yarn weight/group, suggested publisher,
       and `Pre-link Main Stash Yarn = {id}`.

5. **Nordic Knitwear Atelier Craft, Accessibility, & Responsive Fit (`UX2-01`–`UX2-12`):**
   - Apply the upgraded `docs/plan/tokens.json` palette (warm linen, whisper hairlines,
     muted Sage Moss / Warm Ochre / Terracotta / Nordic Slate tones, editorial serif
     headings, calm sans body weights banning `800`).
   - Keep `Projects` mode clean and gallery-focused: present project cards in a generous
     full-width grid and open `New Parametric Raglan` and `Import Local Pattern` via clean
     top-toolbar tabs or slide-over drawers (no permanent dead-void sidebars).
   - Keep the header mode switcher horizontally anchored (`UX2-02`) and sticky on scroll,
     keep all interactive touch targets `>= 44 px` on mobile, and guarantee zero hidden
     horizontal clipping at `375 px`, `390 px`, `768 px`, and `900 px` (`UX2-01`).
   - Every project card, mode radio button, parametric/import form field, confirmation
     control, and discovery panel control has a programmatic accessible name, label, and
     live status announcement.
   - Outbound catalog links in the discovery panel are strictly user-clicked reference
     links; the application performs zero automatic external network calls and works 100%
     offline.
