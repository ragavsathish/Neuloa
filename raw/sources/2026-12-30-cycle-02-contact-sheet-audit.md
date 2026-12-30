# Cycle 02 Visual Contact Sheet — Perceptual Audit Findings (`P1`–`P6`)

> **Provenance:** Captured 2026-12-30 from 10-frame visual contact sheet inspection (`1280×800` desktop and `390×844` mobile) of the Cycle 02 (`12/12`) clean-room candidate (`source_commit` `5c923522dd6d46fdf691c9b0fff3aa8223bf841d`).  
> **Method reference:** `docs/wow/harness.md` §3 (perception step over unjudged screenshots at desktop and mobile widths).

## Perceptual Findings Beyond Automated Tests

Although Cycle 02 passed `12/12` checklist scenarios under independent black-box grading, direct visual inspection of all 10 rendered frames surfaced 6 concrete layout, visual-hierarchy, and ergonomics defects:

- **P1 (Medium — Mode/Lock Contradiction):** The Active-Knitting `Locked` toggle stayed visible in the top header while in Planning Mode, contradicting the actively editable Stripe Rhythm presets and sliders right below it.
- **P2 (Medium — Sleeve Labels Over Knitted Fabric):** `R Sleeve` and `L Sleeve` labels sat cleanly on the empty ghost silhouette, but painted directly across knitted yellow/blue stripes once filled. Moving them outside the outer sleeve edges and tying them to `Guides` leaves the finished garment clean.
- **P3 (Medium — Confirm + Undo Banner Stacking & Lingering Undo):** Triggering `Reset` while an earlier `Undo` banner was present stacked both banners inside the Row Inspector, pushing timeline controls below `800 px`; additionally, the `Undo` banner had no dismiss control and lingered indefinitely across later single steps.
- **P4 (Low — Irrelevant `Guides` Toggle on Log Tab):** The `Guides` checkbox remained visible in the left card header when viewing `Row-by-Row Log`, even though `Guides` applies only to `Flat Front View`.
- **P5 (Low — Planning Mode 3rd Budget Card Overflow at `1280×800`):** On a `1280×800` laptop screen, `Stripe Rhythm` plus 3 stacked `Yarn Budget` cards pushed `Bright Red (Color C · Trim)` partly below the fold so editing Trim scrolled the top header off-screen.
- **P6 (Low — Mobile Unit Orphan & Missing Pattern Badge):** On `390×844` mobile Planning Mode, `3,500 sts · 54 m · 12.9 g` wrapped `"g"` onto its own line (`12.9` / `g`), and the pattern identifier (`6m (68 cl)`) disappeared completely in the mobile header.

## Additional Builder Spec-Gap Note (`SPEC-GAP-01`)

Cycle 02's clean-room builder also noted a minor ambiguity between destructive `Reset` (`step 1`, requiring explicit confirmation) and clicking the `Neck` section jump button in the unlocked Row-by-Row Log (`step 1`): `Neck` section jump should jump directly with single-click `Undo` (consistent with the other 8 section jumps), while `Reset` and `Finish` buttons require explicit confirmation.
