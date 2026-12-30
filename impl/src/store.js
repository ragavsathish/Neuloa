'use strict';

const fs = require('fs');
const path = require('path');
const { LILLE_STRIBE_6M, PALETTE, ABBREVIATIONS } = require('./pattern-config');
const { buildTimeline, computeYarnBudget } = require('./engine');

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function clampNonNegNumber(val, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n * 100) / 100;
}

function createDefaultSession(config) {
  const s = config || LILLE_STRIBE_6M;
  return {
    mode: 'active',
    locked: true,
    currentStep: 1,
    mainRows: s.defaultStripe.mainRows,
    stripeRows: s.defaultStripe.stripeRows,
    onHand: {
      main: s.defaultOnHand.main,
      stripe: s.defaultOnHand.stripe,
      trim: s.defaultOnHand.trim,
    },
    lastUndoStep: null,
  };
}

function sanitizeLoadedSession(raw, config) {
  const s = config || LILLE_STRIBE_6M;
  const def = createDefaultSession(s);
  if (!raw || typeof raw !== 'object') return def;

  const mode = raw.mode === 'planning' || raw.mode === 'active' ? raw.mode : def.mode;
  const locked = typeof raw.locked === 'boolean' ? raw.locked : def.locked;
  const currentStep = clampInt(raw.currentStep, 1, 233, def.currentStep);
  const mainRows = clampInt(
    raw.mainRows,
    s.stripeBounds.mainMin,
    s.stripeBounds.mainMax,
    def.mainRows
  );
  const stripeRows = clampInt(
    raw.stripeRows,
    s.stripeBounds.stripeMin,
    s.stripeBounds.stripeMax,
    def.stripeRows
  );

  const rawHand = raw.onHand && typeof raw.onHand === 'object' ? raw.onHand : {};
  const onHand = {
    main: clampNonNegNumber(rawHand.main, def.onHand.main),
    stripe: clampNonNegNumber(rawHand.stripe, def.onHand.stripe),
    trim: clampNonNegNumber(rawHand.trim, def.onHand.trim),
  };

  let lastUndoStep = null;
  if (raw.lastUndoStep !== null && raw.lastUndoStep !== undefined) {
    const n = Number(raw.lastUndoStep);
    if (Number.isFinite(n)) {
      lastUndoStep = clampInt(n, 1, 233, null);
    }
  }

  return {
    mode,
    locked,
    currentStep,
    mainRows,
    stripeRows,
    onHand,
    lastUndoStep,
  };
}

