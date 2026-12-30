Feature: Multi-project workspace, parametric top-down raglans, local pattern import, and stash-to-pattern discovery
  Home knitters manage multiple concurrent knitting projects alongside the pinned Lille
  Stribe starter project, generate custom multi-size top-down raglans from their own gauge,
  import structured external Nordic or personal booklet patterns privately without
  republishing copyrighted text, and discover matching patterns directly from their yarn
  stash.

  Rule: Knitters manage multiple concurrent knitting projects while preserving Lille Stribe 6m as the pinned starter project

    @item-03-001
    Scenario: Default pinned Lille Stribe 6m project loads and switching across multiple projects preserves independent progress
      Given a fresh Neuloa workspace opens the Projects view
      Then the pinned default project "Lille Stribe (6m)" is listed as active with 233 steps and 22,124 stitches
      When the knitter advances "Lille Stribe (6m)" to step 14 in Active Knitting Mode and creates a second project from the Parametric Top-Down Raglan generator
      And advances the second project to step 7 and switches back to "Lille Stribe (6m)"
      Then "Lille Stribe (6m)" resumes at step 14 of 233 with its own touch lock, stripe rhythm, and yarn role links intact
      And switching back to the second project resumes at step 7 with its own step count and progress percentage

    @item-03-002
    Scenario: Parametric top-down raglan generator builds a valid multi-size custom-gauge timeline and refuses invalid dimensions
      Given the knitter opens the Projects view and chooses New Parametric Raglan
      When the knitter selects size preset "Adult M" with gauge 21 stitches and 28 rows per 10 cm, needle size 4.0 mm, and stripe rhythm 8 Main / 2 Stripe, named "Nordic DK Raglan"
      Then Neuloa creates and activates "Nordic DK Raglan" with an ordered construction timeline spanning neck cast-on, raglan yoke increases (+8 stitches per increase round), underarm body and sleeve separation, body rounds, tapered sleeves, and edge trim
      And every generated step conserves stitch counts and computes stitch-derived yarn requirements scaled to 21 stitches per 10 cm
      When the knitter attempts to generate a parametric raglan with zero or negative gauge (0 stitches or -4 rows per 10 cm) or non-positive needle size
      Then the request is refused cleanly with a clear validation message without creating a project or altering existing projects

  Rule: Local user-initiated pattern import brings external Nordic or personal booklet patterns into the private workspace without republishing copyrighted text

    @item-03-003
    Scenario: Importing a structured external Nordic pattern creates a private multi-section project playable in Active Knitting Mode
      Given the knitter opens the Projects view and chooses Import Local Pattern
      When the knitter enters title "DROPS 260-25 Nordic Pullover", publisher "DROPS Design", an optional pattern reference link, yarn weight "Yarn Group B (DK)", gauge 21 stitches by 28 rows per 10 cm, needle size 4.0 mm, and three ordered sections ("Neckband" 8 rounds, "Yoke" 42 rounds, "Body" 60 rounds) with instructions
      Then a private local project "DROPS 260-25 Nordic Pullover" is created with 110 ordered steps carrying its publisher metadata, gauge, and needle size
      And switching to Active Knitting Mode lets the knitter step through all 110 steps across the three sections with touch lock protection and row-by-row instructions
      And attempting to import a pattern with a blank title or zero valid sections is refused cleanly with an inline error

    @item-03-004
    Scenario: Sandnes Garn booklet or personal pattern notes can be imported locally and linked to matching stash yarns
      Given the knitter opens the Projects view and chooses Import Local Pattern
      When the knitter imports a personal booklet specification titled "Sandnes Sunday Baby Cardigan", publisher "Sandnes Garn", gauge 28 stitches by 36 rows per 10 cm, needle size 3.0 mm, with ordered sections ("Collar" 6 rows, "Raglan Yoke" 36 rows, "Body" 50 rows)
      And links stash entry YRN-05 (Sandnes Garn Sunday, 28 sts on 3.0 mm, 4.70 m/g) to the Main yarn role in Planning Mode
      Then Planning Mode evaluates gauge compatibility against the imported project's 28 sts / 3.0 mm gauge and shows a gauge match using 4.70 m/g calibration
      And reloading the workspace preserves the imported project, its 92 ordered steps, and its stash role link

  Rule: Stash-to-pattern discovery bridges owned yarns to matching catalogs and new projects while preserving workspace continuity and ergonomics

    @item-03-005
    Scenario: Find Patterns for This Yarn surfaces curated Nordic catalog links and launches a pre-linked project in one action
      Given the knitter opens the Stash view and inspects verified stash entry YRN-02 (DROPS Karisma, Yarn Group B, 21 sts on 4.0 mm)
      When the knitter opens "Find Patterns for This Yarn" on YRN-02
      Then curated filtered discovery links are presented for matching catalogs including DROPS Design (Yarn Group B / 21 sts), Novita, Filcolana, Järbo, House of Yarn, and Ravelry
      When the knitter chooses "Start Parametric Project with YRN-02" from the discovery panel
      Then the Parametric Top-Down Raglan form opens pre-filled with YRN-02's gauge (21 sts x 28 rows / 10 cm), needle size (4.0 mm), and YRN-02 pre-linked as the Main yarn role
      And confirming creation builds and activates the project with YRN-02 already linked and gauge-matched in Planning Mode

    @item-03-006
    Scenario: Custom project deletion requires confirmation, Projects mode preserves Active Knitting ergonomics, and workspace snapshots restore all projects atomically
      Given the knitter has pinned "Lille Stribe (6m)" at step 12 with touch lock engaged and a custom project "Nordic DK Raglan" at step 5
      When the knitter opens Projects mode
      Then the Active Knitting touch-lock toggle stays hidden in Projects mode, deleting "Nordic DK Raglan" requires explicit confirmation, and the pinned "Lille Stribe (6m)" default cannot be deleted
      When the knitter exports a portable workspace snapshot, confirms deletion of "Nordic DK Raglan", and then imports the exported snapshot
      Then both "Lille Stribe (6m)" (at step 12 with touch lock engaged) and "Nordic DK Raglan" (at step 5) plus the active project selection are restored atomically across reloads
      And returning to Active Knitting Mode keeps the touch-lock toggle visible and engaged at step 12 without Projects clutter
