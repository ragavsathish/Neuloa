'use strict';

const { deriveEntryGrams } = require('./catalog');

const DEFAULT_METERS_PER_GRAM = 4.2;
const BASE_METERS_PER_STOCKINETTE_ST = 0.0155;
const BASE_METERS_PER_ROLLED_EDGE_ST = 0.0150;

const LILLE_STRIBE_6M_SPEC = {
  sizeLabel: '6m (68 cl)',
  chestCm: 52,
  lengthCm: 28,
  sleeveCm: 17,
  gaugeStsPer10cm: 28,
  gaugeRowsPer10cm: 36,
  needleMm: 3.0,
  edgeNeedleMm: 2.5,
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
  cuffRows: 5
};

const PARAMETRIC_SIZE_PRESETS = {
  '6m':      { id: '6m',      label: '6m (68 cl)',  chestCm: 52,  neckCm: 29, yokeDepthCm: 11.5, bodyCm: 15.5, sleeveCm: 16, edgeCm: 1.5 },
  '12m':     { id: '12m',     label: '12m (80 cl)', chestCm: 56,  neckCm: 31, yokeDepthCm: 12.5, bodyCm: 18,   sleeveCm: 19, edgeCm: 2.0 },
  '2y':      { id: '2y',      label: '2y (92 cl)',  chestCm: 60,  neckCm: 33, yokeDepthCm: 14,   bodyCm: 21,   sleeveCm: 22, edgeCm: 2.0 },
  'adult_s': { id: 'adult_s', label: 'Adult S',     chestCm: 94,  neckCm: 42, yokeDepthCm: 21,   bodyCm: 34,   sleeveCm: 44, edgeCm: 4.0 },
  'adult_m': { id: 'adult_m', label: 'Adult M',     chestCm: 104, neckCm: 44, yokeDepthCm: 22.5, bodyCm: 36,   sleeveCm: 45, edgeCm: 4.0 },
  'adult_l': { id: 'adult_l', label: 'Adult L',     chestCm: 114, neckCm: 46, yokeDepthCm: 24,   bodyCm: 38,   sleeveCm: 46, edgeCm: 4.5 }
};

function roundToMultiple(value, multiple) {
  return Math.round(value / multiple) * multiple;
}

function getStripeInfo(stripeRow0Based, mainRows, stripeRows) {
  const cycle = mainRows + stripeRows;
  const pos = stripeRow0Based % cycle;
  if (pos < mainRows) {
    return {
      role: 'main',
      colorKey: 'yellow',
      cyclePos: pos,
      posText: `Color A (Main) · Row ${pos + 1} of ${mainRows}`,
      isStripeStart: false
    };
  }
  return {
    role: 'stripe',
    colorKey: 'lightBlue',
    cyclePos: pos,
    posText: `Color B (Stripe) · Row ${pos - mainRows + 1} of ${stripeRows}`,
    isStripeStart: pos === mainRows
  };
}

