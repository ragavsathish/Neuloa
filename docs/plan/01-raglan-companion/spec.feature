Feature: Raglan companion core
  Neuloa models Filcolana Lille Stribe (Size 6m / 68 cl) as a data-driven top-down
  raglan pattern configuration producing 233 ordered steps. One deterministic timeline
  and one validated session state drive the garment visualization, current row inspector,
  row-by-row log, clean-ending check, and stitch-derived yarn budget. Planning Mode and
  Active Knitting Mode separate stripe/stash tuning from hands-safe sofa row stepping.

  Rule: Top-down raglan construction derives all 233 steps and milestone stitch counts from configuration

    @item-01-001
    Scenario: Default Lille Stribe 6m configuration produces 233 steps with exact milestone stitch counts
      Given the Lille Stribe 6m pattern configuration is loaded with default stripe ratio 10 Main and 2 Stripe
      When the garment construction timeline is generated
      Then the timeline contains exactly 233 ordered steps
      And Phase 1 Neckband covers steps 1 to 5 with 82 active stitches on 2.5 mm needles
      And Phase 2 Flat Keyhole Yoke covers steps 6 to 21 growing from 82 to 138 stitches across 7 raglan increases
      And Phase 3 Round Yoke covers steps 22 to 46 joining in the round on step 22 and growing to 242 stitches across 20 total increases
      And Phase 4 Underarm Split and Body covers steps 47 to 102 holding 51 stitches per sleeve and casting on 3 underarm stitches per side for 146 body stitches
      And Phase 5 Rolled Hem covers steps 103 to 107 decreasing to 132 stitches on 2.5 mm needles
      And Left Sleeve covers steps 108 to 165 picking up 4 underarm stitches for 55 stitches and tapering across 4 decreases to 47 stitches followed by Left Cuff steps 166 to 170 at 40 stitches
      And Right Sleeve covers steps 171 to 228 from 55 to 47 stitches followed by Right Cuff steps 229 to 233 at 40 stitches

    @item-01-002
    Scenario: Transition steps raise color and needle alerts with bilingual instructions and phase breakdowns
      Given the Lille Stribe 6m timeline is generated at stripe ratio 10 Main and 2 Stripe
      When the knitter inspects step 6 at the Neckband to Flat Keyhole Yoke transition
      Then the step flags both a color change and a needle size change to 3 mm
      And the step provides both English and Swedish instructions
      And the stitch breakdown shows 5 yoke sections: Right Back 15, Right Sleeve 11, Front 30, Left Sleeve 11, and Left Back 15

  Rule: Periodic stripe rhythm aligns sleeves to the underarm split and validates clean endings

    @item-01-003
    Scenario: Changing stripe rhythm recalculates stripe counts while keeping both sleeves aligned to the body split
      Given the Lille Stribe 6m timeline is loaded
      When the stripe rhythm is changed from 10 Main and 2 Stripe to 6 Main and 2 Stripe
      Then the stripe counts update across yoke, body, and per-sleeve sections
      And step 108 (Left Sleeve round 1) and step 171 (Right Sleeve round 1) have the exact same stripe color and cycle position as step 47 (Body round 1)

    @item-01-004
    Scenario: Clean-ending validation distinguishes passing main-color endings from stripe-against-trim warnings
      Given the Lille Stribe 6m timeline is loaded
      When the stripe rhythm is set to 10 Main and 2 Stripe
      Then clean-ending validation reports that Body (56 rounds) ends on Main color before the Trim hem
      And clean-ending validation reports that Sleeves (58 rounds) end on Main color before the Trim cuffs
      When the stripe rhythm is changed to 8 Main and 2 Stripe
      Then clean-ending validation warns that Sleeves end on Stripe color before the Trim cuffs

  Rule: Yarn budget sums every simulated stitch into meters, grams, coverage, and three-tier status

    @item-01-005
    Scenario: Default 10/2 timeline calculates exact stitch-summed yarn requirements and discloses meterage calibration
      Given the Lille Stribe 6m timeline is generated at stripe ratio 10 Main and 2 Stripe
      When the yarn budget is computed
      Then Main requires 17154 stitches, approximately 266 meters, 63.3 grams base, and 69.6 grams with 10 percent buffer
      And Stripe requires 3500 stitches, approximately 54 meters, 12.9 grams base, and 14.2 grams with 10 percent buffer
      And Trim requires 1470 stitches, approximately 22 meters, 5.3 grams base, and 5.8 grams with 10 percent buffer
      And the garment total is 22124 stitches and approximately 81.5 grams
      And the yarn budget explicitly displays the calibrated meterage of 4.2 meters per gram

    @item-01-006
    Scenario: Stash gram updates classify Pass, Tight, and Short accurately with intuitive coverage and stable input focus
      Given the Lille Stribe 6m yarn budget is open in Planning Mode at stripe ratio 10 Main and 2 Stripe
      When on-hand grams are set to 80 for Main, 13.5 for Stripe, 10 for Trim, and then 0 for Trim
      Then Main at 80 grams is classified as Pass with at least 10 percent safety buffer
      And Stripe at 13.5 grams is classified as Tight because it covers base grams but is below the 10 percent buffer of 14.2 grams
      And Trim at 10 grams is classified as Pass and at 0 grams is classified as Short by 5.3 grams with 0 percent coverage
      And entering a multi-digit gram value updates the budget live without dropping input focus between keystrokes

  Rule: Planning Mode and Active Knitting Mode separate stripe preview from locked sofa stepping

    @item-01-007
    Scenario: Planning Mode previews the full finished garment without altering the saved active row step
      Given the knitter is currently at step 25 in Active Knitting Mode
      When the knitter switches to Planning Mode and changes the stripe preset to 6 Main and 2 Stripe
      Then the garment visualization previews the full finished garment stripes across yoke, body, and sleeves
      And the saved active knitting step remains step 25 when returning to Active Knitting Mode

    @item-01-008
    Scenario: Active Knitting Mode starts locked against accidental touches while keeping single-step controls active
      Given a fresh session opens in Active Knitting Mode at step 1
      Then the touch lock is enabled by default
      And the timeline scrubber, playback, row-log jumping, and stripe ratio controls are visually and functionally disabled while locked
      And the single-step forward control advances from step 1 to step 2 while locked without shifting its vertical position
      And the single-step backward control returns from step 2 to step 1 and is disabled at step 1

    @item-01-009
    Scenario: Destructive jumps require confirmation or undo and playback pauses cleanly at step 233
      Given the knitter is in Active Knitting Mode at step 47 with the touch lock unlocked
      When the knitter triggers Reset to step 1
      Then progress is not silently lost without either explicit confirmation or an immediate single-action undo back to step 47
      When the knitter is at step 233 and triggers Play
      Then playback does not silently overwrite progress back to step 1

  Rule: One timeline drives garment view, inspector, and row-by-row log with validated persistence

    @item-01-010
    Scenario: Stepping and section jumps keep all derived views synchronized and cover every section
      Given the knitter unlocks navigation in Active Knitting Mode
      When the knitter jumps to Right Sleeve via the row-by-row log section controls
      Then the active step moves to step 171 (Right Sleeve round 1)
      And the current row inspector, garment visualization, and row-by-row log all reflect step 171 together
      And the row-by-row log exposes section jumps covering Neck, Yoke Flat, Yoke Round, Body, Hem, Left Sleeve, Left Cuff, Right Sleeve, and Right Cuff

    @item-01-011
    Scenario: Session state persists across reloads and rejects or clamps invalid inputs safely
      Given the knitter advances to step 12, sets stripe ratio to 8 Main and 2 Stripe, and sets Main on-hand grams to 75
      When the session is reloaded
      Then the restored session preserves step 12, stripe ratio 8 Main and 2 Stripe, and Main on-hand grams 75
      When out-of-range values are submitted (stripe rows 0, step 999, or negative on-hand grams)
      Then the system rejects or clamps them to valid bounds without producing NaN or a blank row inspector

  Rule: Interactive controls are programmatically accessible and visually legible

    @item-01-012
    Scenario: Controls expose accessible names and states and the active-row marker stands out on every yarn color
      Given the Neuloa interface is rendered in both Planning Mode and Active Knitting Mode
      Then every slider, numeric stash input, mode switcher, tab, and lock toggle has a programmatic accessible name and state
      And the active-row visual indicator uses a high-contrast marker legible against Main, Stripe, and Trim yarn colors
