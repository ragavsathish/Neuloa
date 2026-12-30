'use strict';

/**
 * Verified 7-line Nordic yarn reference catalog grounded in
 * raw/sources/2026-12-21-yarn-stash-inventory.md (2.00–4.70 m/g).
 */
const REFERENCE_YARNS = Object.freeze([
  Object.freeze({
    catalogId: 'ref-jarbo-alpacka-solo',
    brand: 'Järbo',
    yarnLine: 'Alpacka Solo',
    displayName: 'Järbo Alpacka Solo',
    weightGroup: 'Sport (12 wpi)',
    textureWeight: 'Smooth / Sport (12 wpi)',
    fiberContent: '100% Alpaca (Peru)',
    skeinGrams: 50,
    skeinMeters: 167,
    metersPerGram: 3.34,
    weightLengthLabel: '50 g / 167 m (183 yds)',
    needleLabel: '3.5 mm (US 4)',
    gaugeSts: 23.5,
    gaugeLabel: '23–24 sts x 31 rows',
    careInstructions: 'Hand wash cold / 30°C, dry flat',
    sourceUrl: 'https://www.ravelry.com/yarns/library/jarbo-alpacka-solo',
    retailerUrl: 'https://www.lankapirtti.fi/tuote/50g167m-jarbo-alpacka-solo/'
  }),
  Object.freeze({
    catalogId: 'ref-drops-karisma',
    brand: 'DROPS',
    yarnLine: 'Karisma (Uni Colour)',
    displayName: 'DROPS Karisma (Uni Colour)',
    weightGroup: 'DK / Worsted (Yarn Group B)',
    textureWeight: 'Smooth / DK (Yarn Group B)',
    fiberContent: '100% Superwash Wool',
    skeinGrams: 50,
    skeinMeters: 100,
    metersPerGram: 2.0,
    weightLengthLabel: '50 g / 100 m (109 yds)',
    needleLabel: '4.0 mm (US 6)',
    gaugeSts: 21,
    gaugeLabel: '21 sts x 28 rows',
    careInstructions: 'Machine wash gentle 40°C, no softener, dry flat',
    sourceUrl: 'https://www.garnstudio.com/yarn.php?show=drops-karisma&cid=19',
    retailerUrl: 'https://www.silmusolmu.fi/Drops-Karisma'
  }),
  Object.freeze({
    catalogId: 'ref-drops-merino-extra-fine',
    brand: 'DROPS',
    yarnLine: 'Merino Extra Fine',
    displayName: 'DROPS Merino Extra Fine',
    weightGroup: 'DK / Worsted (Yarn Group B)',
    textureWeight: 'Smooth / DK (Yarn Group B)',
    fiberContent: '100% Superwash Extra Fine Merino Wool',
    skeinGrams: 50,
    skeinMeters: 105,
    metersPerGram: 2.1,
    weightLengthLabel: '50 g / 105 m (115 yds)',
    needleLabel: '4.0 mm (US 6)',
    gaugeSts: 21,
    gaugeLabel: '21 sts x 28 rows',
    careInstructions: 'Machine wash gentle 40°C, no softener, dry flat',
    sourceUrl: 'https://www.garnstudio.com/yarn.php?show=drops-merino-extra-fine&cid=19',
    retailerUrl: 'https://www.garnstudio.com/yarn.php?show=drops-merino-extra-fine&cid=19'
  }),
  Object.freeze({
    catalogId: 'ref-sandnes-double-sunday',
    brand: 'Sandnes Garn',
    yarnLine: 'Double Sunday',
    displayName: 'Sandnes Garn Double Sunday',
    weightGroup: 'DK (11 wpi)',
    textureWeight: 'Smooth / DK (Plied)',
    fiberContent: '100% Non-Superwash Merino Wool',
    skeinGrams: 50,
    skeinMeters: 108,
    metersPerGram: 2.16,
    weightLengthLabel: '50 g / 108 m (118 yds)',
    needleLabel: '3.5–4.0 mm (US 4–6)',
    gaugeSts: 21,
    gaugeLabel: '20–22 sts',
    careInstructions: 'Gentle wool cycle 30°C, dry flat',
    sourceUrl: 'https://www.ravelry.com/yarns/library/sandnes-garn-double-sunday',
    retailerUrl: 'https://english.iloyarn.fi/products/sandnes-garn-double-sunday'
  }),
  Object.freeze({
    catalogId: 'ref-sandnes-sunday',
    brand: 'Sandnes Garn',
    yarnLine: 'Sunday',
    displayName: 'Sandnes Garn Sunday',
    weightGroup: 'Fingering (4-ply)',
    textureWeight: 'Smooth / Fingering (4-ply)',
    fiberContent: '100% Non-Superwash Merino Wool',
    skeinGrams: 50,
    skeinMeters: 235,
    metersPerGram: 4.7,
    weightLengthLabel: '50 g / 235 m (257 yds)',
    needleLabel: '3.0 mm (US 2.5)',
    gaugeSts: 28,
    gaugeLabel: '28 sts',
    careInstructions: 'Gentle wool cycle 30°C, dry flat',
    sourceUrl: 'https://www.sandnes-garn.com/sunday',
    retailerUrl: 'https://english.iloyarn.fi/products/sandnes-garn-sunday'
  }),
  Object.freeze({
    catalogId: 'ref-sandnes-alpakka',
    brand: 'Sandnes Garn',
    yarnLine: 'Alpakka',
    displayName: 'Sandnes Garn Alpakka',
    weightGroup: 'DK (11 wpi)',
    textureWeight: 'Smooth / DK (11 wpi)',
    fiberContent: '100% Alpaca',
    skeinGrams: 50,
    skeinMeters: 110,
    metersPerGram: 2.2,
    weightLengthLabel: '50 g / 110 m (120 yds)',
    needleLabel: '3.5 mm (US 4)',
    gaugeSts: 22,
    gaugeLabel: '22 sts',
    careInstructions: 'Gentle wool cycle 30°C, dry flat',
    sourceUrl: 'https://www.ravelry.com/yarns/library/sandnes-garn-alpakka',
    retailerUrl: 'https://www.sandnes-garn.com/'
  }),
  Object.freeze({
    catalogId: 'ref-sandnes-mini-alpakka',
    brand: 'Sandnes Garn',
    yarnLine: 'Mini Alpakka',
    displayName: 'Sandnes Garn Mini Alpakka',
    weightGroup: 'Fingering (Super Fine / 3-ply)',
    textureWeight: 'Smooth / Fingering (3-ply)',
    fiberContent: '100% Superfine Alpaca',
    skeinGrams: 50,
    skeinMeters: 150,
    metersPerGram: 3.0,
    weightLengthLabel: '50 g / 150 m',
    needleLabel: '3.0 mm',
    gaugeSts: 27,
    gaugeLabel: '27 sts',
    careInstructions: 'Gentle wool cycle, dry flat',
    sourceUrl: 'https://www.sandnes-garn.com/',
    retailerUrl: 'https://needles-and-wool.com/products/mini-alpakka'
  })
]);

