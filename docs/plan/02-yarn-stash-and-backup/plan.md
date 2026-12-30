# Slice 02: Yarn stash inventory and portable workspace backup

status: ready-for-development

## Goal

A home knitter can browse, filter, add, and progressively identify their real 36-entry /
39-skein Nordic yarn stash (treating identification confidence—confirmed, partial,
obscured, and unlabeled—as a first-class attribute), link stash yarns directly into
*Lille Stribe*'s Planning Mode yarn budget with honest meterage (`m/g`) and gauge
compatibility checks, and export or import a single portable workspace snapshot so both
knitting progress and stash edits survive device changes without losing work.

All Slice 01 behaviors (`01-raglan-companion`, `@item-01-001`–`@item-01-012`) remain
fully intact, and Active Knitting Mode keeps its uncluttered above-the-fold sofa layout.

## References

Per the minimum reference rule (`docs/wow/way-of-working.md` §3), this slice rests on:

- `docs/wiki/index.md`
- [Yarn stash inventory](../../wiki/pages/yarn-stash-inventory.md) (`36` captured entries,
  `39` skeins/balls, 5-level identification confidence model, photo deduplication notes,
  7-line verified Nordic yarn reference catalog)
- [Stripe rhythm and yarn budget](../../wiki/pages/stripe-rhythm-and-yarn-budget.md)
  (stitch-summed yarn meters, `+10%` safety buffer, `Pass` / `Tight` / `Short` tiers,
  `4.2 m/g` default calibration vs yarn-specific `m/g`)
- [Active knitting companion](../../wiki/pages/active-knitting-companion.md) (mode
  separation, hands-safe stepping, validated persistence)
- [Problem statements and tensions](../../wiki/problem-statements-and-tensions.md) (`Q2`
  resolved for Slice 02; `Q10` extended with portable workspace snapshot export/import)
- `docs/plan/01-raglan-companion/` (retained contract and tokens)
- `raw/sources/2026-12-21-yarn-stash-inventory.md` (verbatim 36-entry home stash corpus and
  7-yarn verified Nordic reference table)

## Scope

**In:**

- Seeded home stash corpus (`YRN-01`–`YRN-36`, `39` total estimated skeins/balls; `5`
  confirmed, `2` partial/brand visible, `5` obscured labels, `24` unlabeled) plus the `7`
  verified Nordic yarn reference lines (`2.00 m/g` to `4.70 m/g`)
- Live derived stash summary counts, text search (ID, brand, line, color, location,
  notes), confidence filter, and pattern-gauge compatibility indicator (`28 sts / 3.0 mm`)
- Adding new stash entries (including unlabeled balls with only color, texture/weight,
  location, and quantity) and updating existing entries (upgrading obscured labels via the
  verified reference catalog, recording weighed grams, editing location/deduplication
  notes, and refusing negative quantities or weights)
- Bridging Planning Mode's Yarn Budget with the stash: optional per-role (`Main`,
  `Stripe`, `Trim`) stash link alongside manual gram entry; linked verified yarns apply
  their actual `m/g`, derive available grams, and show gauge match vs mismatch warnings;
  linked unlabeled/unweighed entries never fabricate weight and clearly flag that weighing
  is needed while keeping manual grams editable
- Portable workspace snapshot export & atomic import (preserving knitting session state,
  role links, and the full yarn stash across reloads) with clean rejection of malformed or
  corrupted snapshot files without disturbing current workspace state
- Top-level `Stash` view alongside `Active Knitting` and `Planning` (preserving
  `currentStep`, lock behavior, and Active Knitting's above-the-fold sofa layout)

**Out:**

- Parametric multi-size and custom-gauge garment generation (`Q1` multi-size, `Q3`
  gauge-scaled meters-per-stitch; deferred to Slice 03)
- Stranded/Fair Isle colorwork charts (`Q5`) and Finnish/Norwegian pattern phrasing (`Q6`)
- Camera/photo upload OCR or external retailer price scraping
- Multi-user authentication or remote cloud sync

## Acceptance

`spec.feature` in this directory (paired with `allium/yarn-stash-and-backup.allium` and
`affordances.yaml`). Every stamped scenario across Slice 01 and Slice 02 must pass against
the running interface and ratifying gate (`./harness/verify.sh`).

## Tickets

- `ticket-01-stash-catalog-and-snapshot.md`: seeded 36-entry stash store, 7-yarn Nordic
  reference catalog, stash-linked meterage/gauge budget engine, and atomic portable
  workspace snapshot export/import API
- `ticket-02-stash-inventory-and-backup-ui.md`: `Stash` mode view (summary metrics,
  filters, add/edit/identify forms), Planning Mode role-to-stash linking UI with honest
  gauge/unweighed warnings, and portable Backup & Restore controls
