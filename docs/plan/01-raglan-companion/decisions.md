# Decisions: slice 01-raglan-companion

A decision selects one branch and prunes the rest (`docs/wow/way-of-working.md` §6).

## D1: Slice 01 models Lille Stribe 6m as data configuration; parametric sizes & stash catalog move to Slice 02

Per operator decision (2026-12-30, resolving `Q1`), Slice 01 keeps the exact Filcolana
*Lille Stribe* Size 6m (`6 mån / 68 cl`) garment geometry as a data-driven configuration
so that the pinned prototype (`raw/sources/2026-12-30-lille-stribe-6m-prototype.html`)
serves as a direct numerical oracle (`233` steps, `22,124` stitches, `~81.5 g`) per
`docs/wow/from-prototype.md`. *Pruned from Slice 01:* arbitrary size/ease calculators
and the 36-entry home Yarn Stash Inventory manager (both become Slice 02).

## D2: Planning Mode and Active Knitting Mode are separated; touch lock covers all pattern-mutating controls

Per operator decision (2026-12-30, resolving `Q8` from `UX-01`, `UX-03`, `UX-05`, `UX-06`,
`UX-07`, `UX-12`), Neuloa separates **Planning Mode** (full-garment stripe preview without
altering `currentStep`, stripe ratio editing, in-place yarn budget editing) from **Active
Knitting Mode** (compact header keeping garment view + Row Inspector + zero-shift `−`/`+`
above the fold, touch lock enabled by default disabling scrubber, playback, row-log
jumping, and stripe mutations, plus confirmation or immediate undo on `Reset`/`Finish`).
*Pruned:* single-screen layout where stripe presets stay clickable while locked and
Step 1 offers no full-garment stripe preview.

## D3: Self-contained offline runtime with validated durable persistence

Per `Q10` and `UX-02`/`UX-20`, Slice 01 runs self-contained with zero runtime external
dependency failures, persists session state reliably across reloads, validates/clamps
loaded values strictly, and warns explicitly if persistence is unavailable. *Pruned:*
silent `catch {}` persistence failure inside third-party embeds and external runtime asset
blocking.

## D4: Preserve prototype's 233-step & 4.2 m/g baseline math while disclosing assumptions and fixing coverage inversion

To preserve exact numerical oracle parity with the pinned prototype on Slice 01, the
baseline stitch count (`233` steps, `22,124` sts), stitch consumption (`0.0155` / `0.0150
m/st`), and Arwetta meterage (`4.2 m/g`) remain the calibrated defaults—while explicitly
disclosing `4.2 m/g` on screen (`UX-10`) and inverting the misleading budget bar into a
clear coverage bar (`onHand / safeNeed`, `0%` at `0 g`, `UX-15`). *Pruned for Slice 01:*
custom per-role meterage selectors, cast-on/bind-off/tail trim additions, and Step 234
dedicated Finishing phase (kept open in `Q2`, `Q3`, `Q4`, `Q9` for Slice 02).

## D5: Preserve prototype clean-ending color check (`lastColor == main`) while removing false hardcoded `±2` advice

Slice 01 matches the prototype's clean-ending pass/warn verdicts (`10/2` passes both Body
and Sleeves; `8/2` warns on Sleeves) for oracle parity, while removing the mathematically
wrong hardcoded `"adjust by ±2 rounds"` message (`UX-09`). Requiring a `≥2`-row Main
buffer and editable body/sleeve round counts stays open in `Q7` for Slice 02.
