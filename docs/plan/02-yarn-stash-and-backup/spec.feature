Feature: Yarn stash inventory and portable workspace backup
  Home knitters track real stashes where most balls are unlabeled or obscured, link known
  or unweighed stash entries honestly into project yarn budgets, and export or restore
  their full knitting workspace without losing row progress or stash edits.

  Rule: The home yarn stash captures incomplete identification honestly with live derived metrics

    @item-02-001
    Scenario: Seeded 36-entry Nordic yarn stash loads with exact confidence counts and supports filtering
      Given a fresh Neuloa workspace opens the Stash view
      Then the stash displays 36 unique entries totaling 39 estimated skeins
      And the summary counts report 5 confirmed, 2 partial, 5 obscured, and 24 unlabeled entries
      When the knitter filters by obscured labels
      Then exactly the 5 obscured entries (YRN-12, YRN-19, YRN-24, YRN-29, YRN-31) are shown
      When the knitter clears the filter and searches for "Sunday"
      Then YRN-04 (Sandnes Garn Double Sunday) and YRN-05 (Sandnes Garn Sunday) appear with their verified meterage and gauge

    @item-02-002
    Scenario: Adding an unlabeled yarn and identifying an obscured entry via the Nordic catalog persists across reloads
      Given the knitter opens the Stash view
      When the knitter adds an unlabeled yarn with color "Oatmeal heather", texture "Smooth / Fingering", location "Basket - Sofa", and quantity 2
      Then a new entry YRN-37 is created with confidence unlabeled, total entries become 37, and total skeins become 41
      When the knitter updates obscured entry YRN-12 by selecting verified reference yarn "DROPS Karisma (Uni Colour)" and recording 50 g weighed
      Then YRN-12 becomes confirmed with meterage 2.00 m/g and gauge "21 sts x 28 rows", confirmed count increases to 6, and obscured count drops to 4
      When the session is reloaded
      Then YRN-37 and the confirmed YRN-12 specifications remain persisted
      And submitting a negative quantity or negative weighed grams is rejected without corrupting the stash

  Rule: Stash-linked project budgets use verified meterage and flag gauge or weight gaps honestly

    @item-02-003
    Scenario: Linking verified stash yarns to budget roles applies actual meterage and reports gauge compatibility
      Given the knitter is in Planning Mode with the default 10 Main / 2 Stripe Lille Stribe configuration
      When the knitter links YRN-05 (Sandnes Garn Sunday, 50 g / 235 m, 4.70 m/g, 28 sts on 3.0 mm) to the Stripe yarn role
      Then the Stripe role displays YRN-05 as linked, uses 4.70 m/g calibration instead of 4.2 m/g, derives 50 g available, and indicates a gauge match for 28 sts / 3.0 mm
      When the knitter links YRN-02 (DROPS Karisma, 50 g / 100 m, 2.00 m/g, 21 sts on 4.0 mm) to the Trim yarn role
      Then the Trim role displays YRN-02 as linked, recalculates Trim grams required at 2.00 m/g, and surfaces a visible gauge mismatch warning comparing 21 sts / 4.0 mm against 28 sts / 3.0 mm

    @item-02-004
    Scenario: Linking an unlabeled unweighed stash entry warns instead of fabricating weight and allows unlinking
      Given the knitter is in Planning Mode
      When the knitter links unlabeled entry YRN-16 (Pale / butter yellow, weight unknown) to the Main yarn role
      Then the Main role displays YRN-16 as linked with an explicit notice that weight and meterage are unverified and 4.2 m/g calibration is used as a fallback
      And the knitter can still enter a manual gram weight for Main without losing input focus
      When the knitter unlinks YRN-16 from Main
      Then the Main role returns cleanly to unlinked manual gram budgeting at 4.2 m/g

  Rule: Portable workspace snapshots preserve knitting progress and stash atomically with corruption safety

    @item-02-005
    Scenario: Exporting and importing a workspace snapshot restores knitting progress and stash edits across reloads
      Given the knitter advances Active Knitting to step 18, sets stripe ratio to 8 Main and 2 Stripe, links YRN-05 to Stripe, and adds stash entry YRN-37
      When the knitter exports a portable workspace snapshot
      And then modifies progress, resets the stripe ratio, and changes a stash entry
      And then imports the previously exported snapshot
      Then active progress returns to step 18, stripe ratio returns to 8 Main and 2 Stripe, YRN-05 is linked to Stripe, and YRN-37 is present
      When the session is reloaded
      Then the imported step 18, stripe ratio, role link, and YRN-37 entry remain persisted

    @item-02-006
    Scenario: Invalid snapshot files are rejected cleanly and Stash mode never disrupts Active Knitting ergonomics
      Given the knitter is at step 12 in Active Knitting Mode with touch lock engaged
      When the knitter switches to Stash, attempts to import a malformed or corrupted snapshot file, and then switches back to Active Knitting Mode
      Then the invalid import is refused with a clear error message while step 12 and all 36 stash entries remain intact
      And the touch lock toggle stays hidden while in Stash mode and remains engaged at step 12 upon returning to Active Knitting Mode
