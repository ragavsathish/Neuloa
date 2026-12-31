import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createServer } = require('../src/server.js');
const { WorkspaceStore } = require('../src/store.js');

async function startTempServer(dataFile) {
  const { server, store } = createServer({ dataFile });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  return {
    server,
    store,
    baseUrl,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

async function getJson(baseUrl, p) {
  const res = await fetch(`${baseUrl}${p}`);
  return { status: res.status, data: await res.json() };
}

async function postJson(baseUrl, p, body) {
  const res = await fetch(`${baseUrl}${p}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  return { status: res.status, data: await res.json() };
}

test('Slice 01 (@item-01-001 to @item-01-005): Lille Stribe 6m 233 steps, milestones, bilingual step 6, stripe alignment, clean endings, and exact 4.2 m/g yarn budget', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'neuloa-s1-'));
  const dataFile = path.join(tmpDir, 'ws.json');
  const app = await startTempServer(dataFile);
  try {
    // Offline favicon
    const fav = await fetch(`${app.baseUrl}/favicon.ico`);
    assert.equal(fav.status, 200);
    assert.ok((await fav.arrayBuffer()).byteLength > 100);

    const { status, data: state } = await getJson(app.baseUrl, '/api/state');
    assert.equal(status, 200);
    assert.equal(state.totalSteps, 233);
    assert.equal(state.totalStitches, 22124);
    assert.equal(state.locked, true);
    assert.equal(state.mode, 'active');

    const { data: stepsRes } = await getJson(app.baseUrl, '/api/steps');
    const steps = stepsRes.steps;
    assert.equal(steps.length, 233);

    // @item-01-001 milestones
    assert.equal(steps[0].section, 'neck');
    assert.equal(steps[4].section, 'neck');
    assert.equal(steps[0].activeSts, 82);
    assert.equal(steps[0].needleSize, '2.5 mm');

    assert.equal(steps[5].section, 'yokeFlat'); // step 6
    assert.equal(steps[20].section, 'yokeFlat'); // step 21
    assert.equal(steps[20].activeSts, 138);

    assert.equal(steps[21].section, 'yokeRound'); // step 22 joins in round
    assert.match(steps[21].instruction, /Join in the round/i);
    assert.equal(steps[45].section, 'yokeRound'); // step 46
    assert.equal(steps[45].activeSts, 242);

    assert.equal(steps[46].section, 'body'); // step 47 underarm split
    assert.equal(steps[46].activeSts, 146);
    assert.equal(steps[101].section, 'body'); // step 102

    assert.equal(steps[102].section, 'hem'); // step 103
    assert.equal(steps[106].section, 'hem'); // step 107
    assert.equal(steps[102].activeSts, 132);
    assert.equal(steps[102].needleSize, '2.5 mm');

    assert.equal(steps[107].section, 'leftSleeve'); // step 108
    assert.equal(steps[107].activeSts, 55);
    assert.equal(steps[164].section, 'leftSleeve'); // step 165
    assert.equal(steps[164].activeSts, 47);
    assert.equal(steps[165].section, 'leftCuff'); // step 166
    assert.equal(steps[169].section, 'leftCuff'); // step 170
    assert.equal(steps[165].activeSts, 40);

    assert.equal(steps[170].section, 'rightSleeve'); // step 171
    assert.equal(steps[170].activeSts, 55);
    assert.equal(steps[227].section, 'rightSleeve'); // step 228
    assert.equal(steps[227].activeSts, 47);
    assert.equal(steps[228].section, 'rightCuff'); // step 229
    assert.equal(steps[232].section, 'rightCuff'); // step 233
    assert.equal(steps[228].activeSts, 40);

    // @item-01-002 step 6 alerts + EN/SE + 5 yoke sections
    const s6 = steps[5];
    assert.equal(s6.colorChange, true);
    assert.equal(s6.needleChange, true);
    assert.equal(s6.needleSize, '3 mm');
    assert.ok(s6.instruction.length > 10 && s6.swedish.length > 10);
    assert.deepEqual(
      { rBack: s6.breakdown.rBack, rSleeve: s6.breakdown.rSleeve, front: s6.breakdown.front, lSleeve: s6.breakdown.lSleeve, lBack: s6.breakdown.lBack },
      { rBack: 15, rSleeve: 11, front: 30, lSleeve: 11, lBack: 15 }
    );

    // @item-01-005 exact 10/2 yarn budget
    const b = state.budget;
    assert.equal(b.defaultCalibrationMpg, 4.2);
    assert.equal(b.roles.main.sts, 17154);
    assert.equal(b.roles.main.meters, 266);
    assert.equal(b.roles.main.grams, 63.3);
    assert.equal(b.roles.main.safeNeed, 69.6);
    assert.equal(b.roles.stripe.sts, 3500);
    assert.equal(b.roles.stripe.meters, 54);
    assert.equal(b.roles.stripe.grams, 12.9);
    assert.equal(b.roles.stripe.safeNeed, 14.2);
    assert.equal(b.roles.trim.sts, 1470);
    assert.equal(b.roles.trim.meters, 22);
    assert.equal(b.roles.trim.grams, 5.3);
    assert.equal(b.roles.trim.safeNeed, 5.8);
    assert.equal(b.totalSts, 22124);
    assert.equal(b.totalGrams, 81.5);

    // @item-01-004 clean ending at 10/2 (Pass both)
    assert.equal(state.cleanEnding.bodyClean, true);
    assert.equal(state.cleanEnding.sleeveClean, true);

    // Switch to Planning Mode to edit stripes cleanly
    await postJson(app.baseUrl, '/api/mode', { mode: 'planning' });

    // @item-01-003 6/2 stripe alignment between body rnd 1 (step 47) and sleeves (steps 108 & 171)
    const r62 = await postJson(app.baseUrl, '/api/stripes', { mainRows: 6, stripeRows: 2 });
    assert.equal(r62.status, 200);
    const { data: steps62 } = await getJson(app.baseUrl, '/api/steps');
    assert.equal(steps62.steps[107].colorKey, steps62.steps[46].colorKey);
    assert.equal(steps62.steps[107].stripeCyclePos, steps62.steps[46].stripeCyclePos);
    assert.equal(steps62.steps[170].colorKey, steps62.steps[46].colorKey);
    assert.equal(steps62.steps[170].stripeCyclePos, steps62.steps[46].stripeCyclePos);

    // @item-01-004 8/2 sleeve clean-ending warning
    const r82 = await postJson(app.baseUrl, '/api/stripes', { mainRows: 8, stripeRows: 2 });
    assert.equal(r82.data.state.cleanEnding.bodyClean, true);
    assert.equal(r82.data.state.cleanEnding.sleeveClean, false);
    assert.equal(r82.data.state.cleanEnding.sleeveEndsOn, 'stripe');
  } finally {
    await app.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Slice 01 (@item-01-006 to @item-01-011): Pass/Tight/Short, lock, guarded Reset/Undo, persistence & invalid bounds', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'neuloa-s1b-'));
  const dataFile = path.join(tmpDir, 'ws.json');
  let app = await startTempServer(dataFile);
  try {
    // @item-01-006 Pass / Tight / Short
    let r = await postJson(app.baseUrl, '/api/stash', { main: 80, stripe: 13.5, trim: 10 });
    assert.equal(r.data.state.budget.roles.main.status, 'pass');
    assert.equal(r.data.state.budget.roles.stripe.status, 'tight');
    assert.equal(r.data.state.budget.roles.trim.status, 'pass');

    r = await postJson(app.baseUrl, '/api/stash', { trim: 0 });
    assert.equal(r.data.state.budget.roles.trim.status, 'short');
    assert.equal(r.data.state.budget.roles.trim.deficitGrams, 5.3);
    assert.equal(r.data.state.budget.roles.trim.coveragePercent, 0);

    // @item-01-008 Locked refuses jump & stripes in Active mode, allows +1/-1
    assert.equal((await postJson(app.baseUrl, '/api/jump', { step: 47 })).status, 409);
    assert.equal((await postJson(app.baseUrl, '/api/stripes', { mainRows: 6, stripeRows: 2 })).status, 409);
    const s2 = await postJson(app.baseUrl, '/api/step', { delta: 1 });
    assert.equal(s2.data.state.currentStep, 2);

    // @item-01-009 Unlock, jump to 47, Reset requires confirmation, confirmed Reset allows Undo back to 47
    await postJson(app.baseUrl, '/api/lock', { locked: false });
    await postJson(app.baseUrl, '/api/jump', { step: 47, source: 'section' });
    const unconfirmedReset = await postJson(app.baseUrl, '/api/jump', { step: 1, source: 'reset' });
    assert.equal(unconfirmedReset.status, 400);
    assert.equal((await getJson(app.baseUrl, '/api/state')).data.currentStep, 47);

    await postJson(app.baseUrl, '/api/jump', { step: 1, source: 'reset', confirmed: true });
    assert.equal((await getJson(app.baseUrl, '/api/state')).data.currentStep, 1);
    const undone = await postJson(app.baseUrl, '/api/undo', {});
    assert.equal(undone.data.state.currentStep, 47);

    // @item-01-011 Reject out-of-range inputs & verify persistence across restart
    assert.equal((await postJson(app.baseUrl, '/api/stripes', { mainRows: 0, stripeRows: 2 })).status, 400);
    assert.equal((await postJson(app.baseUrl, '/api/stash', { main: -10 })).status, 400);
    const clampedJump = await postJson(app.baseUrl, '/api/jump', { step: 999, source: 'scrubber', confirmed: true });
    assert.equal(clampedJump.data.state.currentStep, 233);

    await postJson(app.baseUrl, '/api/jump', { step: 12, source: 'section' });
    await postJson(app.baseUrl, '/api/stripes', { mainRows: 8, stripeRows: 2 });
    await postJson(app.baseUrl, '/api/stash', { main: 75 });
    await app.close();

    // Reload fresh server instance on same dataFile
    app = await startTempServer(dataFile);
    const reloaded = (await getJson(app.baseUrl, '/api/state')).data;
    assert.equal(reloaded.currentStep, 12);
    assert.equal(reloaded.mainRows, 8);
    assert.equal(reloaded.stripeRows, 2);
    assert.equal(reloaded.onHand.main, 75);
  } finally {
    await app.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Slice 02 (@item-02-001 to @item-02-006): 36-entry stash, YRN-37 add, YRN-12 identify, role linking, and v1/v2 atomic snapshots', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'neuloa-s2-'));
  const dataFile = path.join(tmpDir, 'ws.json');
  const app = await startTempServer(dataFile);
  try {
    // @item-02-001 exact seeded counts
    const stash = (await getJson(app.baseUrl, '/api/stash-inventory')).data;
    assert.equal(stash.summary.totalEntries, 36);
    assert.equal(stash.summary.totalSkeins, 39);
    assert.equal(stash.summary.confirmed, 5);
    assert.equal(stash.summary.partial, 2);
    assert.equal(stash.summary.obscured, 5);
    assert.equal(stash.summary.unlabeled, 24);
    assert.equal(stash.referenceCatalog.length, 7);
    const obscuredIds = stash.entries.filter((e) => e.confidence === 'obscured').map((e) => e.id);
    assert.deepEqual(obscuredIds, ['YRN-12', 'YRN-19', 'YRN-24', 'YRN-29', 'YRN-31']);

    // @item-02-002 Add YRN-37, identify YRN-12 as DROPS Karisma, reject negative values
    const added = await postJson(app.baseUrl, '/api/stash-inventory', {
      color: 'Oatmeal heather',
      textureWeight: 'Smooth / Fingering',
      location: 'Basket - Sofa',
      quantity: 2
    });
    assert.equal(added.status, 201);
    assert.equal(added.data.entry.id, 'YRN-37');
    assert.equal(added.data.summary.totalEntries, 37);
    assert.equal(added.data.summary.totalSkeins, 41);

    const identified = await postJson(app.baseUrl, '/api/stash-inventory/update', {
      id: 'YRN-12',
      referenceId: 'drops-karisma',
      knownGrams: 50
    });
    assert.equal(identified.status, 200);
    assert.equal(identified.data.entry.confidence, 'confirmed');
    assert.equal(identified.data.entry.metersPerGram, 2.0);
    assert.equal(identified.data.entry.gaugeText, '21 sts x 28 rows');
    assert.equal(identified.data.summary.confirmed, 6);
    assert.equal(identified.data.summary.obscured, 4);

    assert.equal((await postJson(app.baseUrl, '/api/stash-inventory', { color: 'Red', textureWeight: 'Smooth', location: 'Box', quantity: -1 })).status, 400);
    assert.equal((await postJson(app.baseUrl, '/api/stash-inventory/update', { id: 'YRN-12', knownGrams: -5 })).status, 400);

    // @item-02-003 Verified links YRN-05 (match, 4.70 m/g) & YRN-02 (mismatch, 2.00 m/g)
    const link5 = await postJson(app.baseUrl, '/api/role-link', { role: 'stripe', entryId: 'YRN-05' });
    assert.equal(link5.data.state.budget.roles.stripe.metersPerGram, 4.7);
    assert.equal(link5.data.state.budget.roles.stripe.onHand, 50);
    assert.equal(link5.data.state.budget.roles.stripe.gaugeStatus, 'match');

    const link2 = await postJson(app.baseUrl, '/api/role-link', { role: 'trim', entryId: 'YRN-02' });
    assert.equal(link2.data.state.budget.roles.trim.metersPerGram, 2.0);
    assert.equal(link2.data.state.budget.roles.trim.gaugeStatus, 'mismatch');
    assert.match(link2.data.state.budget.roles.trim.gaugeNote, /21 sts.*28 sts/);

    // @item-02-004 Unlabeled YRN-16 warns unverified, falls back to 4.2 m/g, unlinks cleanly
    const link16 = await postJson(app.baseUrl, '/api/role-link', { role: 'main', entryId: 'YRN-16' });
    assert.equal(link16.data.state.budget.roles.main.weightUnverified, true);
    assert.equal(link16.data.state.budget.roles.main.meterageFallback, true);
    assert.equal(link16.data.state.budget.roles.main.metersPerGram, 4.2);
    const unlink16 = await postJson(app.baseUrl, '/api/role-link', { role: 'main', entryId: null });
    assert.equal(unlink16.data.state.budget.roles.main.linkedEntryId, null);

    // @item-02-005 & @item-02-006 Snapshot export, mutate, invalid import refusal, valid import restore
    await postJson(app.baseUrl, '/api/lock', { locked: false });
    await postJson(app.baseUrl, '/api/jump', { step: 18, source: 'section' });
    await postJson(app.baseUrl, '/api/stripes', { mainRows: 8, stripeRows: 2 });
    const snap = (await getJson(app.baseUrl, '/api/snapshot')).data;

    await postJson(app.baseUrl, '/api/jump', { step: 3, source: 'section' });
    await postJson(app.baseUrl, '/api/stripes', { mainRows: 10, stripeRows: 2 });

    // Invalid snapshot refused cleanly without changing state
    const bad = await postJson(app.baseUrl, '/api/snapshot/import', { format: 'wrong', version: 99 });
    assert.equal(bad.status, 400);
    assert.equal((await getJson(app.baseUrl, '/api/state')).data.currentStep, 3);

    // Valid snapshot restores step 18, 8/2 stripes, YRN-05 link, and YRN-37
    const restored = await postJson(app.baseUrl, '/api/snapshot/import', snap);
    assert.equal(restored.status, 200);
    assert.equal(restored.data.state.currentStep, 18);
    assert.equal(restored.data.state.mainRows, 8);
    assert.equal(restored.data.state.roleLinks.stripe, 'YRN-05');
    assert.ok(restored.data.stash.entries.some((e) => e.id === 'YRN-37'));

    // Backward-compatible Slice 02 v1 snapshot import
    const v1Snap = {
      format: 'neuloa-workspace-snapshot',
      version: 1,
      exportedAt: new Date().toISOString(),
      session: {
        mode: 'active',
        currentStep: 25,
        locked: true,
        mainRows: 6,
        stripeRows: 2,
        onHand: { main: 70, stripe: 18, trim: 12 },
        roleLinks: { main: null, stripe: 'YRN-05', trim: null }
      },
      stashEntries: snap.stashEntries
    };
    const v1Res = await postJson(app.baseUrl, '/api/snapshot/import', v1Snap);
    assert.equal(v1Res.status, 200);
    assert.equal(v1Res.data.state.currentStep, 25);
    assert.equal(v1Res.data.state.mainRows, 6);
    assert.equal(v1Res.data.state.activeProjectId, 'lille-stribe-6m');
  } finally {
    await app.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Slice 03 (@item-03-001 to @item-03-006): Multi-project switching, Parametric Raglan, Local Pattern Import, Discovery, Delete guard, and Multi-Project Snapshots', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'neuloa-s3-'));
  const dataFile = path.join(tmpDir, 'ws.json');
  const app = await startTempServer(dataFile);
  try {
    // @item-03-001 Pinned Lille Stribe 6m active
    const projs = (await getJson(app.baseUrl, '/api/projects')).data;
    assert.equal(projs.activeProjectId, 'lille-stribe-6m');
    assert.equal(projs.projects[0].title, 'Lille Stribe (6m)');
    assert.equal(projs.projects[0].totalSteps, 233);
    assert.equal(projs.projects[0].totalStitches, 22124);

    // Advance Lille Stribe to step 14
    await postJson(app.baseUrl, '/api/lock', { locked: false });
    await postJson(app.baseUrl, '/api/jump', { step: 14, source: 'section' });
    await postJson(app.baseUrl, '/api/lock', { locked: true });

    // @item-03-002 Create Parametric Raglan Adult M (21 sts x 28 rows, 4.0 mm, 8/2)
    const paramRes = await postJson(app.baseUrl, '/api/projects/parametric', {
      title: 'Nordic DK Raglan',
      sizePreset: 'adult_m',
      gaugeStsPer10cm: 21,
      gaugeRowsPer10cm: 28,
      needleMm: 4.0,
      mainRows: 8,
      stripeRows: 2
    });
    assert.equal(paramRes.status, 201);
    const dkId = paramRes.data.project.id;
    assert.ok(paramRes.data.state.totalSteps > 120);
    assert.equal(paramRes.data.state.budget.gaugeScaled, true);

    // Verify stitch conservation & +8 increases on parametric timeline
    const dkSteps = (await getJson(app.baseUrl, '/api/steps')).data.steps;
    const incSteps = dkSteps.filter((s) => s.section === 'yokeRound' && s.stitchDelta === 8);
    assert.ok(incSteps.length >= 6);
    for (const s of dkSteps) {
      assert.equal(s.inputSts + s.stitchDelta, s.activeSts);
    }

    // Refuse invalid zero/negative gauge or needle
    assert.equal((await postJson(app.baseUrl, '/api/projects/parametric', {
      title: 'Bad', sizePreset: 'adult_m', gaugeStsPer10cm: 0, gaugeRowsPer10cm: -4, needleMm: 0
    })).status, 400);

    // Advance Nordic DK Raglan to step 7 and switch back to Lille Stribe
    await postJson(app.baseUrl, '/api/lock', { locked: false });
    await postJson(app.baseUrl, '/api/jump', { step: 7, source: 'section' });
    await postJson(app.baseUrl, '/api/projects/select', { projectId: 'lille-stribe-6m' });
    assert.equal((await getJson(app.baseUrl, '/api/state')).data.currentStep, 14);
    assert.equal((await getJson(app.baseUrl, '/api/state')).data.locked, true);

    await postJson(app.baseUrl, '/api/projects/select', { projectId: dkId });
    assert.equal((await getJson(app.baseUrl, '/api/state')).data.currentStep, 7);

    // @item-03-003 Import DROPS 260-25 (110 steps) + reject invalid blank title / 0 sections
    const impDrops = await postJson(app.baseUrl, '/api/projects/import', {
      title: 'DROPS 260-25 Nordic Pullover',
      publisher: 'DROPS Design',
      sourceLink: 'https://www.garnstudio.com/pattern.php?id=12345&cid=19',
      yarnWeightGroup: 'Yarn Group B (DK)',
      gaugeStsPer10cm: 21,
      gaugeRowsPer10cm: 28,
      needleMm: 4.0,
      sections: [
        { name: 'Neckband', rowCount: 8, colorRole: 'trim', instructions: 'Work rib' },
        { name: 'Yoke', rowCount: 42, colorRole: 'main', instructions: 'Work Nordic yoke' },
        { name: 'Body', rowCount: 60, colorRole: 'main', instructions: 'Work straight' }
      ]
    });
    assert.equal(impDrops.status, 201);
    assert.equal(impDrops.data.state.totalSteps, 110);
    assert.equal((await postJson(app.baseUrl, '/api/projects/import', {
      title: '', publisher: 'DROPS Design', gaugeStsPer10cm: 21, gaugeRowsPer10cm: 28, needleMm: 4.0, sections: []
    })).status, 400);

    // @item-03-004 Import Sandnes Garn booklet (92 steps) + link YRN-05 gauge match at 28 sts / 3.0 mm
    const impSandnes = await postJson(app.baseUrl, '/api/projects/import', {
      title: 'Sandnes Sunday Baby Cardigan',
      publisher: 'Sandnes Garn',
      gaugeStsPer10cm: 28,
      gaugeRowsPer10cm: 36,
      needleMm: 3.0,
      prelinkStashEntryId: 'YRN-05',
      sections: [
        { name: 'Collar', rowCount: 6, colorRole: 'trim', instructions: 'Work garter collar' },
        { name: 'Raglan Yoke', rowCount: 36, colorRole: 'main', instructions: 'Work raglan increases' },
        { name: 'Body', rowCount: 50, colorRole: 'main', instructions: 'Knit body' }
      ]
    });
    assert.equal(impSandnes.status, 201);
    assert.equal(impSandnes.data.state.totalSteps, 92);
    assert.equal(impSandnes.data.state.budget.roles.main.linkedEntryId, 'YRN-05');
    assert.equal(impSandnes.data.state.budget.roles.main.metersPerGram, 4.7);
    assert.equal(impSandnes.data.state.budget.roles.main.gaugeStatus, 'match');

    // @item-03-005 Discovery for YRN-02 (DROPS Karisma, Yarn Group B, 21 sts / 4.0 mm)
    const disc = (await getJson(app.baseUrl, '/api/stash-inventory/YRN-02/discover')).data;
    assert.equal(disc.yarnGroup, 'B');
    const pubs = disc.catalogs.map((c) => c.publisher);
    for (const expected of ['DROPS Design', 'Novita', 'Filcolana', 'Järbo', 'House of Yarn', 'Ravelry']) {
      assert.ok(pubs.includes(expected), `Missing catalog ${expected}`);
    }
    assert.equal(disc.catalogs[0].publisher, 'DROPS Design');
    assert.equal(disc.launchDefaults.gaugeStsPer10cm, 21);
    assert.equal(disc.launchDefaults.needleMm, 4.0);
    assert.equal(disc.launchDefaults.prelinkStashEntryId, 'YRN-02');

    // @item-03-006 Delete protection + confirmation + multi-project snapshot restore
    assert.equal((await postJson(app.baseUrl, '/api/projects/delete', { projectId: 'lille-stribe-6m', confirmed: true })).status, 400);
    assert.equal((await postJson(app.baseUrl, '/api/projects/delete', { projectId: dkId, confirmed: false })).status, 400);

    await postJson(app.baseUrl, '/api/projects/select', { projectId: 'lille-stribe-6m' });
    const fullSnap = (await getJson(app.baseUrl, '/api/snapshot')).data;
    assert.equal(fullSnap.projects.length, 4);

    const delOk = await postJson(app.baseUrl, '/api/projects/delete', { projectId: dkId, confirmed: true });
    assert.equal(delOk.status, 200);
    assert.equal(delOk.data.projects.projects.length, 3);

    const restoreAll = await postJson(app.baseUrl, '/api/snapshot/import', fullSnap);
    assert.equal(restoreAll.status, 200);
    assert.equal(restoreAll.data.projects.projects.length, 4);
    assert.equal(restoreAll.data.state.activeProjectId, 'lille-stribe-6m');
    assert.equal(restoreAll.data.state.currentStep, 14);
    const dkRestored = restoreAll.data.projects.projects.find((p) => p.id === dkId);
    assert.equal(dkRestored.currentStep, 7);
  } finally {
    await app.close();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});
