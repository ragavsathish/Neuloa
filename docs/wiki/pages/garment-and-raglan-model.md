# Garment and top-down raglan model

How a top-down raglan sweater is decomposed into ordered construction phases, stitch
sections, shaping rules, and edge mechanics. Filcolana *Lille Stribe* (Size 6m / 68 cl)
is the first documented real configuration.

Cites: `docs/wiki/index.md`.

---

## 1. Construction pipeline (`U`)

A top-down raglan sweater progresses through an ordered sequence of structural phases
whose stitch counts are mathematically coupled from cast-on through finishing:[^pipe]

1. **Neckband / cast-on:** Initial neckline stitches worked on smaller edge needles.[^neck]
2. **Yoke:** Divided by four raglan markers into five live sections—Right Back, Right
   Sleeve, Front, Left Sleeve, and Left Back—growing symmetrically via raglan increases
   around each marker (`+8` stitches per full raglan increase row/round: `+1` Right Back,
   `+2` Right Sleeve, `+2` Front, `+2` Left Sleeve, `+1` Left Back).[^yoke]
3. **Underarm separation:** Sleeve stitches are placed on hold while underarm stitches are
   cast on at each side to join Front and Back into a single Body tube.[^split]
4. **Body and lower edge:** Worked in the round to target length, then finished with an
   edge treatment (such as a rolled hem with a decrease round and turn).[^body]
5. **Left and right sleeves with cuffs:** Each sleeve resumes from its held stitches plus
   picked-up underarm stitches, tapers via scheduled decrease rounds, and finishes with a
   matching cuff edge.[^sleeves]
6. **Finishing:** Closure assembly (such as a crocheted button loop using a reserved
   cast-on tail), sewing button, weaving in ends, and flat blocking.[^finish]

[^pipe]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Parametric Raglan Generators, Garment Calculators, and Knitting DSLs" (top-down pipeline: CastOnPlan → YokePlan → SeparatorPlan → BodyPlan / SleevePlan → ShortRowPlan).
[^neck]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 459–484.
[^yoke]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 486–552.
[^split]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 554–584.
[^body]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 586–616.
[^sleeves]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 618–700.
[^finish]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 476, 686.

---

## 2. Real-world hand-knitting mechanics (`U` capability, `S` parameters)

Unlike simplified tubular models, real hand-knitted garments include structural mechanics
that must be first-class concepts rather than footnotes:[^gaps]

- **Flat-to-round yoke join (back-neck keyhole):** A baby garment may begin working flat
  back-and-forth to leave an open back-neck keyhole slit, then join in the round at center
  back mid-yoke while raglan increases continue uninterrupted.[^keyhole]
- **Asymmetric underarm cast-on vs. sleeve pickup:** The number of stitches cast on under
  each arm for the body does not have to equal the number of stitches picked up along that
  same underarm edge when starting each sleeve.[^asym]
- **Turned short-row rolled edges:** A rolled hem or cuff may include an initial decrease
  round on the right side, a turn to the wrong side using a German short-row turn stitch,
  and subsequent knit rounds before a loose knitwise bind-off.[^rolled]
- **Stitch-count conservation across every row:** Every generated row/round must reconcile
  its input stitch count, explicit increases/decreases/cast-ons/pickups, and resulting
  live stitch count so pattern errors cannot silently slip through.[^conserve]

[^gaps]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Capability Gaps and Recommended Architecture for Forking or Combining", gap 2.
[^keyhole]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 358–360, 495–535.
[^asym]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Capability Gaps...", gap 2; `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 361, 366 (3 cast on for body vs. 4 picked up per sleeve).
[^rolled]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 363–364, 370–371, 586–616, 666–699.
[^conserve]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Parametric Raglan Generators..." (static row-by-row stitch-count verification).

---

## 3. First real configuration: Filcolana *Lille Stribe* Size 6m (`S`)

The captured prototype encodes the exact Size `6m` (`6 mån / 68 cl`) dimensions and stitch
table for Rachel Søgaard's *Lille Stribe* design:[^meta]

| parameter | value (`S`) |
|---|---|
| Target gauge & needles | `28 sts × 36 rows / 10 cm`; main `3 mm`, edges `2.5 mm` |
| Target finished dimensions | Chest `52 cm`, length `28 cm`, sleeve `17 cm` |
| Neckband (Phase 1) | Cast on `82 sts` (reserve `30 cm` tail for button loop); `5` flat rows reverse stockinette on `2.5 mm` in Trim color |
| Yoke initial marker split | `15` R Back / `11` R Sleeve / `30` Front / `11` L Sleeve / `15` L Back (`82 sts`) |
| Flat keyhole yoke (Phase 2) | Rows `1–16` flat on `3 mm`: setup row 1, purl row 2, then `7` raglan increases on odd right-side rows (`3, 5, 7, 9, 11, 13, 15`) → `138 sts` |
| Round yoke (Phase 3) | Rounds `17–41` in the round (join at center back on Rnd 17); `13` more raglan increases on odd rounds (`20` total increases) → `242 sts` (`35 / 51 / 70 / 51 / 35`) |
| Underarm split & Body (Phase 4) | Hold `51 × 2` sleeve sts, cast on `3` underarm sts per side → `146` body sts; knit `56` rounds (`~27 cm` from shoulder) |
| Rolled hem (Phase 5) | `5` rounds on `2.5 mm` in Trim color: decrease round `*(K8, K2tog)* × 14, K6` → `132 sts` & turn to WS; 1 German short-row turn; 4 knit rounds total after turn; loose knitwise bind-off |
| Each sleeve (Phase 6, Left then Right) | Place `51` held sts on `3 mm` + pick up `4` underarm sts → `55 sts`; `4` decreases of `2 sts` every `12th` round (`48` rounds → `47 sts`) + `10` plain rounds = `58` rounds (`~16 cm`) |
| Each sleeve cuff (Phase 7) | `5` rounds on `2.5 mm` in Trim color: decrease round `*(K4, K2tog)* × 7, K5` → `40 sts` & turn to WS; 1 German short-row turn; knit remaining rounds; loose knitwise bind-off |
| Total step count | `233` steps (`5 + 16 + 25 + 56 + 5 + 58 + 5 + 58 + 5`) |

[^meta]: `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 350–372, 459–700; `raw/sources/2026-12-30-lille-stribe-6m-prototype-provenance.md`, § "Source locator map".
