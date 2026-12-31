'use strict';

const fs = require('fs');
const path = require('path');
const {
  NORDIC_REFERENCE_CATALOG,
  getReferenceById,
  resolveYarnSwatch,
  buildSeedStashEntries,
  computeStashSummary,
  deriveEntryGrams,
  discoverPatternsForYarn
} = require('./catalog');
const {
  PARAMETRIC_SIZE_PRESETS,
  buildProjectTimeline,
  computeYarnBudget
} = require('./pattern');
const {
  PATTERN_PUBLISHERS,
  createPinnedLilleStribeProject,
  validateAndBuildParametricProject,
  validateAndBuildImportedProject,
  summarizeProject
} = require('./projects');

const VALID_MODES = new Set(['active', 'planning', 'stash', 'projects']);
const VALID_CONFIDENCE = new Set(['confirmed', 'partial', 'obscured', 'unlabeled']);
const VALID_ROLES = new Set(['main', 'stripe', 'trim']);

function clampInt(val, min, max, fallback) {
  const n = Math.round(Number(val));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampNonNeg(val, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n * 10) / 10;
}

function normalizeStashEntry(raw) {
  const swatch = resolveYarnSwatch(raw.color, raw.textureWeight);
  return {
    id: String(raw.id),
    confidence: VALID_CONFIDENCE.has(raw.confidence) ? raw.confidence : 'unlabeled',
    brand: String(raw.brand || 'Unlabeled'),
    yarnLine: String(raw.yarnLine || 'Unknown'),
    color: String(raw.color || 'Unknown'),
    textureWeight: String(raw.textureWeight || 'Smooth'),
    fiberContent: String(raw.fiberContent || 'Unknown'),
    weightLengthText: String(raw.weightLengthText || '—'),
    skeinGrams: raw.skeinGrams !== null && raw.skeinGrams !== undefined && Number.isFinite(Number(raw.skeinGrams)) ? Number(raw.skeinGrams) : null,
    skeinMeters: raw.skeinMeters !== null && raw.skeinMeters !== undefined && Number.isFinite(Number(raw.skeinMeters)) ? Number(raw.skeinMeters) : null,
    metersPerGram: raw.metersPerGram !== null && raw.metersPerGram !== undefined && Number.isFinite(Number(raw.metersPerGram)) ? Number(raw.metersPerGram) : null,
    knownGrams: raw.knownGrams !== null && raw.knownGrams !== undefined && Number.isFinite(Number(raw.knownGrams)) && Number(raw.knownGrams) >= 0 ? Math.round(Number(raw.knownGrams) * 10) / 10 : null,
    needleMm: raw.needleMm !== null && raw.needleMm !== undefined && Number.isFinite(Number(raw.needleMm)) ? Number(raw.needleMm) : null,
    needleText: String(raw.needleText || '—'),
    gaugeSts: raw.gaugeSts !== null && raw.gaugeSts !== undefined && Number.isFinite(Number(raw.gaugeSts)) ? Number(raw.gaugeSts) : null,
    gaugeRows: raw.gaugeRows !== null && raw.gaugeRows !== undefined && Number.isFinite(Number(raw.gaugeRows)) ? Number(raw.gaugeRows) : null,
    gaugeText: String(raw.gaugeText || '—'),
    careInstructions: String(raw.careInstructions || '—'),
    quantity: Number.isFinite(Number(raw.quantity)) && Number(raw.quantity) > 0 ? Math.round(Number(raw.quantity) * 100) / 100 : 1,
    location: String(raw.location || 'Unspecified'),
    productUrl: String(raw.productUrl || ''),
    retailerUrl: String(raw.retailerUrl || ''),
    notes: String(raw.notes || ''),
    referenceId: raw.referenceId || null,
    swatchHex: swatch.hex,
    swatchRim: swatch.rim,
    isFuzzy: swatch.isFuzzy
  };
}