function buildLilleStribeTimeline(mainRows = 10, stripeRows = 2) {
  const s = LILLE_STRIBE_6M_SPEC;
  const steps = [];
  let yokeStripes = 0;
  let bodyStripes = 0;
  let sleeveStripes = 0;

  function pushStep(obj) {
    const prev = steps[steps.length - 1];
    obj.step = steps.length + 1;
    obj.colorChange = Boolean(prev && prev.colorKey !== obj.colorKey && obj.colorKey !== 'finish');
    obj.needleChange = Boolean(prev && prev.needleSize && obj.needleSize && prev.needleSize !== obj.needleSize);
    steps.push(obj);
  }

  // PHASE 1: NECKBAND (Steps 1-5)
  for (let r = 1; r <= s.neckRows; r++) {
    const isWS = r % 2 === 1;
    pushStep({
      section: 'neck',
      sectionTitle: 'Phase 1 · Neckband (Halskant)',
      mode: isWS ? 'Flat · WS' : 'Flat · RS',
      rowInSection: r,
      role: 'trim',
      colorKey: 'red',
      stripePosText: `Color C (Trim Red) · Row ${r} of ${s.neckRows}`,
      stitchType: 'rolled',
      needleSize: '2.5 mm',
      needle: '2.5 mm · Rev. Stockinette',
      inputSts: r === 1 ? 0 : s.neckCastOn,
      stitchDelta: r === 1 ? s.neckCastOn : 0,
      activeSts: s.neckCastOn,
      breakdown: { type: 'neck', total: s.neckCastOn },
      instruction: r === 1
        ? 'Cast on 82 sts in Red (leave 30 cm tail for button loop). Row 1 (WS): Knit all 82 sts.'
        : isWS
          ? `Row ${r} (WS): Knit all 82 sts (reverse stockinette rolled edge).`
          : `Row ${r} (RS): Purl all 82 sts (reverse stockinette rolled edge).`,
      swedish: r === 1
        ? 'Lägg upp 82 m med färg C (spara 30 cm tråd). Varv 1 (avigsidan): 82 rm.'
        : isWS ? 'Avigsidan: Sticka 82 rm.' : 'Rätsidan: Sticka 82 am.'
    });
  }

  // PHASE 2 & 3: YOKE (Steps 6-21 Flat Keyhole, Steps 22-46 Round Yoke)
  let rBack = s.initRBack;
  let rSleeve = s.initRSleeve;
  let front = s.initFront;
  let lSleeve = s.initLSleeve;
  let lBack = s.initLBack;
  let total = s.neckCastOn;
  let incCount = 0;

  for (let r = 1; r <= s.yokeTotalRows; r++) {
    const isFlat = r <= s.yokeFlatRows;
    const stInfo = getStripeInfo(r - 1, mainRows, stripeRows);
    if (stInfo.isStripeStart) yokeStripes++;

    const prevTotal = total;
    let delta = 0;
    let instruction = '';
    let swedish = '';
    const mode = isFlat ? (r % 2 === 1 ? 'Flat · RS' : 'Flat · WS') : 'In the Round';

    if (r === 1) {
      instruction = 'Switch to 3 mm & Main color. Setup Row 1 (RS): K15 (R Back), PM, K11 (R Sleeve), PM, K30 (Front), PM, K11 (L Sleeve), PM, K15 (L Back) = 82 sts.';
      swedish = 'Varv 1 (rätsidan): 15 rm, M, 11 rm, M, 30 rm, M, 11 rm, M, 15 rm.';
    } else if (r === 2) {
      instruction = 'Row 2 (WS): Purl all 82 sts back across.';
      swedish = 'Varv 2 (avigsidan): Sticka 82 am varvet ut.';
    } else if (isFlat) {
      if (r % 2 === 1) {
        incCount++;
        rBack += 1; rSleeve += 2; front += 2; lSleeve += 2; lBack += 1; total += 8; delta = 8;
        instruction = `Raglan Inc #${incCount}/20 (Flat RS): *K to 1 st before M, M1R (ölh), K1, SM, K1, M1L (ölv)* × 4, K to end (+8 sts → ${total} sts).`;
        swedish = `*Sticka rm till 1 m före markör, ölh, 1 rm, flytta M, 1 rm, ölv* × 4 = ${total} m.`;
      } else {
        instruction = `Row ${r} (Flat WS): Purl all ${total} sts (keyhole slit open).`;
        swedish = `Avigsidan: Sticka ${total} am varvet ut.`;
      }
    } else {
      if (r % 2 === 1) {
        incCount++;
        rBack += 1; rSleeve += 2; front += 2; lSleeve += 2; lBack += 1; total += 8; delta = 8;
        instruction = r === 17
          ? `Join in the round at center back! Raglan Inc #${incCount}/20: *K to 1 st before M, M1R, K1, SM, K1, M1L* × 4 (+8 sts → ${total} sts).`
          : `Raglan Inc #${incCount}/20 (Rnd ${r}): *K to 1 st before M, M1R, K1, SM, K1, M1L* × 4 (+8 sts → ${total} sts).`;
        swedish = r === 17
          ? `Sammanfoga för att sticka runt + raglanökning #8 (*ölh, 1 rm, M, 1 rm, ölv* × 4) = ${total} m.`
          : `Raglanökning #${incCount}: *ölh, 1 rm, M, 1 rm, ölv* × 4 = ${total} m.`;
      } else {
        instruction = `Plain Round (Rnd ${r}): Knit all ${total} sts around.`;
        swedish = `Slätstickning runt: Sticka ${total} rm.`;
      }
    }

    pushStep({
      section: isFlat ? 'yokeFlat' : 'yokeRound',
      sectionTitle: isFlat ? 'Phase 2 · Flat Keyhole Yoke' : 'Phase 3 · Round Yoke',
      mode,
      rowInSection: r,
      role: stInfo.role,
      colorKey: stInfo.colorKey,
      stripeCyclePos: stInfo.cyclePos,
      stripePosText: stInfo.posText,
      stitchType: 'stockinette',
      needleSize: '3 mm',
      needle: '3 mm · Stockinette',
      inputSts: prevTotal,
      stitchDelta: delta,
      activeSts: total,
      breakdown: { type: 'yoke', rBack, rSleeve, front, lSleeve, lBack, total, incCount, totalIncs: s.yokeTotalIncs },
      instruction,
      swedish
    });
  }

  // PHASE 4: UNDERARM SPLIT & BODY (Steps 47-102)
  const bodySts = rBack + s.underarmCO + front + s.underarmCO + lBack; // 146
  let lastBodyRole = 'main';

  for (let r = 1; r <= s.bodyRounds; r++) {
    const stripeIdx = s.yokeTotalRows + (r - 1);
    const stInfo = getStripeInfo(stripeIdx, mainRows, stripeRows);
    if (stInfo.isStripeStart || (r === 1 && stInfo.role === 'stripe')) bodyStripes++;
    lastBodyRole = stInfo.role;

    pushStep({
      section: 'body',
      sectionTitle: r === 1 ? 'Phase 4 · Underarm Split (Rnd 42)' : 'Phase 4 · Body (Kropp)',
      mode: 'In the Round',
      rowInSection: r,
      role: stInfo.role,
      colorKey: stInfo.colorKey,
      stripeCyclePos: stInfo.cyclePos,
      stripePosText: stInfo.posText,
      stitchType: 'stockinette',
      needleSize: '3 mm',
      needle: '3 mm · Stockinette',
      inputSts: r === 1 ? total : bodySts,
      stitchDelta: r === 1 ? bodySts - total : 0,
      activeSts: bodySts,
      breakdown: { type: 'body', bodySts, heldSleeve: rSleeve, underarmCO: s.underarmCO },
      instruction: r === 1
        ? 'Underarm Split (Rnd 42): K35 (R Back), hold 51 R Sleeve sts, CO 3 underarm sts, K70 (Front), hold 51 L Sleeve sts, CO 3 underarm sts, K35 (L Back) = 146 body sts.'
        : `Body Round ${r} of ${s.bodyRounds}: Knit all 146 sts (~${(((s.yokeTotalRows + r) / 36) * 10).toFixed(1)} cm from shoulder).`,
      swedish: r === 1
        ? 'Dela arbetet: 35 rm, vila 51 ärm-m, lägg upp 3 m, 70 rm, vila 51 ärm-m, lägg upp 3 m, 35 rm = 146 m.'
        : `Kropp varv ${r}: Sticka 146 rm runt.`
    });
  }

  // PHASE 5: ROLLED HEM (Steps 103-107)
  for (let r = 1; r <= s.hemRows; r++) {
    pushStep({
      section: 'hem',
      sectionTitle: 'Phase 5 · Rolled Hem',
      mode: r === 1 ? 'RS · Turn at End' : 'WS · In Round',
      rowInSection: r,
      role: 'trim',
      colorKey: 'red',
      stripePosText: `Color C (Trim Red) · Round ${r} of ${s.hemRows}`,
      stitchType: 'rolled',
      needleSize: '2.5 mm',
      needle: '2.5 mm · Rolled Edge',
      inputSts: r === 1 ? bodySts : s.hemDecSts,
      stitchDelta: r === 1 ? s.hemDecSts - bodySts : 0,
      activeSts: s.hemDecSts,
      breakdown: { type: 'hem', bodySts: s.hemDecSts },
      instruction: r === 1
        ? 'Switch to 2.5 mm & Red. Decrease Round: *(K8, K2tog)* 14 times, K6 = 132 sts. Turn work to WS.'
        : r === 2
          ? 'Work 1 German short-row turn stitch (vändmaska), then knit all 132 sts around.'
          : r === s.hemRows
            ? 'Final Hem Round (4 of 4 after turn): Knit 132 sts, then bind off loosely knitwise.'
            : `Rolled Hem Round (${r - 1} of 4 after turn): Knit all 132 sts around.`,
      swedish: r === 1
        ? 'Byt till 2,5 mm & färg C: *8 rm, 2 rm tills* till 6 m återstår, 6 rm = 132 m. Vänd.'
        : r === 2
          ? '1 vändmaska, sticka 132 rm varvet ut.'
          : r === s.hemRows
            ? 'Sticka 132 rm och maska av löst i räta m.'
            : 'Sticka 132 rm runt.'
    });
  }

  // PHASE 6 (Left Sleeve + Left Cuff) & PHASE 7 (Right Sleeve + Right Cuff)
  // Monotonic phase numbering per D6 / UX-18
  let lastSleeveRole = 'main';
  const totalSleeveRounds = (s.sleeveDecCycle * s.sleeveDecRepeats) + s.sleeveExtraPlain; // 58

  ['leftSleeve', 'rightSleeve'].forEach((secKey, idx) => {
    const phaseNum = idx === 0 ? 6 : 7;
    const sideLabel = idx === 0 ? 'Left Sleeve' : 'Right Sleeve';
    let curSts = s.sleeveHeldSts + s.sleevePickupSts; // 55
    let decCount = 0;

    for (let r = 1; r <= totalSleeveRounds; r++) {
      const stripeIdx = s.yokeTotalRows + (r - 1);
      const stInfo = getStripeInfo(stripeIdx, mainRows, stripeRows);
      if (idx === 0 && (stInfo.isStripeStart || (r === 1 && stInfo.role === 'stripe'))) sleeveStripes++;
      lastSleeveRole = stInfo.role;

      const prevSts = r === 1 ? s.sleeveHeldSts : curSts;
      const isDec = r <= s.sleeveDecCycle * s.sleeveDecRepeats && r % s.sleeveDecCycle === 0;
      let delta = r === 1 ? s.sleevePickupSts : 0;
      if (isDec) {
        curSts -= 2;
        decCount++;
        delta = -2;
      }

      pushStep({
        section: secKey,
        sectionTitle: `Phase ${phaseNum} · ${sideLabel}`,
        mode: 'In the Round',
        rowInSection: r,
        role: stInfo.role,
        colorKey: stInfo.colorKey,
        stripeCyclePos: stInfo.cyclePos,
        stripePosText: stInfo.posText,
        stitchType: 'stockinette',
        needleSize: '3 mm',
        needle: '3 mm · Stockinette',
        inputSts: prevSts,
        stitchDelta: delta,
        activeSts: curSts,
        breakdown: { type: 'sleeve', sleeveSts: curSts, decCount, totalDecs: s.sleeveDecRepeats },
        instruction: r === 1
          ? 'Place 51 held sts on 3 mm needles, pick up 4 underarm sts = 55 sts. Place BOR marker at center underarm & resume stripes.'
          : isDec
            ? `Decrease Round #${decCount}/4 (Rnd ${r}): K1, SSK (ödhpt), K to last 3 sts, K2tog, K1 (−2 sts → ${curSts} sts).`
            : `Plain Round (Rnd ${r} of ${totalSleeveRounds}): Knit all ${curSts} sts (~${((r / 36) * 10).toFixed(1)} cm).`,
        swedish: r === 1
          ? 'Sätt 51 m på st 3 mm, plocka upp 4 m i ärmhålet = 55 m. Fortsätt ränder.'
          : isDec
            ? `Minskningsvarv #${decCount}: 1 rm, 1 ödhpt, rm till 3 m återstår, 2 rm tills, 1 rm = ${curSts} m.`
            : `Slätstickning runt: Sticka ${curSts} rm.`
      });
    }

    const cuffSec = idx === 0 ? 'leftCuff' : 'rightCuff';
    for (let r = 1; r <= s.cuffRows; r++) {
      const isFinalCuffStep = idx === 1 && r === s.cuffRows;
      pushStep({
        section: cuffSec,
        sectionTitle: `Phase ${phaseNum} · ${sideLabel} Cuff`,
        mode: r === 1 ? 'RS · Turn at End' : 'WS · In Round',
        rowInSection: r,
        role: 'trim',
        colorKey: 'red',
        stripePosText: `Color C (Trim Red) · Round ${r} of ${s.cuffRows}`,
        stitchType: 'rolled',
        needleSize: '2.5 mm',
        needle: '2.5 mm · Rolled Edge',
        inputSts: r === 1 ? curSts : s.cuffDecSts,
        stitchDelta: r === 1 ? s.cuffDecSts - curSts : 0,
        activeSts: s.cuffDecSts,
        breakdown: { type: 'cuff', sleeveSts: s.cuffDecSts },
        instruction: r === 1
          ? 'Switch to 2.5 mm & Red. Decrease Round: *(K4, K2tog)* 7 times, K5 = 40 sts. Turn work to WS.'
          : r === 2
            ? 'Work 1 German short-row turn stitch (vändmaska), then knit all 40 sts around.'
            : isFinalCuffStep
              ? 'Final Cuff Round: Knit 40 sts, bind off loosely knitwise. Finishing: With 3 mm hook & 30 cm Red neck tail, chain 10–12 sts for button loop, sew button opposite, weave in ends & block flat.'
              : r === s.cuffRows
                ? 'Final Cuff Round: Knit 40 sts, bind off loosely knitwise.'
                : `Rolled Cuff Round (${r - 1} of 4 after turn): Knit all 40 sts around.`,
        swedish: r === 1
          ? 'Byt till 2,5 mm & färg C: *4 rm, 2 rm tills* till 5 m återstår, 5 rm = 40 m. Vänd.'
          : r === 2
            ? '1 vändmaska, sticka 40 rm varvet ut.'
            : isFinalCuffStep
              ? 'Sticka 40 rm och maska av löst. Virka 10–12 lm för knapphålsögla, sy i knapp, fäst trådar och skölj upp.'
              : r === s.cuffRows
                ? 'Sticka 40 rm och maska av löst i räta m.'
                : 'Sticka 40 rm runt.'
      });
    }
  });

  const sectionDefs = [
    { key: 'neck',        label: 'Neck',         startStep: 1 },
    { key: 'yokeFlat',    label: 'Yoke Flat',    startStep: 6 },
    { key: 'yokeRound',   label: 'Yoke Round',   startStep: 22 },
    { key: 'body',        label: 'Body',         startStep: 47 },
    { key: 'hem',         label: 'Hem',          startStep: 103 },
    { key: 'leftSleeve',  label: 'Left Sleeve',  startStep: 108 },
    { key: 'leftCuff',    label: 'Left Cuff',    startStep: 166 },
    { key: 'rightSleeve', label: 'Right Sleeve', startStep: 171 },
    { key: 'rightCuff',   label: 'Right Cuff',   startStep: 229 }
  ];

  return {
    steps,
    sections: sectionDefs,
    stripeSummary: {
      yokeStripes,
      bodyStripes,
      sleeveStripes
    },
    cleanEnding: {
      bodyRounds: s.bodyRounds,
      bodyEndsOn: lastBodyRole,
      bodyClean: lastBodyRole === 'main',
      sleeveRounds: totalSleeveRounds,
      sleeveEndsOn: lastSleeveRole,
      sleeveClean: lastSleeveRole === 'main',
      allClean: lastBodyRole === 'main' && lastSleeveRole === 'main'
    },
    garmentSpec: {
      kind: 'raglan',
      hasKeyhole: true,
      sizeLabel: s.sizeLabel,
      chestCm: s.chestCm,
      lengthCm: s.lengthCm,
      sleeveCm: s.sleeveCm,
      gaugeStsPer10cm: s.gaugeStsPer10cm,
      gaugeRowsPer10cm: s.gaugeRowsPer10cm,
      needleMm: s.needleMm,
      edgeNeedleMm: s.edgeNeedleMm,
      neckRows: s.neckRows,
      yokeRows: s.yokeTotalRows,
      bodyRows: s.bodyRounds,
      hemRows: s.hemRows,
      sleeveRows: totalSleeveRounds,
      cuffRows: s.cuffRows,
      totalBodyColumnRows: s.neckRows + s.yokeTotalRows + s.bodyRounds + s.hemRows
    }
  };
}

