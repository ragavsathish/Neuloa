# Projects, parametric raglans, and pattern import

How Neuloa grows from a single pinned garment (*Lille Stribe* Size 6m) into a
multi-project knitting workspace that supports Neuloa-owned parametric top-down raglans,
private user-initiated local pattern imports from Nordic and international sources, and
stash-to-pattern discovery—while respecting publisher copyright.

Cites: `docs/wiki/index.md`, [Garment and raglan model](garment-and-raglan-model.md),
[Stripe rhythm and yarn budget](stripe-rhythm-and-yarn-budget.md),
[Yarn stash inventory](yarn-stash-inventory.md),
[Active knitting companion](active-knitting-companion.md).

---

## 1. Multi-project knitting workspace (`U`)

Home knitters routinely work on more than one project at a time—a baby sweater, an adult
pullover, and quick accessories—each requiring its own independent row counter, touch-lock
state, stripe or color configuration, yarn-role stash links, and completion percentage
without overwriting progress in any other project.[^multi-proj]

- **Pinned default starter project (`S` initial corpus):** On a fresh workspace, Filcolana
  *Lille Stribe* (Size 6m / 68 cl, `233` steps, `22,124` stitches, `28 sts × 36 rows / 10 cm`
  on `3.0 mm` / `2.5 mm` needles) remains the pinned default active project so existing
  simulations and budgets work immediately out of the box.[^lille-default]
- **Independent per-project state (`U`):** Switching between projects preserves each
  project's `currentStep`, `locked` flag, `mainRows` / `stripeRows` configuration,
  per-role on-hand grams, and per-role stash links (`Main`, `Stripe`, `Trim`) across
  reloads.[^multi-proj]
- **Safe lifecycle management (`U`):** Custom parametric or imported projects may be
  deleted only after explicit confirmation; the pinned default project cannot be deleted
  accidentally.[^multi-proj]

[^multi-proj]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Active Row Companions, Counters, and Yarn-Budget Calculators" (multi-project row tracking with independent per-project counters); `raw/sources/2026-12-30-pattern-sources-landscape.md`, § 4 "Copyright & Clean Project-Ingestion Architecture for Neuloa".
[^lille-default]: `raw/sources/2026-12-30-lille-stribe-6m-prototype-provenance.md`, § "Source locator map"; `raw/sources/2026-12-30-pattern-sources-landscape.md`, § 1 (Filcolana row).

---

## 2. Nordic and international pattern landscape (`S` ecosystem, `U` metadata model)

A discovery survey of knitting pattern publishers matching the captured 36-entry household
stash (`YRN-01`–`YRN-36`) identifies two complementary tiers of pattern sources plus one
critical licensing caveat.[^landscape-scope]

### Tier 1 — Nordic pattern publishers matching the home stash

| publisher | volume & languages | structure & stash alignment (`YRN-01`–`YRN-36`) |
|---|---|---|
| **DROPS Design (Garnstudio)** | `12,584+` free patterns across `333` catalogs in `17` languages (EN, FI, SV, NO, DA, DE, etc.) | Consistent structured metadata: Pattern ID (e.g., `260-25`), **Yarn Groups A–F**, sizes, gauge (`sts × rows / 10 cm`), needles, schematics. Direct stash match: `YRN-02` DROPS Karisma and `YRN-03` DROPS Merino Extra Fine (both Yarn Group B, `21 sts × 28 rows / 4.0 mm`).[^tier1] |
| **Novita** *(Finland)* | Hundreds of free patterns (plus paid *Essentials* booklets) in FI, SV, EN | Organized by yarn weight (`7 Veljestä`, `Nalle`, `Baby Merino`), skill level, and garment category; high Nordic fingering/sport/DK wool overlap. *(Note: phonetic dictation `"Knowlita"` refers to Novita in the Finnish knitting context, not the New York apparel brand.)*[^tier1] |
| **Filcolana** *(Denmark)* | Hundreds of free structured pattern sheets in EN, DA, SV, DE, NO | Origin of *Lille Stribe* 6m; direct gauge match to `YRN-05` Sandnes Garn Sunday (`28 sts / 3.0 mm`).[^tier1] |
| **Järbo** *(Sweden)* | Thousands of free pattern sheets in SV, EN, NO, DA | Standardized Nordic needle, gauge, and yarn specs. Direct stash match: `YRN-01` Järbo Alpacka Solo (`3.34 m/g`, `23–24 sts / 3.5 mm`).[^tier1] |
| **House of Yarn** *(Dale Garn, Du Store Alpakka, Gjestal — Norway)* | Hundreds of free pattern sheets (classic Nordic yokes and modern knits) in NO and EN | Detailed gauge, schematics, and colorwork charts; strong Nordic wool and alpaca overlap (`YRN-01`, `YRN-04`, `YRN-07`).[^tier1] |
| **Lankava**, **Titityy / Tukuwool** *(Finland)*, **Viking Garn** *(Norway)* | Dozens to hundreds of free Nordic patterns (FI, EN, NO) | Direct Finnish retailer and Nordic wool/alpaca brand alignment with the household stash.[^tier1] |