function normalizeProject(raw, validStashIds) {
  const isPinned = raw.id === 'lille-stribe-6m' || Boolean(raw.pinned);
  const base = isPinned ? createPinnedLilleStribeProject() : {};
  const kind = isPinned ? 'pinned_preset' : (raw.kind === 'parametric_raglan' ? 'parametric_raglan' : 'imported_pattern');

  const proj = {
    ...base,
    id: isPinned ? 'lille-stribe-6m' : String(raw.id),
    pinned: isPinned,
    kind,
    title: isPinned ? 'Lille Stribe (6m)' : String(raw.title || 'Untitled Project').trim(),
    sizeLabel: String(raw.sizeLabel || base.sizeLabel || 'Custom'),
    publisher: String(raw.publisher || base.publisher || 'Personal Notes'),
    sourceLink: String(raw.sourceLink || base.sourceLink || ''),
    yarnWeightGroup: String(raw.yarnWeightGroup || base.yarnWeightGroup || ''),
    gaugeStsPer10cm: Number.isFinite(Number(raw.gaugeStsPer10cm)) && Number(raw.gaugeStsPer10cm) > 0 ? Number(raw.gaugeStsPer10cm) : (base.gaugeStsPer10cm || 28),
    gaugeRowsPer10cm: Number.isFinite(Number(raw.gaugeRowsPer10cm)) && Number(raw.gaugeRowsPer10cm) > 0 ? Number(raw.gaugeRowsPer10cm) : (base.gaugeRowsPer10cm || 36),
    needleMm: Number.isFinite(Number(raw.needleMm)) && Number(raw.needleMm) > 0 ? Number(raw.needleMm) : (base.needleMm || 3.0),
    edgeNeedleMm: Number.isFinite(Number(raw.edgeNeedleMm)) && Number(raw.edgeNeedleMm) > 0 ? Number(raw.edgeNeedleMm) : (base.edgeNeedleMm || 2.5),
    mainRows: clampInt(raw.mainRows, 2, 14, 10),
    stripeRows: clampInt(raw.stripeRows, 1, 6, 2),
    locked: typeof raw.locked === 'boolean' ? raw.locked : true,
    onHand: {
      main: clampNonNeg(raw.onHand && raw.onHand.main, isPinned ? 80 : 150),
      stripe: clampNonNeg(raw.onHand && raw.onHand.stripe, isPinned ? 20 : 50),
      trim: clampNonNeg(raw.onHand && raw.onHand.trim, isPinned ? 15 : 25)
    },
    preLinkOnHand: {
      main: clampNonNeg(raw.preLinkOnHand && raw.preLinkOnHand.main, clampNonNeg(raw.onHand && raw.onHand.main, isPinned ? 80 : 150)),
      stripe: clampNonNeg(raw.preLinkOnHand && raw.preLinkOnHand.stripe, clampNonNeg(raw.onHand && raw.onHand.stripe, isPinned ? 20 : 50)),
      trim: clampNonNeg(raw.preLinkOnHand && raw.preLinkOnHand.trim, clampNonNeg(raw.onHand && raw.onHand.trim, isPinned ? 15 : 25))
    },
    roleLinks: {
      main: raw.roleLinks && raw.roleLinks.main && (!validStashIds || validStashIds.has(raw.roleLinks.main)) ? raw.roleLinks.main : null,
      stripe: raw.roleLinks && raw.roleLinks.stripe && (!validStashIds || validStashIds.has(raw.roleLinks.stripe)) ? raw.roleLinks.stripe : null,
      trim: raw.roleLinks && raw.roleLinks.trim && (!validStashIds || validStashIds.has(raw.roleLinks.trim)) ? raw.roleLinks.trim : null
    },
    lastUndoStep: Number.isInteger(raw.lastUndoStep) && raw.lastUndoStep >= 1 ? raw.lastUndoStep : null,
    createdAt: raw.createdAt || new Date().toISOString()
  };

  if (kind === 'parametric_raglan') {
    proj.parametricConfig = raw.parametricConfig || {
      sizePreset: 'adult_m',
      gaugeStsPer10cm: proj.gaugeStsPer10cm,
      gaugeRowsPer10cm: proj.gaugeRowsPer10cm,
      needleMm: proj.needleMm,
      edgeNeedleMm: proj.edgeNeedleMm
    };
  }
  if (kind === 'imported_pattern') {
    proj.importedSections = Array.isArray(raw.importedSections) && raw.importedSections.length > 0
      ? raw.importedSections
      : [{ name: 'Main', rowCount: 10, colorRole: 'main', instructions: 'Work pattern.' }];
  }

  const tl = buildProjectTimeline(proj);
  const maxStep = Math.max(1, tl.steps.length);
  proj.currentStep = clampInt(raw.currentStep, 1, maxStep, 1);
  if (proj.lastUndoStep !== null && (proj.lastUndoStep < 1 || proj.lastUndoStep > maxStep)) {
    proj.lastUndoStep = null;
  }
  return proj;
}

class WorkspaceStore {
  constructor(dataFile) {
    this.dataFile = dataFile || process.env.NEULOA_DATA_FILE || path.join(__dirname, '..', 'data', 'workspace.json');
    this.persistenceWarning = false;
    this.state = this._loadOrSeed();
  }

  _freshWorkspace() {
    const pinned = createPinnedLilleStribeProject();
    return {
      version: 2,
      activeMode: 'active',
      activeProjectId: pinned.id,
      projects: [pinned],
      stashEntries: buildSeedStashEntries()
    };
  }