function buildParametricRaglanTimeline(config, mainRows = 10, stripeRows = 2) {
  const preset = PARAMETRIC_SIZE_PRESETS[config.sizePreset] || PARAMETRIC_SIZE_PRESETS.adult_m;
  const gaugeSts = Number(config.gaugeStsPer10cm);
  const gaugeRows = Number(config.gaugeRowsPer10cm);
  const needleMm = Number(config.needleMm);
  const edgeNeedleMm = Number(config.edgeNeedleMm || Math.max(1.5, Math.round((needleMm - 0.5) * 10) / 10));

  const stsPerCm = gaugeSts / 10;
  const rowsPerCm = gaugeRows / 10;

  const neckSts = Math.max(36, roundToMultiple(preset.neckCm * stsPerCm, 4));
  const neckRows = Math.max(4, Math.round(preset.edgeCm * rowsPerCm));
  const frontInit = Math.max(12, Math.round((neckSts * 0.34) / 2) * 2);
  const sleeveInit = Math.max(6, Math.round(neckSts * 0.16));
  const backTotal = neckSts - frontInit - 2 * sleeveInit;
  const initRBack = backTotal / 2;
  const initLBack = backTotal / 2;
  const initRSleeve = sleeveInit;
  const initLSleeve = sleeveInit;

  const underarmCO = Math.max(2, Math.round((preset.chestCm * 0.06 * stsPerCm) / 2) * 2);
  const targetChestSts = Math.round((preset.chestCm * stsPerCm) / 2) * 2;
  const desiredIncs = Math.max(6, Math.round((targetChestSts - 2 * underarmCO - (frontInit + backTotal)) / 4));
  const raglanIncs = desiredIncs;
  const yokeRounds = Math.max(Math.round(preset.yokeDepthCm * rowsPerCm), 2 * raglanIncs + 1);
  const bodyRounds = Math.max(12, Math.round(preset.bodyCm * rowsPerCm));
  const hemRows = neckRows;
  const sleeveRounds = Math.max(14, Math.round(preset.sleeveCm * rowsPerCm));
  const cuffRows = neckRows;

  const steps = [];
  let yokeStripes = 0;
  let bodyStripes = 0;
  let sleeveStripes = 0;
  const sectionStarts = {};

  function pushStep(obj) {
    const prev = steps[steps.length - 1];
    obj.step = steps.length + 1;
    if (!sectionStarts[obj.section]) sectionStarts[obj.section] = obj.step;
    obj.colorChange = Boolean(prev && prev.colorKey !== obj.colorKey);
    obj.needleChange = Boolean(prev && prev.needleSize !== obj.needleSize);
    steps.push(obj);
  }

  // 1. Neckband
  for (let r = 1; r <= neckRows; r++) {
    pushStep({
      section: 'neck',
      sectionTitle: 'Phase 1 · Neckband',
      mode: 'In the Round',
      rowInSection: r,
      role: 'trim',
      colorKey: 'red',
      stripePosText: `Color C (Trim) · Round ${r} of ${neckRows}`,
      stitchType: 'rolled',
      needleSize: `${edgeNeedleMm} mm`,
      needle: `${edgeNeedleMm} mm · Neckband Rib`,
      inputSts: r === 1 ? 0 : neckSts,
      stitchDelta: r === 1 ? neckSts : 0,
      activeSts: neckSts,
      breakdown: { type: 'neck', total: neckSts },
      instruction: r === 1
        ? `Cast on ${neckSts} sts on ${edgeNeedleMm} mm needles in Trim color, join in the round, and work rib round 1.`
        : `Neckband Round ${r} of ${neckRows}: Work ${neckSts} sts in ribbing.`,
      swedish: r === 1
        ? `Lägg upp ${neckSts} m på st ${edgeNeedleMm} mm, sammanfoga och sticka resår varv 1.`
        : `Halskant varv ${r} av ${neckRows}: Sticka ${neckSts} m i resår.`
    });
  }

  // 2. Round Raglan Yoke (+8 sts on odd rounds 3, 5, ..., 2*raglanIncs + 1)
  let rBack = initRBack;
  let rSleeve = initRSleeve;
  let front = frontInit;
  let lSleeve = initLSleeve;
  let lBack = initLBack;
  let total = neckSts;
  let incCount = 0;

  for (let r = 1; r <= yokeRounds; r++) {
    const stInfo = getStripeInfo(r - 1, mainRows, stripeRows);
    if (stInfo.isStripeStart) yokeStripes++;

    const prevTotal = total;
    let delta = 0;
    let instruction = '';
    let swedish = '';

    if (r === 1) {
      instruction = `Switch to ${needleMm} mm & Main yarn. Setup Round 1: K${rBack} (R Back), PM, K${rSleeve} (R Sleeve), PM, K${front} (Front), PM, K${lSleeve} (L Sleeve), PM, K${lBack} (L Back) = ${total} sts.`;
      swedish = `Byt till st ${needleMm} mm & bottenfärg. Markera raglan: ${rBack}, M, ${rSleeve}, M, ${front}, M, ${lSleeve}, M, ${lBack} = ${total} m.`;
    } else if (r % 2 === 1 && incCount < raglanIncs) {
      incCount++;
      rBack += 1; rSleeve += 2; front += 2; lSleeve += 2; lBack += 1; total += 8; delta = 8;
      instruction = `Raglan Increase #${incCount}/${raglanIncs} (Rnd ${r}): *K to 1 st before M, M1R, K1, SM, K1, M1L* × 4 (+8 sts → ${total} sts).`;
      swedish = `Raglanökning #${incCount}/${raglanIncs} (varv ${r}): *ölh, 1 rm, M, 1 rm, ölv* × 4 (+8 m → ${total} m).`;
    } else {
      instruction = `Plain Yoke Round (Rnd ${r} of ${yokeRounds}): Knit all ${total} sts around.`;
      swedish = `Slätstickning runt (varv ${r} av ${yokeRounds}): Sticka ${total} rm.`;
    }

    pushStep({
      section: 'yokeRound',
      sectionTitle: 'Phase 2 · Raglan Yoke',
      mode: 'In the Round',
      rowInSection: r,
      role: stInfo.role,
      colorKey: stInfo.colorKey,
      stripeCyclePos: stInfo.cyclePos,
      stripePosText: stInfo.posText,
      stitchType: 'stockinette',
      needleSize: `${needleMm} mm`,
      needle: `${needleMm} mm · Stockinette`,
      inputSts: prevTotal,
      stitchDelta: delta,
      activeSts: total,
      breakdown: { type: 'yoke', rBack, rSleeve, front, lSleeve, lBack, total, incCount, totalIncs: raglanIncs },
      instruction,
      swedish
    });
  }

  // Verify stitch conservation at end of yoke
  const expectedYokeEnd = neckSts + 8 * raglanIncs;
  if (total !== expectedYokeEnd) {
    throw new Error(`Raglan stitch conservation error: expected ${expectedYokeEnd}, got ${total}`);
  }

  // 3. Underarm Separation & Body
  const bodySts = rBack + underarmCO + front + underarmCO + lBack;
  let lastBodyRole = 'main';
  for (let r = 1; r <= bodyRounds; r++) {
    const stripeIdx = yokeRounds + (r - 1);
    const stInfo = getStripeInfo(stripeIdx, mainRows, stripeRows);
    if (stInfo.isStripeStart || (r === 1 && stInfo.role === 'stripe')) bodyStripes++;
    lastBodyRole = stInfo.role;

    pushStep({
      section: 'body',
      sectionTitle: r === 1 ? 'Phase 3 · Underarm Split' : 'Phase 3 · Body',
      mode: 'In the Round',
      rowInSection: r,
      role: stInfo.role,
      colorKey: stInfo.colorKey,
      stripeCyclePos: stInfo.cyclePos,
      stripePosText: stInfo.posText,
      stitchType: 'stockinette',
      needleSize: `${needleMm} mm`,
      needle: `${needleMm} mm · Stockinette`,
      inputSts: r === 1 ? total : bodySts,
      stitchDelta: r === 1 ? bodySts - total : 0,
      activeSts: bodySts,
      breakdown: { type: 'body', bodySts, heldSleeve: rSleeve, underarmCO },
      instruction: r === 1
        ? `Underarm Split: K${rBack} (R Back), hold ${rSleeve} R Sleeve sts, CO ${underarmCO}, K${front} (Front), hold ${lSleeve} L Sleeve sts, CO ${underarmCO}, K${lBack} (L Back) = ${bodySts} body sts.`
        : `Body Round ${r} of ${bodyRounds}: Knit all ${bodySts} sts (~${(((yokeRounds + r) / gaugeRows) * 10).toFixed(1)} cm from shoulder).`,
      swedish: r === 1
        ? `Dela arbetet: vila ${rSleeve} ärm-m per sida, lägg upp ${underarmCO} m under varje ärm = ${bodySts} m.`
        : `Kropp varv ${r} av ${bodyRounds}: Sticka ${bodySts} rm runt.`
    });
  }

  // 4. Lower Edge / Hem
  for (let r = 1; r <= hemRows; r++) {
    pushStep({
      section: 'hem',
      sectionTitle: 'Phase 4 · Hem Trim',
      mode: 'In the Round',
      rowInSection: r,
      role: 'trim',
      colorKey: 'red',
      stripePosText: `Color C (Trim) · Round ${r} of ${hemRows}`,
      stitchType: 'rolled',
      needleSize: `${edgeNeedleMm} mm`,
      needle: `${edgeNeedleMm} mm · Ribbed Hem`,
      inputSts: bodySts,
      stitchDelta: 0,
      activeSts: bodySts,
      breakdown: { type: 'hem', bodySts },
      instruction: r === 1
        ? `Switch to ${edgeNeedleMm} mm & Trim color. Work hem ribbing round 1 across ${bodySts} sts.`
        : r === hemRows
          ? `Final Hem Round (${r} of ${hemRows}): Work ${bodySts} sts and bind off loosely.`
          : `Hem Round ${r} of ${hemRows}: Work ${bodySts} sts in ribbing.`,
      swedish: r === hemRows
        ? `Sista resårvarvet (${r} av ${hemRows}): Sticka ${bodySts} m och maska av löst.`
        : `Nederkant varv ${r} av ${hemRows}: Sticka ${bodySts} m i resår.`
    });
  }

  // 5. Left & Right Tapered Sleeves + Cuffs
  const sleeveStartSts = rSleeve + underarmCO;
  const cuffTargetSts = Math.max(24, Math.round((sleeveStartSts * 0.72) / 2) * 2);
  const decRepeats = Math.max(2, Math.floor((sleeveStartSts - cuffTargetSts) / 2));
  const decInterval = Math.max(3, Math.floor((sleeveRounds - 4) / decRepeats));
  let lastSleeveRole = 'main';

  ['leftSleeve', 'rightSleeve'].forEach((secKey, idx) => {
    const phaseNum = idx === 0 ? 5 : 6;
    const sideLabel = idx === 0 ? 'Left Sleeve' : 'Right Sleeve';
    let curSts = sleeveStartSts;
    let decCount = 0;

    for (let r = 1; r <= sleeveRounds; r++) {
      const stripeIdx = yokeRounds + (r - 1); // Seamless alignment with body!
      const stInfo = getStripeInfo(stripeIdx, mainRows, stripeRows);
      if (idx === 0 && (stInfo.isStripeStart || (r === 1 && stInfo.role === 'stripe'))) sleeveStripes++;
      lastSleeveRole = stInfo.role;

      const prevSts = r === 1 ? rSleeve : curSts;
      const isDec = r > 1 && decCount < decRepeats && r % decInterval === 0;
      let delta = r === 1 ? underarmCO : 0;
      if (isDec) {
        curSts -= 2;
        decCount++;
        delta = -2;
      }

      pushStep({
        section: secKey,
        sectionTitle: `Phase ${phaseNum} · ${sideLabel}`,
        mode: 'In the Round',
        rowInSection: r,
        role: stInfo.role,
        colorKey: stInfo.colorKey,
        stripeCyclePos: stInfo.cyclePos,
        stripePosText: stInfo.posText,
        stitchType: 'stockinette',
        needleSize: `${needleMm} mm`,
        needle: `${needleMm} mm · Stockinette`,
        inputSts: prevSts,
        stitchDelta: delta,
        activeSts: curSts,
        breakdown: { type: 'sleeve', sleeveSts: curSts, decCount, totalDecs: decRepeats },
        instruction: r === 1
          ? `Place ${rSleeve} held sts on ${needleMm} mm needles, pick up ${underarmCO} underarm sts = ${curSts} sts. Resume stripe sequence.`
          : isDec
            ? `Sleeve Decrease #${decCount}/${decRepeats} (Rnd ${r}): K1, SSK, K to last 3 sts, K2tog, K1 (−2 sts → ${curSts} sts).`
            : `Sleeve Round ${r} of ${sleeveRounds}: Knit all ${curSts} sts (~${((r / gaugeRows) * 10).toFixed(1)} cm).`,
        swedish: r === 1
          ? `Sätt ${rSleeve} vilande m på st ${needleMm} mm, plocka upp ${underarmCO} m = ${curSts} m.`
          : isDec
            ? `Ärmminskning #${decCount}/${decRepeats} (varv ${r}): −2 m → ${curSts} m.`
            : `Ärm varv ${r} av ${sleeveRounds}: Sticka ${curSts} rm.`
      });
    }

    const cuffSec = idx === 0 ? 'leftCuff' : 'rightCuff';
    for (let r = 1; r <= cuffRows; r++) {
      const isFinal = idx === 1 && r === cuffRows;
      pushStep({
        section: cuffSec,
        sectionTitle: `Phase ${phaseNum} · ${sideLabel} Cuff`,
        mode: 'In the Round',
        rowInSection: r,
        role: 'trim',
        colorKey: 'red',
        stripePosText: `Color C (Trim) · Round ${r} of ${cuffRows}`,
        stitchType: 'rolled',
        needleSize: `${edgeNeedleMm} mm`,
        needle: `${edgeNeedleMm} mm · Ribbed Cuff`,
        inputSts: curSts,
        stitchDelta: 0,
        activeSts: curSts,
        breakdown: { type: 'cuff', sleeveSts: curSts },
        instruction: r === 1
          ? `Switch to ${edgeNeedleMm} mm & Trim color. Work cuff ribbing round 1 across ${curSts} sts.`
          : isFinal
            ? `Final Cuff Round (${r} of ${cuffRows}): Work ${curSts} sts, bind off loosely, weave in ends & block flat.`
            : r === cuffRows
              ? `Final Cuff Round (${r} of ${cuffRows}): Work ${curSts} sts and bind off loosely.`
              : `Cuff Round ${r} of ${cuffRows}: Work ${curSts} sts in ribbing.`,
        swedish: isFinal
          ? `Sista muddvarvet: Sticka ${curSts} m, maska av löst, fäst trådar och blocka.`
          : `Mudd varv ${r} av ${cuffRows}: Sticka ${curSts} m i resår.`
      });
    }
  });

  const sections = [
    { key: 'neck',        label: 'Neck',         startStep: sectionStarts.neck },
    { key: 'yokeRound',   label: 'Raglan Yoke',  startStep: sectionStarts.yokeRound },
    { key: 'body',        label: 'Body',         startStep: sectionStarts.body },
    { key: 'hem',         label: 'Hem',          startStep: sectionStarts.hem },
    { key: 'leftSleeve',  label: 'Left Sleeve',  startStep: sectionStarts.leftSleeve },
    { key: 'leftCuff',    label: 'Left Cuff',    startStep: sectionStarts.leftCuff },
    { key: 'rightSleeve', label: 'Right Sleeve', startStep: sectionStarts.rightSleeve },
    { key: 'rightCuff',   label: 'Right Cuff',   startStep: sectionStarts.rightCuff }
  ].filter((s) => s.startStep);

  const lengthCm = Math.round((preset.yokeDepthCm + preset.bodyCm + preset.edgeCm * 2) * 10) / 10;

  return {
    steps,
    sections,
    stripeSummary: { yokeStripes, bodyStripes, sleeveStripes },
    cleanEnding: {
      bodyRounds,
      bodyEndsOn: lastBodyRole,
      bodyClean: lastBodyRole === 'main',
      sleeveRounds,
      sleeveEndsOn: lastSleeveRole,
      sleeveClean: lastSleeveRole === 'main',
      allClean: lastBodyRole === 'main' && lastSleeveRole === 'main'
    },
    garmentSpec: {
      kind: 'raglan',
      hasKeyhole: false,
      sizeLabel: preset.label,
      chestCm: preset.chestCm,
      lengthCm,
      sleeveCm: preset.sleeveCm,
      gaugeStsPer10cm: gaugeSts,
      gaugeRowsPer10cm: gaugeRows,
      needleMm,
      edgeNeedleMm,
      neckRows,
      yokeRows: yokeRounds,
      bodyRows: bodyRounds,
      hemRows,
      sleeveRows: sleeveRounds,
      cuffRows,
      totalBodyColumnRows: neckRows + yokeRounds + bodyRounds + hemRows
    }
  };
}

