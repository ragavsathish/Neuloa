'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { LILLE_STRIBE_6M } = require('../src/pattern-config');
const { buildTimeline, computeYarnBudget } = require('../src/engine');
const { createStore } = require('../src/store');
const { createServer } = require('../src/server');

function makeTempDataFile(prefix) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `neuloa-${prefix}-`));
  return path.join(dir, 'session.json');
}

async function startTestServer(dataFile) {
  const { server, store } = createServer({ dataFile });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    baseUrl,
    store,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

async function jsonReq(baseUrl, method, urlPath, body) {
  const opts = { method, headers: { Accept: 'application/json' } };
  if (body !== undefined) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(`${baseUrl}${urlPath}`, opts);
  const data = await res.json();
  return { status: res.status, data };
}

test('@item-01-001 Default Lille Stribe 6m configuration produces 233 steps with exact milestone stitch counts and monotonic sleeve phases', () => {
  const { steps, sections } = buildTimeline(LILLE_STRIBE_6M, 10, 2);
  assert.equal(steps.length, 233);
  assert.equal(sections.length, 9);

  // Phase 1 Neckband: steps 1..5, 82 sts, 2.5 mm
  for (let i = 1; i <= 5; i++) {
    const st = steps[i - 1];
    assert.equal(st.section, 'neck');
    assert.equal(st.phaseNumber, 1);
    assert.equal(st.activeSts, 82);
    assert.equal(st.needleSize, '2.5 mm');
  }

  // Phase 2 Flat Keyhole Yoke: steps 6..21, 82 -> 138 sts across 7 increases
  assert.equal(steps[5].section, 'yokeFlat');
  assert.equal(steps[5].activeSts, 82);
  assert.equal(steps[20].section, 'yokeFlat');
  assert.equal(steps[20].activeSts, 138);

  // Phase 3 Round Yoke: steps 22..46, joining in round on step 22, growing to 242 sts (20 total incs)
  assert.equal(steps[21].section, 'yokeRound');
  assert.equal(steps[21].mode, 'In the Round');
  assert.match(steps[21].instruction, /Join in the round/i);
  assert.equal(steps[45].section, 'yokeRound');
  assert.equal(steps[45].activeSts, 242);
  assert.deepEqual(steps[45].breakdown, {
    type: 'yoke',
    rBack: 35,
    rSleeve: 51,
    front: 70,
    lSleeve: 51,
    lBack: 35,
    total: 242,
  });

  // Phase 4 Underarm Split & Body: steps 47..102, 146 sts, holding 51 per sleeve, CO 3 per side
  assert.equal(steps[46].section, 'body');
  assert.equal(steps[46].activeSts, 146);
  assert.equal(steps[46].breakdown.heldSleeve, 51);
  assert.equal(steps[46].breakdown.underarmCO, 3);
  assert.equal(steps[101].section, 'body');
  assert.equal(steps[101].activeSts, 146);

  // Phase 5 Rolled Hem: steps 103..107, 132 sts, 2.5 mm
  assert.equal(steps[102].section, 'hem');
  assert.equal(steps[102].activeSts, 132);
  assert.equal(steps[102].needleSize, '2.5 mm');
  assert.equal(steps[106].section, 'hem');

  // Phase 6 Left Sleeve (108..165, 55 -> 47) + Left Cuff (166..170, 40)
  assert.equal(steps[107].section, 'leftSleeve');
  assert.equal(steps[107].phaseNumber, 6);
  assert.equal(steps[107].activeSts, 55);
  assert.equal(steps[164].section, 'leftSleeve');
  assert.equal(steps[164].activeSts, 47);
  assert.equal(steps[164].breakdown.decCount, 4);
  assert.equal(steps[165].section, 'leftCuff');
  assert.equal(steps[165].phaseNumber, 6);
  assert.equal(steps[165].activeSts, 40);
  assert.equal(steps[169].section, 'leftCuff');

  // Phase 7 Right Sleeve (171..228, 55 -> 47) + Right Cuff (229..233, 40)
  assert.equal(steps[170].section, 'rightSleeve');
  assert.equal(steps[170].phaseNumber, 7);
  assert.equal(steps[170].activeSts, 55);
  assert.equal(steps[227].section, 'rightSleeve');
  assert.equal(steps[227].activeSts, 47);
  assert.equal(steps[228].section, 'rightCuff');
  assert.equal(steps[228].phaseNumber, 7);
  assert.equal(steps[228].activeSts, 40);
  assert.equal(steps[232].section, 'rightCuff');
  assert.equal(steps[232].step, 233);

  // Verify monotonic non-decreasing phase numbers across all 233 steps
  for (let i = 1; i < steps.length; i++) {
    assert.ok(
      steps[i].phaseNumber >= steps[i - 1].phaseNumber,
      `Phase dropped at step ${steps[i].step}: ${steps[i - 1].phaseNumber} -> ${steps[i].phaseNumber}`
    );
  }
});

test('@item-01-002 Transition step 6 raises color and needle alerts with bilingual EN/SE instructions and 5 yoke sections', () => {
  const { steps } = buildTimeline(LILLE_STRIBE_6M, 10, 2);
  const step6 = steps[5];
  assert.equal(step6.step, 6);
  assert.equal(step6.colorChange, true);
  assert.equal(step6.needleChange, true);
  assert.equal(step6.needleSize, '3 mm');
  assert.ok(step6.instruction.length > 20);
  assert.ok(step6.swedish.length > 20);
  assert.deepEqual(step6.breakdown, {
    type: 'yoke',
    rBack: 15,
    rSleeve: 11,
    front: 30,
    lSleeve: 11,
    lBack: 15,
    total: 82,
  });
});

test('@item-01-003 Changing stripe rhythm recalculates stripe counts (including straddling stripes) and aligns both sleeves to body split', () => {
  const base10 = buildTimeline(LILLE_STRIBE_6M, 10, 2);
  assert.equal(base10.meta.yokeStripes, 3);
  assert.equal(base10.meta.bodyStripes, 5);
  assert.equal(base10.meta.sleeveStripes, 5);

  const ratio6 = buildTimeline(LILLE_STRIBE_6M, 6, 2);
  assert.notEqual(ratio6.meta.yokeStripes, base10.meta.yokeStripes);
  assert.notEqual(ratio6.meta.bodyStripes, base10.meta.bodyStripes);

  const bodyRnd1 = ratio6.steps[46]; // step 47
  const leftSleeveRnd1 = ratio6.steps[107]; // step 108
  const rightSleeveRnd1 = ratio6.steps[170]; // step 171
  assert.equal(leftSleeveRnd1.role, bodyRnd1.role);
  assert.equal(leftSleeveRnd1.cyclePos, bodyRnd1.cyclePos);
  assert.equal(leftSleeveRnd1.stripePosText, bodyRnd1.stripePosText);
  assert.equal(rightSleeveRnd1.role, bodyRnd1.role);
  assert.equal(rightSleeveRnd1.cyclePos, bodyRnd1.cyclePos);
  assert.equal(rightSleeveRnd1.stripePosText, bodyRnd1.stripePosText);

  // Verify straddling stripe count (e.g. 5/2: yoke ends at index 40 => 40 % 7 = 5 (stripe row 1);
  // body starts at index 41 => 41 % 7 = 6 (stripe row 2) so that continuing stripe counts in Body & Sleeves!)
  const straddle = buildTimeline(LILLE_STRIBE_6M, 5, 2);
  assert.equal(straddle.steps[46].role, 'stripe');
  assert.equal(straddle.meta.bodyStripes, 9);
  assert.equal(straddle.meta.sleeveStripes, 9);
});

test('@item-01-004 Clean-ending validation distinguishes passing main-color endings from stripe warnings without bogus ±2 advice', () => {
  const tl10 = buildTimeline(LILLE_STRIBE_6M, 10, 2);
  assert.equal(tl10.meta.cleanEnding.body.clean, true);
  assert.equal(tl10.meta.cleanEnding.sleeves.clean, true);
  assert.match(tl10.meta.cleanEnding.body.message, /Body \(56 rounds\) ends on Main/i);
  assert.match(tl10.meta.cleanEnding.sleeves.message, /Sleeves \(58 rounds\) end on Main/i);

  const tl8 = buildTimeline(LILLE_STRIBE_6M, 8, 2);
  assert.equal(tl8.meta.cleanEnding.body.clean, true);
  assert.equal(tl8.meta.cleanEnding.sleeves.clean, false);
  assert.match(tl8.meta.cleanEnding.sleeves.message, /Stripe color/i);
  assert.doesNotMatch(tl8.meta.cleanEnding.sleeves.message, /±2/);
});

test('@item-01-005 Default 10/2 timeline calculates exact stitch-summed yarn requirements and discloses 4.2 m/g calibration', () => {
  const { steps } = buildTimeline(LILLE_STRIBE_6M, 10, 2);
  const budget = computeYarnBudget(steps, LILLE_STRIBE_6M.defaultOnHand, LILLE_STRIBE_6M);

  assert.equal(budget.calibration.metersPerGram, 4.2);
  assert.match(budget.calibration.disclosure, /4\.2 m\/g/);

  assert.equal(budget.roles.main.stitches, 17154);
  assert.equal(budget.roles.main.metersRounded, 266);
  assert.equal(budget.roles.main.gramsDisplay, '63.3');
  assert.equal(budget.roles.main.safeNeedDisplay, '69.6');

  assert.equal(budget.roles.stripe.stitches, 3500);
  assert.equal(budget.roles.stripe.metersRounded, 54);
  assert.equal(budget.roles.stripe.gramsDisplay, '12.9');
  assert.equal(budget.roles.stripe.safeNeedDisplay, '14.2');

  assert.equal(budget.roles.trim.stitches, 1470);
  assert.equal(budget.roles.trim.metersRounded, 22);
  assert.equal(budget.roles.trim.gramsDisplay, '5.3');
  assert.equal(budget.roles.trim.safeNeedDisplay, '5.8');

  assert.equal(budget.totalStitches, 22124);
  assert.equal(budget.totalGramsDisplay, '81.5');
});

test('@item-01-006 Stash gram tiers classify Pass, Tight, and Short accurately with 0% coverage at 0 g', async () => {
  const dataFile = makeTempDataFile('budget');
  const srv = await startTestServer(dataFile);
  try {
    let r = await jsonReq(srv.baseUrl, 'POST', '/api/stash', { main: 80, stripe: 13.5, trim: 10 });
    assert.equal(r.status, 200);
    assert.equal(r.data.state.yarnBudget.roles.main.status, 'pass');
    assert.equal(r.data.state.yarnBudget.roles.stripe.status, 'tight');
    assert.equal(r.data.state.yarnBudget.roles.trim.status, 'pass');

    r = await jsonReq(srv.baseUrl, 'POST', '/api/stash', { trim: 0 });
    assert.equal(r.status, 200);
    const trim = r.data.state.yarnBudget.roles.trim;
    assert.equal(trim.status, 'short');
    assert.equal(trim.deficitDisplay, '5.3');
    assert.equal(trim.coveragePercent, 0);
    assert.equal(trim.barPercent, 0);
  } finally {
    await srv.close();
  }
});

test('@item-01-007 @item-01-008 @item-01-009 @item-01-010 HTTP API enforces mode preservation, touch lock, guarded Reset/Finish, unlocked Neck jump with Undo, and P3 auto-clearing Undo', async () => {
  const dataFile = makeTempDataFile('session');
  const srv = await startTestServer(dataFile);
  try {
    // Starts active, locked, step 1
    const init = await jsonReq(srv.baseUrl, 'GET', '/api/state');
    assert.equal(init.status, 200);
    assert.equal(init.data.totalSteps, 233);
    assert.equal(init.data.totalStitches, 22124);
    assert.equal(init.data.session.mode, 'active');
    assert.equal(init.data.session.locked, true);
    assert.equal(init.data.session.currentStep, 1);

    // Locked blocks jump and stripe mutations in Active Mode
    const lockedJump = await jsonReq(srv.baseUrl, 'POST', '/api/jump', { step: 47 });
    assert.equal(lockedJump.status, 409);
    const lockedStripe = await jsonReq(srv.baseUrl, 'POST', '/api/stripes', { mainRows: 6, stripeRows: 2 });
    assert.equal(lockedStripe.status, 409);

    // Single-step works while locked and clamps at 1
    const stepUp = await jsonReq(srv.baseUrl, 'POST', '/api/step', { delta: 1 });
    assert.equal(stepUp.status, 200);
    assert.equal(stepUp.data.state.session.currentStep, 2);
    const stepBack = await jsonReq(srv.baseUrl, 'POST', '/api/step', { delta: -1 });
    assert.equal(stepBack.data.state.session.currentStep, 1);

    // Unlock, jump to step 25, switch to Planning & edit stripes -> step 25 preserved
    await jsonReq(srv.baseUrl, 'POST', '/api/lock', { locked: false });
    await jsonReq(srv.baseUrl, 'POST', '/api/jump', { step: 25 });
    await jsonReq(srv.baseUrl, 'POST', '/api/mode', { mode: 'planning' });
    const planStripe = await jsonReq(srv.baseUrl, 'POST', '/api/stripes', { mainRows: 6, stripeRows: 2 });
    assert.equal(planStripe.status, 200);
    assert.equal(planStripe.data.state.session.currentStep, 25);
    const backActive = await jsonReq(srv.baseUrl, 'POST', '/api/mode', { mode: 'active' });
    assert.equal(backActive.data.state.session.currentStep, 25);

    // Destructive Reset from step 47 requires confirmation unless confirmed=true or source='section'
    await jsonReq(srv.baseUrl, 'POST', '/api/jump', { step: 47 });
    const unconfirmedReset = await jsonReq(srv.baseUrl, 'POST', '/api/jump', { step: 1 });
    assert.equal(unconfirmedReset.status, 409);
    assert.equal(unconfirmedReset.data.code, 'ConfirmationRequired');

    const confirmedReset = await jsonReq(srv.baseUrl, 'POST', '/api/jump', { step: 1, confirmed: true });
    assert.equal(confirmedReset.status, 200);
    assert.equal(confirmedReset.data.state.session.currentStep, 1);
    assert.equal(confirmedReset.data.state.session.lastUndoStep, 47);

    // Undo restores step 47
    const undone = await jsonReq(srv.baseUrl, 'POST', '/api/undo', {});
    assert.equal(undone.status, 200);
    assert.equal(undone.data.state.session.currentStep, 47);
    assert.equal(undone.data.state.session.lastUndoStep, null);

    // SPEC-GAP-01: Unlocked section jump to Neck (step 1) succeeds directly with Undo
    const neckJump = await jsonReq(srv.baseUrl, 'POST', '/api/jump', { step: 1, source: 'section' });
    assert.equal(neckJump.status, 200);
    assert.equal(neckJump.data.state.session.currentStep, 1);
    assert.equal(neckJump.data.state.session.lastUndoStep, 47);

    // P3: Normal single step clears lastUndoStep
    const stepAfterJump = await jsonReq(srv.baseUrl, 'POST', '/api/step', { delta: 1 });
    assert.equal(stepAfterJump.status, 200);
    assert.equal(stepAfterJump.data.state.session.currentStep, 2);
    assert.equal(stepAfterJump.data.state.session.lastUndoStep, null);

    // Jump to Right Sleeve (step 171) and verify /api/steps matches
    const rsJump = await jsonReq(srv.baseUrl, 'POST', '/api/jump', { step: 171, source: 'section' });
    assert.equal(rsJump.status, 200);
    assert.equal(rsJump.data.state.activeStep.section, 'rightSleeve');
    const stepsRes = await jsonReq(srv.baseUrl, 'GET', '/api/steps');
    assert.equal(stepsRes.status, 200);
    assert.equal(stepsRes.data.steps.length, 233);

    // Static assets & favicon return 200 with zero 404s
    for (const p of ['/', '/styles.css', '/app.js', '/favicon.ico']) {
      const assetRes = await fetch(`${srv.baseUrl}${p}`);
      assert.equal(assetRes.status, 200, `Expected 200 for ${p}`);
    }
  } finally {
    await srv.close();
  }
});

test('@item-01-011 Session persists across reloads and rejects/clamps invalid values safely without NaN', async () => {
  const dataFile = makeTempDataFile('persist');
  const srv1 = await startTestServer(dataFile);
  try {
    await jsonReq(srv1.baseUrl, 'POST', '/api/lock', { locked: false });
    await jsonReq(srv1.baseUrl, 'POST', '/api/jump', { step: 12 });
    await jsonReq(srv1.baseUrl, 'POST', '/api/stripes', { mainRows: 8, stripeRows: 2 });
    await jsonReq(srv1.baseUrl, 'POST', '/api/stash', { main: 75 });

    // Submit invalid values -> rejected cleanly with valid state intact
    const badStripe = await jsonReq(srv1.baseUrl, 'POST', '/api/stripes', { mainRows: 8, stripeRows: 0 });
    assert.equal(badStripe.status, 400);
    const badStep = await jsonReq(srv1.baseUrl, 'POST', '/api/jump', { step: 999 });
    assert.equal(badStep.status, 400);
    const badStash = await jsonReq(srv1.baseUrl, 'POST', '/api/stash', { main: -5 });
    assert.equal(badStash.status, 400);
  } finally {
    await srv1.close();
  }

  // Reload fresh server instance from same file
  const srv2 = await startTestServer(dataFile);
  try {
    const reloaded = await jsonReq(srv2.baseUrl, 'GET', '/api/state');
    assert.equal(reloaded.status, 200);
    assert.equal(reloaded.data.session.currentStep, 12);
    assert.equal(reloaded.data.session.mainRows, 8);
    assert.equal(reloaded.data.session.stripeRows, 2);
    assert.equal(reloaded.data.session.onHand.main, 75);
    assert.ok(reloaded.data.activeStep && reloaded.data.activeStep.step === 12);
  } finally {
    await srv2.close();
  }

  // Corrupt/out-of-bounds file on disk is clamped safely on load
  fs.writeFileSync(
    dataFile,
    JSON.stringify({
      mode: 'unknown',
      locked: 'nope',
      currentStep: 9999,
      mainRows: 99,
      stripeRows: 0,
      onHand: { main: -10, stripe: 'NaN', trim: 12 },
    }),
    'utf8'
  );
  const clampedStore = createStore({ dataFile });
  const state = clampedStore.getDerivedState();
  assert.equal(state.session.currentStep, 233);
  assert.equal(state.session.mainRows, 14);
  assert.equal(state.session.stripeRows, 1);
  assert.ok(Number.isFinite(state.session.onHand.main) && state.session.onHand.main >= 0);
  assert.ok(Number.isFinite(state.session.onHand.stripe) && state.session.onHand.stripe >= 0);
  assert.equal(state.session.onHand.trim, 12);
  assert.ok(state.activeStep && state.activeStep.step === 233);
});
