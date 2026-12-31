'use strict';

// Verified 7-yarn Nordic reference catalog (raw/sources/2026-12-21-yarn-stash-inventory.md)
const NORDIC_REFERENCE_CATALOG = [
  {
    id: 'jarbo-alpacka-solo',
    brand: 'Järbo',
    yarnLine: 'Alpacka Solo',
    weightGroup: 'Sport (12 wpi)',
    yarnGroup: 'A',
    fiberContent: '100% Alpaca (Peru)',
    skeinGrams: 50,
    skeinMeters: 167,
    metersPerGram: 3.34,
    weightLengthText: '50 g / 167 m (183 yds)',
    needleMm: 3.5,
    needleText: '3.5 mm (US 4)',
    gaugeSts: 23.5,
    gaugeRows: 31,
    gaugeText: '23–24 sts x 31 rows',
    careInstructions: 'Hand wash 30°C, dry flat',
    productUrl: 'https://www.ravelry.com/yarns/library/jarbo-alpacka-solo',
    retailerUrl: 'https://www.lankapirtti.fi/tuote/50g167m-jarbo-alpacka-solo/'
  },
  {
    id: 'drops-karisma',
    brand: 'DROPS',
    yarnLine: 'Karisma (Uni Colour)',
    weightGroup: 'DK / Worsted (Yarn Group B)',
    yarnGroup: 'B',
    fiberContent: '100% Superwash Wool',
    skeinGrams: 50,
    skeinMeters: 100,
    metersPerGram: 2.00,
    weightLengthText: '50 g / 100 m (109 yds)',
    needleMm: 4.0,
    needleText: '4.0 mm (US 6)',
    gaugeSts: 21,
    gaugeRows: 28,
    gaugeText: '21 sts x 28 rows',
    careInstructions: 'Machine wash gentle 40°C, no softener, dry flat',
    productUrl: 'https://www.garnstudio.com/yarn.php?show=drops-karisma&cid=19',
    retailerUrl: 'https://www.silmusolmu.fi/Drops-Karisma'
  },
  {
    id: 'drops-merino-extra-fine',
    brand: 'DROPS',
    yarnLine: 'Merino Extra Fine',
    weightGroup: 'DK / Worsted (Yarn Group B)',
    yarnGroup: 'B',
    fiberContent: '100% Superwash Extra Fine Merino Wool',
    skeinGrams: 50,
    skeinMeters: 105,
    metersPerGram: 2.10,
    weightLengthText: '50 g / 105 m (115 yds)',
    needleMm: 4.0,
    needleText: '4.0 mm (US 6 / G-6)',
    gaugeSts: 21,
    gaugeRows: 28,
    gaugeText: '21 sts x 28 rows',
    careInstructions: 'Machine wash gentle 40°C, no softener, dry flat',
    productUrl: 'https://www.garnstudio.com/yarn.php?show=drops-merino-extra-fine&cid=19',
    retailerUrl: 'https://www.garnstudio.com/yarn.php?show=drops-merino-extra-fine&cid=19'
  },
  {
    id: 'sandnes-double-sunday',
    brand: 'Sandnes Garn',
    yarnLine: 'Double Sunday',
    weightGroup: 'DK (11 wpi)',
    yarnGroup: 'B',
    fiberContent: '100% Non-Superwash Merino Wool',
    skeinGrams: 50,
    skeinMeters: 108,
    metersPerGram: 2.16,
    weightLengthText: '50 g / 108 m (118 yds)',
    needleMm: 3.75,
    needleText: '3.5–4.0 mm (US 4–6)',
    gaugeSts: 21,
    gaugeRows: 28,
    gaugeText: '20–22 sts',
    careInstructions: 'Gentle wool cycle 30°C, dry flat',
    productUrl: 'https://www.ravelry.com/yarns/library/sandnes-garn-double-sunday',
    retailerUrl: 'https://english.iloyarn.fi/products/sandnes-garn-double-sunday'
  },
  {
    id: 'sandnes-sunday',
    brand: 'Sandnes Garn',
    yarnLine: 'Sunday',
    weightGroup: 'Fingering (4-ply)',
    yarnGroup: 'A',
    fiberContent: '100% Non-Superwash Merino Wool',
    skeinGrams: 50,
    skeinMeters: 235,
    metersPerGram: 4.70,
    weightLengthText: '50 g / 235 m (257 yds)',
    needleMm: 3.0,
    needleText: '3.0 mm (US 2.5)',
    gaugeSts: 28,
    gaugeRows: 36,
    gaugeText: '28 sts',
    careInstructions: 'Gentle wool cycle 30°C, dry flat',
    productUrl: 'https://www.sandnes-garn.com/sunday',
    retailerUrl: 'https://english.iloyarn.fi/products/sandnes-garn-sunday'
  },
  {
    id: 'sandnes-alpakka',
    brand: 'Sandnes Garn',
    yarnLine: 'Alpakka',
    weightGroup: 'DK (11 wpi)',
    yarnGroup: 'B',
    fiberContent: '100% Alpaca',
    skeinGrams: 50,
    skeinMeters: 110,
    metersPerGram: 2.20,
    weightLengthText: '50 g / 110 m (120 yds)',
    needleMm: 3.5,
    needleText: '3.5 mm (US 4)',
    gaugeSts: 22,
    gaugeRows: 30,
    gaugeText: '22 sts',
    careInstructions: 'Gentle wool cycle 30°C, dry flat',
    productUrl: 'https://www.ravelry.com/yarns/library/sandnes-garn-alpakka',
    retailerUrl: 'https://www.sandnes-garn.com/'
  },
  {
    id: 'sandnes-mini-alpakka',
    brand: 'Sandnes Garn',
    yarnLine: 'Mini Alpakka',
    weightGroup: 'Fingering (Super Fine / 3-ply)',
    yarnGroup: 'A',
    fiberContent: '100% Superfine Alpaca',
    skeinGrams: 50,
    skeinMeters: 150,
    metersPerGram: 3.00,
    weightLengthText: '50 g / 150 m',
    needleMm: 3.0,
    needleText: '3.0 mm',
    gaugeSts: 27,
    gaugeRows: 36,
    gaugeText: '27 sts',
    careInstructions: 'Gentle wool cycle, dry flat',
    productUrl: 'https://www.sandnes-garn.com/',
    retailerUrl: 'https://needles-and-wool.com/products/mini-alpakka'
  }
];

