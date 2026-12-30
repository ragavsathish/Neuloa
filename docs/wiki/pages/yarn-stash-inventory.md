# Yarn stash inventory

What a real home yarn stash actually looks like—grounded in the captured 36-entry,
39-skein Nordic stash inventory—and what data model is required to track both fully
labeled yarns and partially identified or unlabeled balls honestly.

Cites: `docs/wiki/index.md`.

---

## 1. The reality of a home yarn stash: incomplete identification is the norm (`U`)

A naïve inventory assumes every yarn entry has a known brand, yarn line, fiber content,
exact weight in grams, and meterage. Real evidence falsifies that assumption: in the
captured stash of `36` unique entries (`39` estimated skeins/balls), only `5` entries have
confirmed labels, `2` have a visible brand or partial label, `5` have obscured labels, and
`24` entries (`67%`) are completely unlabeled.[^counts]

An honest stash model must therefore treat **identification confidence** as a first-class
attribute rather than forcing unknown fields to be guessed or left silently blank:[^conf]

1. **Confirmed label:** Brand and yarn line read directly from the ball band (for example,
   `YRN-01` Järbo Alpacka Solo, `YRN-02` DROPS Karisma, `YRN-04` Sandnes Garn Double
   Sunday, `YRN-05` Sandnes Garn Sunday).
2. **Confirmed via label specs:** Yarn line matched uniquely from the printed technical
   specification block on the band (for example, `YRN-03` matched to DROPS Merino Extra
   Fine via Yarn Group B, 100% Wool, `50 g / 105 m`, `4 mm`, `21 × 28`).
3. **Brand / partial label visible:** Brand or partial name visible (for example, sealed
   in plastic showing `"SANDNES GARN"` or `"ALPAKK..."`), exact line pending verification.
4. **Labeled (obscured):** A paper band is physically present, but its text is obscured
   and not yet read (for example, `YRN-12`, `YRN-19`, `YRN-24`, `YRN-29`, `YRN-31`).
5. **Unlabeled (with optional visual hypothesis):** No band remains; recorded by visual
   color, texture/ply class, fiber hypothesis (such as "Likely Mohair or Brushed Alpaca"
   or "Unlabeled (likely DROPS) / Likely Karisma"), and physical location.

[^counts]: `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Summary & Sources" → "Summary Metrics" (`36` unique entries, `39` skeins/balls, `5` confirmed, `2` partial, `5` obscured, `24` unlabeled).
[^conf]: `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Yarn Inventory", entries `YRN-01`–`YRN-36`.

---

## 2. Stash entry attributes (`U`)

Every stash entry in the captured inventory carries four groups of attributes:[^attrs]

- **Identity & confidence:** Stable identifier (`YRN-01`, `YRN-02`, …), Brand (or
  `Unlabeled` / `Labeled (obscured)` / `Likely …`), Yarn Line (or `Unknown` /
  `Unconfirmed`), and visual/label notes.
- **Physical & visual appearance (always capturable even when unlabeled):**
  - Color description (human-readable shade, such as `Dusty pink / mauve`, `Pale / butter
    yellow`, `Slate / dusty blue`).
  - Texture / weight class (such as `Smooth / Sport (12 wpi)`, `Smooth / DK (Yarn Group
    B)`, `Smooth / Fingering (4-ply)`, `Fuzzy / Brushed (mohair/alpaca-like)`,
    `Chunky / Plied`, or `Mixed (1 smooth tangled + 1 fuzzy/mohair-like)`).
  - Fiber content (known or hypothesized).
- **Technical yarn specifications (known for verified lines, `TBD` or `—` when unknown):**
  - Weight / length per skein (`g / m`, plus yards), such as `50 g / 167 m`, `50 g / 100 m`,
    `50 g / 235 m`.
  - Recommended needle size (`mm` and US size) and tension gauge (`sts × rows` per `10 cm`).
  - Care instructions (temperature, gentle/hand wash, no softener, dry flat).
- **Stock & physical provenance:**
  - Estimated skein/ball count (quantity).
  - Physical storage location and status (`Drawer - Back Left`, `Drawer - Center (Sealed
    in plastic)`, `Loose on floor`, confirmation note).
  - Verification references (official brand/catalog link and Nordic retailer link) and
    capture notes referencing source photos.

