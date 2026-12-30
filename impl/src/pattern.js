'use strict';

const { getAvailableGrams } = require('./catalog');

/**
 * Data-driven Filcolana Lille Stribe Size 6m (6 mån / 68 cl) configuration.
 * Matches the numerical oracle: 233 steps, 22,124 total stitches, ~81.5 g at 10/2.
 */
const LILLE_STRIBE_6M = Object.freeze({
  patternId: 'lille-stribe-6m',
  name: 'Filcolana Lille Stribe',
  sizeLabel: '6m (68 cl)',
  gaugeSts: 28,
  gaugeRows: 36,
  needleMainMm: 3.0,
  needleEdgeMm: 2.5,
  chestCm: 52,
  lengthCm: 28,
  sleeveCm: 17,
  defaultMetersPerGram: 4.2,
  metersPerStockinetteSt: 0.0155,
  metersPerRolledEdgeSt: 0.0150,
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
  palette: Object.freeze({
    main:   Object.freeze({ key: 'yellow',    name: 'Butter Yellow',   code: 'Color A', hex: '#F5E6A8', dark: '#C8B05B' }),
    stripe: Object.freeze({ key: 'lightBlue', name: 'Pale Light Blue', code: 'Color B', hex: '#A8C8D8', dark: '#6E96AB' }),
    trim:   Object.freeze({ key: 'red',       name: 'Bright Red',      code: 'Color C', hex: '#C82828', dark: '#8F1919' })
  })
});

const SECTIONS = Object.freeze([
  Object.freeze({ key: 'neck',        label: 'Neck',         startStep: 1 }),
  Object.freeze({ key: 'yokeFlat',    label: 'Yoke Flat',    startStep: 6 }),
  Object.freeze({ key: 'yokeRound',   label: 'Yoke Round',   startStep: 22 }),
  Object.freeze({ key: 'body',        label: 'Body',         startStep: 47 }),
  Object.freeze({ key: 'hem',         label: 'Hem',          startStep: 103 }),
  Object.freeze({ key: 'leftSleeve',  label: 'Left Sleeve',  startStep: 108 }),
  Object.freeze({ key: 'leftCuff',    label: 'Left Cuff',    startStep: 166 }),
  Object.freeze({ key: 'rightSleeve', label: 'Right Sleeve', startStep: 171 }),
  Object.freeze({ key: 'rightCuff',   label: 'Right Cuff',   startStep: 229 })
]);

function getStripeInfo(stripeRow0Based, mainRows, stripeRows) {
  const cycle = mainRows + stripeRows;
  const pos = stripeRow0Based % cycle;
  if (pos < mainRows) {
    return {
      role: 'main',
      colorKey: 'yellow',
      cyclePos: pos,
      rowInBand: pos + 1,
      bandLen: mainRows,
      posText: `Color A (Main) · Row ${pos + 1} of ${mainRows}`,
      isStripeStart: false
    };
  }
  const stripeRowNum = pos - mainRows + 1;
  return {
    role: 'stripe',
    colorKey: 'lightBlue',
    cyclePos: pos,
    rowInBand: stripeRowNum,
    bandLen: stripeRows,
    posText: `Color B (Stripe) · Row ${stripeRowNum} of ${stripeRows}`,
    isStripeStart: pos === mainRows
  };
}

