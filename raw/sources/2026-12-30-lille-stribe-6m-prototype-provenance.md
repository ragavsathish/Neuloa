# Lille Stribe Size 6m Knitting Simulator — Prototype Capture (Provenance)

> **Source URL:** https://sites.google.com/view/knityourway/full-page-embed  
> **Google Sites Page Title:** Lille Stribe Size 6m Knitting Simulator  
> **Embedded App Title:** Lille Stribe (Size 6m) — Top-Down Raglan Knitting Simulator  
> **Captured:** `2026-12-30` (read-only evidence capture; **evidence, not authority**, per `docs/wow/from-prototype.md`)

## Captured artifacts

| file | role |
|---|---|
| `raw/sources/2026-12-30-lille-stribe-6m-prototype.html` | Verbatim 1,464-line (`70,101` bytes) single-file embed extracted from the outer Google Sites `[data-code]` attribute |
| `raw/ux-goldens/2026-12-30-lille-stribe-desktop-top.png` | Desktop viewport top view (header, stripe presets, locked progress slider card, Flat Front View canvas with Guides, Stripe Ratio Controls & clean-ending validator) |
| `raw/ux-goldens/2026-12-30-lille-stribe-desktop-lower.png` | Desktop viewport lower view (Current Row Inspector with zero-shift `−`/`+` steppers & stitch breakdown, Yarn Budget Calculator with `+10%` buffer, Filcolana Swedish Abbreviations) |
| `raw/ux-goldens/2026-12-30-lille-stribe-mobile-top.png` | Mobile (`390×844`) responsive top view (stacked header/presets, locked slider card, Flat Front View canvas) |

## Source locator map inside `2026-12-30-lille-stribe-6m-prototype.html`

- Lines `338–348`: Yarn palette (`Color A` Butter Yellow, `Color B` Pale Light Blue, `Color C` Bright Red) and yarn-consumption constants (`4.2 m/g`, `0.0155 m/st` stockinette, `0.0150 m/st` rolled edge).
- Lines `350–372`: `SPEC_6M` constants for Filcolana *Lille Stribe* Size `6m` (`6 mån / 68 cl`, gauge `28 sts × 36 rows / 10 cm`, `3 mm / 2.5 mm`).
- Lines `377–419`: Persisted state (`mainRows`, `stripeRows`, `sliderLocked`, `currentStep`, `yarnOnHand`).
- Lines `424–442`: `getStripeInfo` periodic stripe-cycle calculator (`mainRows + stripeRows`).
- Lines `444–735`: `buildSimulation` 7-phase, 233-step generator and stitch-summed yarn budget computation.
- Lines `738–991`: 2D garment view rendering and guide overlay.
- Lines `993–1181`: Slider lock enforcement, Current Row Inspector, and Row-by-Row Log.
- Lines `1182–1288`: Clean-ending validator and three-tier yarn budget status (`Pass`, `Tight`, `Short`).