function createStore(options = {}) {
  const config = options.config || LILLE_STRIBE_6M;
  const dataFile =
    options.dataFile ||
    process.env.NEULOA_DATA_FILE ||
    path.join(__dirname, '..', 'data', 'session.json');

  let session = createDefaultSession(config);
  let persistenceAvailable = true;
  let persistenceNotice = null;
  let cachedTimeline = null;
  let cachedKey = '';

  function ensureTimeline() {
    const key = `${session.mainRows}:${session.stripeRows}`;
    if (!cachedTimeline || cachedKey !== key) {
      cachedTimeline = buildTimeline(config, session.mainRows, session.stripeRows);
      cachedKey = key;
    }
    return cachedTimeline;
  }

  function loadFromDisk() {
    try {
      if (fs.existsSync(dataFile)) {
        const text = fs.readFileSync(dataFile, 'utf8');
        const parsed = JSON.parse(text);
        session = sanitizeLoadedSession(parsed, config);
      }
      persistenceAvailable = true;
      persistenceNotice = null;
    } catch (err) {
      // Fall back safely to defaults on unreadable/corrupt file, reporting notice if I/O failed
      session = createDefaultSession(config);
      if (err && err.code && err.code !== 'ENOENT') {
        persistenceAvailable = false;
        persistenceNotice = `Storage read warning (${err.code}): running with in-memory defaults.`;
      }
    }
  }

  function saveToDisk() {
    try {
      const dir = path.dirname(dataFile);
      fs.mkdirSync(dir, { recursive: true });
      const tmpFile = `${dataFile}.${process.pid}.${Date.now()}.tmp`;
      const payload = JSON.stringify(session, null, 2);
      fs.writeFileSync(tmpFile, payload, 'utf8');
      fs.renameSync(tmpFile, dataFile);
      persistenceAvailable = true;
      persistenceNotice = null;
      return true;
    } catch (err) {
      persistenceAvailable = false;
      persistenceNotice = `Unable to persist session to disk (${err.code || 'IO_ERROR'}): changes are kept in memory for this session.`;
      return false;
    }
  }

  loadFromDisk();

  function getDerivedState() {
    const tl = ensureTimeline();
    const totalSteps = tl.steps.length;
    const stepIdx = clampInt(session.currentStep, 1, totalSteps, 1) - 1;
    const activeStep = tl.steps[stepIdx];
    const yarnBudget = computeYarnBudget(tl.steps, session.onHand, config);

    const progressPercent =
      session.currentStep >= totalSteps
        ? 100
        : Math.floor(((session.currentStep - 1) / Math.max(1, totalSteps - 1)) * 100);

    return {
      pattern: {
        id: config.patternId,
        name: config.patternName,
        sizeLabel: config.sizeLabel,
        sizeFullLabel: config.sizeFullLabel,
        gauge: `${config.gaugeStsPer10Cm} sts × ${config.gaugeRowsPer10Cm} rows / 10 cm`,
        needles: `${config.mainNeedleMm} mm / ${config.edgeNeedleMm} mm`,
        dimensionsCm: config.dimensionsCm,
        stripeBounds: config.stripeBounds,
        stripePresets: config.stripePresets,
      },
      palette: PALETTE,
      abbreviations: ABBREVIATIONS,
      session: {
        mode: session.mode,
        locked: session.locked,
        currentStep: session.currentStep,
        mainRows: session.mainRows,
        stripeRows: session.stripeRows,
        onHand: { ...session.onHand },
        lastUndoStep: session.lastUndoStep,
        persistenceAvailable,
        persistenceNotice,
      },
      totalSteps,
      totalStitches: yarnBudget.totalStitches,
      totalGrams: yarnBudget.totalGrams,
      totalGramsDisplay: yarnBudget.totalGramsDisplay,
      progressPercent,
      stripes: {
        mainRows: session.mainRows,
        stripeRows: session.stripeRows,
        yokeStripes: tl.meta.yokeStripes,
        bodyStripes: tl.meta.bodyStripes,
        sleeveStripes: tl.meta.sleeveStripes,
      },
      cleanEnding: tl.meta.cleanEnding,
      yarnBudget,
      activeStep,
      sections: tl.sections,
    };
  }

  function getStepsPayload() {
    const tl = ensureTimeline();
    return {
      totalSteps: tl.steps.length,
      mainRows: session.mainRows,
      stripeRows: session.stripeRows,
      sections: tl.sections,
      steps: tl.steps,
    };
  }

  function switchMode(targetMode) {
    if (targetMode !== 'active' && targetMode !== 'planning') {
      return {
        status: 400,
        body: {
          ok: false,
          code: 'InvalidMode',
          error: 'Mode must be "active" or "planning".',
          state: getDerivedState(),
        },
      };
    }
    session.mode = targetMode;
    saveToDisk();
    return {
      status: 200,
      body: {
        ok: true,
        message: `Mode: ${targetMode}.`,
        state: getDerivedState(),
      },
    };
  }

  function setStripeRhythm(mainRowsRaw, stripeRowsRaw) {
    if (session.mode === 'active' && session.locked) {
      return {
        status: 409,
        body: {
          ok: false,
          code: 'Locked',
          error: 'Unlock or switch to Planning Mode to edit stripes.',
          state: getDerivedState(),
        },
      };
    }
    const m = Number(mainRowsRaw);
    const st = Number(stripeRowsRaw);
    const { mainMin, mainMax, stripeMin, stripeMax } = config.stripeBounds;
    if (
      !Number.isInteger(m) ||
      !Number.isInteger(st) ||
      m < mainMin ||
      m > mainMax ||
      st < stripeMin ||
      st > stripeMax
    ) {
      return {
        status: 400,
        body: {
          ok: false,
          code: 'OutOfRange',
          error: `Main rows must be ${mainMin} to ${mainMax} and Stripe rows must be ${stripeMin} to ${stripeMax}.`,
          state: getDerivedState(),
        },
      };
    }
    session.mainRows = m;
    session.stripeRows = st;
    saveToDisk();
    return {
      status: 200,
      body: {
        ok: true,
        message: `${m} Main / ${st} Stripe.`,
        state: getDerivedState(),
      },
    };
  }

  function setStashOnHand(payload) {
    if (!payload || typeof payload !== 'object') {
      return {
        status: 400,
        body: {
          ok: false,
          code: 'InvalidPayload',
          error: 'Expected stash weight fields (main, stripe, trim).',
          state: getDerivedState(),
        },
      };
    }
    const next = { ...session.onHand };
    for (const key of ['main', 'stripe', 'trim']) {
      if (payload[key] !== undefined && payload[key] !== null && payload[key] !== '') {
        const val = Number(payload[key]);
        if (!Number.isFinite(val) || val < 0) {
          return {
            status: 400,
            body: {
              ok: false,
              code: 'NegativeWeight',
              error: 'On-hand grams cannot be negative.',
              state: getDerivedState(),
            },
          };
        }
        next[key] = Math.round(val * 100) / 100;
      }
    }
    session.onHand = next;
    saveToDisk();
    return {
      status: 200,
      body: {
        ok: true,
        message: `Yarn budget updated (${config.metersPerGram} m/g calibration).`,
        state: getDerivedState(),
      },
    };
  }

  function stepRow(deltaRaw) {
    const delta = Number(deltaRaw);
    if (delta !== 1 && delta !== -1) {
      return {
        status: 400,
        body: {
          ok: false,
          code: 'InvalidDelta',
          error: 'Step delta must be -1 or 1.',
          state: getDerivedState(),
        },
      };
    }
    const tl = ensureTimeline();
    const totalSteps = tl.steps.length;
    session.currentStep = clampInt(session.currentStep + delta, 1, totalSteps, session.currentStep);
    // P3: Normal single-step clears pending Undo banner
    session.lastUndoStep = null;
    saveToDisk();
    return {
      status: 200,
      body: {
        ok: true,
        message: `Step ${session.currentStep} / ${totalSteps}`,
        state: getDerivedState(),
      },
    };
  }

  function toggleLock(lockedRaw) {
    if (typeof lockedRaw !== 'boolean') {
      return {
        status: 400,
        body: {
          ok: false,
          code: 'InvalidLock',
          error: 'locked must be a boolean.',
          state: getDerivedState(),
        },
      };
    }
    session.locked = lockedRaw;
    saveToDisk();
    return {
      status: 200,
      body: {
        ok: true,
        message: `Touch lock ${lockedRaw ? 'enabled' : 'disabled'}.`,
        state: getDerivedState(),
      },
    };
  }

  function jumpToStep(stepRaw, confirmedRaw, source) {
    if (session.locked) {
      return {
        status: 409,
        body: {
          ok: false,
          code: 'Locked',
          error: 'Unlock the timeline to jump to another step.',
          state: getDerivedState(),
        },
      };
    }
    const tl = ensureTimeline();
    const totalSteps = tl.steps.length;
    const targetStep = Number(stepRaw);
    if (!Number.isInteger(targetStep) || targetStep < 1 || targetStep > totalSteps) {
      return {
        status: 400,
        body: {
          ok: false,
          code: 'OutOfRange',
          error: `Step must be an integer between 1 and ${totalSteps}.`,
          state: getDerivedState(),
        },
      };
    }

    const isDestructiveBoundary =
      (targetStep === 1 || targetStep === totalSteps) && targetStep !== session.currentStep;
    const isDirectSectionOrConfirmed = source === 'section' || confirmedRaw === true;

    if (isDestructiveBoundary && !isDirectSectionOrConfirmed) {
      return {
        status: 409,
        body: {
          ok: false,
          code: 'ConfirmationRequired',
          error: 'Confirm Reset or Finish before overwriting your row position.',
          state: getDerivedState(),
        },
      };
    }

    const prevStep = session.currentStep;
    if (targetStep !== prevStep) {
      session.lastUndoStep = prevStep;
    }
    session.currentStep = targetStep;
    saveToDisk();
    return {
      status: 200,
      body: {
        ok: true,
        message: `Step ${targetStep} / ${totalSteps}`,
        state: getDerivedState(),
      },
    };
  }

  function undoJump(optionsObj = {}) {
    if (optionsObj && optionsObj.dismiss === true) {
      session.lastUndoStep = null;
      saveToDisk();
      return {
        status: 200,
        body: {
          ok: true,
          message: 'Undo dismissed.',
          state: getDerivedState(),
        },
      };
    }
    if (session.lastUndoStep === null) {
      return {
        status: 409,
        body: {
          ok: false,
          code: 'NothingToUndo',
          error: 'No recent jump to undo.',
          state: getDerivedState(),
        },
      };
    }
    const tl = ensureTimeline();
    const totalSteps = tl.steps.length;
    session.currentStep = clampInt(session.lastUndoStep, 1, totalSteps, 1);
    session.lastUndoStep = null;
    saveToDisk();
    return {
      status: 200,
      body: {
        ok: true,
        message: `Restored step ${session.currentStep} / ${totalSteps}.`,
        state: getDerivedState(),
      },
    };
  }

  return {
    dataFile,
    getDerivedState,
    getStepsPayload,
    switchMode,
    setStripeRhythm,
    setStashOnHand,
    stepRow,
    toggleLock,
    jumpToStep,
    undoJump,
    reload: loadFromDisk,
  };
}

module.exports = {
  createStore,
  sanitizeLoadedSession,
};