function buildTimeline(config, mainRows, stripeRows) {
  const s = config;
  const steps = [];
  let yokeStripes = 0;
  let bodyStripes = 0;
  let sleeveStripes = 0;

  function pushStep(obj) {
    const prev = steps[steps.length - 1];
    obj.step = steps.length + 1;
    obj.colorChange = Boolean(prev && prev.colorKey !== obj.colorKey);
    obj.needleChange = Boolean(prev && prev.needleSize !== obj.needleSize);
    steps.push(obj);
  }

  // Phase 1: Neckband (steps 1..5)
  for (let r = 1; r <= s.neckRows; r++) {
    const isWS = r % 2 === 1;
    pushStep({
      section: 'neck',
      sectionTitle: 'Phase 1 · Neckband (Halskant)',
      mode: isWS ? 'Flat · WS' : 'Flat · RS',
      rowInSection: r,
      role: 'trim',
      colorKey: 'red',
      stripePosText: `Color C (Trim) · Row ${r} of ${s.neckRows}`,
      stripeCyclePos: null,
      stitchType: 'rolled',
      needleSize: `${s.needleEdgeMm} mm`,
      needle: `${s.needleEdgeMm} mm · Rev. Stockinette`,
      activeSts: s.neckCastOn,
      breakdown: { type: 'neck', total: s.neckCastOn },
      instruction: r === 1
        ? `Cast on ${s.neckCastOn} sts in Red (leave 30 cm tail for button loop). Row 1 (WS): Knit all ${s.neckCastOn} sts.`
        : isWS
          ? `Row ${r} (WS): Knit all ${s.neckCastOn} sts (reverse stockinette rolled edge).`
          : `Row ${r} (RS): Purl all ${s.neckCastOn} sts (reverse stockinette rolled edge).`,
      swedish: r === 1
        ? `Lägg upp ${s.neckCastOn} m med färg C (spara 30 cm tråd). Varv 1 (avigsidan): ${s.neckCastOn} rm.`
        : isWS
          ? `Avigsidan: Sticka ${s.neckCastOn} rm.`
          : `Rätsidan: Sticka ${s.neckCastOn} am.`
    });
  }

  // Phase 2 (steps 6..21) & Phase 3 (steps 22..46): Yoke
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

    const mode = isFlat ? (r % 2 === 1 ? 'Flat · RS' : 'Flat · WS') : 'In the Round';
    let instruction = '';
    let swedish = '';

    if (r === 1) {
      instruction = `Switch to 3 mm & Main color. Setup Row 1 (RS): K${rBack} (R Back), PM, K${rSleeve} (R Sleeve), PM, K${front} (Front), PM, K${lSleeve} (L Sleeve), PM, K${lBack} (L Back) = ${total} sts.`;
      swedish = `Varv 1 (rätsidan): ${rBack} rm, M, ${rSleeve} rm, M, ${front} rm, M, ${lSleeve} rm, M, ${lBack} rm.`;
    } else if (r === 2) {
      instruction = `Row 2 (WS): Purl all ${total} sts back across.`;
      swedish = `Varv 2 (avigsidan): Sticka ${total} am varvet ut.`;
    } else if (isFlat) {
      if (r % 2 === 1) {
        incCount++;
        rBack += 1;
        rSleeve += 2;
        front += 2;
        lSleeve += 2;
        lBack += 1;
        total += 8;
        instruction = `Raglan Inc #${incCount}/${s.yokeTotalIncs} (Flat RS): *K to 1 st before M, M1R (ölh), K1, SM, K1, M1L (ölv)* × 4, K to end (+8 sts → ${total} sts).`;
        swedish = `*Sticka rm till 1 m före markör, ölh, 1 rm, flytta M, 1 rm, ölv* × 4 = ${total} m.`;
      } else {
        instruction = `Row ${r} (Flat WS): Purl all ${total} sts (keyhole slit open).`;
        swedish = `Avigsidan: Sticka ${total} am varvet ut.`;
      }
    } else {
      if (r % 2 === 1) {
        incCount++;
        rBack += 1;
        rSleeve += 2;
        front += 2;
        lSleeve += 2;
        lBack += 1;
        total += 8;
        instruction = r === s.yokeFlatRows + 1
          ? `Join in the round at center back! Raglan Inc #${incCount}/${s.yokeTotalIncs}: *K to 1 st before M, M1R, K1, SM, K1, M1L* × 4 (+8 sts → ${total} sts).`
          : `Raglan Inc #${incCount}/${s.yokeTotalIncs} (Rnd ${r}): *K to 1 st before M, M1R, K1, SM, K1, M1L* × 4 (+8 sts → ${total} sts).`;
        swedish = r === s.yokeFlatRows + 1
          ? `Sammanfoga för att sticka runt + raglanökning #${incCount} (*ölh, 1 rm, M, 1 rm, ölv* × 4) = ${total} m.`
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
      stripePosText: stInfo.posText,
      stripeCyclePos: stInfo.cyclePos,
      stitchType: 'stockinette',
      needleSize: `${s.needleMainMm} mm`,
      needle: `${s.needleMainMm} mm · Stockinette`,
      activeSts: total,
      breakdown: { type: 'yoke', rBack, rSleeve, front, lSleeve, lBack, total, incCount },
      instruction,
      swedish
    });
  }

  // Phase 4: Underarm Split & Body (steps 47..102)
  const bodySts = rBack + s.underarmCO + front + s.underarmCO + lBack; // 146
  let lastBodyRole = 'main';

  for (let r = 1; r <= s.bodyRounds; r++) {
    const stripeIdx = s.yokeTotalRows + (r - 1);
    const stInfo = getStripeInfo(stripeIdx, mainRows, stripeRows);
    if (stInfo.isStripeStart || (r === 1 && stInfo.role === 'stripe')) {
      bodyStripes++;
    }
    lastBodyRole = stInfo.role;

    pushStep({
      section: 'body',
      sectionTitle: r === 1 ? 'Phase 4 · Underarm Split (Rnd 42)' : 'Phase 4 · Body (Kropp)',
      mode: 'In the Round',
      rowInSection: r,
      role: stInfo.role,
      colorKey: stInfo.colorKey,
      stripePosText: stInfo.posText,
      stripeCyclePos: stInfo.cyclePos,
      stitchType: 'stockinette',
      needleSize: `${s.needleMainMm} mm`,
      needle: `${s.needleMainMm} mm · Stockinette`,
      activeSts: bodySts,
      breakdown: { type: 'body', bodySts, heldSleeve: rSleeve, underarmCO: s.underarmCO },
      instruction: r === 1
        ? `Underarm Split (Rnd 42): K${rBack} (R Back), hold ${rSleeve} R Sleeve sts, CO ${s.underarmCO} underarm sts, K${front} (Front), hold ${lSleeve} L Sleeve sts, CO ${s.underarmCO} underarm sts, K${lBack} (L Back) = ${bodySts} body sts.`
        : `Body Round ${r} of ${s.bodyRounds}: Knit all ${bodySts} sts (~${(((s.yokeTotalRows + r) / s.gaugeRows) * 10).toFixed(1)} cm from shoulder).`,
      swedish: r === 1
        ? `Dela arbetet: ${rBack} rm, vila ${rSleeve} ärm-m, lägg upp ${s.underarmCO} m, ${front} rm, vila ${lSleeve} ärm-m, lägg upp ${s.underarmCO} m, ${lBack} rm = ${bodySts} m.`
        : `Kropp varv ${r}: Sticka ${bodySts} rm runt.`
    });
  }

  // Phase 5: Rolled Hem (steps 103..107)
  for (let r = 1; r <= s.hemRows; r++) {
    pushStep({
      section: 'hem',
      sectionTitle: 'Phase 5 · Rolled Hem',
      mode: r === 1 ? 'RS · Turn at End' : 'WS · In Round',
      rowInSection: r,
      role: 'trim',
      colorKey: 'red',
      stripePosText: `Color C (Trim) · Round ${r} of ${s.hemRows}`,
      stripeCyclePos: null,
      stitchType: 'rolled',
      needleSize: `${s.needleEdgeMm} mm`,
      needle: `${s.needleEdgeMm} mm · Rolled Edge`,
      activeSts: s.hemDecSts,
      breakdown: { type: 'hem', bodySts: s.hemDecSts },
      instruction: r === 1
        ? `Switch to 2.5 mm & Red. Decrease Round: *(K8, K2tog)* 14 times, K6 = ${s.hemDecSts} sts. Turn work to WS.`
        : r === 2
          ? `Work 1 German short-row turn stitch (vändmaska), then knit all ${s.hemDecSts} sts around.`
          : r === s.hemRows
            ? `Final Hem Round (4 of 4 after turn): Knit ${s.hemDecSts} sts, then bind off loosely knitwise.`
            : `Rolled Hem Round (${r - 1} of 4 after turn): Knit all ${s.hemDecSts} sts around.`,
      swedish: r === 1
        ? `Byt till 2,5 mm & färg C: *8 rm, 2 rm tills* till 6 m återstår, 6 rm = ${s.hemDecSts} m. Vänd.`
        : r === 2
          ? `1 vändmaska, sticka ${s.hemDecSts} rm varvet ut.`
          : r === s.hemRows
            ? `Sticka ${s.hemDecSts} rm och maska av löst i räta m.`
            : `Sticka ${s.hemDecSts} rm runt.`
    });
  }

  // Phase 6 (Left Sleeve 108..165 + Left Cuff 166..170) & Phase 7 (Right Sleeve 171..228 + Right Cuff 229..233)
  let lastSleeveRole = 'main';
  const totalSleeveRounds = s.sleeveDecCycle * s.sleeveDecRepeats + s.sleeveExtraPlain; // 58

  const sleeveDefs = [
    { secKey: 'leftSleeve', cuffSec: 'leftCuff', sideLabel: 'Left Sleeve', phaseNum: 6 },
    { secKey: 'rightSleeve', cuffSec: 'rightCuff', sideLabel: 'Right Sleeve', phaseNum: 7 }
  ];

  for (let idx = 0; idx < sleeveDefs.length; idx++) {
    const { secKey, cuffSec, sideLabel, phaseNum } = sleeveDefs[idx];
    let curSts = s.sleeveHeldSts + s.sleevePickupSts; // 55
    let decCount = 0;

    for (let r = 1; r <= totalSleeveRounds; r++) {
      const stripeIdx = s.yokeTotalRows + (r - 1);
      const stInfo = getStripeInfo(stripeIdx, mainRows, stripeRows);
      if (idx === 0 && (stInfo.isStripeStart || (r === 1 && stInfo.role === 'stripe'))) {
        sleeveStripes++;
      }
      lastSleeveRole = stInfo.role;

      const isDec = r <= s.sleeveDecCycle * s.sleeveDecRepeats && r % s.sleeveDecCycle === 0;
      if (isDec) {
        curSts -= 2;
        decCount++;
      }

      pushStep({
        section: secKey,
        sectionTitle: `Phase ${phaseNum} · ${sideLabel}`,
        mode: 'In the Round',
        rowInSection: r,
        role: stInfo.role,
        colorKey: stInfo.colorKey,
        stripePosText: stInfo.posText,
        stripeCyclePos: stInfo.cyclePos,
        stitchType: 'stockinette',
        needleSize: `${s.needleMainMm} mm`,
        needle: `${s.needleMainMm} mm · Stockinette`,
        activeSts: curSts,
        breakdown: { type: 'sleeve', sleeveSts: curSts, decCount, totalDecs: s.sleeveDecRepeats },
        instruction: r === 1
          ? `Place ${s.sleeveHeldSts} held sts on 3 mm needles, pick up ${s.sleevePickupSts} underarm sts = ${curSts} sts. Place BOR marker at center underarm & resume stripes.`
          : isDec
            ? `Decrease Round #${decCount}/${s.sleeveDecRepeats} (Rnd ${r}): K1, SSK (ödhpt), K to last 3 sts, K2tog, K1 (−2 sts → ${curSts} sts).`
            : `Plain Round (Rnd ${r} of ${totalSleeveRounds}): Knit all ${curSts} sts (~${((r / s.gaugeRows) * 10).toFixed(1)} cm).`,
        swedish: r === 1
          ? `Sätt ${s.sleeveHeldSts} m på st 3 mm, plocka upp ${s.sleevePickupSts} m i ärmhålet = ${curSts} m. Fortsätt ränder.`
          : isDec
            ? `Minskningsvarv #${decCount}: 1 rm, 1 ödhpt, rm till 3 m återstår, 2 rm tills, 1 rm = ${curSts} m.`
            : `Slätstickning runt: Sticka ${curSts} rm.`
      });
    }

    for (let r = 1; r <= s.cuffRows; r++) {
      const isFinalCuffStep = idx === 1 && r === s.cuffRows;
      pushStep({
        section: cuffSec,
        sectionTitle: `Phase ${phaseNum} · ${sideLabel} Cuff`,
        mode: r === 1 ? 'RS · Turn at End' : 'WS · In Round',
        rowInSection: r,
        role: 'trim',
        colorKey: 'red',
        stripePosText: `Color C (Trim) · Round ${r} of ${s.cuffRows}`,
        stripeCyclePos: null,
        stitchType: 'rolled',
        needleSize: `${s.needleEdgeMm} mm`,
        needle: `${s.needleEdgeMm} mm · Rolled Edge`,
        activeSts: s.cuffDecSts,
        breakdown: { type: 'cuff', sleeveSts: s.cuffDecSts },
        instruction: r === 1
          ? `Switch to 2.5 mm & Red. Decrease Round: *(K4, K2tog)* 7 times, K5 = ${s.cuffDecSts} sts. Turn work to WS.`
          : r === 2
            ? `Work 1 German short-row turn stitch (vändmaska), then knit all ${s.cuffDecSts} sts around.`
            : isFinalCuffStep
              ? `Final Cuff Round: Knit ${s.cuffDecSts} sts, bind off loosely knitwise. Finishing: With 3 mm hook & 30 cm Red neck tail, chain 10–12 sts for button loop, sew button opposite, weave in ends & block flat.`
              : r === s.cuffRows
                ? `Final Cuff Round: Knit ${s.cuffDecSts} sts, bind off loosely knitwise.`
                : `Rolled Cuff Round (${r - 1} of 4 after turn): Knit all ${s.cuffDecSts} sts around.`,
        swedish: r === 1
          ? `Byt till 2,5 mm & färg C: *4 rm, 2 rm tills* till 5 m återstår, 5 rm = ${s.cuffDecSts} m. Vänd.`
          : r === 2
            ? `1 vändmaska, sticka ${s.cuffDecSts} rm varvet ut.`
            : isFinalCuffStep
              ? `Sticka ${s.cuffDecSts} rm och maska av löst. Virka 10–12 lm för knapphålsögla, sy i knapp, fäst trådar och skölj upp.`
              : r === s.cuffRows
                ? `Sticka ${s.cuffDecSts} rm och maska av löst i räta m.`
                : `Sticka ${s.cuffDecSts} rm runt.`
      });
    }
  }

  let totalStitches = 0;
  for (const st of steps) totalStitches += st.activeSts;

  const bodyClean = lastBodyRole === 'main';
  const sleevesClean = lastSleeveRole === 'main';

  const cleanEnding = {
    bodyRounds: s.bodyRounds,
    sleeveRounds: totalSleeveRounds,
    bodyEndsOn: lastBodyRole,
    sleevesEndOn: lastSleeveRole,
    bodyClean,
    sleevesClean,
    allClean: bodyClean && sleevesClean,
    bodyMessage: bodyClean
      ? `Body (${s.bodyRounds} rnds) ends cleanly on Main color before the Trim hem.`
      : `Body (${s.bodyRounds} rnds) ends on Stripe color directly before the Trim hem — adjust stripe rhythm if you want a Main separator.`,
    sleevesMessage: sleevesClean
      ? `Sleeves (${totalSleeveRounds} rnds) end cleanly on Main color before the Trim cuffs.`
      : `Sleeves (${totalSleeveRounds} rnds) end on Stripe color directly before the Trim cuffs — tune stripe rhythm if you want a Main separator.`
  };

  return {
    steps,
    meta: {
      totalSteps: steps.length,
      totalStitches,
      bodySts,
      totalSleeveRounds,
      yokeStripes,
      bodyStripes,
      sleeveStripes,
      cleanEnding,
      sections: SECTIONS
    }
  };
}