### Tier 2 — International foundational and metadata sources

- **Tin Can Knits (Simple Collection):** `12+` free foundational seamless patterns
  (including the *Flax* top-down raglan sweater spanning baby through `6XL`) plus `30+`
  additional free patterns—serving as a primary structural reference for multi-size
  top-down seamless raglan recipes.[^tier2]
- **Hobbii** *(Denmark)*, **Purl Soho** (`1,000+` free patterns covering stripes, baby
  garments, hats, and blankets), and **Knitty** (`20+` years of free archived issues)
  offer structured gauge, yardage, and stripe/colorwork specifications.[^tier2]
- **Ravelry:** Central cross-publisher metadata index spanning DROPS, Novita, Järbo,
  Filcolana, Sandnes Garn, Tin Can Knits, and independent designers by yarn weight, gauge,
  needle size, and yardage.[^tier2]

### The Sandnes Garn booklet caveat (`S` policy, `U` requirement)

Sandnes Garn appears prominently in the captured household stash (`YRN-04` Double Sunday,
`YRN-05` Sunday, and sealed `YRN-06` / `YRN-07` skeins), yet Sandnes Garn distributes most
patterns inside paid booklets bundled with yarn purchases rather than as free public
downloads.[^sandnes] Consequently, Neuloa must never depend solely on free public catalogs:
knitters must always be able to enter or import their own purchased booklet notes or
personal pattern specifications privately inside their local workspace.[^sandnes]