const REFERENCE_BY_ID = new Map(REFERENCE_YARNS.map(r => [r.catalogId, r]));

function findReferenceYarn(idOrName) {
  if (!idOrName || typeof idOrName !== 'string') return null;
  const trimmed = idOrName.trim();
  if (REFERENCE_BY_ID.has(trimmed)) return REFERENCE_BY_ID.get(trimmed);
  const lower = trimmed.toLowerCase();
  return REFERENCE_YARNS.find(r =>
    r.displayName.toLowerCase() === lower ||
    `${r.brand} ${r.yarnLine}`.toLowerCase() === lower ||
    r.yarnLine.toLowerCase() === lower
  ) || null;
}

function makeUnlabeled(id, color, textureWeight, fiberContent, quantity, location, notes, overrides = {}) {
  return {
    id,
    confidence: 'unlabeled',
    brand: 'Unlabeled',
    yarnLine: 'Unknown',
    color,
    textureWeight,
    fiberContent: fiberContent || 'Unknown',
    skeinGrams: null,
    skeinMeters: null,
    metersPerGram: null,
    weightLengthLabel: 'Unknown',
    knownGrams: null,
    needleLabel: null,
    gaugeSts: null,
    gaugeLabel: null,
    careInstructions: null,
    quantity,
    location,
    referenceCatalogId: null,
    sourceUrl: null,
    retailerUrl: null,
    notes,
    ...overrides
  };
}

