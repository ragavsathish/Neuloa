# Knitting Pattern Sources & Import Landscape (Nordic & International)

> **Date:** `2026-12-30`  
> **Scope:** Discovery capture of free and structured knitting pattern repositories suitable for bringing into Neuloa as knit projects—covering DROPS Design, Novita ("knowlita" phonetic dictation), Nordic yarn houses matching the user's captured stash (`raw/sources/2026-12-21-yarn-stash-inventory.md`), and international open/free libraries.  
> **Note on "Knowlita":** `knowlita.com` is a New York apparel/streetwear brand ("Brooklyn or Nowhere"), not a knitting pattern publisher. In the Nordic knitting context (Finland), this almost certainly refers to **Novita** (`novita.com`).

---

## 1. Tier 1 — Nordic Free Pattern Libraries (Best Fit for Neuloa & User's Stash)

| Site | URL | Pattern Volume & Languages | Format & Structure | Stash Overlap (`YRN-01`–`YRN-36`) | Project Import Strategy |
|---|---|---|---|---|---|
| **DROPS Design (Garnstudio)** | https://www.garnstudio.com/search.php?lang=en | **12,584+ free patterns** across 333 catalogs in **17 languages** (EN, FI, SV, NO, DA, DE, etc.) | Consistent structured HTML pages: Pattern ID (e.g. `260-25`), **Yarn Groups A–F**, sizes, gauge (`sts × rows / 10 cm`), needles, schematic measurements, video links | **Direct match:** `YRN-02` DROPS Karisma & `YRN-03` DROPS Merino Extra Fine (both Yarn Group B) | Link + user-initiated URL/paste metadata parser (extract gauge, sizes, yarn group, stitch milestones); respect copyright notice (no bulk re-hosting of full pattern text) |
| **Novita** *(Finland)* | https://novita.com/en/patterns | **Hundreds of free patterns** (plus paid *Essentials* PDFs) in **FI, SV, EN** | Clean web pages (Sanity CMS) + PDFs; organized by yarn weight (`7 Veljestä`, `Nalle`, `Baby Merino`, etc.), skill level, category | High Nordic weight/gauge overlap (fingering/sport/DK wool) | User-initiated URL/PDF import into local project workspace + link back to `novita.com` |
| **Filcolana** *(Denmark)* | https://en.filcolana.dk/free.html | **Hundreds of free patterns** in **EN, DA, SV, DE, NO** | Structured, high-craft free **PDF downloads** (origin of Neuloa's *Lille Stribe* 6m oracle) | Direct gauge match to `YRN-05` Sandnes Garn Sunday (`28 sts / 3.0 mm`) | User-uploaded PDF / structured pattern-config import (raglan, yoke, stripes) |
| **Järbo** *(Sweden)* | https://www.jarbo.se/jmonster | **Thousands of free PDF patterns** (`Gratis PDF`) in **SV, EN, NO, DA** (also mirrored free on Ravelry) | Free PDF downloads with standardized Swedish/Nordic needle, gauge, and yarn specs | **Direct match:** `YRN-01` Järbo Alpacka Solo (`3.34 m/g`, `23–24 sts / 3.5 mm`) | User-uploaded PDF or Ravelry link + Järbo yarn reference specs |
| **House of Yarn** *(Dale Garn, Du Store Alpakka, Gjestal)* | https://www.houseofyarn.no/gb/en/oppskrifter-1 | **Hundreds of free PDF patterns** (classic Nordic yokes, Olympic sweaters, modern knits) in **NO** (many also **EN**) | Free PDF downloads (`last ned gratis oppskrift`); detailed gauge, schematics, and colorwork charts | Strong Nordic wool & alpaca overlap (`YRN-01`, `YRN-04`, `YRN-07`, fuzzy mohair/alpaca balls) | User-uploaded PDF + schematic/phase breakdown |
| **Lankava** *(Finland)* | https://www.lankava.fi/en/knitting/knitting-patterns/ | Dozens–hundreds of free Finnish/English patterns | Free web + PDF downloads | Strong Finnish yarn retailer overlap | User-uploaded PDF / link |
| **Titityy / Tukuwool** *(Finland)* | https://titityy.fi/en/category/free-knitting-patterns/62 | Curated free Nordic patterns (Tukuwool, Filcolana, Isager, Sandnes Garn) | Free PDFs + shop links | Direct retailer/brand alignment with Finnish stash | User-uploaded PDF / link |
| **Viking Garn** *(Norway)* | https://www.viking-garn.no/ | Free catalog PDFs (mostly NO, selected EN) | Catalog PDFs | Nordic wool/alpaca overlap | User-uploaded PDF |

