'use strict';

const { PALETTE, LILLE_STRIBE_6M } = require('./pattern-config');

/**
 * Pure periodic stripe evaluation for 0-based striped row index.
 */
function getStripeInfo(stripeRow0Based, mainRows, stripeRows) {
  const cycle = mainRows + stripeRows;
  const pos = stripeRow0Based % cycle;
  if (pos < mainRows) {
    return {
      role: 'main',
      colorKey: PALETTE.main.colorKey,
      cyclePos: pos,
      rowInBand: pos + 1,
      bandLength: mainRows,
      posText: `Color A (Butter Yellow) · Row ${pos + 1} of ${mainRows}`,
      isStripeStart: false,
    };
  }
  const rowInStripe = pos - mainRows + 1;
  return {
    role: 'stripe',
    colorKey: PALETTE.stripe.colorKey,
    cyclePos: pos,
    rowInBand: rowInStripe,
    bandLength: stripeRows,
    posText: `Color B (Pale Light Blue) · Row ${rowInStripe} of ${stripeRows}`,
    isStripeStart: pos === mainRows,
  };
}

/**
 * Pure 233-step top-down raglan timeline generator.
 * Uses monotonic sleeve phases (Phase 6 Left Sleeve & Cuff, Phase 7 Right Sleeve & Cuff)
 * and accurate straddling-stripe counts per D6.
 */
