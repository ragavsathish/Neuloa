'use strict';

const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { LILLE_STRIBE_6M, buildTimeline, computeYarnBudget } = require('../src/pattern');
const { REFERENCE_YARNS, createSeededStash, computeStashSummary } = require('../src/catalog');
const { NeuloaStore, DomainError } = require('../src/store');
const { createServer } = require('../src/server');

function makeTempDataFile(label) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), `neuloa-unit-${label}-`));
  return path.join(dir, 'workspace.json');
}

describe('Slice 01 — Raglan Engine & Yarn Budget (@item-01-001..@item-01-006)', () => {
  it('@item-01-001 generates exact 233 steps and milestone stitch counts', () => {
    const { steps, meta } = buildTimeline(LILLE_STRIBE_6M, 10, 2);
    assert.equal(steps.length, 233);
    assert.equal(meta.totalSteps, 233);
    assert.equal(meta.totalStitches, 22124);

    // Phase 1 Neckband: steps 1..5, 82 sts, 2.5 mm
    for (let i = 0; i < 5; i++) {
      assert.equal(steps[i].section, 'neck');
      assert.equal(steps[i].activeSts, 82);
      assert.equal(steps[i].needleSize, '2.5 mm');
    }

    // Phase 2 Flat Keyhole Yoke: steps 6..21, 82 -> 138 sts across 7 increases
    assert.equal(steps[5].section, 'yokeFlat');
    assert.equal(steps[5].activeSts, 82);
    assert.equal(steps[20].section, 'yokeFlat');
    assert.equal(steps[20].activeSts, 138);
    assert.equal(steps[20].breakdown.incCount, 7);

    // Phase 3 Round Yoke: steps 22..46, join on 22 -> 242 sts across 20 total increases
    assert.equal(steps[21].section, 'yokeRound');
    assert.match(steps[21].instruction, /Join in the round/i);
    assert.equal(steps[45].section, 'yokeRound');
    assert.equal(steps[45].activeSts, 242);
    assert.equal(steps[45].breakdown.incCount, 20);
    assert.deepEqual(
      [steps[45].breakdown.rBack, steps[45].breakdown.rSleeve, steps[45].breakdown.front, steps[45].breakdown.lSleeve, steps[45].breakdown.lBack],
      [35, 51, 70, 51, 35]
    );

    // Phase 4 Body: steps 47..102, 146 body sts, 51 held per sleeve, 3 CO per side
    assert.equal(steps[46].section, 'body');
    assert.equal(steps[46].activeSts, 146);
    assert.equal(steps[46].breakdown.heldSleeve, 51);
    assert.equal(steps[46].breakdown.underarmCO, 3);
    assert.equal(steps[101].section, 'body');

    // Phase 5 Rolled Hem: steps 103..107, 132 sts, 2.5 mm
    assert.equal(steps[102].section, 'hem');
    assert.equal(steps[102].activeSts, 132);
    assert.equal(steps[102].needleSize, '2.5 mm');
    assert.equal(steps[106].section, 'hem');

    // Phase 6 Left Sleeve: steps 108..165 (55 -> 47 sts, 4 decreases) + Left Cuff 166..170 (40 sts)
    assert.equal(steps[107].section, 'leftSleeve');
    assert.equal(steps[107].activeSts, 55);
    assert.match(steps[107].sectionTitle, /^Phase 6/);
    assert.equal(steps[164].section, 'leftSleeve');
    assert.equal(steps[164].activeSts, 47);
    assert.equal(steps[164].breakdown.decCount, 4);
    assert.equal(steps[165].section, 'leftCuff');
    assert.equal(steps[165].activeSts, 40);
    assert.match(steps[165].sectionTitle, /^Phase 6/);
    assert.equal(steps[169].section, 'leftCuff');

    // Phase 7 Right Sleeve: steps 171..228 (55 -> 47) + Right Cuff 229..233 (40)
    assert.equal(steps[170].section, 'rightSleeve');
    assert.equal(steps[170].activeSts, 55);
    assert.match(steps[170].sectionTitle, /^Phase 7/);
    assert.equal(steps[227].section, 'rightSleeve');
    assert.equal(steps[227].activeSts, 47);
    assert.equal(steps[228].section, 'rightCuff');
    assert.equal(steps[228].activeSts, 40);
    assert.match(steps[228].sectionTitle, /^Phase 7/);
    assert.equal(steps[232].step, 233);
  });

  it('@item-01-002 step 6 raises color & needle alerts with EN/SE instructions and 5 yoke sections', () => {
    const { steps } = buildTimeline(LILLE_STRIBE_6M, 10, 2);
    const step6 = steps[5];
    assert.equal(step6.step, 6);
    assert.equal(step6.colorChange, true);
    assert.equal(step6.needleChange, true);
    assert.equal(step6.needleSize, '3 mm');
    assert.ok(step6.instruction.length > 10);
    assert.ok(step6.swedish.length > 10);
    assert.deepEqual(
      [step6.breakdown.rBack, step6.breakdown.rSleeve, step6.breakdown.front, step6.breakdown.lSleeve, step6.breakdown.lBack],
      [15, 11, 30, 11, 15]
    );
  });

  it('@item-01-003 & @item-01-004 stripe rhythm sleeve alignment and clean-ending validation', () => {
    const t10 = buildTimeline(LILLE_STRIBE_6M, 10, 2);
    assert.equal(t10.meta.yokeStripes, 3);
    assert.equal(t10.meta.bodyStripes, 5);
    assert.equal(t10.meta.sleeveStripes, 5);
    assert.equal(t10.meta.cleanEnding.bodyClean, true);
    assert.equal(t10.meta.cleanEnding.sleevesClean, true);

    const t6 = buildTimeline(LILLE_STRIBE_6M, 6, 2);
    assert.notEqual(t6.meta.bodyStripes, t10.meta.bodyStripes);
    assert.equal(t6.steps[107].role, t6.steps[46].role);
    assert.equal(t6.steps[170].role, t6.steps[46].role);
    assert.equal(t6.steps[107].stripeCyclePos, t6.steps[46].stripeCyclePos);
    assert.equal(t6.steps[170].stripeCyclePos, t6.steps[46].stripeCyclePos);

    const t8 = buildTimeline(LILLE_STRIBE_6M, 8, 2);
    assert.equal(t8.meta.cleanEnding.bodyClean, true);
    assert.equal(t8.meta.cleanEnding.sleevesClean, false);
  });

  it('@item-01-005 & @item-01-006 exact stitch-summed yarn budget and Pass/Tight/Short tiers', () => {
    const { steps } = buildTimeline(LILLE_STRIBE_6M, 10, 2);
    const budget = computeYarnBudget(steps, { main: 80, stripe: 13.5, trim: 10 }, null, null);
    assert.equal(budget.defaultMetersPerGram, 4.2);
    assert.equal(budget.totalStitches, 22124);
    assert.equal(budget.totalGrams, 81.5);

    assert.equal(budget.roles.main.stitches, 17154);
    assert.equal(budget.roles.main.metersRounded, 266);
    assert.equal(budget.roles.main.grams, 63.3);
    assert.equal(budget.roles.main.safeNeedGrams, 69.6);
    assert.equal(budget.roles.main.status, 'pass');

    assert.equal(budget.roles.stripe.stitches, 3500);
    assert.equal(budget.roles.stripe.metersRounded, 54);
    assert.equal(budget.roles.stripe.grams, 12.9);
    assert.equal(budget.roles.stripe.safeNeedGrams, 14.2);
    assert.equal(budget.roles.stripe.status, 'tight');

    assert.equal(budget.roles.trim.stitches, 1470);
    assert.equal(budget.roles.trim.metersRounded, 22);
    assert.equal(budget.roles.trim.grams, 5.3);
    assert.equal(budget.roles.trim.safeNeedGrams, 5.8);
    assert.equal(budget.roles.trim.status, 'pass');

    const budgetZeroTrim = computeYarnBudget(steps, { main: 80, stripe: 13.5, trim: 0 }, null, null);
    assert.equal(budgetZeroTrim.roles.trim.status, 'short');
    assert.equal(budgetZeroTrim.roles.trim.deficitGrams, 5.3);
    assert.equal(budgetZeroTrim.roles.trim.coveragePct, 0);
  });
});

