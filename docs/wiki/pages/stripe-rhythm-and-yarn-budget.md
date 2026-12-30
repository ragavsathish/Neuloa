# Stripe rhythm and stash-first yarn budgeting

How Neuloa models repeating horizontal stripes across yoke, body, and sleeves, validates
clean color transitions into contrasting trim, and calculates stitch-derived yarn budgets
against available stash.

Cites: `docs/wiki/index.md`, [Garment and raglan model](garment-and-raglan-model.md).

---

## 1. Periodic stripe rhythm (`U` rule, `S` parameters)

Horizontal stripes repeat on a configurable cycle of `mainRows` rows of the main color
(Color A) followed by `stripeRows` rows of the contrast stripe color (Color B):[^cycle]

- For any zero-based striped row index `i`, its position in the cycle is
  `pos = i mod (mainRows + stripeRows)`.
- When `pos < mainRows`, the row is knitted in the **Main** color (`Color A`).
- When `pos >= mainRows`, the row is knitted in the **Stripe** color (`Color B`), and
  `pos == mainRows` marks the start of a new contrast stripe.
- Edge trim phases (neckband, hem, cuffs) use the dedicated **Trim** color (`Color C`) and
  do not advance the stripe index.[^trim]

In the *Lille Stribe* 6m configuration (`S`):[^presets]
- Quick stripe presets are `10 / 2` (default, adopted to fit a fixed stash gram budget),
  `8 / 2`, and `6 / 2`.
- Adjustable bounds are `2–14` rows for Main (`Color A`) and `1–6` rows for Stripe
  (`Color B`).

[^cycle]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 424–442.
[^trim]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 467–469, 593–595, 673–675.
[^presets]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 378–379; `raw/ux-goldens/2026-12-30-lille-stribe-desktop-top.png`; `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Active Row Companions, Counters, and Yarn-Budget Calculators" (switching from 2/2 to 10/2 stripes for stash budgeting).

---

## 2. Seamless sleeve-to-body stripe alignment (`U`)

When knitting sleeves after the body is complete, the stripe sequence must **not** restart
at index `0` or continue from the end of the body. Instead, each sleeve's first round
resumes at the exact stripe index immediately following the yoke (`yokeTotalRows`), so
stripes across the upper sleeves stay visually aligned with the body below the underarm
split.[^align]

When reporting per-section contrast-stripe counts (`Yoke`, `Body`, `per Sleeve`), a
contrast stripe is counted in a section whenever it begins within that section (`pos ==
mainRows`) **or** continues across the section boundary on round 1 of Body or Sleeves
(`r == 1` and color is Stripe), avoiding undercounting stripes that straddle the
yoke-to-body split.[^straddle]

[^align]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 559, 628 (`stripeIdx = s.yokeTotalRows + (r - 1)` for both body and each sleeve).
[^straddle]: `raw/sources/2026-12-30-usability-audit.md`, `UX-20` (19 slider configurations where a contrast stripe straddles the yoke-to-body boundary).

---

## 3. Clean main-color ending validation (`U`)

Before transitioning into contrasting trim (rolled hem and cuffs), a stash-tuned stripe
rhythm is checked for **clean endings**:[^ending]

- **Pass condition:** The final striped round of the Body and the final striped round of
  the Sleeves both finish on the **Main** color (`Color A`), avoiding a contrast stripe
  colliding directly against the contrasting Trim color (`Color C`).
- **Warning condition:** If either the Body or the Sleeves ends on the Stripe color
  (`Color B`), the validator warns explicitly and suggests adjusting length by `±2` rounds
  (or tuning the stripe ratio).

At *Lille Stribe* 6m's default `10 / 2` rhythm, the yoke contains `3` contrast stripes,
the body contains `5` (ending on Main at round `56`), and each sleeve contains `5` (ending
on Main at round `58`).[^ending-ex]

[^ending]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 1194–1205; `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Capability Gaps...", gap 1.
[^ending-ex]: `raw/ux-goldens/2026-12-30-lille-stribe-desktop-top.png`; `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 1191–1205.

---

## 4. Stitch-derived yarn consumption and three-tier stash adequacy (`U` model, `S` yarn constants)

Rather than relying on coarse ball-count tables, yarn consumption is summed from every
simulated stitch in the garment, grouped by color role (`Main`, `Stripe`, `Trim`):[^yarn-math]

- Each step's stitch count is multiplied by a meters-per-stitch factor for its stitch
  fabric type.
- Total meters per color role are converted to grams by dividing by the yarn's meterage
  per gram (`meters / metersPerGram`).
- A **safety buffer** of `+10%` (`safeNeed = grams × 1.10`) protects against swatching,
  tension variation, and tails.

For each color role, the estimated requirement is evaluated against available stash
(`onHand` grams) into three explicit status tiers:[^tiers]

| tier | condition | meaning |
|---|---|---|
| **Pass (+10% safe)** | `onHand >= grams × 1.10` | Stash covers base need plus full 10% safety buffer |
| **Tight (<10% buffer)** | `grams <= onHand < grams × 1.10` | Stash covers raw estimate, but safety buffer is thin |
| **Short (`X.X g`)** | `onHand < grams` | Stash is insufficient; reports exact deficit `grams - onHand` |

### First real yarn calibration (`S`, Filcolana Arwetta on *Lille Stribe* 6m)

- Yarn meterage: `210 m / 50 g = 4.2 m/g`.[^cal]
- Stitch consumption: `0.0155 m/st` for stockinette (`3 mm`), `0.0150 m/st` for rolled
  edges (`2.5 mm`).[^cal]
- Baseline `10 / 2` output across `233` steps (default stash: `80 g` Main, `20 g` Stripe,
  `15 g` Trim):[^baseline]
  - Main (`Color A`): `17,154 sts · 266 m · 63.3 g` (`69.6 g` with 10% buffer) → Pass
  - Stripe (`Color B`): `3,500 sts · 54 m · 12.9 g` (`14.2 g` with 10% buffer) → Pass
  - Trim (`Color C`): `1,470 sts · 22 m · 5.3 g` (`5.8 g` with 10% buffer) → Pass
  - **Total garment:** `22,124 sts · ~81.5 g`.

See [Problem statements and tensions](../problem-statements-and-tensions.md) (`Q2`, `Q3`,
`Q4`) for open questions on generalizing these constants across different yarns and
connecting them to the home yarn stash inventory.

[^yarn-math]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 703–718.
[^tiers]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 1230–1246.
[^cal]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 345–348.
[^baseline]: `raw/ux-goldens/2026-12-30-lille-stribe-desktop-lower.png`; `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 385–389, 703–718.