[^attrs]: `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Yarn Inventory" (columns `ID` through `Notes`) and § "Sheet: Summary & Sources" → "Verified Yarn Reference Table".

---

## 3. Photo-based capture and deduplication discipline (`U`)

Because real stash entries are often catalogued from multiple photographs of drawers and
loose skeins, the inventory explicitly tracks **identity disambiguation across photos and
locations** to prevent double-counting:[^dedup]

- **Same skein seen in two locations:** Logged once with a cross-reference note (`YRN-16`:
  visible in drawer photo 3 and floor close-up photo 15; logged once to avoid
  double-counting).
- **Lighting ambiguity flag:** Uncertain duplicates are flagged explicitly (`YRN-08`:
  royal-blue corner in photo 2 may be the same skein under cooler light).
- **Explicit non-duplicate assertion:** Visually similar skeins confirmed as distinct
  carry an explicit separation note (`YRN-13` separate from `YRN-05` black Sandnes Garn
  Sunday; `YRN-36` distinct from labeled mint ball `YRN-29`).

[^dedup]: `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Yarn Inventory", entries `YRN-08`, `YRN-13`, `YRN-16`, `YRN-36`.

---

## 4. Verified Nordic yarn reference catalog (`S` initial corpus)

Seven verified Nordic yarn lines appear in the initial stash reference table, illustrating
the spread of weights, gauges, and meterages a single household stash contains:[^catalog]

| brand & line | weight / group | fiber | skein weight / length | needle & gauge (`10 cm`) |
|---|---|---|---|---|
| Järbo Alpacka Solo | Sport (`12 wpi`) | 100% Alpaca | `50 g / 167 m` (`3.34 m/g`) | `3.5 mm` / `23–24 sts × 31 rows` |
| DROPS Karisma | DK / Worsted (Group B) | 100% Superwash Wool | `50 g / 100 m` (`2.00 m/g`) | `4.0 mm` / `21 sts × 28 rows` |
| DROPS Merino Extra Fine | DK / Worsted (Group B) | 100% Superwash Merino | `50 g / 105 m` (`2.10 m/g`) | `4.0 mm` / `21 sts × 28 rows` |
| Sandnes Garn Double Sunday | DK (`11 wpi`) | 100% Non-Superwash Merino | `50 g / 108 m` (`2.16 m/g`) | `3.5–4.0 mm` / `20–22 sts` |
| Sandnes Garn Sunday | Fingering (`4-ply`) | 100% Non-Superwash Merino | `50 g / 235 m` (`4.70 m/g`) | `3.0 mm` / `28 sts` |
| Sandnes Garn Alpakka | DK (`11 wpi`) | 100% Alpaca | `50 g / 110 m` (`2.20 m/g`) | `3.5 mm` / `22 sts` |
| Sandnes Garn Mini Alpakka | Fingering (`3-ply`) | 100% Superfine Alpaca | `50 g / 150 m` (`3.00 m/g`) | `3.0 mm` / `27 sts` |

Notice how `Sandnes Garn Sunday` (`3.0 mm / 28 sts`, `4.70 m/g`) closely matches *Lille
Stribe*'s `28 sts / 10 cm` gauge on `3.0 mm` needles, whereas `DROPS Karisma`
(`4.0 mm / 21 sts`, `2.00 m/g`) is more than twice as heavy per meter—demonstrating why
stash-to-pattern matching must compare **gauge, needle range, and meterage per gram**
rather than grams alone.[^match-note]

[^catalog]: `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Summary & Sources" → "Verified Yarn Reference Table".
[^match-note]: Comparison of `raw/sources/2026-12-21-yarn-stash-inventory.md` (Sandnes Garn Sunday `28 sts`, `4.70 m/g`; DROPS Karisma `21 sts`, `2.00 m/g`) with `raw/sources/2026-12-30-lille-stribe-6m-prototype.html`, lines 346, 350–372 (`28 sts × 36 rows / 10 cm`, `4.2 m/g`).