---

## 2. Tier 2 — International Free & Structured Pattern Sources

| Site | URL | Highlights | Format | Why Valuable for Neuloa |
|---|---|---|---|---|
| **Hobbii** *(Denmark)* | https://hobbii.com/ | Large modern catalog of free patterns across EN/Nordic languages | Free PDF downloads (account or direct) | Modern raglans, baby knits, striped sweaters matching Nordic aesthetic |
| **Tin Can Knits (Simple Collection)** | https://tincanknits.com/thesimplecollection.html | **12+ free foundational seamless patterns** (including *Flax* top-down raglan sweater from baby to 6XL!) + 30+ free patterns | Clean web + PDF; famously clear top-down seamless construction | Ideal reference template for Neuloa's **parametric multi-size raglan engine** (`Q1`) |
| **Purl Soho** | https://www.purlsoho.com/create/category/all-knitting-patterns/filter-free-knitting-patterns/ | **1,000+ free high-craft patterns** (stripes, baby garments, blankets, hats) | Clean structured HTML web pages | Clean gauge/yardage blocks and stripe/colorwork structure |
| **Knitty** | https://knitty.com/ | Long-running free online knitting magazine (20+ years of archived issues) | Structured HTML web pages | Large free archive of sweaters, socks, and shawls |
| **Ravelry API** | https://www.ravelry.com/ (API) | Central metadata index spanning DROPS, Novita, Järbo, Filcolana, Sandnes Garn, Tin Can Knits, and independent designers | Official REST API (OAuth): returns pattern metadata (name, gauge, yardage, needle sizes, yarn weight, PDF/source URL, user's own library/queue/stash) | Best **legal, API-first project metadata importer** (user connects their own Ravelry account or searches metadata without scraping copyrighted instructions) |

---

## 3. Notable Caveat: Sandnes Garn

- **Sandnes Garn** (`https://www.sandnesgarn.no/`) appears heavily in the captured stash (`YRN-04` Double Sunday, `YRN-05` Sunday, `YRN-06` & `YRN-07` sealed Sandnes Garn skeins), **however** Sandnes Garn's policy sells most patterns in booklets bundled with yarn purchases rather than as free public downloads.
- **Implication for Neuloa:** Neuloa should support **bringing any owned/personal PDF or typed pattern spec** (e.g., user enters or imports their own Sandnes Garn booklet's stitch counts, gauge, and stripe ratios locally in their browser) rather than relying solely on free web catalogs.

---

## 4. Copyright & Clean Project-Ingestion Architecture for Neuloa

All of the publisher sites above retain copyright over their written pattern text even when patterns are **free to download for personal use**. Therefore, Neuloa should **never scrape and republish** full copyrighted pattern instructions inside the repository. Instead, three clean, legal, high-value ingestion paths work together:

1. **Built-in Parametric Templates (100% Neuloa-owned):** Expand Neuloa's data-driven engine (`Q1`) with open parametric recipes (top-down raglan pullover, striped baby sweater, simple hat, vanilla sock) parameterized by gauge (`sts × rows / 10 cm`), chest size, and yarn weight from the user's stash.
2. **User-Initiated Local Import (Private to Browser SQLite):** Let the knitter paste a pattern URL/text or drop a downloaded free/purchased PDF (DROPS, Novita, Filcolana, Järbo, House of Yarn, Sandnes Garn) **locally in their browser** to parse out a Neuloa Project (`title`, `sourceUrl`, `gauge`, `needleMm`, `yarnRequirements`, `orderedSteps`/`sections`) saved privately in their own browser SQLite database.
3. **Stash-Matched Discovery Links ("What can I knit with this yarn?"):** Match a stash entry's Yarn Group / gauge (e.g. `YRN-02` DROPS Karisma Group B `21 sts / 4.0 mm`, or `YRN-05` Sandnes Garn Sunday `28 sts / 3.0 mm`) directly to filtered search links on DROPS Design, Novita, Filcolana, Järbo, and Ravelry—so one tap opens matching patterns and the knitter brings their chosen one back as a local Neuloa project.