function getReferenceById(refId) {
  if (!refId) return null;
  const q = String(refId).trim().toLowerCase();
  return NORDIC_REFERENCE_CATALOG.find(
    (r) =>
      r.id === q ||
      `${r.brand} ${r.yarnLine}`.toLowerCase() === q ||
      r.yarnLine.toLowerCase() === q
  ) || null;
}

// Visual tactile swatch mapper for every color description
function resolveYarnSwatch(colorDesc = '', textureWeight = '') {
  const c = String(colorDesc).toLowerCase();
  const t = String(textureWeight).toLowerCase();
  const isFuzzy = /fuzzy|brushed|mohair|mixed/.test(t);

  let hex = '#C8BEB0';
  let rim = '#9D9182';

  if (/butter|pale.*yellow|yellow.*pale/.test(c)) {
    hex = '#F3E3A0'; rim = '#C8B468';
  } else if (/mustard|golden/.test(c)) {
    hex = '#C9982E'; rim = '#966F1B';
  } else if (/burgundy|deep red/.test(c)) {
    hex = '#7B242F'; rim = '#54161E';
  } else if (/bright red|\bred\b/.test(c)) {
    hex = '#C82828'; rim = '#8F1B1B';
  } else if (/hot pink|magenta|berry/.test(c)) {
    hex = '#B8366C'; rim = '#84224A';
  } else if (/dusty pink|mauve|dusty rose/.test(c)) {
    hex = '#C998A0'; rim = '#986B72';
  } else if (/blush|peach/.test(c)) {
    hex = '#EAC8C1'; rim = '#BF9A92';
  } else if (/petrol/.test(c)) {
    hex = '#265363'; rim = '#193844';
  } else if (/dark navy|navy/.test(c)) {
    hex = '#22334F'; rim = '#152035';
  } else if (/royal|cobalt/.test(c)) {
    hex = '#2E56A6'; rim = '#1E3A74';
  } else if (/slate.*blue|dusty blue/.test(c)) {
    hex = '#6C849A'; rim = '#4A5F72';
  } else if (/ice|pale blue|light blue/.test(c)) {
    hex = '#A8C8D8'; rim = '#7498AB';
  } else if (/aqua/.test(c)) {
    hex = '#B4DCD8'; rim = '#7EADAA';
  } else if (/mint|sage/.test(c)) {
    hex = '#BFD9C5'; rim = '#8AA891';
  } else if (/espresso/.test(c)) {
    hex = '#4A3428'; rim = '#2E1E16';
  } else if (/chocolate|medium.*brown/.test(c)) {
    hex = '#7E5840'; rim = '#593C2A';
  } else if (/taupe|light brown/.test(c)) {
    hex = '#A68C76'; rim = '#7A6350';
  } else if (/oatmeal|oat|sand|beige/.test(c)) {
    hex = '#D6C6AE'; rim = '#A9977E';
  } else if (/grey|gray/.test(c)) {
    hex = '#8B8F94'; rim = '#63676B';
  } else if (/black/.test(c)) {
    hex = '#2B2928'; rim = '#141312';
  } else if (/cream|white/.test(c)) {
    hex = '#F4EFE4'; rim = '#CFC6B6';
  } else if (/green|olive|forest/.test(c)) {
    hex = '#5C775D'; rim = '#3F5540';
  } else if (/purple|plum|lavender/.test(c)) {
    hex = '#8A6F99'; rim = '#614B6E';
  } else if (/orange|rust|terracotta/.test(c)) {
    hex = '#C2633D'; rim = '#8E4325';
  }

  return { hex, rim, isFuzzy };
}

