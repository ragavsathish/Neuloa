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

2. **Stash Mode Workspace — Tactile Yarn Shelf (`UX2-04`, `UX2-11`):**
   - **Unified Interactive Summary & Filter Bar (no duplicate KPI boxes):** Combine summary
     counts and confidence filters into a single compact interactive bar (`All 36`,
     `Confirmed 5`, `Partial 2`, `Obscured 5`, `Unlabeled 24`, plus `3.0 mm match` toggle,
     total `39 skeins` summary, and live text search) so cards start high above the fold on
     both desktop and mobile.
   - **Header Action Drawers (`Add Yarn` & `Backup & Restore` — NO permanent sidebar):**
     - Place clear `+ Add Yarn` and `Backup & Restore` action buttons in the Stash top
       toolbar opening clean slide-over drawers or modals (reachable in `0` scrolls on both
       desktop and mobile, freeing the full desktop width for a calm 2-column yarn gallery
       with zero dead vertical void).
     - `Add Yarn` drawer accepts minimal unlabeled fields (`Color`, `Texture / Weight`,
       `Location`, `Qty`), plus optional confidence, verified Nordic reference yarn
       selector, weighed grams, and notes, with inline validation feedback on invalid inputs.
     - `Backup & Restore` drawer provides a styled `Export Backup` button and styled
       `Import Backup` file dropzone/selector showing confirmation on restore or a clear
       inline error on corrupted/invalid files without altering existing state.
   - **Visual Swatch-Led Yarn Gallery Cards:**
     - Every yarn card displays a tactile **visual color swatch** matched to its color
       description (with a subtle fuzzy/smooth texture cue).
     - On unlabeled or obscured entries, lead with **Color + Texture** as the primary title
       (e.g., `Pale / butter yellow · Smooth`), tucking the ID (`YRN-16`) and confidence
       into quiet secondary metadata and omitting repeated `Unknown` key-value noise in
       favor of one concise `Identify` prompt.
     - Differentiate confidence visually via subtle muted left-accent tones and contextual
       action labels (`Identify` for obscured/unlabeled/partial vs `Edit` for confirmed).
     - Each entry has an inline or drawer editor allowing the knitter to pick one of the
       7 verified Nordic reference yarns (auto-populating meterage & gauge and promoting
       to `Confirmed`), record weighed grams (`knownGrams`), or edit color, texture,
       quantity, location, and deduplication notes.

3. **Planning Mode — Clean Stash-Linked Yarn Budget Controls (`UX2-06`, `UX2-11`):**
   - Inside each of the 3 Yarn Budget role cards (`Main`, `Stripe`, `Trim`), provide an
     accessible grouped `Stash yarn` selector (grouping `Matches 3.0 mm gauge`, `Other
     confirmed`, and `Unlabeled / Needs ID`, showing ID, color, brand/line, and `m/g`)
     stacked cleanly on narrow viewports so labels are never truncated to `168 px`.
   - Eliminate redundant badge stacks: do not duplicate the linked yarn's name in an extra
     pill directly beneath the selector. Show one quiet status indicator (`Pass`, `Tight`,
     or `Short`) with muted botanical/mineral tones, a sleek progress bar, and a concise
     inline note ONLY when a linked yarn has a gauge mismatch (`21 sts / 4.0 mm vs 28 sts /
     3.0 mm`), unverified weight (`4.2 m/g fallback`), or manual gram override differing
     from the linked stash weight.
   - Provide a clean `Unlink` action returning cleanly to manual gram budgeting at `4.2 m/g`.
   - Keep `On hand (g)` editable without losing focus and commit rapid back-to-back edits
     across `Main`, `Stripe`, and `Trim` cleanly (`P8`).
   - Preserve compact vertical spacing on `1280×800` desktop (`P5`) and zero horizontal
     overflow or orphan unit wraps on `390×844` mobile (`P6`).

4. **Accessibility & Offline Self-Containment:**
   - Every filter, search input, stash selector, drawer form field, and backup export/import
     control has a programmatic accessible name, label, `>= 44 px` touch height on mobile,
     and live status announcement.
   - Zero external font/script/CDN requests; works 100% offline.
