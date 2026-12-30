'use strict';

// Data-driven configuration for Filcolana Lille Stribe Size 6m (6 mån / 68 cl)
// Traces to docs/wiki/pages/garment-and-raglan-model.md,
// docs/wiki/pages/stripe-rhythm-and-yarn-budget.md, and docs/plan/tokens.json.

const PALETTE = Object.freeze({
  main: Object.freeze({
    role: 'main',
    colorKey: 'yellow',
    code: 'Color A',
    name: 'Butter Yellow',
    hex: '#F5E6A8',
    dark: '#C9B15E',
  }),
  stripe: Object.freeze({
    role: 'stripe',
    colorKey: 'lightBlue',
    code: 'Color B',
    name: 'Pale Light Blue',
    hex: '#A8C8D8',
    dark: '#6D95AA',
  }),
  trim: Object.freeze({
    role: 'trim',
    colorKey: 'red',
    code: 'Color C',
    name: 'Bright Red',
    hex: '#C82828',
    dark: '#931919',
  }),
});

const LILLE_STRIBE_6M = Object.freeze({
  patternId: 'filcolana-lille-stribe-6m',
  patternName: 'Filcolana Lille Stribe',
  sizeLabel: '6m (68 cl)',
  sizeFullLabel: 'Size 6m · 6 mån / 68 cl',
  gaugeStsPer10Cm: 28,
  gaugeRowsPer10Cm: 36,
  mainNeedleMm: 3,
  edgeNeedleMm: 2.5,
  dimensionsCm: Object.freeze({
    chest: 52,
    length: 28,
    sleeve: 17,
  }),
  // Calibration: Filcolana Arwetta 210 m / 50 g = 4.2 m/g
  yarnCalibrationLabel: 'Filcolana Arwetta (210 m / 50 g)',
  metersPerGram: 4.2,
  metersPerStockinetteSt: 0.0155,
  metersPerRolledEdgeSt: 0.0150,
  safetyBufferFactor: 1.1,
  // Stripe presets and bounds
  stripeBounds: Object.freeze({
    mainMin: 2,
    mainMax: 14,
    stripeMin: 1,
    stripeMax: 6,
  }),
  stripePresets: Object.freeze([
    Object.freeze({ label: '10 / 2', mainRows: 10, stripeRows: 2 }),
    Object.freeze({ label: '8 / 2', mainRows: 8, stripeRows: 2 }),
    Object.freeze({ label: '6 / 2', mainRows: 6, stripeRows: 2 }),
  ]),
  defaultStripe: Object.freeze({ mainRows: 10, stripeRows: 2 }),
  defaultOnHand: Object.freeze({ main: 80, stripe: 20, trim: 15 }),
  // Structural stitch & row constants
  neckCastOn: 82,
  neckRows: 5,
  initRBack: 15,
  initRSleeve: 11,
  initFront: 30,
  initLSleeve: 11,
  initLBack: 15,
  yokeFlatRows: 16,
  yokeTotalRows: 41,
  yokeTotalIncs: 20,
  underarmCO: 3,
  bodyRounds: 56,
  hemDecSts: 132,
  hemRows: 5,
  sleeveHeldSts: 51,
  sleevePickupSts: 4,
  sleeveDecCycle: 12,
  sleeveDecRepeats: 4,
  sleeveExtraPlain: 10,
  cuffDecSts: 40,
  cuffRows: 5,
});

const ABBREVIATIONS = Object.freeze([
  Object.freeze({ term: 'rm', lang: 'sv', meaning: 'Knit stitch (rät maska)' }),
  Object.freeze({ term: 'am', lang: 'sv', meaning: 'Purl stitch (avig maska)' }),
  Object.freeze({ term: 'ölh', lang: 'sv', meaning: 'M1R (right-leaning increase)' }),
  Object.freeze({ term: 'ölv', lang: 'sv', meaning: 'M1L (left-leaning increase)' }),
  Object.freeze({ term: 'ödhpt', lang: 'sv', meaning: 'SSK (left-leaning decrease)' }),
  Object.freeze({ term: 'vändmaska', lang: 'sv', meaning: 'German short-row turn stitch' }),
  Object.freeze({ term: '2 rm tills', lang: 'sv', meaning: 'K2tog (right-leaning decrease)' }),
  Object.freeze({ term: 'M / PM / SM', lang: 'en', meaning: 'Marker / Place Marker / Slip Marker' }),
]);

module.exports = {
  PALETTE,
  LILLE_STRIBE_6M,
  ABBREVIATIONS,
};