[^landscape-scope]: `raw/sources/2026-12-30-pattern-sources-landscape.md`, header & § "Note on 'Knowlita'".
[^tier1]: `raw/sources/2026-12-30-pattern-sources-landscape.md`, § 1 "Tier 1 — Nordic Free Pattern Libraries"; `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Summary & Sources" → "Verified Yarn Reference Table".
[^tier2]: `raw/sources/2026-12-30-pattern-sources-landscape.md`, § 2 "Tier 2 — International Free & Structured Pattern Sources".
[^sandnes]: `raw/sources/2026-12-30-pattern-sources-landscape.md`, § 3 "Notable Caveat: Sandnes Garn"; `raw/sources/2026-12-21-yarn-stash-inventory.md`, entries `YRN-04`–`YRN-07`.

---

## 3. Copyright boundary and three clean project-ingestion paths (`U`)

All third-party publishers retain copyright over their written pattern instructions even
when patterns are free to download for personal knitting. Neuloa must **never scrape or
republish** copyrighted external pattern text inside the repository or application.[^copyright]
Instead, three legal, complementary ingestion paths cover every real home-knitting
workflow:[^three-paths]

1. **Built-in Neuloa-owned parametric templates:** Open, data-driven garment recipes—first
   the **Parametric Top-Down Raglan** generator (`Q1`)—parameterized by size preset, custom
   gauge (`sts × rows / 10 cm`), needle size (`mm`), and stripe rhythm, generating an
   ordered, stitch-conserved step timeline and stitch-derived yarn budget directly from
   first principles.[^three-paths][^parametric-ref]
2. **User-initiated local pattern import:** The knitter creates a private project in their
   own local workspace by pasting or entering structured pattern metadata and ordered
   sections: title, publisher/source (DROPS Design, Novita, Filcolana, Järbo, House of
   Yarn, Sandnes Garn, Personal Notes, etc.), optional source reference link, yarn
   weight/group, gauge (`sts × rows / 10 cm`), needle size (`mm`), and ordered construction
   sections with row/round counts, optional stitch counts, and instructions. Imported
   projects remain private to the knitter's workspace and travel inside portable workspace
   snapshots (`Q10`).[^three-paths]
3. **Stash-matched pattern discovery ("Find patterns for this yarn"):** Starting from any
   stash entry's brand, Yarn Group, weight class, needle size, and gauge (such as `YRN-02`
   DROPS Karisma Group B `21 sts / 4.0 mm`, `YRN-01` Järbo Alpacka Solo `23–24 sts / 3.5 mm`,
   or `YRN-05` Sandnes Garn Sunday `28 sts / 3.0 mm`), Neuloa surfaces curated, filtered
   reference links to matching Nordic and international pattern catalogs (DROPS Design,
   Novita, Filcolana, Järbo, House of Yarn, Ravelry) and offers a one-action launch into a
   new parametric or imported project pre-linked to that stash yarn.[^three-paths]

[^copyright]: `raw/sources/2026-12-30-pattern-sources-landscape.md`, § 4 "Copyright & Clean Project-Ingestion Architecture for Neuloa".
[^three-paths]: `raw/sources/2026-12-30-pattern-sources-landscape.md`, § 4 items 1–3.
[^parametric-ref]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Parametric Raglan Generators, Garment Calculators, and Knitting DSLs" & § "Capability Gaps..." (Option A: `CastOnPlan → YokePlan → SeparatorPlan → BodyPlan / SleevePlan`, gauge rounding helpers, and row-by-row stitch-count verification).

---

## 4. Parametric top-down raglan sizing and gauge scaling (`U` rules, `S` size presets)

Generalizing from *Lille Stribe* 6m to arbitrary sizes and yarns follows the modular
top-down raglan pipeline established across the open-source raglan survey and seamless
baby-to-adult raglan references:[^param-pipe]

- **Pipeline stages (`U`):** Neckband cast-on (`neck`) → Raglan yoke with `+8` stitch
  increases around four markers (`yoke_round`) → Underarm separation holding sleeve
  stitches and casting on underarm stitches (`body`) → Lower edge (`hem`) → Left and right
  sleeves resuming at the yoke-exit stripe index with scheduled `-2` stitch taper decreases
  and matching cuffs (`left_sleeve`, `left_cuff`, `right_sleeve`, `right_cuff`).[^param-pipe]
- **Multi-size preset corpus (`S`):** Standard baby-to-adult finished garment presets
  (`6m`, `12m`, `2y`, `Adult S`, `Adult M`, `Adult L`) provide finished chest, neck, yoke
  depth, body length, sleeve length, and edge height dimensions converted through the
  knitter's custom `sts / 10 cm` and `rows / 10 cm` gauge via deterministic rounding
  helpers.[^param-pipe]
- **Stitch conservation & input validation (`U`):** Every generated row reconciles its
  input stitch count, explicit shaping delta, and resulting live stitch count; non-positive
  or out-of-range gauge, needle size, or garment dimensions are refused cleanly before a
  project is created.[^param-pipe]
- **Gauge-aware yarn estimation (`U`, `Q3`):** While *Lille Stribe* 6m preserves its exact
  `0.0155` / `0.0150 m/st` constants at `28 sts / 10 cm` for oracle parity, parametric
  projects scale per-stitch yarn consumption inversely with stitch gauge (`28 / gaugeSts`)
  so heavier DK/Worsted yarns (such as `21 sts / 10 cm` on `4.0 mm`) do not under-predict
  meterage and grams.[^gauge-scale]

[^param-pipe]: `raw/sources/2026-12-30-open-source-knitting-simulator-repositories.md`, § "Parametric Raglan Generators..." (`CastOnPlan → YokePlan → SeparatorPlan → BodyPlan / SleevePlan`, `sts_per_10cm`, `rows_per_10cm`, rounding helpers, static stitch-count verification); `raw/sources/2026-12-30-pattern-sources-landscape.md`, § 2 (Tin Can Knits Simple Collection baby-to-adult top-down raglan).
[^gauge-scale]: `raw/sources/2026-12-21-yarn-stash-inventory.md`, § "Sheet: Summary & Sources" → "Verified Yarn Reference Table" (comparison of `28 sts / 3.0 mm` fingering vs `21 sts / 4.0 mm` DK); `docs/wiki/problem-statements-and-tensions.md`, `Q3`.
