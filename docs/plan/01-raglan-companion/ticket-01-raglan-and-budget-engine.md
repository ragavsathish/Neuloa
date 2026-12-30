# Ticket 01: Data-driven raglan construction & yarn budget engine

Cites: `docs/plan/01-raglan-companion/plan.md`, `docs/plan/01-raglan-companion/spec.feature`,
`docs/wiki/pages/garment-and-raglan-model.md`,
`docs/wiki/pages/stripe-rhythm-and-yarn-budget.md`.

## Scenarios satisfied

- Default *Lille Stribe* 6m configuration produces 233 steps with exact milestone stitch counts
- Transition steps raise color and needle alerts with bilingual instructions and phase breakdowns
- Changing stripe rhythm recalculates stripe counts while keeping both sleeves aligned to the body split
- Clean-ending validation distinguishes passing main-color endings from stripe-against-trim warnings
- Default `10/2` timeline calculates exact stitch-summed yarn requirements and discloses meterage calibration
- Session state persists across reloads and rejects or clamps invalid inputs safely

## Deliverables

1. **Pattern configuration structure** encoding Filcolana *Lille Stribe* Size 6m (`6 mån /
   68 cl`, `28 sts × 36 rows / 10 cm`, `3 mm / 2.5 mm`, all milestone constants and
   `4.2 m/g`, `0.0155 m/st`, `0.0150 m/st` calibration) as data rather than scattered
   literals.
2. **Pure 233-step timeline generator** producing all 7 phases (Neckband `1–5`, Flat
   Keyhole Yoke `6–21`, Round Yoke `22–46`, Underarm Split & Body `47–102`, Rolled Hem
   `103–107`, Left Sleeve `108–165` + Left Cuff `166–170`, Right Sleeve `171–228` + Right
   Cuff `229–233`), color/needle change flags, EN + SE instructions, and phase-specific
   stitch breakdowns.
3. **Stripe alignment & clean-ending evaluator** ensuring `stripeIdx = yokeTotalRows + r - 1`
   on Body and both Sleeves, accurate stripe counts per section, and clean-ending verdicts
   without mathematically invalid hardcoded adjustment hints.
4. **Stitch-derived yarn budget evaluator** computing exact stitches, meters, grams,
   `+10%` safe buffer, coverage ratio (`onHand / safeNeed`, `0%` at `0 g`), and
   `Pass` / `Tight` / `Short` status with exact deficit.
5. **Validated session store & HTTP query/command boundary** clamping/rejecting invalid
   inputs (`mainRows`, `stripeRows`, `currentStep`, negative grams), persisting state
   durably across reloads, and enforcing lock rules server-side and client-side.