  _loadOrSeed() {
    try {
      if (fs.existsSync(this.dataFile)) {
        const text = fs.readFileSync(this.dataFile, 'utf8');
        const parsed = JSON.parse(text);
        if (parsed && typeof parsed === 'object' && Array.isArray(parsed.stashEntries) && Array.isArray(parsed.projects)) {
          const stashEntries = parsed.stashEntries.map(normalizeStashEntry);
          const stashIds = new Set(stashEntries.map((e) => e.id));
          let projects = parsed.projects.map((p) => normalizeProject(p, stashIds));
          if (!projects.some((p) => p.id === 'lille-stribe-6m')) {
            projects.unshift(createPinnedLilleStribeProject());
          }
          const activeProjectId = projects.some((p) => p.id === parsed.activeProjectId)
            ? parsed.activeProjectId
            : 'lille-stribe-6m';
          const activeMode = VALID_MODES.has(parsed.activeMode) ? parsed.activeMode : 'active';
          return { version: 2, activeMode, activeProjectId, projects, stashEntries };
        }
      }
    } catch {
      // Fall through to clean seed on corrupt file
    }
    const fresh = this._freshWorkspace();
    this._persist(fresh);
    return fresh;
  }

  _persist(ws = this.state) {
    try {
      const dir = path.dirname(this.dataFile);
      fs.mkdirSync(dir, { recursive: true });
      const tmp = `${this.dataFile}.${process.pid}.${Date.now()}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(ws, null, 2), 'utf8');
      fs.renameSync(tmp, this.dataFile);
      this.persistenceWarning = false;
    } catch {
      this.persistenceWarning = true;
    }
  }

  getActiveProject() {
    let proj = this.state.projects.find((p) => p.id === this.state.activeProjectId);
    if (!proj) {
      proj = this.state.projects[0];
      this.state.activeProjectId = proj.id;
    }
    return proj;
  }

  getDerivedState() {
    const proj = this.getActiveProject();
    const tl = buildProjectTimeline(proj);
    const totalSteps = tl.steps.length;
    proj.currentStep = clampInt(proj.currentStep, 1, totalSteps, 1);
    const step = tl.steps[proj.currentStep - 1];
    const budget = computeYarnBudget(proj, tl.steps, this.state.stashEntries);
    const stashSummary = computeStashSummary(this.state.stashEntries);
    const projectsSummary = this.state.projects.map((p) =>
      summarizeProject(p, this.state.stashEntries, this.state.activeProjectId)
    );
    const activeProjectSummary = projectsSummary.find((p) => p.id === proj.id);

    return {
      mode: this.state.activeMode,
      activeProjectId: proj.id,
      activeProject: activeProjectSummary,
      currentStep: proj.currentStep,
      totalSteps,
      totalStitches: budget.totalSts,
      locked: Boolean(proj.locked),
      mainRows: proj.mainRows,
      stripeRows: proj.stripeRows,
      onHand: { ...proj.onHand },
      roleLinks: { ...proj.roleLinks },
      lastUndoStep: proj.lastUndoStep,
      step,
      sections: tl.sections,
      stripeSummary: tl.stripeSummary,
      cleanEnding: tl.cleanEnding,
      budget,
      garmentSpec: tl.garmentSpec,
      stashSummary,
      projectsCount: projectsSummary.length,
      persistenceWarning: this.persistenceWarning
    };
  }

  getSteps() {
    const proj = this.getActiveProject();
    const tl = buildProjectTimeline(proj);
    return {
      projectId: proj.id,
      title: proj.title,
      kind: proj.kind,
      totalSteps: tl.steps.length,
      sections: tl.sections,
      steps: tl.steps
    };
  }

  getStashPayload() {
    return {
      entries: this.state.stashEntries,
      summary: computeStashSummary(this.state.stashEntries),
      referenceCatalog: NORDIC_REFERENCE_CATALOG
    };
  }

  getProjectsPayload() {
    return {
      activeProjectId: this.state.activeProjectId,
      projects: this.state.projects.map((p) =>
        summarizeProject(p, this.state.stashEntries, this.state.activeProjectId)
      ),
      sizePresets: Object.values(PARAMETRIC_SIZE_PRESETS),
      publishers: PATTERN_PUBLISHERS
    };
  }

  setMode(mode) {
    if (!VALID_MODES.has(mode)) {
      return { status: 400, error: 'Mode must be active, planning, stash, or projects.' };
    }
    this.state.activeMode = mode;
    this._persist();
    return { status: 200, message: `Mode: ${mode}.`, state: this.getDerivedState() };
  }

  stepRow(delta) {
    const d = Number(delta);
    if (d !== -1 && d !== 1) {
      return { status: 400, error: 'Step delta must be -1 or 1.' };
    }
    const proj = this.getActiveProject();
    const tl = buildProjectTimeline(proj);
    const total = tl.steps.length;
    proj.currentStep = Math.max(1, Math.min(total, proj.currentStep + d));
    // Auto-clear Undo banner after a subsequent single step (P3)
    proj.lastUndoStep = null;
    this._persist();
    return { status: 200, message: `Step ${proj.currentStep} / ${total}`, state: this.getDerivedState() };
  }

  toggleLock(locked) {
    if (typeof locked !== 'boolean') {
      return { status: 400, error: 'locked must be a boolean.' };
    }
    const proj = this.getActiveProject();
    proj.locked = locked;
    this._persist();
    return {
      status: 200,
      message: `Touch lock ${locked ? 'enabled' : 'disabled'}.`,
      state: this.getDerivedState()
    };
  }

  jumpToStep(body) {
    const proj = this.getActiveProject();
    if (proj.locked) {
      return { status: 409, error: 'Unlock the timeline to jump to another step.' };
    }
    const tl = buildProjectTimeline(proj);
    const total = tl.steps.length;
    const rawStep = Number(body && body.step);
    if (!Number.isFinite(rawStep)) {
      return { status: 400, error: 'Step must be a valid integer.' };
    }
    const clamped = Math.max(1, Math.min(total, Math.round(rawStep)));
    const source = String((body && body.source) || '').toLowerCase();
    const confirmed = Boolean(body && body.confirmed);

    const isResetOrFinish =
      source === 'reset' ||
      source === 'finish' ||
      Boolean(body && body.requireConfirm) ||
      (!source && (clamped === 1 || clamped === total) && proj.currentStep !== clamped);

    if (isResetOrFinish && !confirmed) {
      return {
        status: 400,
        code: 'CONFIRMATION_REQUIRED',
        error: 'Confirm Reset or Finish before overwriting your row position.'
      };
    }

    const prevStep = proj.currentStep;
    if (clamped !== prevStep) {
      proj.lastUndoStep = prevStep;
    }
    proj.currentStep = clamped;
    this._persist();
    return { status: 200, message: `Step ${clamped} / ${total}`, state: this.getDerivedState() };
  }

  undoJump() {
    const proj = this.getActiveProject();
    const tl = buildProjectTimeline(proj);
    const total = tl.steps.length;
    if (proj.lastUndoStep === null || proj.lastUndoStep === undefined) {
      return { status: 400, error: 'No recent jump to undo.' };
    }
    const target = clampInt(proj.lastUndoStep, 1, total, 1);
    proj.currentStep = target;
    proj.lastUndoStep = null;
    this._persist();
    return { status: 200, message: `Restored step ${target} / ${total}.`, state: this.getDerivedState() };
  }

  dismissUndo() {
    const proj = this.getActiveProject();
    proj.lastUndoStep = null;
    this._persist();
    return { status: 200, message: 'Undo notice dismissed.', state: this.getDerivedState() };
  }

  setStripeRhythm(body) {
    const proj = this.getActiveProject();
    if (this.state.activeMode === 'active' && proj.locked) {
      return { status: 409, error: 'Unlock or switch to Planning Mode to edit stripes.' };
    }
    const mainRows = Number(body && body.mainRows);
    const stripeRows = Number(body && body.stripeRows);
    if (
      !Number.isInteger(mainRows) || !Number.isInteger(stripeRows) ||
      mainRows < 2 || mainRows > 14 || stripeRows < 1 || stripeRows > 6
    ) {
      return { status: 400, error: 'Main rows must be 2 to 14 and Stripe rows must be 1 to 6.' };
    }
    proj.mainRows = mainRows;
    proj.stripeRows = stripeRows;
    this._persist();
    return {
      status: 200,
      message: `${mainRows} Main / ${stripeRows} Stripe.`,
      state: this.getDerivedState()
    };
  }

  setOnHand(body) {
    const proj = this.getActiveProject();
    if (!body || typeof body !== 'object') {
      return { status: 400, error: 'On-hand grams payload is required.' };
    }
    const updates = {};
    let count = 0;
    for (const role of ['main', 'stripe', 'trim']) {
      if (body[role] !== undefined && body[role] !== null && body[role] !== '') {
        const val = Number(body[role]);
        if (!Number.isFinite(val) || val < 0) {
          return { status: 400, error: 'On-hand grams cannot be negative.' };
        }
        updates[role] = Math.round(val * 10) / 10;
        count++;
      }
    }
    if (count === 0) {
      return { status: 400, error: 'Provide at least one yarn role weight in grams.' };
    }
    for (const [role, val] of Object.entries(updates)) {
      proj.onHand[role] = val;
      if (!proj.roleLinks[role]) {
        proj.preLinkOnHand[role] = val;
      }
    }
    this._persist();
    return {
      status: 200,
      message: 'Yarn budget updated (4.2 m/g calibration).',
      state: this.getDerivedState()
    };
  }

  linkRoleToStash(body) {
    const proj = this.getActiveProject();
    const role = String(body && body.role ? body.role : '').toLowerCase();
    if (!VALID_ROLES.has(role)) {
      return { status: 400, error: 'Role must be main, stripe, or trim.' };
    }
    const rawId = body ? body.entryId : null;
    if (rawId === null || rawId === undefined || rawId === '') {
      const wasLinkedId = proj.roleLinks[role];
      const prevEntry = wasLinkedId ? this.state.stashEntries.find((e) => e.id === wasLinkedId) : null;
      const prevDerived = prevEntry ? deriveEntryGrams(prevEntry) : null;
      proj.roleLinks[role] = null;
      // If the role's grams still matched the linked yarn's derived weight, restore pre-link manual grams cleanly (UX2-11)
      if (prevDerived !== null && Math.abs(proj.onHand[role] - prevDerived) < 0.05 && proj.preLinkOnHand && Number.isFinite(proj.preLinkOnHand[role])) {
        proj.onHand[role] = proj.preLinkOnHand[role];
      }
      this._persist();
      return {
        status: 200,
        message: `Unlinked ${role} back to manual grams (4.2 m/g).`,
        state: this.getDerivedState()
      };
    }

    const entryId = String(rawId).trim();
    const entry = this.state.stashEntries.find((e) => e.id === entryId);
    if (!entry) {
      return { status: 404, error: 'Selected stash entry was not found.' };
    }

    if (!proj.roleLinks[role]) {
      proj.preLinkOnHand[role] = proj.onHand[role];
    }
    proj.roleLinks[role] = entry.id;
    const derived = deriveEntryGrams(entry);
    if (derived !== null) {
      proj.onHand[role] = derived;
    }
    this._persist();
    return {
      status: 200,
      message: `Linked ${entry.id} to ${role}.`,
      state: this.getDerivedState()
    };
  }

  addStashEntry(body) {
    const color = String(body && body.color ? body.color : '').trim();
    const textureWeight = String(body && body.textureWeight ? body.textureWeight : '').trim();
    const location = String(body && body.location ? body.location : '').trim();
    const quantity = Number(body && body.quantity);
    const knownGramsRaw = body && body.knownGrams !== undefined && body.knownGrams !== '' && body.knownGrams !== null
      ? Number(body.knownGrams)
      : null;

    if (!color || !location || !Number.isFinite(quantity) || quantity <= 0) {
      return { status: 400, error: 'Color, location, positive quantity, and non-negative grams are required.' };
    }
    if (knownGramsRaw !== null && (!Number.isFinite(knownGramsRaw) || knownGramsRaw < 0)) {
      return { status: 400, error: 'Weighed grams cannot be negative.' };
    }

    let maxNum = 0;
    for (const e of this.state.stashEntries) {
      const m = /^YRN-(\d+)$/.exec(e.id);
      if (m) maxNum = Math.max(maxNum, Number(m[1]));
    }
    const nextId = `YRN-${String(maxNum + 1).padStart(2, '0')}`;

    const ref = body && body.referenceId ? getReferenceById(body.referenceId) : null;
    let confidence = VALID_CONFIDENCE.has(body && body.confidence) ? body.confidence : 'unlabeled';
    let brand = String(body && body.brand ? body.brand : '').trim() || (confidence === 'obscured' ? 'Labeled (obscured)' : 'Unlabeled');
    let yarnLine = String(body && body.yarnLine ? body.yarnLine : '').trim() || 'Unknown';

    let entryObj = {
      id: nextId,
      confidence,
      brand,
      yarnLine,
      color,
      textureWeight: textureWeight || 'Smooth',
      fiberContent: 'Unknown',
      weightLengthText: knownGramsRaw !== null ? `${knownGramsRaw} g (weighed)` : '—',
      skeinGrams: null,
      skeinMeters: null,
      metersPerGram: null,
      knownGrams: knownGramsRaw !== null ? Math.round(knownGramsRaw * 10) / 10 : null,
      needleMm: null,
      needleText: '—',
      gaugeSts: null,
      gaugeRows: null,
      gaugeText: '—',
      careInstructions: '—',
      quantity: Math.round(quantity * 100) / 100,
      location,
      productUrl: '',
      retailerUrl: '',
      notes: String(body && body.notes ? body.notes : '').trim(),
      referenceId: null
    };

    if (ref) {
      entryObj = {
        ...entryObj,
        confidence: 'confirmed',
        referenceId: ref.id,
        brand: ref.brand,
        yarnLine: ref.yarnLine,
        textureWeight: textureWeight || ref.weightGroup,
        fiberContent: ref.fiberContent,
        weightLengthText: ref.weightLengthText,
        skeinGrams: ref.skeinGrams,
        skeinMeters: ref.skeinMeters,
        metersPerGram: ref.metersPerGram,
        needleMm: ref.needleMm,
        needleText: ref.needleText,
        gaugeSts: ref.gaugeSts,
        gaugeRows: ref.gaugeRows,
        gaugeText: ref.gaugeText,
        careInstructions: ref.careInstructions,
        productUrl: ref.productUrl,
        retailerUrl: ref.retailerUrl
      };
    }

    const normalized = normalizeStashEntry(entryObj);
    this.state.stashEntries.push(normalized);
    this._persist();

    return {
      status: 201,
      message: `Added ${normalized.id} to yarn stash.`,
      entry: normalized,
      ...this.getStashPayload()
    };
  }

  updateStashEntry(body) {
    const id = String(body && body.id ? body.id : '').trim();
    const idx = this.state.stashEntries.findIndex((e) => e.id === id);
    if (idx === -1) {
      return { status: 404, error: 'Stash entry not found.' };
    }

    if (body.quantity !== undefined && body.quantity !== '' && body.quantity !== null) {
      const q = Number(body.quantity);
      if (!Number.isFinite(q) || q <= 0) {
        return { status: 400, error: 'Quantity must be positive and weighed grams cannot be negative.' };
      }
    }
    if (body.knownGrams !== undefined && body.knownGrams !== '' && body.knownGrams !== null) {
      const g = Number(body.knownGrams);
      if (!Number.isFinite(g) || g < 0) {
        return { status: 400, error: 'Quantity must be positive and weighed grams cannot be negative.' };
      }
    }

    const existing = { ...this.state.stashEntries[idx] };
    if (body.color !== undefined && String(body.color).trim()) existing.color = String(body.color).trim();
    if (body.textureWeight !== undefined && String(body.textureWeight).trim()) existing.textureWeight = String(body.textureWeight).trim();
    if (body.location !== undefined && String(body.location).trim()) existing.location = String(body.location).trim();
    if (body.quantity !== undefined && body.quantity !== '' && body.quantity !== null) existing.quantity = Math.round(Number(body.quantity) * 100) / 100;
    if (body.knownGrams === '' || body.knownGrams === null) {
      if ('knownGrams' in body) existing.knownGrams = null;
    } else if (body.knownGrams !== undefined) {
      existing.knownGrams = Math.round(Number(body.knownGrams) * 10) / 10;
    }
    if (body.notes !== undefined) existing.notes = String(body.notes).trim();
    if (body.brand !== undefined && String(body.brand).trim()) existing.brand = String(body.brand).trim();
    if (body.yarnLine !== undefined && String(body.yarnLine).trim()) existing.yarnLine = String(body.yarnLine).trim();
    if (body.confidence !== undefined && VALID_CONFIDENCE.has(body.confidence)) existing.confidence = body.confidence;

    if (body.referenceId) {
      const ref = getReferenceById(body.referenceId);
      if (!ref) {
        return { status: 400, error: `Unknown Nordic reference yarn "${body.referenceId}".` };
      }
      existing.confidence = 'confirmed';
      existing.referenceId = ref.id;
      existing.brand = ref.brand;
      existing.yarnLine = ref.yarnLine;
      existing.fiberContent = ref.fiberContent;
      existing.weightLengthText = ref.weightLengthText;
      existing.skeinGrams = ref.skeinGrams;
      existing.skeinMeters = ref.skeinMeters;
      existing.metersPerGram = ref.metersPerGram;
      existing.needleMm = ref.needleMm;
      existing.needleText = ref.needleText;
      existing.gaugeSts = ref.gaugeSts;
      existing.gaugeRows = ref.gaugeRows;
      existing.gaugeText = ref.gaugeText;
      existing.careInstructions = ref.careInstructions;
      existing.productUrl = ref.productUrl;
      existing.retailerUrl = ref.retailerUrl;
      if (!existing.textureWeight || existing.textureWeight === 'Smooth / Medium' || existing.textureWeight === 'Smooth') {
        existing.textureWeight = ref.weightGroup;
      }
    }

    const updated = normalizeStashEntry(existing);
    this.state.stashEntries[idx] = updated;
    this._persist();

    return {
      status: 200,
      message: `Updated ${updated.id}.`,
      entry: updated,
      ...this.getStashPayload(),
      state: this.getDerivedState()
    };
  }

  discoverForEntry(entryId) {
    const entry = this.state.stashEntries.find((e) => e.id === entryId);
    if (!entry) {
      return { status: 404, error: 'Stash entry not found.' };
    }
    const result = discoverPatternsForYarn(entry);
    return {
      status: 200,
      message: `Matched ${result.catalogs.length} pattern catalogs for ${entry.id}.`,
      ...result
    };
  }

  selectProject(body) {
    const projectId = String(body && body.projectId ? body.projectId : '').trim();
    const target = this.state.projects.find((p) => p.id === projectId);
    if (!target) {
      return { status: 404, error: 'Project not found.' };
    }
    this.state.activeProjectId = target.id;
    this._persist();
    const derived = this.getDerivedState();
    return {
      status: 200,
      message: `Active project: ${target.title} (step ${derived.currentStep} / ${derived.totalSteps}).`,
      state: derived,
      projects: this.getProjectsPayload()
    };
  }

  createParametricProject(body) {
    const res = validateAndBuildParametricProject(body, this.state.projects, this.state.stashEntries);
    if (res.error) {
      return { status: 400, error: res.error };
    }
    const project = res.project;
    this.state.projects.push(project);
    this.state.activeProjectId = project.id;
    this._persist();
    const derived = this.getDerivedState();
    return {
      status: 201,
      message: `Created ${project.title} (${derived.totalSteps} steps, ${derived.totalStitches} stitches).`,
      project: derived.activeProject,
      state: derived,
      projects: this.getProjectsPayload()
    };
  }

  importLocalPattern(body) {
    const res = validateAndBuildImportedProject(body, this.state.projects, this.state.stashEntries);
    if (res.error) {
      return { status: 400, error: res.error };
    }
    const project = res.project;
    this.state.projects.push(project);
    this.state.activeProjectId = project.id;
    this._persist();
    const derived = this.getDerivedState();
    return {
      status: 201,
      message: `Imported ${project.title} (${derived.totalSteps} steps across ${project.importedSections.length} sections).`,
      project: derived.activeProject,
      state: derived,
      projects: this.getProjectsPayload()
    };
  }

  deleteProject(body) {
    const projectId = String(body && body.projectId ? body.projectId : '').trim();
    const confirmed = Boolean(body && body.confirmed);
    const idx = this.state.projects.findIndex((p) => p.id === projectId);
    if (idx === -1) {
      return { status: 404, error: 'Project not found.' };
    }
    const target = this.state.projects[idx];
    if (target.pinned || target.id === 'lille-stribe-6m') {
      return { status: 400, error: 'The pinned Lille Stribe (6m) starter project cannot be deleted.' };
    }
    if (!confirmed) {
      return { status: 400, error: 'Confirm deletion before removing a project.' };
    }
    this.state.projects.splice(idx, 1);
    if (this.state.activeProjectId === projectId) {
      this.state.activeProjectId = 'lille-stribe-6m';
    }
    this._persist();
    return {
      status: 200,
      message: `Deleted project ${target.title}.`,
      state: this.getDerivedState(),
      projects: this.getProjectsPayload()
    };
  }

  exportSnapshot() {
    const active = this.getActiveProject();
    return {
      format: 'neuloa-workspace-snapshot',
      version: 2,
      exportedAt: new Date().toISOString(),
      activeProjectId: this.state.activeProjectId,
      activeMode: this.state.activeMode,
      projects: JSON.parse(JSON.stringify(this.state.projects)),
      stashEntries: JSON.parse(JSON.stringify(this.state.stashEntries)),
      // Backward-compatible summary mirror
      session: {
        mode: this.state.activeMode,
        currentStep: active.currentStep,
        locked: active.locked,
        mainRows: active.mainRows,
        stripeRows: active.stripeRows,
        onHand: { ...active.onHand },
        roleLinks: { ...active.roleLinks }
      }
    };
  }

  importSnapshot(payload) {
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      return { status: 400, error: 'Invalid or corrupted backup file. Existing workspace was not changed.' };
    }
    if (payload.format !== 'neuloa-workspace-snapshot') {
      return { status: 400, error: 'Invalid or corrupted backup file. Existing workspace was not changed.' };
    }
    const ver = Number(payload.version);
    if (ver !== 1 && ver !== 2) {
      return { status: 400, error: 'Unsupported backup snapshot version. Existing workspace was not changed.' };
    }
    if (!Array.isArray(payload.stashEntries) || payload.stashEntries.length === 0) {
      return { status: 400, error: 'Snapshot stash entries are missing or invalid. Existing workspace was not changed.' };
    }

    // Strict stash validation before mutating anything
    const seenIds = new Set();
    const validatedStash = [];
    for (const raw of payload.stashEntries) {
      if (!raw || typeof raw !== 'object') {
        return { status: 400, error: 'Invalid stash entry in backup file. Existing workspace was not changed.' };
      }
      const id = String(raw.id || '').trim();
      if (!id || seenIds.has(id)) {
        return { status: 400, error: 'Duplicate or missing stash entry ID in backup file. Existing workspace was not changed.' };
      }
      if (!VALID_CONFIDENCE.has(raw.confidence)) {
        return { status: 400, error: `Invalid confidence value on ${id}. Existing workspace was not changed.` };
      }
      const qty = Number(raw.quantity);
      if (!Number.isFinite(qty) || qty <= 0) {
        return { status: 400, error: `Invalid quantity on ${id}. Existing workspace was not changed.` };
      }
      if (raw.knownGrams !== null && raw.knownGrams !== undefined && (!Number.isFinite(Number(raw.knownGrams)) || Number(raw.knownGrams) < 0)) {
        return { status: 400, error: `Invalid weighed grams on ${id}. Existing workspace was not changed.` };
      }
      seenIds.add(id);
      validatedStash.push(normalizeStashEntry(raw));
    }

    let validatedProjects = [];
    let activeProjectId = 'lille-stribe-6m';
    let activeMode = 'active';

    if (ver === 1) {
      // Slice 02 backward-compatible migration into pinned Lille Stribe 6m
      const sess = payload.session;
      if (!sess || typeof sess !== 'object') {
        return { status: 400, error: 'Snapshot session data is missing. Existing workspace was not changed.' };
      }
      if (!Number.isFinite(Number(sess.currentStep)) || Number(sess.currentStep) < 1) {
        return { status: 400, error: 'Invalid currentStep in backup file. Existing workspace was not changed.' };
      }
      const pinned = createPinnedLilleStribeProject();
      pinned.currentStep = Number(sess.currentStep);
      pinned.locked = typeof sess.locked === 'boolean' ? sess.locked : true;
      pinned.mainRows = Number(sess.mainRows ?? 10);
      pinned.stripeRows = Number(sess.stripeRows ?? 2);
      if (sess.onHand && typeof sess.onHand === 'object') {
        for (const r of ['main', 'stripe', 'trim']) {
          if (sess.onHand[r] !== undefined && (!Number.isFinite(Number(sess.onHand[r])) || Number(sess.onHand[r]) < 0)) {
            return { status: 400, error: 'Invalid on-hand grams in backup file. Existing workspace was not changed.' };
          }
        }
        pinned.onHand = { ...pinned.onHand, ...sess.onHand };
      }
      if (sess.roleLinks && typeof sess.roleLinks === 'object') {
        for (const r of ['main', 'stripe', 'trim']) {
          if (sess.roleLinks[r] && !seenIds.has(sess.roleLinks[r])) {
            return { status: 400, error: `Role link ${sess.roleLinks[r]} missing from stash. Existing workspace was not changed.` };
          }
        }
        pinned.roleLinks = { main: sess.roleLinks.main || null, stripe: sess.roleLinks.stripe || null, trim: sess.roleLinks.trim || null };
      }
      validatedProjects = [normalizeProject(pinned, seenIds)];
      activeProjectId = 'lille-stribe-6m';
      activeMode = VALID_MODES.has(sess.mode) ? sess.mode : 'active';
    } else {
      // Version 2 multi-project snapshot
      if (!Array.isArray(payload.projects) || payload.projects.length === 0) {
        return { status: 400, error: 'Snapshot projects list is missing or empty. Existing workspace was not changed.' };
      }
      const seenProjIds = new Set();
      for (const rawProj of payload.projects) {
        if (!rawProj || typeof rawProj !== 'object' || !rawProj.id || !rawProj.title) {
          return { status: 400, error: 'Invalid project entry in backup file. Existing workspace was not changed.' };
        }
        if (seenProjIds.has(rawProj.id)) {
          return { status: 400, error: 'Duplicate project ID in backup file. Existing workspace was not changed.' };
        }
        if (rawProj.roleLinks && typeof rawProj.roleLinks === 'object') {
          for (const r of ['main', 'stripe', 'trim']) {
            if (rawProj.roleLinks[r] && !seenIds.has(rawProj.roleLinks[r])) {
              return { status: 400, error: `Project "${rawProj.title}" links unknown stash entry "${rawProj.roleLinks[r]}". Existing workspace was not changed.` };
            }
          }
        }
        if (rawProj.onHand && typeof rawProj.onHand === 'object') {
          for (const r of ['main', 'stripe', 'trim']) {
            if (rawProj.onHand[r] !== undefined && (!Number.isFinite(Number(rawProj.onHand[r])) || Number(rawProj.onHand[r]) < 0)) {
              return { status: 400, error: `Invalid on-hand grams on project "${rawProj.title}". Existing workspace was not changed.` };
            }
          }
        }
        seenProjIds.add(rawProj.id);
        validatedProjects.push(normalizeProject(rawProj, seenIds));
      }
      if (!seenProjIds.has('lille-stribe-6m')) {
        validatedProjects.unshift(createPinnedLilleStribeProject());
      }
      activeProjectId = seenProjIds.has(payload.activeProjectId) ? payload.activeProjectId : 'lille-stribe-6m';
      activeMode = VALID_MODES.has(payload.activeMode) ? payload.activeMode : 'active';
    }

    // Atomic commit
    this.state = {
      version: 2,
      activeMode,
      activeProjectId,
      projects: validatedProjects,
      stashEntries: validatedStash
    };
    this._persist();

    const derived = this.getDerivedState();
    return {
      status: 200,
      message: `Workspace restored (${validatedStash.length} stash entries, ${validatedProjects.length} projects, step ${derived.currentStep} / ${derived.totalSteps}).`,
      state: derived,
      stash: this.getStashPayload(),
      projects: this.getProjectsPayload()
    };
  }
}

module.exports = { WorkspaceStore };