function buildImportedPatternTimeline(project) {
  const steps = [];
  const sections = [];
  const defaultSts = Math.max(40, Math.round((project.gaugeStsPer10cm || 21) * 4));
  const defaultNeedle = `${project.needleMm} mm`;

  function roleToColorKey(role) {
    if (role === 'stripe') return 'lightBlue';
    if (role === 'trim') return 'red';
    return 'yellow';
  }

  (project.importedSections || []).forEach((sec, idx) => {
    const secKey = `sec-${idx}`;
    const startStep = steps.length + 1;
    const rows = Math.max(1, Math.round(Number(sec.rowCount) || 1));
    const role = ['main', 'stripe', 'trim'].includes(sec.colorRole) ? sec.colorRole : 'main';
    const colorKey = roleToColorKey(role);
    const needleSize = sec.needleMm ? `${sec.needleMm} mm` : defaultNeedle;
    const sts = sec.stitchesPerRow && Number(sec.stitchesPerRow) > 0 ? Math.round(Number(sec.stitchesPerRow)) : defaultSts;
    const stsEstimated = !(sec.stitchesPerRow && Number(sec.stitchesPerRow) > 0);
    const baseInstr = String(sec.instructions || '').trim() || `Work ${sec.name} pattern rows.`;

    sections.push({
      key: secKey,
      label: sec.name,
      startStep,
      rowCount: rows,
      role,
      colorKey,
      needleSize
    });

    for (let r = 1; r <= rows; r++) {
      const prev = steps[steps.length - 1];
      steps.push({
        step: steps.length + 1,
        section: secKey,
        sectionTitle: `Section ${idx + 1} · ${sec.name}`,
        mode: 'Pattern Step',
        rowInSection: r,
        role,
        colorKey,
        stripePosText: `${role === 'main' ? 'Main' : role === 'stripe' ? 'Contrast' : 'Trim'} · Row ${r} of ${rows}`,
        stitchType: role === 'trim' ? 'rolled' : 'stockinette',
        needleSize,
        needle: `${needleSize} · ${sec.name}`,
        inputSts: prev ? prev.activeSts : sts,
        stitchDelta: prev ? sts - prev.activeSts : 0,
        activeSts: sts,
        stitchesEstimated: stsEstimated,
        colorChange: Boolean(prev && prev.colorKey !== colorKey),
        needleChange: Boolean(prev && prev.needleSize !== needleSize),
        breakdown: {
          type: 'imported',
          sectionName: sec.name,
          rowInSection: r,
          sectionTotalRows: rows,
          activeSts: sts,
          stitchesEstimated: stsEstimated
        },
        instruction: `${sec.name} (Row ${r} of ${rows}): ${baseInstr}`,
        swedish: ''
      });
    }
  });

  return {
    steps,
    sections,
    stripeSummary: null,
    cleanEnding: null,
    garmentSpec: {
      kind: 'imported',
      sizeLabel: project.yarnWeightGroup || 'Local Pattern',
      gaugeStsPer10cm: project.gaugeStsPer10cm,
      gaugeRowsPer10cm: project.gaugeRowsPer10cm,
      needleMm: project.needleMm,
      sections: sections
    }
  };
}