describe('Slice 02 — Stash Corpus, Role Linking, Store Validation & Snapshots (@item-02-001..@item-02-006)', () => {
  it('@item-02-001 seeded 36-entry / 39-skein corpus and 7 Nordic reference yarns', () => {
    assert.equal(REFERENCE_YARNS.length, 7);
    const seeded = createSeededStash();
    const summary = computeStashSummary(seeded);
    assert.equal(summary.totalEntries, 36);
    assert.equal(summary.totalSkeins, 39);
    assert.equal(summary.confirmed, 5);
    assert.equal(summary.partial, 2);
    assert.equal(summary.obscured, 5);
    assert.equal(summary.unlabeled, 24);

    const obscuredIds = seeded.filter(e => e.confidence === 'obscured').map(e => e.id);
    assert.deepEqual(obscuredIds, ['YRN-12', 'YRN-19', 'YRN-24', 'YRN-29', 'YRN-31']);
  });

  it('@item-02-002 add unlabeled yarn, identify obscured YRN-12, persist across reloads, reject invalid inputs', () => {
    const file = makeTempDataFile('stash-crud');
    const store = new NeuloaStore(file);

    const added = store.addStashEntry({
      color: 'Oatmeal heather',
      textureWeight: 'Smooth / Fingering',
      location: 'Basket - Sofa',
      quantity: 2
    });
    assert.equal(added.entry.id, 'YRN-37');
    assert.equal(added.entry.confidence, 'unlabeled');
    assert.equal(added.stashInventory.summary.totalEntries, 37);
    assert.equal(added.stashInventory.summary.totalSkeins, 41);

    const updated = store.updateStashEntry({
      id: 'YRN-12',
      referenceId: 'DROPS Karisma (Uni Colour)',
      knownGrams: 50
    });
    assert.equal(updated.entry.confidence, 'confirmed');
    assert.equal(updated.entry.metersPerGram, 2.0);
    assert.equal(updated.entry.gaugeLabel, '21 sts x 28 rows');
    assert.equal(updated.stashInventory.summary.confirmed, 6);
    assert.equal(updated.stashInventory.summary.obscured, 4);

    assert.throws(() => store.addStashEntry({ color: 'Red', location: 'Box', quantity: -1 }), DomainError);
    assert.throws(() => store.updateStashEntry({ id: 'YRN-12', knownGrams: -5 }), DomainError);

    // Reload from disk
    const reloaded = new NeuloaStore(file);
    const inv = reloaded.getStashInventory();
    assert.equal(inv.summary.totalEntries, 37);
    assert.equal(inv.summary.confirmed, 6);
    assert.equal(inv.entries.find(e => e.id === 'YRN-37').color, 'Oatmeal heather');
    assert.equal(inv.entries.find(e => e.id === 'YRN-12').metersPerGram, 2.0);
  });

  it('@item-02-003 & @item-02-004 role-to-stash linking meterage, gauge match/mismatch, and unweighed fallback', () => {
    const file = makeTempDataFile('role-links');
    const store = new NeuloaStore(file);

    // Link YRN-05 (Sandnes Garn Sunday 4.70 m/g, 28 sts / 3.0 mm) to Stripe
    let res = store.linkRoleToStash('stripe', 'YRN-05');
    assert.equal(res.state.budget.roles.stripe.linkedEntryId, 'YRN-05');
    assert.equal(res.state.budget.roles.stripe.metersPerGram, 4.7);
    assert.equal(res.state.budget.roles.stripe.onHandGrams, 50);
    assert.equal(res.state.budget.roles.stripe.gauge.status, 'match');

    // Link YRN-02 (DROPS Karisma 2.00 m/g, 21 sts / 4.0 mm) to Trim
    res = store.linkRoleToStash('trim', 'YRN-02');
    assert.equal(res.state.budget.roles.trim.linkedEntryId, 'YRN-02');
    assert.equal(res.state.budget.roles.trim.metersPerGram, 2.0);
    assert.equal(res.state.budget.roles.trim.grams, 11.0); // 22.05 / 2.00 = 11.025 -> 11.0
    assert.equal(res.state.budget.roles.trim.gauge.status, 'mismatch');

    // Link unlabeled unweighed YRN-16 to Main -> preserves manual 80 g, 4.2 m/g fallback, weightUnverified
    res = store.linkRoleToStash('main', 'YRN-16');
    assert.equal(res.state.budget.roles.main.linkedEntryId, 'YRN-16');
    assert.equal(res.state.budget.roles.main.onHandGrams, 80);
    assert.equal(res.state.budget.roles.main.metersPerGram, 4.2);
    assert.equal(res.state.budget.roles.main.weightUnverified, true);
    assert.equal(res.state.budget.roles.main.meterageFallback, true);

    // Unlink YRN-16
    res = store.linkRoleToStash('main', null);
    assert.equal(res.state.budget.roles.main.linkedEntryId, null);
    assert.equal(res.state.budget.roles.main.metersPerGram, 4.2);
  });

  it('@item-02-005 & @item-02-006 atomic snapshot export/import and corruption refusal', () => {
    const file = makeTempDataFile('snapshot');
    const store = new NeuloaStore(file);

    store.toggleLock(false);
    store.jumpToStep(18, true, 'section');
    store.setStripeRhythm(8, 2);
    store.linkRoleToStash('stripe', 'YRN-05');
    store.addStashEntry({ color: 'Sage', textureWeight: 'Fingering', location: 'Shelf', quantity: 1 });

    const snap = store.exportSnapshot();

    // Mutate workspace
    store.jumpToStep(50, true, 'section');
    store.setStripeRhythm(10, 2);
    store.linkRoleToStash('stripe', null);
    store.updateStashEntry({ id: 'YRN-37', location: 'Changed' });

    // Reject corrupted snapshot without modifying state
    assert.throws(() => store.importSnapshot({ format: 'wrong', formatVersion: 99 }), DomainError);
    assert.equal(store.getState().session.currentStep, 50);

    // Restore valid snapshot atomically
    const restored = store.importSnapshot(snap);
    assert.equal(restored.state.session.currentStep, 18);
    assert.equal(restored.state.session.mainRows, 8);
    assert.equal(restored.state.roleLinks.stripe, 'YRN-05');
    assert.equal(restored.stashInventory.entries.find(e => e.id === 'YRN-37').location, 'Shelf');

    // Reload verifies persistence
    const reloaded = new NeuloaStore(file);
    assert.equal(reloaded.getState().session.currentStep, 18);
    assert.equal(reloaded.getState().roleLinks.stripe, 'YRN-05');
  });

  it('HTTP server serves offline favicon.ico, validates bounds, and merges partial P8 gram edits cleanly', async () => {
    const file = makeTempDataFile('http');
    const { server } = createServer({ dataFilePath: file });
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const { port } = server.address();
    const base = `http://127.0.0.1:${port}`;

    try {
      const fav = await fetch(`${base}/favicon.ico`);
      assert.equal(fav.status, 200);
      assert.equal(fav.headers.get('content-type'), 'image/x-icon');
      const favBuf = Buffer.from(await fav.arrayBuffer());
      assert.ok(favBuf.length > 64);
      assert.equal(favBuf.readUInt16LE(2), 1); // ICO type

      // Rapid parallel partial gram edits across Main, Stripe, Trim (P8)
      const [r1, r2, r3] = await Promise.all([
        fetch(`${base}/api/stash`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ main: 71.5 }) }),
        fetch(`${base}/api/stash`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ stripe: 13.5 }) }),
        fetch(`${base}/api/stash`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ trim: 9.2 }) })
      ]);
      assert.equal(r1.status, 200);
      assert.equal(r2.status, 200);
      assert.equal(r3.status, 200);

      const finalState = await (await fetch(`${base}/api/state`)).json();
      assert.deepEqual(finalState.session.onHand, { main: 71.5, stripe: 13.5, trim: 9.2 });

      // Invalid bounds rejected safely (@item-01-011)
      const badStripe = await fetch(`${base}/api/stripes`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mainRows: 10, stripeRows: 0 })
      });
      assert.equal(badStripe.status, 409); // Locked in Active Mode
      await fetch(`${base}/api/mode`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mode: 'planning' }) });
      const badStripe2 = await fetch(`${base}/api/stripes`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mainRows: 10, stripeRows: 0 })
      });
      assert.equal(badStripe2.status, 400);

      await fetch(`${base}/api/lock`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ locked: false }) });
      const badJump = await fetch(`${base}/api/jump`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ step: 999 })
      });
      assert.equal(badJump.status, 400);

      const badGram = await fetch(`${base}/api/stash`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ main: -5 })
      });
      assert.equal(badGram.status, 400);

      // Corrupted snapshot rejected cleanly
      const badSnap = await fetch(`${base}/api/snapshot/import`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{not-valid-json'
      });
      assert.equal(badSnap.status, 400);
    } finally {
      server.close();
    }
  });
});
