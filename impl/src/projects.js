'use strict';

const { PARAMETRIC_SIZE_PRESETS, buildProjectTimeline, computeYarnBudget } = require('./pattern');
const { deriveEntryGrams } = require('./catalog');

const PATTERN_PUBLISHERS = [
  'DROPS Design',
  'Novita',
  'Filcolana',
  'Järbo',
  'House of Yarn',
  'Sandnes Garn',
  'Lankava',
  'Titityy',
  'Tin Can Knits',
  'Hobbii',
  'Purl Soho',
  'Knitty',
  'Personal Notes'
];

function createPinnedLilleStribeProject() {
  return {
    id: 'lille-stribe-6m',
    pinned: true,
    kind: 'pinned_preset',
    title: 'Lille Stribe (6m)',
    sizeLabel: '6m (68 cl)',
    publisher: 'Filcolana',
    sourceLink: 'https://en.filcolana.dk/free.html',
    yarnWeightGroup: 'Fingering (4-ply)',
    gaugeStsPer10cm: 28,
    gaugeRowsPer10cm: 36,
    needleMm: 3.0,
    edgeNeedleMm: 2.5,
    currentStep: 1,
    locked: true,
    mainRows: 10,
    stripeRows: 2,
    onHand: { main: 80, stripe: 20, trim: 15 },
    preLinkOnHand: { main: 80, stripe: 20, trim: 15 },
    roleLinks: { main: null, stripe: null, trim: null },
    lastUndoStep: null,
    createdAt: '2026-12-30T00:00:00.000Z'
  };
}