function buildProjectTimeline(project) {
  if (project.kind === 'pinned_preset' || project.id === 'lille-stribe-6m') {
    return buildLilleStribeTimeline(project.mainRows, project.stripeRows);
  }
  if (project.kind === 'parametric_raglan') {
    return buildParametricRaglanTimeline(project.parametricConfig, project.mainRows, project.stripeRows);
  }
  return buildImportedPatternTimeline(project);
}

function computeYarnBudget(project, steps, stashEntries) {
  const isPinned = project.kind === 'pinned_preset' || project.id === 'lille-stribe-6m';
  const targetGaugeSts = Number(project.gaugeStsPer10cm) || 28;
  const targetNeedleMm = Number(project.needleMm) || 3.0;
  const gaugeScale = isPinned ? 1.0 : (28 / targetGaugeSts);
  const mPerStock = BASE_METERS_PER_STOCKINETTE_ST * gaugeScale;
  const mPerEdge = BASE_METERS_PER_ROLLED_EDGE_ST * gaugeScale;

  const entryMap = new Map((stashEntries || []).map((e) => [e.id, e]));
  const rawTotals = {
    main:   { sts: 0, meters: 0 },
    stripe: { sts: 0, meters: 0 },
    trim:   { sts: 0, meters: 0 }
  };

  for (const st of steps) {
    if (!st.activeSts) continue;
    const role = rawTotals[st.role] ? st.role : 'main';
    const factor = st.stitchType === 'rolled' ? mPerEdge : mPerStock;
    rawTotals[role].sts += st.activeSts;
    rawTotals[role].meters += st.activeSts * factor;
  }

  const roles = {};
  let totalSts = 0;
  let totalMeters = 0;
  let totalGrams = 0;

  for (const role of ['main', 'stripe', 'trim']) {
    const sts = rawTotals[role].sts;
    const meters = rawTotals[role].meters;
    const linkedId = project.roleLinks ? project.roleLinks[role] : null;
    const linkedEntry = linkedId ? entryMap.get(linkedId) || null : null;

    let metersPerGram = DEFAULT_METERS_PER_GRAM;
    let meterageFallback = false;
    let weightUnverified = false;
    let gaugeStatus = 'unlinked';
    let gaugeNote = '';
    let linkedDerivedGrams = null;

    if (linkedEntry) {
      linkedDerivedGrams = deriveEntryGrams(linkedEntry);
      if (linkedEntry.metersPerGram && Number.isFinite(linkedEntry.metersPerGram)) {
        metersPerGram = linkedEntry.metersPerGram;
      } else {
        metersPerGram = DEFAULT_METERS_PER_GRAM;
        meterageFallback = true;
      }
      if (linkedDerivedGrams === null) {
        weightUnverified = true;
      }
      if (linkedEntry.gaugeSts && Number.isFinite(linkedEntry.gaugeSts)) {
        const diff = Math.abs(linkedEntry.gaugeSts - targetGaugeSts);
        const yarnNeedle = linkedEntry.needleMm ? `${linkedEntry.needleMm} mm` : linkedEntry.needleText;
        if (diff <= 1.5) {
          gaugeStatus = 'match';
          gaugeNote = `Gauge match: ${linkedEntry.gaugeSts} sts / ${yarnNeedle} vs ${targetGaugeSts} sts / ${targetNeedleMm} mm`;
        } else {
          gaugeStatus = 'mismatch';
          gaugeNote = `Gauge mismatch: ${linkedEntry.gaugeSts} sts / ${yarnNeedle} vs ${targetGaugeSts} sts / ${targetNeedleMm} mm`;
        }
      } else {
        gaugeStatus = 'unknown';
      }
    }

    const grams = meters / metersPerGram;
    const safeNeed = grams * 1.10;
    const onHand = Number(project.onHand && project.onHand[role] !== undefined ? project.onHand[role] : 0);
    const manualOverride = Boolean(
      linkedEntry &&
      linkedDerivedGrams !== null &&
      Math.abs(onHand - linkedDerivedGrams) > 0.05
    );

    let status = 'pass';
    let deficitGrams = 0;
    if (grams <= 0.001) {
      status = 'pass';
    } else if (onHand >= safeNeed - 1e-9) {
      status = 'pass';
    } else if (onHand >= grams - 1e-9) {
      status = 'tight';
    } else {
      status = 'short';
      deficitGrams = Math.max(0, grams - onHand);
    }

    const coveragePercent = safeNeed > 0
      ? Math.max(0, Math.min(100, Math.round((onHand / safeNeed) * 100)))
      : 100;

    totalSts += sts;
    totalMeters += meters;
    totalGrams += grams;

    roles[role] = {
      role,
      sts,
      meters: Math.round(meters),
      metersExact: Math.round(meters * 100) / 100,
      grams: Math.round(grams * 10) / 10,
      gramsExact: Math.round(grams * 1000) / 1000,
      safeNeed: Math.round(safeNeed * 10) / 10,
      safeNeedExact: Math.round(safeNeed * 1000) / 1000,
      metersPerGram: Math.round(metersPerGram * 100) / 100,
      onHand: Math.round(onHand * 10) / 10,
      status,
      deficitGrams: Math.round(deficitGrams * 10) / 10,
      coveragePercent,
      linkedEntryId: linkedEntry ? linkedEntry.id : null,
      linkedEntryLabel: linkedEntry
        ? (linkedEntry.confidence === 'confirmed'
          ? `${linkedEntry.brand} ${linkedEntry.yarnLine}`
          : `${linkedEntry.color} (${linkedEntry.confidence})`)
        : null,
      linkedDerivedGrams,
      manualOverride,
      weightUnverified,
      meterageFallback,
      gaugeStatus,
      gaugeNote
    };
  }

  return {
    defaultCalibrationMpg: DEFAULT_METERS_PER_GRAM,
    targetGaugeSts,
    targetNeedleMm,
    gaugeScaled: !isPinned,
    roles,
    totalSts,
    totalMeters: Math.round(totalMeters),
    totalGrams: Math.round(totalGrams * 10) / 10
  };
}

module.exports = {
  DEFAULT_METERS_PER_GRAM,
  LILLE_STRIBE_6M_SPEC,
  PARAMETRIC_SIZE_PRESETS,
  getStripeInfo,
  buildLilleStribeTimeline,
  buildParametricRaglanTimeline,
  buildImportedPatternTimeline,
  buildProjectTimeline,
  computeYarnBudget
};