function makeObscured(id, color, textureWeight, fiberContent, quantity, location, notes) {
  return makeUnlabeled(id, color, textureWeight, fiberContent, quantity, location, notes, {
    confidence: 'obscured',
    brand: 'Labeled (obscured)',
    yarnLine: 'Unknown'
  });
}

function makeConfirmed(id, refId, color, quantity, location, notes, overrides = {}) {
  const ref = REFERENCE_BY_ID.get(refId);
  return {
    id,
    confidence: 'confirmed',
    brand: ref.brand,
    yarnLine: ref.yarnLine,
    color,
    textureWeight: ref.textureWeight,
    fiberContent: ref.fiberContent,
    skeinGrams: ref.skeinGrams,
    skeinMeters: ref.skeinMeters,
    metersPerGram: ref.metersPerGram,
    weightLengthLabel: ref.weightLengthLabel,
    knownGrams: null,
    needleLabel: ref.needleLabel,
    gaugeSts: ref.gaugeSts,
    gaugeLabel: ref.gaugeLabel,
    careInstructions: ref.careInstructions,
    quantity,
    location,
    referenceCatalogId: ref.catalogId,
    sourceUrl: ref.sourceUrl,
    retailerUrl: ref.retailerUrl,
    notes,
    ...overrides
  };
}

/**
 * Exact 36-entry / 39-skein home yarn stash corpus from
 * raw/sources/2026-12-21-yarn-stash-inventory.md:
 * 5 confirmed, 2 partial, 5 obscured (YRN-12/19/24/29/31), 24 unlabeled.
 */