function slugifyProjectId(title, existingIds) {
  const base = String(title || 'project')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 36) || 'project';
  if (!existingIds.has(base)) return base;
  let n = 2;
  while (existingIds.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

function validateAndBuildParametricProject(body, existingProjects, stashEntries) {
  const title = String(body && body.title ? body.title : '').trim();
  const sizePreset = String(body && body.sizePreset ? body.sizePreset : 'adult_m').trim();
  const gaugeSts = Number(body && body.gaugeStsPer10cm);
  const gaugeRows = Number(body && body.gaugeRowsPer10cm);
  const needleMm = Number(body && body.needleMm);
  const edgeNeedleMm = body && body.edgeNeedleMm !== undefined && body.edgeNeedleMm !== '' && body.edgeNeedleMm !== null
    ? Number(body.edgeNeedleMm)
    : Math.max(1.5, Math.round((needleMm - 0.5) * 10) / 10);
  const mainRows = body && body.mainRows !== undefined && body.mainRows !== '' ? Number(body.mainRows) : 10;
  const stripeRows = body && body.stripeRows !== undefined && body.stripeRows !== '' ? Number(body.stripeRows) : 2;
  const prelinkId = body && body.prelinkStashEntryId ? String(body.prelinkStashEntryId).trim() : null;

  if (!title) {
    return { error: 'Enter a project title, positive stitch/row gauge (8-50 sts, 10-70 rows per 10 cm), and positive needle size (1.5-15 mm).' };
  }
  if (!PARAMETRIC_SIZE_PRESETS[sizePreset]) {
    return { error: `Unknown size preset "${sizePreset}". Choose 6m, 12m, 2y, adult_s, adult_m, or adult_l.` };
  }
  if (!Number.isFinite(gaugeSts) || gaugeSts < 8 || gaugeSts > 50) {
    return { error: 'Stitch gauge must be a positive number between 8 and 50 sts / 10 cm.' };
  }
  if (!Number.isFinite(gaugeRows) || gaugeRows < 10 || gaugeRows > 70) {
    return { error: 'Row gauge must be a positive number between 10 and 70 rows / 10 cm.' };
  }
  if (!Number.isFinite(needleMm) || needleMm < 1.5 || needleMm > 15) {
    return { error: 'Main needle size must be a positive number between 1.5 and 15 mm.' };
  }
  if (!Number.isFinite(edgeNeedleMm) || edgeNeedleMm < 1.5 || edgeNeedleMm > 15) {
    return { error: 'Edge needle size must be between 1.5 and 15 mm.' };
  }
  if (!Number.isInteger(mainRows) || mainRows < 2 || mainRows > 14) {
    return { error: 'Main stripe rows must be an integer between 2 and 14.' };
  }
  if (!Number.isInteger(stripeRows) || stripeRows < 1 || stripeRows > 6) {
    return { error: 'Contrast stripe rows must be an integer between 1 and 6.' };
  }

  let prelinkEntry = null;
  if (prelinkId) {
    prelinkEntry = (stashEntries || []).find((e) => e.id === prelinkId) || null;
    if (!prelinkEntry) {
      return { error: `Pre-linked stash yarn "${prelinkId}" was not found.` };
    }
  }

  const preset = PARAMETRIC_SIZE_PRESETS[sizePreset];
  const existingIds = new Set(existingProjects.map((p) => p.id));
  const id = slugifyProjectId(title, existingIds);

  const defaultMainOnHand = preset.chestCm >= 90 ? 400 : 120;
  const defaultStripeOnHand = preset.chestCm >= 90 ? 100 : 30;
  const defaultTrimOnHand = preset.chestCm >= 90 ? 50 : 20;

  const derivedMainGrams = prelinkEntry ? deriveEntryGrams(prelinkEntry) : null;
  const mainGrams = derivedMainGrams !== null ? derivedMainGrams : defaultMainOnHand;

  const project = {
    id,
    pinned: false,
    kind: 'parametric_raglan',
    title,
    sizeLabel: preset.label,
    publisher: 'Neuloa Parametric',
    sourceLink: '',
    yarnWeightGroup: `${gaugeSts} sts / ${needleMm} mm`,
    gaugeStsPer10cm: gaugeSts,
    gaugeRowsPer10cm: gaugeRows,
    needleMm,
    edgeNeedleMm,
    parametricConfig: {
      sizePreset,
      gaugeStsPer10cm: gaugeSts,
      gaugeRowsPer10cm: gaugeRows,
      needleMm,
      edgeNeedleMm
    },
    currentStep: 1,
    locked: true,
    mainRows,
    stripeRows,
    onHand: { main: mainGrams, stripe: defaultStripeOnHand, trim: defaultTrimOnHand },
    preLinkOnHand: { main: defaultMainOnHand, stripe: defaultStripeOnHand, trim: defaultTrimOnHand },
    roleLinks: { main: prelinkEntry ? prelinkEntry.id : null, stripe: null, trim: null },
    lastUndoStep: null,
    createdAt: new Date().toISOString()
  };

  return { project };
}

function validateAndBuildImportedProject(body, existingProjects, stashEntries) {
  const title = String(body && body.title ? body.title : '').trim();
  const publisher = String(body && body.publisher ? body.publisher : '').trim();
  const sourceLink = String(body && body.sourceLink ? body.sourceLink : '').trim();
  const yarnWeightGroup = String(body && body.yarnWeightGroup ? body.yarnWeightGroup : '').trim();
  const gaugeSts = Number(body && body.gaugeStsPer10cm);
  const gaugeRows = Number(body && body.gaugeRowsPer10cm);
  const needleMm = Number(body && body.needleMm);
  const prelinkId = body && body.prelinkStashEntryId ? String(body.prelinkStashEntryId).trim() : null;
  const rawSections = Array.isArray(body && body.sections) ? body.sections : [];

  if (!title) {
    return { error: 'Pattern title is required.' };
  }
  if (!publisher) {
    return { error: 'Publisher or source is required.' };
  }
  if (!Number.isFinite(gaugeSts) || gaugeSts <= 0 || gaugeSts > 60) {
    return { error: 'Stitch gauge must be a positive number (up to 60 sts / 10 cm).' };
  }
  if (!Number.isFinite(gaugeRows) || gaugeRows <= 0 || gaugeRows > 100) {
    return { error: 'Row gauge must be a positive number (up to 100 rows / 10 cm).' };
  }
  if (!Number.isFinite(needleMm) || needleMm <= 0 || needleMm > 25) {
    return { error: 'Needle size must be a positive number (up to 25 mm).' };
  }

  const sections = [];
  for (const s of rawSections) {
    if (!s || typeof s !== 'object') continue;
    const name = String(s.name || '').trim();
    const rowCount = Number(s.rowCount);
    if (!name || !Number.isInteger(rowCount) || rowCount < 1 || rowCount > 2000) {
      return { error: 'Every section must have a name and a positive integer row count (1–2000).' };
    }
    const stitchesPerRow = s.stitchesPerRow !== undefined && s.stitchesPerRow !== '' && s.stitchesPerRow !== null
      ? Number(s.stitchesPerRow)
      : null;
    if (stitchesPerRow !== null && (!Number.isFinite(stitchesPerRow) || stitchesPerRow <= 0)) {
      return { error: `Section "${name}" stitches per row must be positive when provided.` };
    }
    const colorRole = ['main', 'stripe', 'trim'].includes(s.colorRole) ? s.colorRole : 'main';
    const secNeedle = s.needleMm !== undefined && s.needleMm !== '' && s.needleMm !== null
      ? Number(s.needleMm)
      : null;
    if (secNeedle !== null && (!Number.isFinite(secNeedle) || secNeedle <= 0)) {
      return { error: `Section "${name}" needle size must be positive when provided.` };
    }
    sections.push({
      name,
      rowCount,
      stitchesPerRow,
      colorRole,
      needleMm: secNeedle,
      instructions: String(s.instructions || '').trim() || `Work ${name}.`
    });
  }

  if (sections.length === 0) {
    return { error: 'At least one ordered pattern section with a positive row count is required.' };
  }

  let prelinkEntry = null;
  if (prelinkId) {
    prelinkEntry = (stashEntries || []).find((e) => e.id === prelinkId) || null;
    if (!prelinkEntry) {
      return { error: `Pre-linked stash yarn "${prelinkId}" was not found.` };
    }
  }

  const existingIds = new Set(existingProjects.map((p) => p.id));
  const id = slugifyProjectId(title, existingIds);
  const derivedMainGrams = prelinkEntry ? deriveEntryGrams(prelinkEntry) : null;
  const mainGrams = derivedMainGrams !== null ? derivedMainGrams : 150;

  const project = {
    id,
    pinned: false,
    kind: 'imported_pattern',
    title,
    sizeLabel: yarnWeightGroup || 'Local Pattern',
    publisher,
    sourceLink,
    yarnWeightGroup: yarnWeightGroup || `${gaugeSts} sts / ${needleMm} mm`,
    gaugeStsPer10cm: gaugeSts,
    gaugeRowsPer10cm: gaugeRows,
    needleMm,
    edgeNeedleMm: Math.max(1.5, Math.round((needleMm - 0.5) * 10) / 10),
    importedSections: sections,
    currentStep: 1,
    locked: true,
    mainRows: 10,
    stripeRows: 2,
    onHand: { main: mainGrams, stripe: 50, trim: 25 },
    preLinkOnHand: { main: 150, stripe: 50, trim: 25 },
    roleLinks: { main: prelinkEntry ? prelinkEntry.id : null, stripe: null, trim: null },
    lastUndoStep: null,
    createdAt: new Date().toISOString()
  };

  return { project };
}

function summarizeProject(project, stashEntries, activeProjectId) {
  const tl = buildProjectTimeline(project);
  const totalSteps = tl.steps.length;
  const clampedStep = Math.max(1, Math.min(totalSteps, Number(project.currentStep) || 1));
  const progressPercent = totalSteps <= 1
    ? 100
    : Math.round(((clampedStep - 1) / (totalSteps - 1)) * 100);
  const budget = computeYarnBudget(project, tl.steps, stashEntries);

  return {
    id: project.id,
    pinned: Boolean(project.pinned),
    kind: project.kind,
    title: project.title,
    sizeLabel: project.sizeLabel,
    publisher: project.publisher,
    sourceLink: project.sourceLink || '',
    yarnWeightGroup: project.yarnWeightGroup || '',
    gaugeStsPer10cm: project.gaugeStsPer10cm,
    gaugeRowsPer10cm: project.gaugeRowsPer10cm,
    needleMm: project.needleMm,
    edgeNeedleMm: project.edgeNeedleMm,
    currentStep: clampedStep,
    totalSteps,
    totalStitches: budget.totalSts,
    totalGrams: budget.totalGrams,
    progressPercent,
    locked: Boolean(project.locked),
    mainRows: project.mainRows,
    stripeRows: project.stripeRows,
    roleLinks: { ...project.roleLinks },
    isActive: project.id === activeProjectId
  };
}

module.exports = {
  PATTERN_PUBLISHERS,
  createPinnedLilleStribeProject,
  validateAndBuildParametricProject,
  validateAndBuildImportedProject,
  summarizeProject
};