function evaluateGaugeCompatibility(linkedEntry, config) {
  if (!linkedEntry) {
    return { status: 'unlinked', label: null, detail: null };
  }
  if (typeof linkedEntry.gaugeSts !== 'number' || !Number.isFinite(linkedEntry.gaugeSts)) {
    return {
      status: 'unknown',
      label: 'Gauge unverified',
      detail: `Pattern target is ${config.gaugeSts} sts / ${config.needleMainMm.toFixed(1)} mm; swatch before knitting.`
    };
  }
  const diff = Math.abs(linkedEntry.gaugeSts - config.gaugeSts);
  const needleInfo = linkedEntry.needleLabel || 'unknown needle';
  const gaugeInfo = linkedEntry.gaugeLabel || `${linkedEntry.gaugeSts} sts`;
  if (diff <= 1.5) {
    return {
      status: 'match',
      label: `Gauge match (${gaugeInfo} / ${needleInfo})`,
      detail: `Matches Lille Stribe target ${config.gaugeSts} sts / ${config.needleMainMm.toFixed(1)} mm.`
    };
  }
  return {
    status: 'mismatch',
    label: `Gauge mismatch (${gaugeInfo} / ${needleInfo} vs ${config.gaugeSts} sts / ${config.needleMainMm.toFixed(1)} mm)`,
    detail: `Linked yarn is ${gaugeInfo} on ${needleInfo} vs pattern target ${config.gaugeSts} sts on ${config.needleMainMm.toFixed(1)} mm.`
  };
}