function createSeededStash() {
  return [
    makeConfirmed(
      'YRN-01', 'ref-jarbo-alpacka-solo', 'Dusty pink / mauve', 1.0,
      'Drawer (Confirmed label)',
      'Label reads "Alpacka Solo / info@jarbo.se"',
      { careInstructions: 'Hand wash 30°C, dry flat' }
    ),
    makeConfirmed(
      'YRN-02', 'ref-drops-karisma', 'Bright red', 1.0,
      'Drawer - Back Left (Confirmed label)',
      'Black band clearly reads "DROPS KARISMA Uni Colour"'
    ),
    makeConfirmed(
      'YRN-03', 'ref-drops-merino-extra-fine', 'Light brown / taupe', 1.0,
      'Drawer - Front Right (Confirmed via label specs)',
      'Matched via exact label spec block: Yarn Group B, 100% Wool, 50g/105m, 4mm, 21x28',
      { needleLabel: '4.0 mm (US 6 / G-6)' }
    ),
    makeConfirmed(
      'YRN-04', 'ref-sandnes-double-sunday', 'Beige / sand', 1.0,
      'Drawer - Center (Confirmed label)',
      'Label reads "DOUBLE SUNDAY"'
    ),
    makeConfirmed(
      'YRN-05', 'ref-sandnes-sunday', 'Black', 1.0,
      'Drawer - Center (Confirmed label)',
      'White "SUNDAY" paper band on black skein behind center black skein'
    ),
    {
      id: 'YRN-06',
      confidence: 'partial',
      brand: 'Sandnes Garn',
      yarnLine: 'Unconfirmed (check label)',
      color: 'White / cream',
      textureWeight: 'Smooth',
      fiberContent: 'Likely Wool or Alpaca',
      skeinGrams: null,
      skeinMeters: null,
      metersPerGram: null,
      weightLengthLabel: '50 g (est.)',
      knownGrams: null,
      needleLabel: 'TBD',
      gaugeSts: null,
      gaugeLabel: 'TBD',
      careInstructions: 'TBD',
      quantity: 1.0,
      location: 'Drawer - Center (Sealed in plastic)',
      referenceCatalogId: null,
      sourceUrl: 'https://www.sandnes-garn.com/',
      retailerUrl: 'https://english.iloyarn.fi/',
      notes: 'Brand "SANDNES GARN" visible on label inside clear plastic bag'
    },
    {
      id: 'YRN-07',
      confidence: 'partial',
      brand: 'Likely Sandnes Garn',
      yarnLine: '"ALPAKK..." (Alpakka / Mini Alpakka)',
      color: 'Pale / blush pink',
      textureWeight: 'Smooth',
      fiberContent: 'Alpaca / Alpaca blend',
      skeinGrams: null,
      skeinMeters: null,
      metersPerGram: null,
      weightLengthLabel: '50 g (est.)',
      knownGrams: null,
      needleLabel: '3.0–3.5 mm (est.)',
      gaugeSts: null,
      gaugeLabel: 'TBD',
      careInstructions: 'TBD',
      quantity: 1.0,
      location: 'Drawer - Back (Sealed in plastic)',
      referenceCatalogId: null,
      sourceUrl: 'https://www.ravelry.com/yarns/library/sandnes-garn-alpakka',
      retailerUrl: 'https://needles-and-wool.com/products/mini-alpakka',
      notes: 'Partial label "ALPAKK..." visible inside plastic bag'
    },
    makeUnlabeled('YRN-08', 'Dark / petrol blue', 'Smooth / Medium', 'Unknown', 1.0, 'Loose on floor',
      'Photo 1 (royal blue corner in photo 2 may be this same skein under cooler light)'),
    makeUnlabeled('YRN-09', 'Bright red', 'Smooth / Medium', 'Unknown', 1.0, 'Loose on floor', 'Photo 2'),
    makeUnlabeled('YRN-10', 'Bright red', 'Smooth / Medium (DK)', 'Likely Wool', 1.0, 'Drawer - Back Left',
      'Unlabeled ball sitting right next to labeled red DROPS Karisma; strong visual match',
      { brand: 'Unlabeled (likely DROPS)', yarnLine: 'Likely Karisma' }),
    makeUnlabeled('YRN-11', 'Deep red / burgundy', 'Smooth / Large loose skein', 'Unknown', 1.0, 'Drawer - Front Left',
      'Large loose skein'),
    makeObscured('YRN-12', 'Bright red', 'Smooth / Medium', 'Unknown', 1.0, 'Drawer - Far Right',
      'White paper band visible; text obscured'),
    makeUnlabeled('YRN-13', 'Black', 'Smooth / Elongated skein', 'Unknown', 1.0, 'Drawer - Center',
      'Separate from the black Sandnes Garn Sunday skein'),
    makeUnlabeled('YRN-14', 'Off-white / cream', 'Smooth / Loosely wound ball', 'Unknown', 1.0, 'Drawer - Front Right',
      'Loosely wound ball'),
    makeUnlabeled('YRN-15', 'Light blue', 'Chunky / Plied', 'Unknown', 1.0, 'Drawer - Bottom Right',
      'Thick plied yarn in bottom-right corner'),
    makeUnlabeled('YRN-16', 'Pale / butter yellow', 'Smooth / Elongated skein', 'Unknown', 1.0,
      'Loose on floor (previously in drawer)',
      'Visible in photo 3 (drawer) and photo 15 (close-up on floor); logged once to avoid double-counting'),
    makeUnlabeled('YRN-17', 'Pale / butter yellow', 'Fuzzy / Brushed (mohair/alpaca-like)', 'Likely Mohair or Brushed Alpaca',
      2.0, 'Drawer - Center / Back Center', 'Two separate fuzzy yellow balls confirmed in photos 10–11'),
    makeUnlabeled('YRN-18', 'Ice / pale blue', 'Fuzzy / Brushed (mohair/alpaca-like)', 'Likely Mohair or Brushed Alpaca',
      1.0, 'Drawer - Center Right', 'Fluffy skein above black skein'),
    makeObscured('YRN-19', 'Hot pink / magenta', 'Fuzzy / Brushed', 'Likely Mohair or Brushed Alpaca',
      1.0, 'Drawer - Back Right', 'Wide white paper band visible; sealed in plastic in photo 3'),
    makeUnlabeled('YRN-20', 'Royal / cobalt blue', 'Fuzzy / Brushed', 'Likely Mohair or Brushed Alpaca',
      1.0, 'Drawer - Back Center', 'Standing upright at back of drawer'),
    makeUnlabeled('YRN-21', 'Cream / off-white', 'Fuzzy / Brushed', 'Likely Mohair or Brushed Alpaca',
      1.0, 'Drawer - Back Right', 'Behind royal blue skein'),
    makeUnlabeled('YRN-22', 'Off-white / pale cream', 'Fuzzy / Brushed (small ball)', 'Likely Mohair or Brushed Alpaca',
      1.0, 'Drawer - Back Center', 'Tucked between espresso brown, red Karisma, and yellow fuzzy ball'),
    makeUnlabeled('YRN-23', 'Pale blush / peach', 'Fuzzy / Brushed', 'Likely Mohair or Brushed Alpaca',
      1.0, 'Drawer - Center Left', 'Tucked behind Järbo Alpacka Solo and black skein'),
    makeObscured('YRN-24', 'Medium / milk-chocolate brown', 'Smooth / Medium', 'Unknown',
      1.0, 'Drawer - Center', 'Tan/grey paper band wrapped underneath'),
    makeUnlabeled('YRN-25', 'Deep espresso brown', 'Smooth / Small ball', 'Unknown',
      1.0, 'Drawer - Center Left', 'Tucked between light beige and medium brown'),
    makeUnlabeled('YRN-26', 'Light beige / oat', 'Smooth / Loosely wound', 'Unknown',
      1.0, 'Drawer - Mid Left', 'Along left edge in front of red Karisma'),
    makeUnlabeled('YRN-27', 'Dusty rose / pink', 'Mixed (1 smooth tangled + 1 fuzzy/mohair-like)', 'Unknown',
      2.0, 'Drawer - Far Left', 'Tangled along far-left edge'),
    makeUnlabeled('YRN-28', 'Slate / dusty blue', 'Smooth / Medium', 'Unknown',
      1.0, 'Drawer - Center', 'Tucked between medium brown and yellow/ice-blue fuzzy yarns'),
    makeObscured('YRN-29', 'Pale mint / light sage green', 'Smooth / Medium', 'Unknown',
      1.0, 'Drawer - Back Center', 'White label with red text visible behind red Karisma & navy'),
    makeUnlabeled('YRN-30', 'Pale blush / off-white', 'Smooth', 'Unknown',
      1.0, 'Drawer - Far Back Right', 'Behind mint green skein'),
    makeObscured('YRN-31', 'Cream / white', 'Smooth', 'Unknown',
      1.0, 'Drawer - Far Back Left', 'White/red tag peeking out behind navy & red yarns'),
    makeUnlabeled('YRN-32', 'Dark navy blue', 'Smooth', 'Unknown',
      2.0, 'Drawer - Far Back Left', '1 ball in corner + 1 smaller ball beside it'),
    makeUnlabeled('YRN-33', 'Magenta / berry', 'Smooth / Small ball', 'Unknown',
      1.0, 'Drawer - Far Back Left', 'Tucked between navy and red skeins'),
    makeUnlabeled('YRN-34', 'Medium grey / slate grey', 'Smooth / Plied (Medium)', 'Unknown',
      1.0, 'Loose on floor', 'Unlabeled ball photographed on floor (photo 12)'),
    makeUnlabeled('YRN-35', 'Mustard / golden yellow', 'Smooth / Plied (Medium)', 'Unknown',
      1.0, 'Loose on floor', 'Unlabeled ball photographed on floor (photo 13)'),
    makeUnlabeled('YRN-36', 'Pale mint / light icy aqua', 'Smooth / Plied (Medium)', 'Unknown',
      1.0, 'Loose on floor', 'Unlabeled oval skein photographed on floor (photo 14); distinct from labeled mint ball YRN-29')
  ];
}