function makeSeedEntry(base) {
  const swatch = resolveYarnSwatch(base.color, base.textureWeight);
  return {
    id: base.id,
    confidence: base.confidence,
    brand: base.brand,
    yarnLine: base.yarnLine,
    color: base.color,
    textureWeight: base.textureWeight,
    fiberContent: base.fiberContent || 'Unknown',
    weightLengthText: base.weightLengthText || '—',
    skeinGrams: base.skeinGrams ?? null,
    skeinMeters: base.skeinMeters ?? null,
    metersPerGram: base.metersPerGram ?? null,
    knownGrams: base.knownGrams ?? null,
    needleMm: base.needleMm ?? null,
    needleText: base.needleText || '—',
    gaugeSts: base.gaugeSts ?? null,
    gaugeRows: base.gaugeRows ?? null,
    gaugeText: base.gaugeText || '—',
    careInstructions: base.careInstructions || '—',
    quantity: base.quantity ?? 1,
    location: base.location,
    productUrl: base.productUrl || '',
    retailerUrl: base.retailerUrl || '',
    notes: base.notes || '',
    referenceId: base.referenceId || null,
    swatchHex: swatch.hex,
    swatchRim: swatch.rim,
    isFuzzy: swatch.isFuzzy
  };
}

// Exact 36-entry / 39-skein home yarn stash (raw/sources/2026-12-21-yarn-stash-inventory.md)
function buildSeedStashEntries() {
  const raw = [
    {
      id: 'YRN-01', confidence: 'confirmed', referenceId: 'jarbo-alpacka-solo',
      brand: 'Järbo', yarnLine: 'Alpacka Solo', color: 'Dusty pink / mauve',
      textureWeight: 'Smooth / Sport (12 wpi)', fiberContent: '100% Alpaca (Peru)',
      weightLengthText: '50 g / 167 m (183 yds)', skeinGrams: 50, skeinMeters: 167, metersPerGram: 3.34,
      needleMm: 3.5, needleText: '3.5 mm (US 4)', gaugeSts: 23.5, gaugeRows: 31, gaugeText: '23–24 sts x 31 rows',
      careInstructions: 'Hand wash 30°C, dry flat', quantity: 1, location: 'Drawer (Confirmed label)',
      productUrl: 'https://www.ravelry.com/yarns/library/jarbo-alpacka-solo',
      retailerUrl: 'https://www.lankapirtti.fi/tuote/50g167m-jarbo-alpacka-solo/',
      notes: 'Label reads "Alpacka Solo / info@jarbo.se"'
    },
    {
      id: 'YRN-02', confidence: 'confirmed', referenceId: 'drops-karisma',
      brand: 'DROPS', yarnLine: 'Karisma (Uni Colour)', color: 'Bright red',
      textureWeight: 'Smooth / DK (Yarn Group B)', fiberContent: '100% Superwash Wool',
      weightLengthText: '50 g / 100 m (109 yds)', skeinGrams: 50, skeinMeters: 100, metersPerGram: 2.00,
      needleMm: 4.0, needleText: '4.0 mm (US 6)', gaugeSts: 21, gaugeRows: 28, gaugeText: '21 sts x 28 rows',
      careInstructions: 'Machine wash gentle 40°C, no softener, dry flat', quantity: 1, location: 'Drawer - Back Left (Confirmed label)',
      productUrl: 'https://www.garnstudio.com/yarn.php?show=drops-karisma&cid=19',
      retailerUrl: 'https://www.silmusolmu.fi/Drops-Karisma',
      notes: 'Black band clearly reads "DROPS KARISMA Uni Colour"'
    },
    {
      id: 'YRN-03', confidence: 'confirmed', referenceId: 'drops-merino-extra-fine',
      brand: 'DROPS', yarnLine: 'Merino Extra Fine', color: 'Light brown / taupe',
      textureWeight: 'Smooth / DK (Yarn Group B)', fiberContent: '100% Superwash Extra Fine Merino Wool',
      weightLengthText: '50 g / 105 m (115 yds)', skeinGrams: 50, skeinMeters: 105, metersPerGram: 2.10,
      needleMm: 4.0, needleText: '4.0 mm (US 6 / G-6)', gaugeSts: 21, gaugeRows: 28, gaugeText: '21 sts x 28 rows',
      careInstructions: 'Machine wash gentle 40°C, no softener, dry flat', quantity: 1, location: 'Drawer - Front Right (Confirmed via label specs)',
      productUrl: 'https://www.garnstudio.com/yarn.php?show=drops-merino-extra-fine&cid=19',
      retailerUrl: 'https://www.garnstudio.com/yarn.php?show=drops-merino-extra-fine&cid=19',
      notes: 'Matched via exact label spec block: Yarn Group B, 100% Wool, 50g/105m, 4mm, 21x28'
    },
    {
      id: 'YRN-04', confidence: 'confirmed', referenceId: 'sandnes-double-sunday',
      brand: 'Sandnes Garn', yarnLine: 'Double Sunday', color: 'Beige / sand',
      textureWeight: 'Smooth / DK (Plied)', fiberContent: '100% Non-Superwash Merino Wool',
      weightLengthText: '50 g / 108 m (118 yds)', skeinGrams: 50, skeinMeters: 108, metersPerGram: 2.16,
      needleMm: 3.75, needleText: '3.5–4.0 mm (US 4–6)', gaugeSts: 21, gaugeRows: 28, gaugeText: '20–22 sts',
      careInstructions: 'Gentle wool cycle 30°C, dry flat', quantity: 1, location: 'Drawer - Center (Confirmed label)',
      productUrl: 'https://www.ravelry.com/yarns/library/sandnes-garn-double-sunday',
      retailerUrl: 'https://english.iloyarn.fi/products/sandnes-garn-double-sunday',
      notes: 'Label reads "DOUBLE SUNDAY"'
    },
    {
      id: 'YRN-05', confidence: 'confirmed', referenceId: 'sandnes-sunday',
      brand: 'Sandnes Garn', yarnLine: 'Sunday', color: 'Black',
      textureWeight: 'Smooth / Fingering (4-ply)', fiberContent: '100% Non-Superwash Merino Wool',
      weightLengthText: '50 g / 235 m (257 yds)', skeinGrams: 50, skeinMeters: 235, metersPerGram: 4.70,
      needleMm: 3.0, needleText: '3.0 mm (US 2.5)', gaugeSts: 28, gaugeRows: 36, gaugeText: '28 sts',
      careInstructions: 'Gentle wool cycle 30°C, dry flat', quantity: 1, location: 'Drawer - Center (Confirmed label)',
      productUrl: 'https://www.sandnes-garn.com/sunday',
      retailerUrl: 'https://english.iloyarn.fi/products/sandnes-garn-sunday',
      notes: 'White "SUNDAY" paper band on black skein behind center black skein'
    },
    {
      id: 'YRN-06', confidence: 'partial',
      brand: 'Sandnes Garn', yarnLine: 'Unconfirmed (check label)', color: 'White / cream',
      textureWeight: 'Smooth', fiberContent: 'Likely Wool or Alpaca',
      weightLengthText: '50 g (est.)', skeinGrams: null, skeinMeters: null, metersPerGram: null,
      needleText: 'TBD', gaugeText: 'TBD', careInstructions: 'TBD',
      quantity: 1, location: 'Drawer - Center (Sealed in plastic)',
      productUrl: 'https://www.sandnes-garn.com/', retailerUrl: 'https://english.iloyarn.fi/',
      notes: 'Brand "SANDNES GARN" visible on label inside clear plastic bag'
    },
    {
      id: 'YRN-07', confidence: 'partial',
      brand: 'Likely Sandnes Garn', yarnLine: '"ALPAKK..." (Alpakka / Mini Alpakka)', color: 'Pale / blush pink',
      textureWeight: 'Smooth', fiberContent: 'Alpaca / Alpaca blend',
      weightLengthText: '50 g (est.)', skeinGrams: null, skeinMeters: null, metersPerGram: null,
      needleText: '3.0–3.5 mm (est.)', gaugeText: 'TBD', careInstructions: 'TBD',
      quantity: 1, location: 'Drawer - Back (Sealed in plastic)',
      productUrl: 'https://www.ravelry.com/yarns/library/sandnes-garn-alpakka',
      retailerUrl: 'https://needles-and-wool.com/products/mini-alpakka',
      notes: 'Partial label "ALPAKK..." visible inside plastic bag'
    },
    {
      id: 'YRN-08', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Dark / petrol blue', textureWeight: 'Smooth / Medium', quantity: 1,
      location: 'Loose on floor',
      notes: 'Photo 1 (royal blue corner in photo 2 may be this same skein under cooler light)'
    },
    {
      id: 'YRN-09', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Bright red', textureWeight: 'Smooth / Medium', quantity: 1,
      location: 'Loose on floor', notes: 'Photo 2'
    },
    {
      id: 'YRN-10', confidence: 'unlabeled', brand: 'Unlabeled (likely DROPS)', yarnLine: 'Likely Karisma',
      color: 'Bright red', textureWeight: 'Smooth / Medium (DK)', fiberContent: 'Likely Wool',
      quantity: 1, location: 'Drawer - Back Left',
      notes: 'Unlabeled ball sitting right next to labeled red DROPS Karisma; strong visual match'
    },
    {
      id: 'YRN-11', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Deep red / burgundy', textureWeight: 'Smooth / Large loose skein', quantity: 1,
      location: 'Drawer - Front Left', notes: 'Large loose skein'
    },
    {
      id: 'YRN-12', confidence: 'obscured', brand: 'Labeled (obscured)', yarnLine: 'Unknown',
      color: 'Bright red', textureWeight: 'Smooth / Medium', quantity: 1,
      location: 'Drawer - Far Right', notes: 'White paper band visible; text obscured'
    },
    {
      id: 'YRN-13', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Black', textureWeight: 'Smooth / Elongated skein', quantity: 1,
      location: 'Drawer - Center', notes: 'Separate from the black Sandnes Garn Sunday skein'
    },
    {
      id: 'YRN-14', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Off-white / cream', textureWeight: 'Smooth / Loosely wound ball', quantity: 1,
      location: 'Drawer - Front Right', notes: 'Loosely wound ball'
    },
    {
      id: 'YRN-15', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Light blue', textureWeight: 'Chunky / Plied', quantity: 1,
      location: 'Drawer - Bottom Right', notes: 'Thick plied yarn in bottom-right corner'
    },
    {
      id: 'YRN-16', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Pale / butter yellow', textureWeight: 'Smooth / Elongated skein', quantity: 1,
      location: 'Loose on floor (previously in drawer)',
      notes: 'Visible in photo 3 (drawer) and photo 15 (close-up on floor); logged once to avoid double-counting'
    },
    {
      id: 'YRN-17', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Pale / butter yellow', textureWeight: 'Fuzzy / Brushed (mohair/alpaca-like)',
      fiberContent: 'Likely Mohair or Brushed Alpaca', quantity: 2,
      location: 'Drawer - Center / Back Center', notes: 'Two separate fuzzy yellow balls confirmed in photos 10–11'
    },
    {
      id: 'YRN-18', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Ice / pale blue', textureWeight: 'Fuzzy / Brushed (mohair/alpaca-like)',
      fiberContent: 'Likely Mohair or Brushed Alpaca', quantity: 1,
      location: 'Drawer - Center Right', notes: 'Fluffy skein above black skein'
    },
    {
      id: 'YRN-19', confidence: 'obscured', brand: 'Labeled (obscured)', yarnLine: 'Unknown',
      color: 'Hot pink / magenta', textureWeight: 'Fuzzy / Brushed',
      fiberContent: 'Likely Mohair or Brushed Alpaca', quantity: 1,
      location: 'Drawer - Back Right', notes: 'Wide white paper band visible; sealed in plastic in photo 3'
    },
    {
      id: 'YRN-20', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Royal / cobalt blue', textureWeight: 'Fuzzy / Brushed',
      fiberContent: 'Likely Mohair or Brushed Alpaca', quantity: 1,
      location: 'Drawer - Back Center', notes: 'Standing upright at back of drawer'
    },
    {
      id: 'YRN-21', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Cream / off-white', textureWeight: 'Fuzzy / Brushed',
      fiberContent: 'Likely Mohair or Brushed Alpaca', quantity: 1,
      location: 'Drawer - Back Right', notes: 'Behind royal blue skein'
    },
    {
      id: 'YRN-22', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Off-white / pale cream', textureWeight: 'Fuzzy / Brushed (small ball)',
      fiberContent: 'Likely Mohair or Brushed Alpaca', quantity: 1,
      location: 'Drawer - Back Center', notes: 'Tucked between espresso brown, red Karisma, and yellow fuzzy ball'
    },
    {
      id: 'YRN-23', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Pale blush / peach', textureWeight: 'Fuzzy / Brushed',
      fiberContent: 'Likely Mohair or Brushed Alpaca', quantity: 1,
      location: 'Drawer - Center Left', notes: 'Tucked behind Järbo Alpacka Solo and black skein'
    },
    {
      id: 'YRN-24', confidence: 'obscured', brand: 'Labeled (obscured)', yarnLine: 'Unknown',
      color: 'Medium / milk-chocolate brown', textureWeight: 'Smooth / Medium', quantity: 1,
      location: 'Drawer - Center', notes: 'Tan/grey paper band wrapped underneath'
    },
    {
      id: 'YRN-25', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Deep espresso brown', textureWeight: 'Smooth / Small ball', quantity: 1,
      location: 'Drawer - Center Left', notes: 'Tucked between light beige and medium brown'
    },
    {
      id: 'YRN-26', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Light beige / oat', textureWeight: 'Smooth / Loosely wound', quantity: 1,
      location: 'Drawer - Mid Left', notes: 'Along left edge in front of red Karisma'
    },
    {
      id: 'YRN-27', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Dusty rose / pink', textureWeight: 'Mixed (1 smooth tangled + 1 fuzzy/mohair-like)',
      quantity: 2, location: 'Drawer - Far Left', notes: 'Tangled along far-left edge'
    },
    {
      id: 'YRN-28', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Slate / dusty blue', textureWeight: 'Smooth / Medium', quantity: 1,
      location: 'Drawer - Center', notes: 'Tucked between medium brown and yellow/ice-blue fuzzy yarns'
    },
    {
      id: 'YRN-29', confidence: 'obscured', brand: 'Labeled (obscured)', yarnLine: 'Unknown',
      color: 'Pale mint / light sage green', textureWeight: 'Smooth / Medium', quantity: 1,
      location: 'Drawer - Back Center', notes: 'White label with red text visible behind red Karisma & navy'
    },
    {
      id: 'YRN-30', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Pale blush / off-white', textureWeight: 'Smooth', quantity: 1,
      location: 'Drawer - Far Back Right', notes: 'Behind mint green skein'
    },
    {
      id: 'YRN-31', confidence: 'obscured', brand: 'Labeled (obscured)', yarnLine: 'Unknown',
      color: 'Cream / white', textureWeight: 'Smooth', quantity: 1,
      location: 'Drawer - Far Back Left', notes: 'White/red tag peeking out behind navy & red yarns'
    },
    {
      id: 'YRN-32', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Dark navy blue', textureWeight: 'Smooth', quantity: 2,
      location: 'Drawer - Far Back Left', notes: '1 ball in corner + 1 smaller ball beside it'
    },
    {
      id: 'YRN-33', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Magenta / berry', textureWeight: 'Smooth / Small ball', quantity: 1,
      location: 'Drawer - Far Back Left', notes: 'Tucked between navy and red skeins'
    },
    {
      id: 'YRN-34', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Medium grey / slate grey', textureWeight: 'Smooth / Plied (Medium)',
      weightLengthText: 'Unknown', needleText: 'TBD', gaugeText: 'TBD', careInstructions: 'TBD',
      quantity: 1, location: 'Loose on floor', notes: 'Unlabeled ball photographed on floor (photo 12)'
    },
    {
      id: 'YRN-35', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Mustard / golden yellow', textureWeight: 'Smooth / Plied (Medium)',
      weightLengthText: 'Unknown', needleText: 'TBD', gaugeText: 'TBD', careInstructions: 'TBD',
      quantity: 1, location: 'Loose on floor', notes: 'Unlabeled ball photographed on floor (photo 13)'
    },
    {
      id: 'YRN-36', confidence: 'unlabeled', brand: 'Unlabeled', yarnLine: 'Unknown',
      color: 'Pale mint / light icy aqua', textureWeight: 'Smooth / Plied (Medium)',
      weightLengthText: 'Unknown', needleText: 'TBD', gaugeText: 'TBD', careInstructions: 'TBD',
      quantity: 1, location: 'Loose on floor',
      notes: 'Unlabeled oval skein photographed on floor (photo 14); distinct from labeled mint ball YRN-29'
    }
  ];

  return raw.map(makeSeedEntry);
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

function deriveEntryGrams(entry) {
  if (!entry) return null;
  if (entry.knownGrams !== null && entry.knownGrams !== undefined && Number.isFinite(Number(entry.knownGrams))) {
    return Math.round(Number(entry.knownGrams) * 10) / 10;
  }
  if (entry.skeinGrams !== null && entry.skeinGrams !== undefined && Number.isFinite(Number(entry.skeinGrams))) {
    const qty = Number(entry.quantity) > 0 ? Number(entry.quantity) : 1;
    return Math.round(Number(entry.skeinGrams) * qty * 10) / 10;
  }
  return null;
}

function inferDropsYarnGroup(entry) {
  const txt = `${entry.textureWeight || ''} ${entry.yarnLine || ''} ${entry.notes || ''}`;
  const explicit = txt.match(/Yarn Group ([A-F])/i);
  if (explicit) return explicit[1].toUpperCase();
  if (Number.isFinite(entry.gaugeSts)) {
    if (entry.gaugeSts >= 23) return 'A';
    if (entry.gaugeSts >= 20) return 'B';
    if (entry.gaugeSts >= 16) return 'C';
    if (entry.gaugeSts >= 14) return 'D';
    return 'E';
  }
  const low = txt.toLowerCase();
  if (/fingering|4-ply|sport|3-ply/.test(low)) return 'A';
  if (/dk|worsted|medium/.test(low)) return 'B';
  if (/aran/.test(low)) return 'C';
  if (/chunky|bulky/.test(low)) return 'E';
  return 'B';
}

function discoverPatternsForYarn(entry) {
  const yarnGroup = inferDropsYarnGroup(entry);
  const brandLow = String(entry.brand || '').toLowerCase();
  const gaugeSts = Number.isFinite(entry.gaugeSts) ? entry.gaugeSts : (yarnGroup === 'A' ? 26 : 21);
  const gaugeRows = Number.isFinite(entry.gaugeRows) ? entry.gaugeRows : Math.round(gaugeSts * 1.33);
  const needleMm = Number.isFinite(entry.needleMm) ? entry.needleMm : (yarnGroup === 'A' ? 3.0 : 4.0);
  const gaugeLabel = Number.isFinite(entry.gaugeSts)
    ? `${entry.gaugeSts} sts / ${needleMm} mm`
    : `est. Yarn Group ${yarnGroup} (~${gaugeSts} sts / ${needleMm} mm)`;

  const dropsGroupParam = { A: '1', B: '2', C: '3', D: '4', E: '5', F: '6' }[yarnGroup] || '2';
  const ravelryWeight = yarnGroup === 'A' ? 'fingering%7Csport' : yarnGroup === 'B' ? 'dk%7Cworsted' : 'aran%7Cbulky';

  const catalogs = [
    {
      id: 'drops-design',
      publisher: 'DROPS Design',
      region: 'Norway / International',
      languages: 'EN, FI, SV, NO, DA + 12 more',
      url: `https://www.garnstudio.com/search.php?action=browse&yg=${dropsGroupParam}&lang=en`,
      directMatch: brandLow.includes('drops'),
      priority: brandLow.includes('drops') ? 1 : 2,
      matchReason: brandLow.includes('drops')
        ? `Direct brand match (${entry.brand} ${entry.yarnLine}) — Yarn Group ${yarnGroup} (${gaugeLabel})`
        : `Yarn Group ${yarnGroup} filter matching ${gaugeLabel}`
    },
    {
      id: 'novita',
      publisher: 'Novita',
      region: 'Finland',
      languages: 'FI, SV, EN',
      url: 'https://novita.com/en/patterns',
      directMatch: false,
      priority: 3,
      matchReason: `Finnish wool/fingering/DK pattern library compatible with ${gaugeLabel}`
    },
    {
      id: 'filcolana',
      publisher: 'Filcolana',
      region: 'Denmark',
      languages: 'EN, DA, SV, DE, NO',
      url: 'https://en.filcolana.dk/free.html',
      directMatch: Number.isFinite(entry.gaugeSts) && Math.abs(entry.gaugeSts - 28) <= 1.5,
      priority: Number.isFinite(entry.gaugeSts) && Math.abs(entry.gaugeSts - 28) <= 1.5 ? 1 : 4,
      matchReason: Number.isFinite(entry.gaugeSts) && Math.abs(entry.gaugeSts - 28) <= 1.5
        ? `Direct gauge match to Filcolana fingering patterns (${gaugeLabel}, incl. Lille Stribe)`
        : `Free structured Nordic pattern sheets suitable for ${gaugeLabel}`
    },
    {
      id: 'jarbo',
      publisher: 'Järbo',
      region: 'Sweden',
      languages: 'SV, EN, NO, DA',
      url: 'https://www.jarbo.se/jmonster',
      directMatch: brandLow.includes('järbo') || brandLow.includes('jarbo'),
      priority: (brandLow.includes('järbo') || brandLow.includes('jarbo')) ? 1 : 5,
      matchReason: (brandLow.includes('järbo') || brandLow.includes('jarbo'))
        ? `Direct brand match (${entry.brand} ${entry.yarnLine}) — free Nordic PDFs at ${gaugeLabel}`
        : `Thousands of free Nordic PDF sheets matching ${gaugeLabel}`
    },
    {
      id: 'house-of-yarn',
      publisher: 'House of Yarn',
      region: 'Norway',
      languages: 'NO, EN',
      url: 'https://www.houseofyarn.no/gb/en/oppskrifter-1',
      directMatch: /alpaca|merino/i.test(entry.fiberContent || ''),
      priority: 6,
      matchReason: `Norwegian wool & alpaca yokes (Dale Garn / Du Store Alpakka) matching ${gaugeLabel}`
    },
    {
      id: 'ravelry',
      publisher: 'Ravelry',
      region: 'Global Index',
      languages: 'Multi-language',
      url: `https://www.ravelry.com/patterns/search#craft=knitting&weight=${ravelryWeight}&availability=free`,
      directMatch: false,
      priority: 7,
      matchReason: `Cross-publisher search filtered by Yarn Group ${yarnGroup} (${gaugeLabel})`
    }
  ];

  catalogs.sort((a, b) => a.priority - b.priority);

  let suggestedPublisher = 'DROPS Design';
  if (brandLow.includes('sandnes')) suggestedPublisher = 'Sandnes Garn';
  else if (brandLow.includes('järbo') || brandLow.includes('jarbo')) suggestedPublisher = 'Järbo';
  else if (brandLow.includes('drops')) suggestedPublisher = 'DROPS Design';
  else if (Number.isFinite(entry.gaugeSts) && Math.abs(entry.gaugeSts - 28) <= 1.5) suggestedPublisher = 'Filcolana';

  const labelShort = entry.confidence === 'confirmed'
    ? `${entry.brand} ${entry.yarnLine}`
    : `${entry.color}`;

  return {
    entryId: entry.id,
    entrySummary: {
      id: entry.id,
      label: labelShort,
      color: entry.color,
      textureWeight: entry.textureWeight,
      confidence: entry.confidence,
      gaugeText: entry.gaugeText,
      needleText: entry.needleText,
      metersPerGram: entry.metersPerGram
    },
    yarnGroup,
    catalogs,
    launchDefaults: {
      prelinkStashEntryId: entry.id,
      gaugeStsPer10cm: gaugeSts,
      gaugeRowsPer10cm: gaugeRows,
      needleMm,
      edgeNeedleMm: Math.max(1.5, Math.round((needleMm - 0.5) * 10) / 10),
      yarnWeightGroup: `Yarn Group ${yarnGroup} (${entry.textureWeight || 'DK'})`,
      suggestedPublisher,
      suggestedParametricTitle: `${labelShort} Raglan`,
      suggestedImportTitle: `${suggestedPublisher} ${labelShort} Project`
    }
  };
}

module.exports = {
  NORDIC_REFERENCE_CATALOG,
  getReferenceById,
  resolveYarnSwatch,
  makeSeedEntry,
  buildSeedStashEntries,
  computeStashSummary,
  deriveEntryGrams,
  inferDropsYarnGroup,
  discoverPatternsForYarn
};
