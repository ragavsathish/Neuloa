'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {
  REFERENCE_YARNS,
  findReferenceYarn,
  createSeededStash,
  computeStashSummary,
  getAvailableGrams
} = require('./catalog');
const { LILLE_STRIBE_6M, buildTimeline, computeYarnBudget } = require('./pattern');

const VALID_MODES = new Set(['active', 'planning', 'stash']);
const VALID_CONFIDENCES = new Set(['confirmed', 'partial', 'obscured', 'unlabeled']);
const VALID_ROLES = new Set(['main', 'stripe', 'trim']);
const MAX_STEP = 233;

class DomainError extends Error {
  constructor(statusCode, code, message) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
  }
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function defaultSession() {
  return {
    mode: 'active',
    locked: true,
    currentStep: 1,
    mainRows: 10,
    stripeRows: 2,
    onHand: {
      main: 80,
      stripe: 20,
      trim: 15
    },
    lastUndoStep: null
  };
}

function defaultRoleLinks() {
  return {
    main: null,
    stripe: null,
    trim: null
  };
}

function sanitizeLoadedSession(raw) {
  const base = defaultSession();
  if (!raw || typeof raw !== 'object') return base;

  const mode = VALID_MODES.has(raw.mode) ? raw.mode : base.mode;
  const locked = typeof raw.locked === 'boolean' ? raw.locked : base.locked;
  const currentStep = Number.isFinite(Number(raw.currentStep))
    ? clamp(Math.round(Number(raw.currentStep)), 1, MAX_STEP)
    : base.currentStep;
  const mainRows = Number.isFinite(Number(raw.mainRows))
    ? clamp(Math.round(Number(raw.mainRows)), 2, 14)
    : base.mainRows;
  const stripeRows = Number.isFinite(Number(raw.stripeRows))
    ? clamp(Math.round(Number(raw.stripeRows)), 1, 6)
    : base.stripeRows;

  const onHand = { ...base.onHand };
  if (raw.onHand && typeof raw.onHand === 'object') {
    for (const k of ['main', 'stripe', 'trim']) {
      const n = Number(raw.onHand[k]);
      if (Number.isFinite(n) && n >= 0) {
        onHand[k] = Math.round(n * 100) / 100;
      }
    }
  }

  let lastUndoStep = null;
  if (raw.lastUndoStep !== null && raw.lastUndoStep !== undefined) {
    const u = Number(raw.lastUndoStep);
    if (Number.isFinite(u) && u >= 1 && u <= MAX_STEP) {
      lastUndoStep = Math.round(u);
    }
  }

  return { mode, locked, currentStep, mainRows, stripeRows, onHand, lastUndoStep };
}

function normalizeStashEntry(e) {
  const confidence = VALID_CONFIDENCES.has(e.confidence) ? e.confidence : 'unlabeled';
  return {
    id: String(e.id).trim(),
    confidence,
    brand: typeof e.brand === 'string' && e.brand.trim() ? e.brand.trim() : (confidence === 'obscured' ? 'Labeled (obscured)' : 'Unlabeled'),
    yarnLine: typeof e.yarnLine === 'string' && e.yarnLine.trim() ? e.yarnLine.trim() : 'Unknown',
    color: String(e.color || '').trim(),
    textureWeight: String(e.textureWeight || 'Smooth / Medium').trim(),
    fiberContent: typeof e.fiberContent === 'string' && e.fiberContent.trim() ? e.fiberContent.trim() : 'Unknown',
    skeinGrams: typeof e.skeinGrams === 'number' && Number.isFinite(e.skeinGrams) && e.skeinGrams > 0 ? e.skeinGrams : null,
    skeinMeters: typeof e.skeinMeters === 'number' && Number.isFinite(e.skeinMeters) && e.skeinMeters > 0 ? e.skeinMeters : null,
    metersPerGram: typeof e.metersPerGram === 'number' && Number.isFinite(e.metersPerGram) && e.metersPerGram > 0 ? e.metersPerGram : null,
    weightLengthLabel: typeof e.weightLengthLabel === 'string' && e.weightLengthLabel.trim() ? e.weightLengthLabel.trim() : 'Unknown',
    knownGrams: typeof e.knownGrams === 'number' && Number.isFinite(e.knownGrams) && e.knownGrams >= 0 ? Math.round(e.knownGrams * 100) / 100 : null,
    needleLabel: typeof e.needleLabel === 'string' && e.needleLabel.trim() ? e.needleLabel.trim() : null,
    gaugeSts: typeof e.gaugeSts === 'number' && Number.isFinite(e.gaugeSts) && e.gaugeSts > 0 ? e.gaugeSts : null,
    gaugeLabel: typeof e.gaugeLabel === 'string' && e.gaugeLabel.trim() ? e.gaugeLabel.trim() : null,
    careInstructions: typeof e.careInstructions === 'string' && e.careInstructions.trim() ? e.careInstructions.trim() : null,
    quantity: Math.round(Number(e.quantity) * 100) / 100,
    location: String(e.location || '').trim(),
    referenceCatalogId: typeof e.referenceCatalogId === 'string' && e.referenceCatalogId.trim() ? e.referenceCatalogId.trim() : null,
    sourceUrl: typeof e.sourceUrl === 'string' && e.sourceUrl.trim() ? e.sourceUrl.trim() : null,
    retailerUrl: typeof e.retailerUrl === 'string' && e.retailerUrl.trim() ? e.retailerUrl.trim() : null,
    notes: typeof e.notes === 'string' ? e.notes.trim() : ''
  };
}