function computeYarnBudget(steps, onHand, roleLinks, stashById, config = LILLE_STRIBE_6M) {
  const raw = {
    main: { sts: 0, meters: 0 },
    stripe: { sts: 0, meters: 0 },
    trim: { sts: 0, meters: 0 }
  };

  for (const st of steps) {
    const mPerSt = st.stitchType === 'rolled' ? config.metersPerRolledEdgeSt : config.metersPerStockinetteSt;
    raw[st.role].sts += st.activeSts;
    raw[st.role].meters += st.activeSts * mPerSt;
  }

  const roles = {};
  let totalStitches = 0;
  let totalMeters = 0;
  let totalGrams = 0;

  for (const roleKey of ['main', 'stripe', 'trim']) {
    const entryId = roleLinks && roleLinks[roleKey] ? roleLinks[roleKey] : null;
    const linkedEntry = entryId && stashById ? stashById.get(entryId) || null : null;
    const hasVerifiedMpg = Boolean(linkedEntry && typeof linkedEntry.metersPerGram === 'number' && linkedEntry.metersPerGram > 0);
    const metersPerGram = hasVerifiedMpg ? linkedEntry.metersPerGram : config.defaultMetersPerGram;
    const meterageFallback = Boolean(linkedEntry && !hasVerifiedMpg);
    const derivedGrams = linkedEntry ? getAvailableGrams(linkedEntry) : null;
    const weightUnverified = Boolean(linkedEntry && derivedGrams === null);

    const stitches = raw[roleKey].sts;
    const meters = raw[roleKey].meters;
    const grams = meters / metersPerGram;
    const safeNeedGrams = grams * 1.1;
    const onHandGrams = Number(onHand[roleKey]) || 0;

    let status = 'short';
    let deficitGrams = 0;
    if (onHandGrams >= safeNeedGrams) {
      status = 'pass';
    } else if (onHandGrams >= grams) {
      status = 'tight';
    } else {
      status = 'short';
      deficitGrams = grams - onHandGrams;
    }

    const coverageRatio = onHandGrams <= 0 ? 0 : Math.min(1, safeNeedGrams > 0 ? onHandGrams / safeNeedGrams : 1);
    const coveragePct = Math.round(coverageRatio * 100);
    const gauge = evaluateGaugeCompatibility(linkedEntry, config);

    totalStitches += stitches;
    totalMeters += meters;
    totalGrams += grams;

    roles[roleKey] = {
      role: roleKey,
      palette: config.palette[roleKey],
      stitches,
      meters: Math.round(meters * 100) / 100,
      metersRounded: Math.round(meters),
      grams: Math.round(grams * 10) / 10,
      gramsExact: grams,
      safeNeedGrams: Math.round(safeNeedGrams * 10) / 10,
      safeNeedExact: safeNeedGrams,
      onHandGrams,
      metersPerGram,
      metersPerGramLabel: hasVerifiedMpg ? `${metersPerGram.toFixed(2)} m/g` : `${config.defaultMetersPerGram} m/g`,
      meterageFallback,
      weightUnverified,
      derivedAvailableGrams: derivedGrams,
      status,
      deficitGrams: Math.round(deficitGrams * 10) / 10,
      coverageRatio,
      coveragePct,
      linkedEntryId: linkedEntry ? linkedEntry.id : null,
      linkedEntrySummary: linkedEntry
        ? {
            id: linkedEntry.id,
            confidence: linkedEntry.confidence,
            brand: linkedEntry.brand,
            yarnLine: linkedEntry.yarnLine,
            color: linkedEntry.color,
            weightLengthLabel: linkedEntry.weightLengthLabel,
            metersPerGram: linkedEntry.metersPerGram,
            gaugeLabel: linkedEntry.gaugeLabel,
            needleLabel: linkedEntry.needleLabel
          }
        : null,
      gauge
    };
  }

  return {
    defaultMetersPerGram: config.defaultMetersPerGram,
    totalStitches,
    totalMeters: Math.round(totalMeters),
    totalGrams: Math.round(totalGrams * 10) / 10,
    roles
  };
}

module.exports = {
  LILLE_STRIBE_6M,
  SECTIONS,
  getStripeInfo,
  buildTimeline,
  evaluateGaugeCompatibility,
  computeYarnBudget
};