function buildTimeline(config, mainRows, stripeRows) {
  const s = config || LILLE_STRIBE_6M;
  const steps = [];
  let yokeStripes = 0;
  let bodyStripes = 0;
  let sleeveStripes = 0;

  function pushStep(obj) {
    const prev = steps[steps.length - 1];
    obj.step = steps.length + 1;
    obj.colorChange = Boolean(prev && prev.colorKey !== obj.colorKey);
    obj.needleChange = Boolean(prev && prev.needleMm !== obj.needleMm);
    steps.push(obj);
  }

  // PHASE 1: NECKBAND (Steps 1-5, Trim / Red, 2.5 mm, 82 sts)
  for (let r = 1; r <= s.neckRows; r++) {
    const isWS = r % 2 === 1;
    pushStep({
      section: 'neck',
      sectionLabel: 'Neck',
      phaseNumber: 1,
      sectionTitle: 'Phase 1 · Neckband (Halskant)',
      mode: isWS ? 'Flat · WS' : 'Flat · RS',
      rowInSection: r,
      sectionTotalRows: s.neckRows,
      role: 'trim',
      colorKey: PALETTE.trim.colorKey,
      stripeIndex: null,
      cyclePos: null,
      stripePosText: `Color C (Bright Red) · Row ${r} of ${s.neckRows}`,
      stitchType: 'rolled',
      needleMm: s.edgeNeedleMm,
      needleSize: `${s.edgeNeedleMm} mm`,
      needle: `${s.edgeNeedleMm} mm · Rev. Stockinette`,
      activeSts: s.neckCastOn,
      breakdown: { type: 'neck', total: s.neckCastOn },
      instruction:
        r === 1
          ? `Cast on ${s.neckCastOn} sts in Bright Red (leave 30 cm tail for button loop). Row 1 (WS): Knit all ${s.neckCastOn} sts.`
          : isWS
            ? `Row ${r} (WS): Knit all ${s.neckCastOn} sts (reverse stockinette rolled edge).`
            : `Row ${r} (RS): Purl all ${s.neckCastOn} sts (reverse stockinette rolled edge).`,
      swedish:
        r === 1
          ? `Lägg upp ${s.neckCastOn} m med färg C (spara 30 cm tråd). Varv 1 (avigsidan): ${s.neckCastOn} rm.`
          : isWS
            ? `Avigsidan: Sticka ${s.neckCastOn} rm.`
            : `Rätsidan: Sticka ${s.neckCastOn} am.`,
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
    const stripeIdx = r - 1;
    const stInfo = getStripeInfo(stripeIdx, mainRows, stripeRows);
    if (stInfo.isStripeStart) yokeStripes++;

    let instruction = '';
    let swedish = '';
    const mode = isFlat ? (r % 2 === 1 ? 'Flat · RS' : 'Flat · WS') : 'In the Round';

    if (r === 1) {
      instruction = `Switch to ${s.mainNeedleMm} mm & Butter Yellow. Setup Row 1 (RS): K${rBack} (R Back), PM, K${rSleeve} (R Sleeve), PM, K${front} (Front), PM, K${lSleeve} (L Sleeve), PM, K${lBack} (L Back) = ${total} sts.`;
      swedish = `Byt till ${s.mainNeedleMm} mm & färg A. Varv 1 (rätsidan): ${rBack} rm (hö bak), M, ${rSleeve} rm (hö ärm), M, ${front} rm (fram), M, ${lSleeve} rm (vä ärm), M, ${lBack} rm (vä bak) = ${total} m.`;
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
        swedish = `Raglanökning #${incCount}: *Sticka rm till 1 m före M, ölh, 1 rm, flytta M, 1 rm, ölv* × 4, sticka rm varvet ut = ${total} m.`;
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
        instruction =
          r === s.yokeFlatRows + 1
            ? `Join in the round at center back! Raglan Inc #${incCount}/${s.yokeTotalIncs}: *K to 1 st before M, M1R, K1, SM, K1, M1L* × 4, K to end (+8 sts → ${total} sts).`
            : `Raglan Inc #${incCount}/${s.yokeTotalIncs} (Rnd ${r}): *K to 1 st before M, M1R, K1, SM, K1, M1L* × 4, K to end (+8 sts → ${total} sts).`;
        swedish =
          r === s.yokeFlatRows + 1
            ? `Sammanfoga för att sticka runt + raglanökning #${incCount}: *Sticka rm till 1 m före M, ölh, 1 rm, M, 1 rm, ölv* × 4, rm varvet ut = ${total} m.`
            : `Raglanökning #${incCount}: *Sticka rm till 1 m före M, ölh, 1 rm, M, 1 rm, ölv* × 4, rm varvet ut = ${total} m.`;
      } else {
        instruction = `Plain Round (Rnd ${r}): Knit all ${total} sts around.`;
        swedish = `Slätstickning runt: Sticka ${total} rm.`;
      }
    }

    pushStep({
      section: isFlat ? 'yokeFlat' : 'yokeRound',
      sectionLabel: isFlat ? 'Yoke Flat' : 'Yoke Round',
      phaseNumber: isFlat ? 2 : 3,
      sectionTitle: isFlat ? 'Phase 2 · Flat Keyhole Yoke' : 'Phase 3 · Round Yoke',
      mode,
      rowInSection: r,
      sectionTotalRows: isFlat ? s.yokeFlatRows : s.yokeTotalRows - s.yokeFlatRows,
      role: stInfo.role,
      colorKey: stInfo.colorKey,
      stripeIndex: stripeIdx,
      cyclePos: stInfo.cyclePos,
      stripePosText: stInfo.posText,
      stitchType: 'stockinette',
      needleMm: s.mainNeedleMm,
      needleSize: `${s.mainNeedleMm} mm`,
      needle: `${s.mainNeedleMm} mm · Stockinette`,
      activeSts: total,
      breakdown: { type: 'yoke', rBack, rSleeve, front, lSleeve, lBack, total },
      instruction,
      swedish,
    });
  }

  // PHASE 4: UNDERARM SPLIT & BODY (Steps 47-102, 56 rounds, 146 sts)
  const bodySts = rBack + s.underarmCO + front + s.underarmCO + lBack; // 146 sts
  let lastBodyRole = 'main';
  let lastBodyColor = PALETTE.main.colorKey;

  for (let r = 1; r <= s.bodyRounds; r++) {
    const stripeIdx = s.yokeTotalRows + (r - 1);
    const stInfo = getStripeInfo(stripeIdx, mainRows, stripeRows);
    if (stInfo.isStripeStart || (r === 1 && stInfo.role === 'stripe')) {
      bodyStripes++;
    }
    lastBodyRole = stInfo.role;
    lastBodyColor = stInfo.colorKey;

    pushStep({
      section: 'body',
      sectionLabel: 'Body',
      phaseNumber: 4,
      sectionTitle: r === 1 ? 'Phase 4 · Underarm Split (Rnd 42)' : 'Phase 4 · Body (Kropp)',
      mode: 'In the Round',
      rowInSection: r,
      sectionTotalRows: s.bodyRounds,
      role: stInfo.role,
      colorKey: stInfo.colorKey,
      stripeIndex: stripeIdx,
      cyclePos: stInfo.cyclePos,
      stripePosText: stInfo.posText,
      stitchType: 'stockinette',
      needleMm: s.mainNeedleMm,
      needleSize: `${s.mainNeedleMm} mm`,
      needle: `${s.mainNeedleMm} mm · Stockinette`,
      activeSts: bodySts,
      breakdown: { type: 'body', bodySts, heldSleeve: rSleeve, underarmCO: s.underarmCO },
      instruction:
        r === 1
          ? `Underarm Split (Rnd 42): K${rBack} (R Back), hold ${rSleeve} R Sleeve sts, CO ${s.underarmCO} underarm sts, K${front} (Front), hold ${lSleeve} L Sleeve sts, CO ${s.underarmCO} underarm sts, K${lBack} (L Back) = ${bodySts} body sts.`
          : `Body Round ${r} of ${s.bodyRounds}: Knit all ${bodySts} sts (~${(((s.yokeTotalRows + r) / s.gaugeRowsPer10Cm) * 10).toFixed(1)} cm from shoulder).`,
      swedish:
        r === 1
          ? `Dela arbetet: ${rBack} rm, vila ${rSleeve} ärm-m, lägg upp ${s.underarmCO} m, ${front} rm, vila ${lSleeve} ärm-m, lägg upp ${s.underarmCO} m, ${lBack} rm = ${bodySts} m.`
          : `Kropp varv ${r}: Sticka ${bodySts} rm runt.`,
    });
  }

  // PHASE 5: ROLLED HEM (Steps 103-107, Trim / Red, 2.5 mm, 132 sts)
  for (let r = 1; r <= s.hemRows; r++) {
    pushStep({
      section: 'hem',
      sectionLabel: 'Hem',
      phaseNumber: 5,
      sectionTitle: 'Phase 5 · Rolled Hem',
      mode: r === 1 ? 'RS · Turn at End' : 'WS · In Round',
      rowInSection: r,
      sectionTotalRows: s.hemRows,
      role: 'trim',
      colorKey: PALETTE.trim.colorKey,
      stripeIndex: null,
      cyclePos: null,
      stripePosText: `Color C (Bright Red) · Round ${r} of ${s.hemRows}`,
      stitchType: 'rolled',
      needleMm: s.edgeNeedleMm,
      needleSize: `${s.edgeNeedleMm} mm`,
      needle: `${s.edgeNeedleMm} mm · Rolled Edge`,
      activeSts: s.hemDecSts,
      breakdown: { type: 'hem', bodySts: s.hemDecSts },
      instruction:
        r === 1
          ? `Switch to ${s.edgeNeedleMm} mm & Bright Red. Decrease Round: *(K8, K2tog)* 14 times, K6 = ${s.hemDecSts} sts. Turn work to WS.`
          : r === 2
            ? `Work 1 German short-row turn stitch (vändmaska), then knit all ${s.hemDecSts} sts around.`
            : r === s.hemRows
              ? `Final Hem Round (4 of 4 after turn): Knit ${s.hemDecSts} sts, then bind off loosely knitwise.`
              : `Rolled Hem Round (${r - 1} of 4 after turn): Knit all ${s.hemDecSts} sts around.`,
      swedish:
        r === 1
          ? `Byt till 2,5 mm & färg C: *8 rm, 2 rm tills* till 6 m återstår, 6 rm = ${s.hemDecSts} m. Vänd.`
          : r === 2
            ? `1 vändmaska, sticka ${s.hemDecSts} rm varvet ut.`
            : r === s.hemRows
              ? `Sticka ${s.hemDecSts} rm och maska av löst i räta m.`
              : `Sticka ${s.hemDecSts} rm runt.`,
    });
  }

  // PHASE 6 (Left Sleeve + Left Cuff) & PHASE 7 (Right Sleeve + Right Cuff)
  // Monotonic phase numbering per D6 & UX-18.
  let lastSleeveRole = 'main';
  let lastSleeveColor = PALETTE.main.colorKey;
  const totalSleeveRounds = s.sleeveDecCycle * s.sleeveDecRepeats + s.sleeveExtraPlain; // 58 rounds

  const sleeveSpecs = [
    {
      secKey: 'leftSleeve',
      cuffSec: 'leftCuff',
      sideLabel: 'Left Sleeve',
      cuffLabel: 'Left Cuff',
      phaseNum: 6,
    },
    {
      secKey: 'rightSleeve',
      cuffSec: 'rightCuff',
      sideLabel: 'Right Sleeve',
      cuffLabel: 'Right Cuff',
      phaseNum: 7,
    },
  ];

  sleeveSpecs.forEach((spec, idx) => {
    let curSts = s.sleeveHeldSts + s.sleevePickupSts; // 55 sts
    let decCount = 0;

    for (let r = 1; r <= totalSleeveRounds; r++) {
      const stripeIdx = s.yokeTotalRows + (r - 1); // Seamless alignment with Body Rnd 1
      const stInfo = getStripeInfo(stripeIdx, mainRows, stripeRows);
      if (idx === 0 && (stInfo.isStripeStart || (r === 1 && stInfo.role === 'stripe'))) {
        sleeveStripes++;
      }
      lastSleeveRole = stInfo.role;
      lastSleeveColor = stInfo.colorKey;

      const isDec = r <= s.sleeveDecCycle * s.sleeveDecRepeats && r % s.sleeveDecCycle === 0;
      if (isDec) {
        curSts -= 2;
        decCount++;
      }

      pushStep({
        section: spec.secKey,
        sectionLabel: spec.sideLabel,
        phaseNumber: spec.phaseNum,
        sectionTitle: `Phase ${spec.phaseNum} · ${spec.sideLabel}`,
        mode: 'In the Round',
        rowInSection: r,
        sectionTotalRows: totalSleeveRounds,
        role: stInfo.role,
        colorKey: stInfo.colorKey,
        stripeIndex: stripeIdx,
        cyclePos: stInfo.cyclePos,
        stripePosText: stInfo.posText,
        stitchType: 'stockinette',
        needleMm: s.mainNeedleMm,
        needleSize: `${s.mainNeedleMm} mm`,
        needle: `${s.mainNeedleMm} mm · Stockinette`,
        activeSts: curSts,
        breakdown: {
          type: 'sleeve',
          sleeveSts: curSts,
          decCount,
          decTotal: s.sleeveDecRepeats,
          pickupSts: s.sleevePickupSts,
        },
        instruction:
          r === 1
            ? `Place ${s.sleeveHeldSts} held sts on ${s.mainNeedleMm} mm needles, pick up ${s.sleevePickupSts} underarm sts = ${curSts} sts. Place BOR marker at center underarm & resume stripes.`
            : isDec
              ? `Decrease Round #${decCount}/${s.sleeveDecRepeats} (Rnd ${r}): K1, SSK (ödhpt), K to last 3 sts, K2tog, K1 (−2 sts → ${curSts} sts).`
              : `Plain Round (Rnd ${r} of ${totalSleeveRounds}): Knit all ${curSts} sts (~${((r / s.gaugeRowsPer10Cm) * 10).toFixed(1)} cm).`,
        swedish:
          r === 1
            ? `Sätt ${s.sleeveHeldSts} m på st ${s.mainNeedleMm} mm, plocka upp ${s.sleevePickupSts} m i ärmhålet = ${curSts} m. Sätt BOR-markör och fortsätt ränder.`
            : isDec
              ? `Minskningsvarv #${decCount}: 1 rm, 1 ödhpt, rm till 3 m återstår, 2 rm tills, 1 rm = ${curSts} m.`
              : `Slätstickning runt: Sticka ${curSts} rm.`,
      });
    }

    for (let r = 1; r <= s.cuffRows; r++) {
      const isFinalStep = idx === 1 && r === s.cuffRows;
      pushStep({
        section: spec.cuffSec,
        sectionLabel: spec.cuffLabel,
        phaseNumber: spec.phaseNum,
        sectionTitle: `Phase ${spec.phaseNum} · ${spec.sideLabel} Cuff`,
        mode: r === 1 ? 'RS · Turn at End' : 'WS · In Round',
        rowInSection: r,
        sectionTotalRows: s.cuffRows,
        role: 'trim',
        colorKey: PALETTE.trim.colorKey,
        stripeIndex: null,
        cyclePos: null,
        stripePosText: `Color C (Bright Red) · Round ${r} of ${s.cuffRows}`,
        stitchType: 'rolled',
        needleMm: s.edgeNeedleMm,
        needleSize: `${s.edgeNeedleMm} mm`,
        needle: `${s.edgeNeedleMm} mm · Rolled Edge`,
        activeSts: s.cuffDecSts,
        breakdown: { type: 'cuff', sleeveSts: s.cuffDecSts },
        instruction:
          r === 1
            ? `Switch to ${s.edgeNeedleMm} mm & Bright Red. Decrease Round: *(K4, K2tog)* 7 times, K5 = ${s.cuffDecSts} sts. Turn work to WS.`
            : r === 2
              ? `Work 1 German short-row turn stitch (vändmaska), then knit all ${s.cuffDecSts} sts around.`
              : isFinalStep
                ? `Final Cuff Round: Knit ${s.cuffDecSts} sts, bind off loosely knitwise. Finishing: With 3 mm hook & 30 cm Red neck tail, chain 10–12 sts for button loop, sew button opposite, weave in ends & block flat.`
                : r === s.cuffRows
                  ? `Final Cuff Round: Knit ${s.cuffDecSts} sts, bind off loosely knitwise.`
                  : `Rolled Cuff Round (${r - 1} of 4 after turn): Knit all ${s.cuffDecSts} sts around.`,
        swedish:
          r === 1
            ? `Byt till 2,5 mm & färg C: *4 rm, 2 rm tills* till 5 m återstår, 5 rm = ${s.cuffDecSts} m. Vänd.`
            : r === 2
              ? `1 vändmaska, sticka ${s.cuffDecSts} rm varvet ut.`
              : isFinalStep
                ? `Sticka ${s.cuffDecSts} rm och maska av löst. Virka 10–12 lm med 3 mm virknål av den 30 cm sparade tråden för knapphålsögla, sy i knapp, fäst trådar och blocka plant.`
                : r === s.cuffRows
                  ? `Sticka ${s.cuffDecSts} rm och maska av löst i räta m.`
                  : `Sticka ${s.cuffDecSts} rm runt.`,
      });
    }
  });

  // Section jump map (all 9 sections)
  const sections = [];
  const seen = new Set();
  for (const st of steps) {
    if (!seen.has(st.section)) {
      seen.add(st.section);
      sections.push({
        key: st.section,
        label: st.sectionLabel,
        phaseNumber: st.phaseNumber,
        startStep: st.step,
        endStep: st.step,
      });
    } else {
      sections[sections.length - 1].endStep = st.step;
    }
  }

  // Clean-ending evaluation (no bogus ±2 hardcoded hint per D5)
  const bodyClean = lastBodyRole === 'main';
  const sleevesClean = lastSleeveRole === 'main';
  const cleanEnding = {
    allClean: bodyClean && sleevesClean,
    body: {
      rounds: s.bodyRounds,
      endsOnRole: lastBodyRole,
      endsOnColor: lastBodyColor,
      clean: bodyClean,
      message: bodyClean
        ? `Body (${s.bodyRounds} rounds) ends on Main color before the Trim hem.`
        : `Body (${s.bodyRounds} rounds) ends on Stripe color before the Trim hem — tune the stripe ratio for a clean Main ending.`,
    },
    sleeves: {
      rounds: totalSleeveRounds,
      endsOnRole: lastSleeveRole,
      endsOnColor: lastSleeveColor,
      clean: sleevesClean,
      message: sleevesClean
        ? `Sleeves (${totalSleeveRounds} rounds) end on Main color before the Trim cuffs.`
        : `Sleeves (${totalSleeveRounds} rounds) end on Stripe color before the Trim cuffs — tune the stripe ratio for a clean Main ending.`,
    },
  };

  return {
    steps,
    sections,
    meta: {
      totalSteps: steps.length,
      bodySts,
      totalSleeveRounds,
      yokeStripes,
      bodyStripes,
      sleeveStripes,
      lastBodyRole,
      lastBodyColor,
      lastSleeveRole,
      lastSleeveColor,
      cleanEnding,
    },
  };
}

/**
 * Pure stitch-summed yarn budget calculation with disclosed 4.2 m/g calibration,
 * +10% safety buffer, intuitive coverage (onHand / safeNeed, 0% at 0g), and
 * Pass / Tight / Short tiers.
 */
function computeYarnBudget(steps, onHand, config) {
  const s = config || LILLE_STRIBE_6M;
  const accum = {
    main: { stitches: 0, meters: 0 },
    stripe: { stitches: 0, meters: 0 },
    trim: { stitches: 0, meters: 0 },
  };

  for (const st of steps) {
    if (!st.activeSts) continue;
    const mPerSt = st.stitchType === 'rolled' ? s.metersPerRolledEdgeSt : s.metersPerStockinetteSt;
    accum[st.role].stitches += st.activeSts;
    accum[st.role].meters += st.activeSts * mPerSt;
  }

  let totalStitches = 0;
  let totalMeters = 0;
  let totalGrams = 0;

  const roles = {};
  for (const roleKey of ['main', 'stripe', 'trim']) {
    const sts = accum[roleKey].stitches;
    const meters = accum[roleKey].meters;
    const grams = meters / s.metersPerGram;
    const safeNeedGrams = grams * s.safetyBufferFactor;
    const hand = Number(onHand[roleKey]);
    const safeOnHand = Number.isFinite(hand) && hand >= 0 ? hand : 0;

    let status = 'pass';
    let statusLabel = 'Pass (+10% safe)';
    let deficitGrams = 0;

    if (safeOnHand >= safeNeedGrams) {
      status = 'pass';
      statusLabel = 'Pass (+10% safe)';
    } else if (safeOnHand >= grams) {
      status = 'tight';
      statusLabel = 'Tight (<10% buffer)';
    } else {
      status = 'short';
      deficitGrams = Math.max(0, grams - safeOnHand);
      statusLabel = `Short ${deficitGrams.toFixed(1)} g`;
    }

    const coverageRatio = safeOnHand === 0 || safeNeedGrams <= 0 ? 0 : safeOnHand / safeNeedGrams;
    const coveragePercent = safeOnHand === 0 ? 0 : Math.round(coverageRatio * 100);
    const barPercent = safeOnHand === 0 ? 0 : Math.min(100, Math.round(coverageRatio * 100));

    totalStitches += sts;
    totalMeters += meters;
    totalGrams += grams;

    roles[roleKey] = {
      role: roleKey,
      code: PALETTE[roleKey].code,
      name: PALETTE[roleKey].name,
      hex: PALETTE[roleKey].hex,
      stitches: sts,
      meters: Number(meters.toFixed(2)),
      metersRounded: Math.round(meters),
      grams: Number(grams.toFixed(3)),
      gramsDisplay: grams.toFixed(1),
      safeNeedGrams: Number(safeNeedGrams.toFixed(3)),
      safeNeedDisplay: safeNeedGrams.toFixed(1),
      onHandGrams: safeOnHand,
      coverageRatio: Number(coverageRatio.toFixed(4)),
      coveragePercent,
      barPercent,
      status,
      statusLabel,
      deficitGrams: Number(deficitGrams.toFixed(3)),
      deficitDisplay: deficitGrams.toFixed(1),
    };
  }

  return {
    calibration: {
      yarnLabel: s.yarnCalibrationLabel,
      metersPerGram: s.metersPerGram,
      metersPerStockinetteSt: s.metersPerStockinetteSt,
      metersPerRolledEdgeSt: s.metersPerRolledEdgeSt,
      safetyBufferPercent: Math.round((s.safetyBufferFactor - 1) * 100),
      disclosure: `Calibrated at ${s.metersPerGram} m/g (${s.yarnCalibrationLabel}) with +10% safety buffer`,
    },
    totalStitches,
    totalMeters: Number(totalMeters.toFixed(2)),
    totalMetersRounded: Math.round(totalMeters),
    totalGrams: Number(totalGrams.toFixed(3)),
    totalGramsDisplay: totalGrams.toFixed(1),
    roles,
  };
}

module.exports = {
  getStripeInfo,
  buildTimeline,
  computeYarnBudget,
};