function nextYrnId(entries) {
  let maxNum = 0;
  for (const e of entries) {
    const m = /^YRN-(\d+)$/i.exec(e.id || '');
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  const next = maxNum + 1;
  return `YRN-${String(next).padStart(2, '0')}`;
}

function applyReferenceToEntry(entry, ref) {
  entry.confidence = 'confirmed';
  entry.brand = ref.brand;
  entry.yarnLine = ref.yarnLine;
  entry.textureWeight = ref.textureWeight;
  entry.fiberContent = ref.fiberContent;
  entry.skeinGrams = ref.skeinGrams;
  entry.skeinMeters = ref.skeinMeters;
  entry.metersPerGram = ref.metersPerGram;
  entry.weightLengthLabel = ref.weightLengthLabel;
  entry.needleLabel = ref.needleLabel;
  entry.gaugeSts = ref.gaugeSts;
  entry.gaugeLabel = ref.gaugeLabel;
  entry.careInstructions = ref.careInstructions;
  entry.referenceCatalogId = ref.catalogId;
  entry.sourceUrl = ref.sourceUrl;
  entry.retailerUrl = ref.retailerUrl;
}

class NeuloaStore {
  constructor(dataFilePath) {
    this.dataFilePath = dataFilePath || process.env.NEULOA_DATA_FILE || path.join(__dirname, '..', 'data', 'neuloa-workspace.json');
    this.persistenceAvailable = true;
    this.persistenceWarning = null;
    this.session = defaultSession();
    this.roleLinks = defaultRoleLinks();
    this.stashEntries = createSeededStash();
    this._load();
  }

  _load() {
    try {
      if (!fs.existsSync(this.dataFilePath)) {
        this._save();
        return;
      }
      const rawText = fs.readFileSync(this.dataFilePath, 'utf8');
      if (!rawText.trim()) {
        this._save();
        return;
      }
      const parsed = JSON.parse(rawText);
      this.session = sanitizeLoadedSession(parsed.session);
      if (Array.isArray(parsed.stashEntries) && parsed.stashEntries.length > 0) {
        const seen = new Set();
        const valid = [];
        for (const item of parsed.stashEntries) {
          if (!item || typeof item !== 'object' || !item.id || seen.has(item.id)) continue;
          const q = Number(item.quantity);
          if (!Number.isFinite(q) || q <= 0) continue;
          if (!String(item.color || '').trim() || !String(item.location || '').trim()) continue;
          seen.add(item.id);
          valid.push(normalizeStashEntry(item));
        }
        this.stashEntries = valid.length > 0 ? valid : createSeededStash();
      } else {
        this.stashEntries = createSeededStash();
      }
      const byId = new Set(this.stashEntries.map(e => e.id));
      const links = defaultRoleLinks();
      if (parsed.roleLinks && typeof parsed.roleLinks === 'object') {
        for (const role of ['main', 'stripe', 'trim']) {
          const id = parsed.roleLinks[role];
          if (typeof id === 'string' && byId.has(id)) {
            links[role] = id;
          }
        }
      }
      this.roleLinks = links;
    } catch (err) {
      this.session = defaultSession();
      this.roleLinks = defaultRoleLinks();
      this.stashEntries = createSeededStash();
      this._save();
    }
  }

  _save() {
    try {
      const dir = path.dirname(this.dataFilePath);
      fs.mkdirSync(dir, { recursive: true });
      const payload = JSON.stringify({
        format: 'neuloa-workspace-snapshot',
        formatVersion: 1,
        savedAt: new Date().toISOString(),
        session: this.session,
        roleLinks: this.roleLinks,
        stashEntries: this.stashEntries
      }, null, 2);
      const tmp = `${this.dataFilePath}.tmp.${process.pid}.${Date.now()}`;
      fs.writeFileSync(tmp, payload, 'utf8');
      fs.renameSync(tmp, this.dataFilePath);
      this.persistenceAvailable = true;
      this.persistenceWarning = null;
    } catch (err) {
      this.persistenceAvailable = false;
      this.persistenceWarning = `Persistence unavailable: ${err.message}`;
    }
  }

  _stashMap() {
    return new Map(this.stashEntries.map(e => [e.id, e]));
  }

  _timeline() {
    return buildTimeline(LILLE_STRIBE_6M, this.session.mainRows, this.session.stripeRows);
  }

  getState() {
    const { steps, meta } = this._timeline();
    const activeStep = steps[clamp(this.session.currentStep, 1, steps.length) - 1];
    const stashById = this._stashMap();
    const budget = computeYarnBudget(steps, this.session.onHand, this.roleLinks, stashById, LILLE_STRIBE_6M);
    const stashSummary = computeStashSummary(this.stashEntries);

    return {
      pattern: LILLE_STRIBE_6M,
      session: {
        ...this.session,
        onHand: { ...this.session.onHand }
      },
      roleLinks: { ...this.roleLinks },
      meta,
      activeStep,
      budget,
      stashSummary,
      persistenceAvailable: this.persistenceAvailable,
      persistenceWarning: this.persistenceWarning
    };
  }

  getSteps() {
    const { steps, meta } = this._timeline();
    return {
      totalSteps: steps.length,
      totalStitches: meta.totalStitches,
      mainRows: this.session.mainRows,
      stripeRows: this.session.stripeRows,
      steps
    };
  }

  getStashInventory() {
    const summary = computeStashSummary(this.stashEntries);
    const entries = this.stashEntries.map(e => ({
      ...e,
      availableGrams: getAvailableGrams(e),
      gaugeMatch3mm: typeof e.gaugeSts === 'number' && Math.abs(e.gaugeSts - LILLE_STRIBE_6M.gaugeSts) <= 1.5
    }));
    return {
      summary,
      entries,
      referenceCatalog: REFERENCE_YARNS
    };
  }

  switchMode(mode) {
    if (!VALID_MODES.has(mode)) {
      throw new DomainError(400, 'InvalidMode', 'Mode must be active, planning, or stash.');
    }
    this.session.mode = mode;
    this._save();
    return {
      message: `Mode: ${mode}.`,
      state: this.getState()
    };
  }

  toggleLock(locked) {
    if (typeof locked !== 'boolean') {
      throw new DomainError(400, 'InvalidLock', 'Lock state must be a boolean.');
    }
    this.session.locked = locked;
    this._save();
    return {
      message: `Touch lock ${locked ? 'enabled' : 'disabled'}.`,
      state: this.getState()
    };
  }

  stepRow(delta) {
    const d = Number(delta);
    if (d !== 1 && d !== -1) {
      throw new DomainError(400, 'InvalidDelta', 'Step delta must be -1 or 1.');
    }
    this.session.currentStep = clamp(this.session.currentStep + d, 1, MAX_STEP);
    // P3: auto-clear Undo banner after a subsequent single step
    this.session.lastUndoStep = null;
    this._save();
    return {
      message: `Step ${this.session.currentStep} / ${MAX_STEP}`,
      state: this.getState()
    };
  }

  setStripeRhythm(mainRowsRaw, stripeRowsRaw) {
    if (this.session.mode === 'active' && this.session.locked) {
      throw new DomainError(409, 'Locked', 'Unlock or switch to Planning Mode to edit stripes.');
    }
    const mainRows = Number(mainRowsRaw);
    const stripeRows = Number(stripeRowsRaw);
    if (!Number.isInteger(mainRows) || !Number.isInteger(stripeRows) ||
        mainRows < 2 || mainRows > 14 || stripeRows < 1 || stripeRows > 6) {
      throw new DomainError(400, 'OutOfRange', 'Main rows must be 2 to 14 and Stripe rows must be 1 to 6.');
    }
    this.session.mainRows = mainRows;
    this.session.stripeRows = stripeRows;
    this._save();
    return {
      message: `${mainRows} Main / ${stripeRows} Stripe.`,
      state: this.getState()
    };
  }

  setStashOnHand(patch) {
    if (!patch || typeof patch !== 'object') {
      throw new DomainError(400, 'InvalidStash', 'Provide numeric on-hand grams for main, stripe, or trim.');
    }
    const updates = {};
    for (const key of ['main', 'stripe', 'trim']) {
      if (patch[key] === undefined) continue;
      if (patch[key] === null || patch[key] === '') {
        throw new DomainError(400, 'NegativeWeight', 'On-hand grams cannot be negative or empty.');
      }
      const val = Number(patch[key]);
      if (!Number.isFinite(val) || val < 0) {
        throw new DomainError(400, 'NegativeWeight', 'On-hand grams cannot be negative.');
      }
      updates[key] = Math.round(val * 100) / 100;
    }
    if (Object.keys(updates).length === 0) {
      throw new DomainError(400, 'InvalidStash', 'No on-hand gram roles were provided.');
    }
    // Merge only supplied roles so concurrent/rapid edits across different roles never clobber each other (P8)
    this.session.onHand = {
      ...this.session.onHand,
      ...updates
    };
    this._save();
    return {
      message: 'Yarn budget updated (4.2 m/g calibration).',
      state: this.getState()
    };
  }

  jumpToStep(stepRaw, confirmed = false, source = 'direct') {
    if (this.session.locked) {
      throw new DomainError(409, 'Locked', 'Unlock the timeline to jump to another step.');
    }
    const step = Number(stepRaw);
    if (!Number.isInteger(step) || step < 1 || step > MAX_STEP) {
      throw new DomainError(400, 'OutOfRange', `Step must be an integer between 1 and ${MAX_STEP}.`);
    }
    const isDestructiveTarget = (source === 'reset' || source === 'finish') ||
      (source === 'direct' && (step === 1 || step === MAX_STEP) && step !== this.session.currentStep);
    if (isDestructiveTarget && confirmed !== true) {
      throw new DomainError(409, 'ConfirmationRequired', 'Confirm Reset or Finish before overwriting your row position.');
    }

    const previousStep = this.session.currentStep;
    if (step !== previousStep) {
      this.session.lastUndoStep = previousStep;
      this.session.currentStep = step;
    }
    this._save();
    return {
      message: `Step ${this.session.currentStep} / ${MAX_STEP}`,
      state: this.getState()
    };
  }

  undoJump() {
    if (this.session.lastUndoStep === null) {
      throw new DomainError(400, 'NothingToUndo', 'No previous step available to restore.');
    }
    this.session.currentStep = clamp(this.session.lastUndoStep, 1, MAX_STEP);
    this.session.lastUndoStep = null;
    this._save();
    return {
      message: `Restored step ${this.session.currentStep} / ${MAX_STEP}.`,
      state: this.getState()
    };
  }

  dismissUndo() {
    this.session.lastUndoStep = null;
    this._save();
    return {
      message: 'Undo dismissed.',
      state: this.getState()
    };
  }

  addStashEntry(input) {
    if (!input || typeof input !== 'object') {
      throw new DomainError(400, 'InvalidEntry', 'Color, location, positive quantity, and non-negative grams are required.');
    }
    const color = String(input.color || '').trim();
    const textureWeight = String(input.textureWeight || 'Smooth / Medium').trim();
    const location = String(input.location || '').trim();
    const quantity = Number(input.quantity);

    if (!color || !location || !Number.isFinite(quantity) || quantity <= 0) {
      throw new DomainError(400, 'InvalidEntry', 'Color, location, positive quantity, and non-negative grams are required.');
    }

    let knownGrams = null;
    if (input.knownGrams !== undefined && input.knownGrams !== null && input.knownGrams !== '') {
      const g = Number(input.knownGrams);
      if (!Number.isFinite(g) || g < 0) {
        throw new DomainError(400, 'InvalidEntry', 'Color, location, positive quantity, and non-negative grams are required.');
      }
      knownGrams = Math.round(g * 100) / 100;
    }

    const ref = input.referenceId ? findReferenceYarn(input.referenceId) : null;
    if (input.referenceId && !ref) {
      throw new DomainError(400, 'InvalidReference', 'Selected verified Nordic yarn was not found.');
    }

    let confidence = 'unlabeled';
    if (ref) {
      confidence = 'confirmed';
    } else if (input.confidence && VALID_CONFIDENCES.has(input.confidence)) {
      confidence = input.confidence;
    }

    const id = nextYrnId(this.stashEntries);
    const entry = {
      id,
      confidence,
      brand: String(input.brand || '').trim() || (confidence === 'obscured' ? 'Labeled (obscured)' : 'Unlabeled'),
      yarnLine: String(input.yarnLine || '').trim() || 'Unknown',
      color,
      textureWeight,
      fiberContent: String(input.fiberContent || '').trim() || 'Unknown',
      skeinGrams: null,
      skeinMeters: null,
      metersPerGram: null,
      weightLengthLabel: knownGrams !== null ? `${knownGrams} g (weighed)` : 'Unknown',
      knownGrams,
      needleLabel: null,
      gaugeSts: null,
      gaugeLabel: null,
      careInstructions: null,
      quantity: Math.round(quantity * 100) / 100,
      location,
      referenceCatalogId: null,
      sourceUrl: null,
      retailerUrl: null,
      notes: String(input.notes || '').trim()
    };

    if (ref) {
      applyReferenceToEntry(entry, ref);
    }

    this.stashEntries.push(entry);
    this._save();
    return {
      message: `Added ${id} to yarn stash.`,
      entry,
      stashInventory: this.getStashInventory(),
      state: this.getState()
    };
  }

  updateStashEntry(input) {
    if (!input || typeof input !== 'object' || !input.id) {
      throw new DomainError(400, 'InvalidUpdate', 'Entry ID is required.');
    }
    const idx = this.stashEntries.findIndex(e => e.id === input.id);
    if (idx === -1) {
      throw new DomainError(404, 'NotFound', 'Stash entry not found.');
    }

    // Validate before mutating
    if (input.quantity !== undefined && input.quantity !== null && input.quantity !== '') {
      const q = Number(input.quantity);
      if (!Number.isFinite(q) || q <= 0) {
        throw new DomainError(400, 'InvalidUpdate', 'Quantity must be positive and weighed grams cannot be negative.');
      }
    }
    if (input.knownGrams !== undefined && input.knownGrams !== null && input.knownGrams !== '') {
      const g = Number(input.knownGrams);
      if (!Number.isFinite(g) || g < 0) {
        throw new DomainError(400, 'InvalidUpdate', 'Quantity must be positive and weighed grams cannot be negative.');
      }
    }
    if (input.confidence !== undefined && input.confidence !== '' && !VALID_CONFIDENCES.has(input.confidence)) {
      throw new DomainError(400, 'InvalidUpdate', 'Invalid identification confidence level.');
    }

    const ref = input.referenceId ? findReferenceYarn(input.referenceId) : null;
    if (input.referenceId && !ref) {
      throw new DomainError(400, 'InvalidUpdate', 'Selected verified Nordic yarn was not found.');
    }

    const entry = { ...this.stashEntries[idx] };

    if (input.color !== undefined) {
      const c = String(input.color).trim();
      if (!c) throw new DomainError(400, 'InvalidUpdate', 'Color description cannot be empty.');
      entry.color = c;
    }
    if (input.textureWeight !== undefined && String(input.textureWeight).trim()) {
      entry.textureWeight = String(input.textureWeight).trim();
    }
    if (input.location !== undefined) {
      const loc = String(input.location).trim();
      if (!loc) throw new DomainError(400, 'InvalidUpdate', 'Storage location cannot be empty.');
      entry.location = loc;
    }
    if (input.quantity !== undefined && input.quantity !== null && input.quantity !== '') {
      entry.quantity = Math.round(Number(input.quantity) * 100) / 100;
    }
    if (input.knownGrams !== undefined) {
      if (input.knownGrams === null || input.knownGrams === '') {
        entry.knownGrams = null;
      } else {
        entry.knownGrams = Math.round(Number(input.knownGrams) * 100) / 100;
      }
    }
    if (input.notes !== undefined) {
      entry.notes = String(input.notes).trim();
    }
    if (input.brand !== undefined && String(input.brand).trim()) {
      entry.brand = String(input.brand).trim();
    }
    if (input.yarnLine !== undefined && String(input.yarnLine).trim()) {
      entry.yarnLine = String(input.yarnLine).trim();
    }
    if (input.confidence !== undefined && input.confidence !== '') {
      entry.confidence = input.confidence;
    }
    if (ref) {
      applyReferenceToEntry(entry, ref);
    }

    this.stashEntries[idx] = entry;

    // If any role is linked to this entry and available grams are now known, sync onHand
    const avail = getAvailableGrams(entry);
    if (avail !== null) {
      for (const role of ['main', 'stripe', 'trim']) {
        if (this.roleLinks[role] === entry.id) {
          this.session.onHand[role] = avail;
        }
      }
    }

    this._save();
    return {
      message: `Updated ${entry.id}.`,
      entry,
      stashInventory: this.getStashInventory(),
      state: this.getState()
    };
  }

  linkRoleToStash(role, entryId) {
    if (!VALID_ROLES.has(role)) {
      throw new DomainError(400, 'InvalidRole', 'Yarn role must be main, stripe, or trim.');
    }
    if (entryId === null || entryId === undefined || entryId === '') {
      this.roleLinks[role] = null;
      this._save();
      return {
        message: `Unlinked ${role} back to manual grams (${LILLE_STRIBE_6M.defaultMetersPerGram} m/g).`,
        state: this.getState()
      };
    }

    const entry = this.stashEntries.find(e => e.id === entryId);
    if (!entry) {
      throw new DomainError(404, 'NotFound', 'Selected stash entry was not found.');
    }

    this.roleLinks[role] = entry.id;
    const avail = getAvailableGrams(entry);
    if (avail !== null) {
      // Verified or weighed entry supplies available grams
      this.session.onHand[role] = avail;
    }
    // If unweighed (avail === null, e.g. YRN-16), preserve existing manual onHand[role] without fabricating weight.
    this._save();
    return {
      message: `Linked ${entry.id} to ${role}.`,
      state: this.getState()
    };
  }

  exportSnapshot() {
    return {
      format: 'neuloa-workspace-snapshot',
      formatVersion: 1,
      exportedAt: new Date().toISOString(),
      session: {
        ...this.session,
        onHand: { ...this.session.onHand }
      },
      roleLinks: { ...this.roleLinks },
      stashEntries: this.stashEntries.map(e => ({ ...e }))
    };
  }

  importSnapshot(candidate) {
    const errMsg = 'Invalid or corrupted backup file. Existing workspace was not changed.';
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
      throw new DomainError(400, 'InvalidSnapshot', errMsg);
    }
    if (candidate.format !== 'neuloa-workspace-snapshot' || candidate.formatVersion !== 1) {
      throw new DomainError(400, 'InvalidSnapshot', errMsg);
    }
    const s = candidate.session;
    if (!s || typeof s !== 'object' || Array.isArray(s)) {
      throw new DomainError(400, 'InvalidSnapshot', errMsg);
    }
    if (!VALID_MODES.has(s.mode) || typeof s.locked !== 'boolean') {
      throw new DomainError(400, 'InvalidSnapshot', errMsg);
    }
    if (!Number.isInteger(s.currentStep) || s.currentStep < 1 || s.currentStep > MAX_STEP) {
      throw new DomainError(400, 'InvalidSnapshot', errMsg);
    }
    if (!Number.isInteger(s.mainRows) || s.mainRows < 2 || s.mainRows > 14) {
      throw new DomainError(400, 'InvalidSnapshot', errMsg);
    }
    if (!Number.isInteger(s.stripeRows) || s.stripeRows < 1 || s.stripeRows > 6) {
      throw new DomainError(400, 'InvalidSnapshot', errMsg);
    }
    if (!s.onHand || typeof s.onHand !== 'object') {
      throw new DomainError(400, 'InvalidSnapshot', errMsg);
    }
    for (const k of ['main', 'stripe', 'trim']) {
      if (typeof s.onHand[k] !== 'number' || !Number.isFinite(s.onHand[k]) || s.onHand[k] < 0) {
        throw new DomainError(400, 'InvalidSnapshot', errMsg);
      }
    }

    if (!Array.isArray(candidate.stashEntries) || candidate.stashEntries.length === 0) {
      throw new DomainError(400, 'InvalidSnapshot', errMsg);
    }

    const seenIds = new Set();
    const validatedEntries = [];
    for (const rawEntry of candidate.stashEntries) {
      if (!rawEntry || typeof rawEntry !== 'object' || Array.isArray(rawEntry)) {
        throw new DomainError(400, 'InvalidSnapshot', errMsg);
      }
      const id = typeof rawEntry.id === 'string' ? rawEntry.id.trim() : '';
      if (!id || seenIds.has(id)) {
        throw new DomainError(400, 'InvalidSnapshot', errMsg);
      }
      if (!VALID_CONFIDENCES.has(rawEntry.confidence)) {
        throw new DomainError(400, 'InvalidSnapshot', errMsg);
      }
      if (typeof rawEntry.color !== 'string' || !rawEntry.color.trim()) {
        throw new DomainError(400, 'InvalidSnapshot', errMsg);
      }
      if (typeof rawEntry.location !== 'string' || !rawEntry.location.trim()) {
        throw new DomainError(400, 'InvalidSnapshot', errMsg);
      }
      if (typeof rawEntry.quantity !== 'number' || !Number.isFinite(rawEntry.quantity) || rawEntry.quantity <= 0) {
        throw new DomainError(400, 'InvalidSnapshot', errMsg);
      }
      if (rawEntry.knownGrams !== null && rawEntry.knownGrams !== undefined) {
        if (typeof rawEntry.knownGrams !== 'number' || !Number.isFinite(rawEntry.knownGrams) || rawEntry.knownGrams < 0) {
          throw new DomainError(400, 'InvalidSnapshot', errMsg);
        }
      }
      seenIds.add(id);
      validatedEntries.push(normalizeStashEntry(rawEntry));
    }

    const validatedLinks = defaultRoleLinks();
    if (candidate.roleLinks !== undefined && candidate.roleLinks !== null) {
      if (typeof candidate.roleLinks !== 'object' || Array.isArray(candidate.roleLinks)) {
        throw new DomainError(400, 'InvalidSnapshot', errMsg);
      }
      for (const role of ['main', 'stripe', 'trim']) {
        const linkedId = candidate.roleLinks[role];
        if (linkedId === null || linkedId === undefined || linkedId === '') {
          validatedLinks[role] = null;
        } else if (typeof linkedId === 'string' && seenIds.has(linkedId)) {
          validatedLinks[role] = linkedId;
        } else {
          throw new DomainError(400, 'InvalidSnapshot', errMsg);
        }
      }
    }

    // All checks passed — commit atomically
    this.session = sanitizeLoadedSession(s);
    this.roleLinks = validatedLinks;
    this.stashEntries = validatedEntries;
    this._save();

    return {
      message: `Workspace restored (${this.stashEntries.length} stash entries, step ${this.session.currentStep} / ${MAX_STEP}).`,
      state: this.getState(),
      stashInventory: this.getStashInventory()
    };
  }
}

module.exports = {
  NeuloaStore,
  DomainError
};