function computeStashSummary(entries) {
  let totalSkeins = 0;
  let confirmed = 0;
  let partial = 0;
  let obscured = 0;
  let unlabeled = 0;

  for (const e of entries) {
    totalSkeins += Number(e.quantity) || 0;
    if (e.confidence === 'confirmed') confirmed++;
    else if (e.confidence === 'partial') partial++;
    else if (e.confidence === 'obscured') obscured++;
    else unlabeled++;
  }

  return {
    totalEntries: entries.length,
    totalSkeins: Math.round(totalSkeins * 100) / 100,
    confirmed,
    partial,
    obscured,
    unlabeled
  };
}

function getAvailableGrams(entry) {
  if (!entry) return null;
  if (typeof entry.knownGrams === 'number' && Number.isFinite(entry.knownGrams)) {
    return Math.round(entry.knownGrams * 100) / 100;
  }
  if (typeof entry.skeinGrams === 'number' && Number.isFinite(entry.skeinGrams)) {
    const qty = Number(entry.quantity) || 0;
    return Math.round(entry.skeinGrams * qty * 100) / 100;
  }
  return null;
}

module.exports = {
  REFERENCE_YARNS,
  REFERENCE_BY_ID,
  findReferenceYarn,
  createSeededStash,
  computeStashSummary,
  getAvailableGrams
};
