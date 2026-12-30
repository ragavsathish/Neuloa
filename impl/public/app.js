'use strict';

(function () {
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const appState = {
    data: null,
    steps: [],
    stepsKey: '',
    activeTab: 'canvas',
    showGuides: true,
    isPlaying: false,
    playTimer: null,
    pendingConfirm: null, // { targetStep: number, label: string } | null
    stashReqSeq: 0,
  };

  // Cached DOM references
  const dom = {
    btnModeActive: document.getElementById('btnModeActive'),
    btnModePlanning: document.getElementById('btnModePlanning'),
    btnLockToggle: document.getElementById('btnLockToggle'),
    lockLabel: document.getElementById('lockLabel'),
    persistenceNotice: document.getElementById('persistenceNotice'),

    tabCanvas: document.getElementById('tabCanvas'),
    tabLog: document.getElementById('tabLog'),
    tabPanelCanvas: document.getElementById('tabPanelCanvas'),
    tabPanelLog: document.getElementById('tabPanelLog'),
    guidesToggleWrap: document.getElementById('guidesToggleWrap'),
    toggleGuides: document.getElementById('toggleGuides'),
    vizCaption: document.getElementById('vizCaption'),
    garmentSvg: document.getElementById('garmentSvg'),
    logJumpBar: document.getElementById('logJumpBar'),
    logLockHint: document.getElementById('logLockHint'),
    logList: document.getElementById('logList'),

    activePanel: document.getElementById('activePanel'),
    planningPanel: document.getElementById('planningPanel'),

    btnPrev: document.getElementById('btnPrev'),
    btnNext: document.getElementById('btnNext'),
    stepNumber: document.getElementById('stepNumber'),
    stepProgressPct: document.getElementById('stepProgressPct'),
    stepModePill: document.getElementById('stepModePill'),
    inspectorSectionTitle: document.getElementById('inspectorSectionTitle'),
    badgeColorChange: document.getElementById('badgeColorChange'),
    badgeNeedleChange: document.getElementById('badgeNeedleChange'),
    badgeNeedleText: document.getElementById('badgeNeedleText'),
    chipColorSwatch: document.getElementById('chipColorSwatch'),
    chipColorText: document.getElementById('chipColorText'),
    chipNeedle: document.getElementById('chipNeedle'),
    instructionEn: document.getElementById('instructionEn'),
    instructionSe: document.getElementById('instructionSe'),
    breakdownGrid: document.getElementById('breakdownGrid'),
    abbrList: document.getElementById('abbrList'),

    confirmBanner: document.getElementById('confirmBanner'),
    confirmMessage: document.getElementById('confirmMessage'),
    btnConfirmYes: document.getElementById('btnConfirmYes'),
    btnConfirmCancel: document.getElementById('btnConfirmCancel'),
    undoBanner: document.getElementById('undoBanner'),
    undoMessage: document.getElementById('undoMessage'),
    btnUndo: document.getElementById('btnUndo'),
    btnDismissUndo: document.getElementById('btnDismissUndo'),

    stepScrubber: document.getElementById('stepScrubber'),
    btnPlay: document.getElementById('btnPlay'),
    playBtnLabel: document.getElementById('playBtnLabel'),
    btnReset: document.getElementById('btnReset'),
    btnFinish: document.getElementById('btnFinish'),
    lockStatusHint: document.getElementById('lockStatusHint'),

    presetBtns: Array.from(document.querySelectorAll('.preset-btn')),
    sliderMainRows: document.getElementById('sliderMainRows'),
    sliderStripeRows: document.getElementById('sliderStripeRows'),
    valMainRows: document.getElementById('valMainRows'),
    valStripeRows: document.getElementById('valStripeRows'),
    stripeCountsSummary: document.getElementById('stripeCountsSummary'),
    cleanEndingBody: document.getElementById('cleanEndingBody'),
    cleanEndingSleeves: document.getElementById('cleanEndingSleeves'),

    budgetTotalPill: document.getElementById('budgetTotalPill'),
    budgetCalibration: document.getElementById('budgetCalibration'),
    stashValidationError: document.getElementById('stashValidationError'),
    roleDom: {
      main: {
        status: document.getElementById('statusMain'),
        stats: document.getElementById('statsMain'),
        input: document.getElementById('inputOnHandMain'),
        covText: document.getElementById('covTextMain'),
        covTrack: document.getElementById('covBarTrackMain'),
        covFill: document.getElementById('covBarFillMain'),
      },
      stripe: {
        status: document.getElementById('statusStripe'),
        stats: document.getElementById('statsStripe'),
        input: document.getElementById('inputOnHandStripe'),
        covText: document.getElementById('covTextStripe'),
        covTrack: document.getElementById('covBarTrackStripe'),
        covFill: document.getElementById('covBarFillStripe'),
      },
      trim: {
        status: document.getElementById('statusTrim'),
        stats: document.getElementById('statsTrim'),
        input: document.getElementById('inputOnHandTrim'),
        covText: document.getElementById('covTextTrim'),
        covTrack: document.getElementById('covBarTrackTrim'),
        covFill: document.getElementById('covBarFillTrim'),
      },
    },
    liveAnnouncer: document.getElementById('liveAnnouncer'),
  };

  function announce(msg) {
    if (!msg) return;
    dom.liveAnnouncer.textContent = '';
    requestAnimationFrame(() => {
      dom.liveAnnouncer.textContent = msg;
    });
  }

  function formatInt(n) {
    return Number(n).toLocaleString('en-US');
  }

  function pluralRow(n) {
    return n === 1 ? '1 row' : `${n} rows`;
  }

  async function apiGet(path) {
    const res = await fetch(path, { headers: { Accept: 'application/json' }, cache: 'no-store' });
    const data = await res.json();
    return { status: res.status, data };
  }

  async function apiPost(path, body) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body || {}),
    });
    const data = await res.json();
    return { status: res.status, data };
  }

  async function ensureStepsLoaded(mainRows, stripeRows) {
    const key = `${mainRows}:${stripeRows}`;
    if (appState.stepsKey === key && appState.steps.length === 233) {
      return;
    }
    const { data } = await apiGet('/api/steps');
    if (data && Array.isArray(data.steps)) {
      appState.steps = data.steps;
      appState.stepsKey = `${data.mainRows}:${data.stripeRows}`;
      buildLogList();
    }
  }

  function stopPlayback() {
    if (appState.playTimer !== null) {
      clearInterval(appState.playTimer);
      appState.playTimer = null;
    }
    appState.isPlaying = false;
    dom.playBtnLabel.textContent = 'Play';
    dom.btnPlay.setAttribute('aria-label', 'Play row animation');
  }

  function openConfirm(targetStep, label) {
    // P3: Mutually exclusive — hide Undo whenever Confirm opens
    appState.pendingConfirm = { targetStep, label };
    renderGuardBanners();
  }

  function closeConfirm() {
    appState.pendingConfirm = null;
    renderGuardBanners();
  }

  function renderGuardBanners() {
    const s = appState.data && appState.data.session;
    if (!s) return;

    if (appState.pendingConfirm) {
      dom.undoBanner.hidden = true;
      dom.confirmMessage.textContent = appState.pendingConfirm.label;
      dom.confirmBanner.hidden = false;
      return;
    }

    dom.confirmBanner.hidden = true;
    if (s.lastUndoStep !== null && s.lastUndoStep !== undefined && s.lastUndoStep !== s.currentStep) {
      dom.undoMessage.textContent = `Jumped from Step ${s.lastUndoStep}.`;
      dom.undoBanner.hidden = false;
    } else {
      dom.undoBanner.hidden = true;
    }
  }

  function scrollLogRowIntoView(stepNum) {
    if (appState.activeTab !== 'log') return;
    const container = dom.logList;
    const row = container.querySelector(`[data-step="${stepNum}"]`);
    if (!row) return;
    const containerRect = container.getBoundingClientRect();
    const rowRect = row.getBoundingClientRect();
    const relativeTop = rowRect.top - containerRect.top + container.scrollTop;
    const targetTop = Math.max(
      0,
      relativeTop - container.clientHeight / 2 + row.offsetHeight / 2
    );
    container.scrollTop = targetTop;
  }

  function setActiveTab(tabName) {
    appState.activeTab = tabName;
    const isCanvas = tabName === 'canvas';
    dom.tabCanvas.classList.toggle('is-active', isCanvas);
    dom.tabCanvas.setAttribute('aria-selected', String(isCanvas));
    dom.tabLog.classList.toggle('is-active', !isCanvas);
    dom.tabLog.setAttribute('aria-selected', String(!isCanvas));

    dom.tabPanelCanvas.hidden = !isCanvas;
    dom.tabPanelLog.hidden = isCanvas;
    // P4: Hide Guides toggle whenever Row-by-Row Log tab is active
    dom.guidesToggleWrap.hidden = !isCanvas;

    if (!isCanvas && appState.data) {
      requestAnimationFrame(() => {
        scrollLogRowIntoView(appState.data.session.currentStep);
      });
    } else if (isCanvas && appState.data) {
      renderGarmentSvg();
    }
  }

  function renderAbbreviations(abbreviations) {
    if (!dom.abbrList.childElementCount && Array.isArray(abbreviations)) {
      const frag = document.createDocumentFragment();
      for (const item of abbreviations) {
        const div = document.createElement('div');
        div.className = 'abbr-item';
        const dt = document.createElement('dt');
        dt.textContent = item.term;
        if (item.lang === 'sv') dt.setAttribute('lang', 'sv');
        const dd = document.createElement('dd');
        dd.textContent = item.meaning;
        div.appendChild(dt);
        div.appendChild(dd);
        frag.appendChild(div);
      }
      dom.abbrList.appendChild(frag);
    }
  }

  function buildSectionJumpButtons(sections) {
    if (dom.logJumpBar.childElementCount === sections.length) return;
    dom.logJumpBar.textContent = '';
    const frag = document.createDocumentFragment();
    for (const sec of sections) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'jump-btn';
      btn.dataset.section = sec.key;
      btn.dataset.startStep = String(sec.startStep);
      btn.textContent = sec.label;
      btn.setAttribute('aria-label', `Jump to ${sec.label} (Step ${sec.startStep})`);
      btn.addEventListener('click', () => handleSectionJump(sec.startStep, sec.label));
      frag.appendChild(btn);
    }
    dom.logJumpBar.appendChild(frag);
  }

  function buildLogList() {
    dom.logList.textContent = '';
    const frag = document.createDocumentFragment();
    for (const st of appState.steps) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'log-row';
      btn.setAttribute('role', 'listitem');
      btn.dataset.step = String(st.step);

      const stepSpan = document.createElement('span');
      stepSpan.className = 'log-row-step';
      stepSpan.textContent = `#${st.step}`;

      const swatch = document.createElement('span');
      swatch.className = `swatch swatch-${st.role}`;
      swatch.setAttribute('aria-hidden', 'true');

      const body = document.createElement('span');
      body.className = 'log-row-body';

      const title = document.createElement('span');
      title.className = 'log-row-title';
      title.textContent = `${st.sectionTitle} · ${st.activeSts} sts`;

      const sub = document.createElement('span');
      sub.className = 'log-row-sub';
      sub.textContent = st.instruction;

      body.appendChild(title);
      body.appendChild(sub);
      btn.appendChild(stepSpan);
      btn.appendChild(swatch);
      btn.appendChild(body);

      btn.addEventListener('click', () => handleSectionJump(st.step, `Step ${st.step}`));
      frag.appendChild(btn);
    }
    dom.logList.appendChild(frag);
  }

  function syncLogState() {
    if (!appState.data) return;
    const { currentStep, locked, mode } = appState.data.session;
    const activeSection = appState.data.activeStep.section;
    const isLockedInActive = mode === 'active' && locked;

    dom.logLockHint.hidden = !isLockedInActive;

    const jumpBtns = dom.logJumpBar.querySelectorAll('.jump-btn');
    for (const btn of jumpBtns) {
      btn.disabled = isLockedInActive;
      btn.classList.toggle('is-current-section', btn.dataset.section === activeSection);
    }

    const rows = dom.logList.querySelectorAll('.log-row');
    for (const row of rows) {
      const stepNum = Number(row.dataset.step);
      const isCur = stepNum === currentStep;
      row.disabled = isLockedInActive;
      row.classList.toggle('is-active', isCur);
      if (isCur) {
        row.setAttribute('aria-current', 'step');
      } else {
        row.removeAttribute('aria-current');
      }
    }
  }

  function createSvgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    return el;
  }

  function renderGarmentSvg() {
    if (!appState.data || appState.steps.length !== 233) return;
    const svg = dom.garmentSvg;
    svg.textContent = '';

    const { session, palette, activeStep } = appState.data;
    const isPlanning = session.mode === 'planning';
    const visibleLimit = isPlanning ? 233 : session.currentStep;

    const cx = 250;
    const rowH = 2.45;
    const topY = 34;
    const neckRows = 5;
    const yokeRows = 41;
    const bodyRounds = 56;
    const hemRows = 5;
    const sleeveRounds = 58;
    const cuffRows = 5;
    const totalSleeveRows = sleeveRounds + cuffRows; // 63

    const neckW = 70;
    const bodyW = 152;
    const hemW = 140;
    const sleeveRowH = 2.38;
    const sleeveLen = totalSleeveRows * sleeveRowH; // 149.94
    const sleeveTopW = 54;
    const sleeveCuffW = 39;
    const sleeveAngleDeg = 30;

    const yokeStartY = topY + neckRows * rowH; // 46.25
    const bodyStartY = yokeStartY + yokeRows * rowH; // 146.7
    const hemStartY = bodyStartY + bodyRounds * rowH; // 283.9
    const hemEndY = hemStartY + hemRows * rowH; // 296.15

    const roleHex = {
      main: palette.main.hex,
      stripe: palette.stripe.hex,
      trim: palette.trim.hex,
    };
    const roleDark = {
      main: palette.main.dark,
      stripe: palette.stripe.dark,
      trim: palette.trim.dark,
    };

    // 1. Ghost silhouette (body + sleeves)
    const ghostGroup = createSvgEl('g', { id: 'svgGhost', opacity: '0.72' });

    const bodyGhostPts = [
      `${cx - neckW / 2},${topY}`,
      `${cx + neckW / 2},${topY}`,
      `${cx + neckW / 2},${yokeStartY}`,
      `${cx + bodyW / 2},${bodyStartY}`,
      `${cx + bodyW / 2},${hemStartY}`,
      `${cx + hemW / 2},${hemEndY}`,
      `${cx - hemW / 2},${hemEndY}`,
      `${cx - bodyW / 2},${hemStartY}`,
      `${cx - bodyW / 2},${bodyStartY}`,
      `${cx - neckW / 2},${yokeStartY}`,
    ].join(' ');

    ghostGroup.appendChild(
      createSvgEl('polygon', {
        points: bodyGhostPts,
        fill: '#EDE4D5',
        stroke: '#B5A898',
        'stroke-width': '1.2',
        'stroke-dasharray': '4 3',
      })
    );

    // Anatomical Front View:
    // Viewer's LEFT = Right Sleeve (side = -1, rotate +30deg)
    // Viewer's RIGHT = Left Sleeve (side = +1, rotate -30deg)
    const sleeveDefs = [
      {
        id: 'rightSleeveGroup',
        side: -1,
        mainSec: 'rightSleeve',
        cuffSec: 'rightCuff',
        anchorX: cx - bodyW / 2,
        anchorY: bodyStartY,
        rotate: sleeveAngleDeg,
      },
      {
        id: 'leftSleeveGroup',
        side: 1,
        mainSec: 'leftSleeve',
        cuffSec: 'leftCuff',
        anchorX: cx + bodyW / 2,
        anchorY: bodyStartY,
        rotate: -sleeveAngleDeg,
      },
    ];

    const sleeveGroups = [];

    for (const def of sleeveDefs) {
      const g = createSvgEl('g', {
        id: def.id,
        transform: `translate(${def.anchorX.toFixed(1)}, ${def.anchorY.toFixed(1)}) rotate(${def.rotate})`,
      });
      const xOuterTop = def.side === -1 ? -sleeveTopW : sleeveTopW;
      const xOuterCuff = def.side === -1 ? -sleeveCuffW : sleeveCuffW;
      const sleeveGhostPts = [
        `0,0`,
        `${xOuterTop},0`,
        `${xOuterCuff},${sleeveLen.toFixed(1)}`,
        `0,${sleeveLen.toFixed(1)}`,
      ].join(' ');
      g.appendChild(
        createSvgEl('polygon', {
          points: sleeveGhostPts,
          fill: '#EDE4D5',
          stroke: '#B5A898',
          'stroke-width': '1.2',
          'stroke-dasharray': '4 3',
        })
      );

      // Render knitted sleeve rows
      const slSteps = appState.steps.filter(
        (st) => st.section === def.mainSec || st.section === def.cuffSec
      );
      let activeSleeveOverlay = null;
      slSteps.forEach((st, idx) => {
        if (st.step > visibleLimit) return;
        const y = idx * sleeveRowH;
        const t = Math.min(1, idx / Math.max(1, sleeveRounds));
        const curW =
          idx < sleeveRounds
            ? sleeveTopW + (sleeveCuffW - sleeveTopW) * t
            : sleeveCuffW;
        const x = def.side === -1 ? -curW : 0;

        g.appendChild(
          createSvgEl('rect', {
            x: x.toFixed(1),
            y: y.toFixed(2),
            width: curW.toFixed(1),
            height: (sleeveRowH + 0.35).toFixed(2),
            fill: roleHex[st.role],
          })
        );

        // Subtle texture stripe cue for rolled cuff vs stockinette stripe
        if (st.stitchType === 'rolled' || st.role === 'stripe') {
          g.appendChild(
            createSvgEl('line', {
              x1: (x + 1.5).toFixed(1),
              y1: (y + sleeveRowH * 0.5).toFixed(2),
              x2: (x + curW - 1.5).toFixed(1),
              y2: (y + sleeveRowH * 0.5).toFixed(2),
              stroke: roleDark[st.role],
              'stroke-width': st.stitchType === 'rolled' ? '0.9' : '0.55',
              'stroke-dasharray': st.stitchType === 'rolled' ? '2 2' : '3 2',
              opacity: '0.6',
            })
          );
        }

        if (!isPlanning && st.step === session.currentStep) {
          activeSleeveOverlay = { x1: x, x2: x + curW, y: y + sleeveRowH * 0.5 };
        }
      });

      if (activeSleeveOverlay) {
        g.appendChild(buildActiveMarker(activeSleeveOverlay.x1, activeSleeveOverlay.x2, activeSleeveOverlay.y));
      }

      sleeveGroups.push(g);
    }

    svg.appendChild(ghostGroup);
    for (const sg of sleeveGroups) {
      svg.appendChild(sg);
    }

    // 2. Knitted Body / Yoke / Neck / Hem rows
    const knittedBodyGroup = createSvgEl('g', { id: 'svgBodyKnitted' });
    let activeBodyOverlay = null;

    for (const st of appState.steps) {
      if (st.step > visibleLimit) continue;
      let x1 = 0;
      let x2 = 0;
      let y = 0;

      if (st.section === 'neck') {
        y = topY + (st.rowInSection - 1) * rowH;
        x1 = cx - neckW / 2;
        x2 = cx + neckW / 2;
      } else if (st.section === 'yokeFlat' || st.section === 'yokeRound') {
        const t = st.rowInSection / yokeRows;
        const curW = neckW + (bodyW - neckW) * t;
        y = yokeStartY + (st.rowInSection - 1) * rowH;
        x1 = cx - curW / 2;
        x2 = cx + curW / 2;
      } else if (st.section === 'body') {
        y = bodyStartY + (st.rowInSection - 1) * rowH;
        x1 = cx - bodyW / 2;
        x2 = cx + bodyW / 2;
      } else if (st.section === 'hem') {
        y = hemStartY + (st.rowInSection - 1) * rowH;
        x1 = cx - hemW / 2;
        x2 = cx + hemW / 2;
      } else {
        continue;
      }

      knittedBodyGroup.appendChild(
        createSvgEl('rect', {
          x: x1.toFixed(1),
          y: y.toFixed(2),
          width: (x2 - x1).toFixed(1),
          height: (rowH + 0.35).toFixed(2),
          fill: roleHex[st.role],
        })
      );

      if (st.stitchType === 'rolled' || st.role === 'stripe') {
        knittedBodyGroup.appendChild(
          createSvgEl('line', {
            x1: (x1 + 2).toFixed(1),
            y1: (y + rowH * 0.5).toFixed(2),
            x2: (x2 - 2).toFixed(1),
            y2: (y + rowH * 0.5).toFixed(2),
            stroke: roleDark[st.role],
            'stroke-width': st.stitchType === 'rolled' ? '0.9' : '0.55',
            'stroke-dasharray': st.stitchType === 'rolled' ? '2 2' : '3 2',
            opacity: '0.6',
          })
        );
      }

      if (!isPlanning && st.step === session.currentStep) {
        activeBodyOverlay = { x1, x2, y: y + rowH * 0.5 };
      }
    }

    // Subtle raglan diagonal seams once yoke starts
    if (visibleLimit > neckRows) {
      const yokeProgress = Math.min(1, (visibleLimit - neckRows) / yokeRows);
      const endY = yokeStartY + yokeProgress * (bodyStartY - yokeStartY);
      const leftStartX = cx - neckW * 0.36;
      const rightStartX = cx + neckW * 0.36;
      const leftEndX = leftStartX + yokeProgress * (cx - bodyW / 2 + 4 - leftStartX);
      const rightEndX = rightStartX + yokeProgress * (cx + bodyW / 2 - 4 - rightStartX);

      for (const [sx, ex] of [
        [leftStartX, leftEndX],
        [rightStartX, rightEndX],
      ]) {
        knittedBodyGroup.appendChild(
          createSvgEl('line', {
            x1: sx.toFixed(1),
            y1: yokeStartY.toFixed(1),
            x2: ex.toFixed(1),
            y2: endY.toFixed(1),
            stroke: '#7A6C5D',
            'stroke-width': '1.2',
            'stroke-dasharray': '3 2',
            opacity: '0.75',
          })
        );
      }
    }

    // Crisp outer garment contour for knitted body
    if (visibleLimit >= 1) {
      knittedBodyGroup.appendChild(
        createSvgEl('rect', {
          x: (cx - 2).toFixed(1),
          y: (topY - 0.5).toFixed(1),
          width: '4',
          height: (neckRows * rowH * 0.85).toFixed(1),
          fill: '#F6F0E6',
          opacity: '0.85',
        })
      );
    }

    if (activeBodyOverlay) {
      knittedBodyGroup.appendChild(
        buildActiveMarker(activeBodyOverlay.x1, activeBodyOverlay.x2, activeBodyOverlay.y)
      );
    }

    svg.appendChild(knittedBodyGroup);

    // 3. Guides Layer (P2: R Sleeve / L Sleeve strictly OUTSIDE knitted fabric, toggled with Guides)
    if (appState.showGuides) {
      const guides = createSvgEl('g', { id: 'svgGuides', class: 'svg-guides' });

      // Keyhole guide (top center, above neck)
      guides.appendChild(
        createSvgEl('line', {
          x1: cx,
          y1: '21',
          x2: cx,
          y2: (topY - 2).toFixed(1),
          stroke: '#6D6155',
          'stroke-width': '1',
          'stroke-dasharray': '2 2',
        })
      );
      const keyholeText = createSvgEl('text', {
        x: cx,
        y: '16',
        'text-anchor': 'middle',
        fill: '#6D6155',
        'font-size': '10.5',
        'font-weight': '600',
      });
      keyholeText.textContent = 'Back-neck keyhole (Flat Rows 1–16)';
      guides.appendChild(keyholeText);

      // P2: R Sleeve label positioned strictly OUTSIDE the outer left edge of Right Sleeve
      const rSleeveText = createSvgEl('text', {
        id: 'labelRightSleeve',
        x: '82',
        y: '148',
        'text-anchor': 'end',
        fill: '#2B2520',
        'font-size': '11',
        'font-weight': '700',
      });
      rSleeveText.textContent = 'R Sleeve';
      guides.appendChild(rSleeveText);
      guides.appendChild(
        createSvgEl('line', {
          x1: '86',
          y1: '144',
          x2: '104',
          y2: '144',
          stroke: '#6D6155',
          'stroke-width': '1',
          'stroke-dasharray': '2 2',
        })
      );

      // P2: L Sleeve label positioned strictly OUTSIDE the outer right edge of Left Sleeve
      const lSleeveText = createSvgEl('text', {
        id: 'labelLeftSleeve',
        x: '418',
        y: '148',
        'text-anchor': 'start',
        fill: '#2B2520',
        'font-size': '11',
        'font-weight': '700',
      });
      lSleeveText.textContent = 'L Sleeve';
      guides.appendChild(lSleeveText);
      guides.appendChild(
        createSvgEl('line', {
          x1: '396',
          y1: '144',
          x2: '414',
          y2: '144',
          stroke: '#6D6155',
          'stroke-width': '1',
          'stroke-dasharray': '2 2',
        })
      );

      // Chest 52 cm guide below hem
      guides.appendChild(
        createSvgEl('line', {
          x1: (cx - bodyW / 2).toFixed(1),
          y1: '316',
          x2: (cx + bodyW / 2).toFixed(1),
          y2: '316',
          stroke: '#6D6155',
          'stroke-width': '1.1',
        })
      );
      guides.appendChild(
        createSvgEl('line', {
          x1: (cx - bodyW / 2).toFixed(1),
          y1: '312',
          x2: (cx - bodyW / 2).toFixed(1),
          y2: '320',
          stroke: '#6D6155',
          'stroke-width': '1.1',
        })
      );
      guides.appendChild(
        createSvgEl('line', {
          x1: (cx + bodyW / 2).toFixed(1),
          y1: '312',
          x2: (cx + bodyW / 2).toFixed(1),
          y2: '320',
          stroke: '#6D6155',
          'stroke-width': '1.1',
        })
      );
      const chestText = createSvgEl('text', {
        x: cx,
        y: '332',
        'text-anchor': 'middle',
        fill: '#6D6155',
        'font-size': '10.5',
        'font-weight': '600',
      });
      chestText.textContent = 'Chest 52 cm';
      guides.appendChild(chestText);

      // Length 28 cm guide on far left (well outside Right Sleeve cuff x >= 65)
      guides.appendChild(
        createSvgEl('line', {
          x1: '18',
          y1: topY.toFixed(1),
          x2: '18',
          y2: hemEndY.toFixed(1),
          stroke: '#6D6155',
          'stroke-width': '1.1',
        })
      );
      guides.appendChild(
        createSvgEl('line', {
          x1: '14',
          y1: topY.toFixed(1),
          x2: '22',
          y2: topY.toFixed(1),
          stroke: '#6D6155',
          'stroke-width': '1.1',
        })
      );
      guides.appendChild(
        createSvgEl('line', {
          x1: '14',
          y1: hemEndY.toFixed(1),
          x2: '22',
          y2: hemEndY.toFixed(1),
          stroke: '#6D6155',
          'stroke-width': '1.1',
        })
      );
      const lenText = createSvgEl('text', {
        x: '24',
        y: '68',
        'text-anchor': 'start',
        fill: '#6D6155',
        'font-size': '10.5',
        'font-weight': '600',
      });
      lenText.textContent = 'Length 28 cm';
      guides.appendChild(lenText);

      // Sleeve 17 cm label below Left Sleeve cuff (y >= 292, cuff ends ~277)
      const sleeveDimText = createSvgEl('text', {
        x: '422',
        y: '296',
        'text-anchor': 'middle',
        fill: '#6D6155',
        'font-size': '10.5',
        'font-weight': '600',
      });
      sleeveDimText.textContent = 'Sleeve 17 cm';
      guides.appendChild(sleeveDimText);

      svg.appendChild(guides);
    }

    // Accessible SVG description
    svg.setAttribute(
      'aria-label',
      isPlanning
        ? `Full finished garment preview of Lille Stribe 6m at ${session.mainRows} Main / ${session.stripeRows} Stripe`
        : `Lille Stribe 6m progress at Step ${session.currentStep} of 233 (${activeStep.sectionTitle})`
    );
  }

  /**
   * High-contrast dual-tone active-row marker (#FFFFFF halo + #1F1A17 dark ink)
   * ensuring >= 3:1 contrast against Main (#F5E6A8), Stripe (#A8C8D8), and Trim (#C82828).
   */
  function buildActiveMarker(x1, x2, y) {
    const g = createSvgEl('g', { id: 'activeRowMarker', 'data-marker': 'active-row' });
    // White outer halo
    g.appendChild(
      createSvgEl('line', {
        x1: (x1 - 5).toFixed(1),
        y1: y.toFixed(2),
        x2: (x2 + 5).toFixed(1),
        y2: y.toFixed(2),
        stroke: '#FFFFFF',
        'stroke-width': '5',
        'stroke-linecap': 'round',
      })
    );
    // Dark ink core line (#1F1A17)
    g.appendChild(
      createSvgEl('line', {
        x1: (x1 - 5).toFixed(1),
        y1: y.toFixed(2),
        x2: (x2 + 5).toFixed(1),
        y2: y.toFixed(2),
        stroke: '#1F1A17',
        'stroke-width': '2.4',
        'stroke-linecap': 'round',
      })
    );
    // Left & right high-contrast chevron pointers
    const leftTri = `${(x1 - 11).toFixed(1)},${(y - 4.2).toFixed(2)} ${(x1 - 4).toFixed(1)},${y.toFixed(2)} ${(x1 - 11).toFixed(1)},${(y + 4.2).toFixed(2)}`;
    const rightTri = `${(x2 + 11).toFixed(1)},${(y - 4.2).toFixed(2)} ${(x2 + 4).toFixed(1)},${y.toFixed(2)} ${(x2 + 11).toFixed(1)},${(y + 4.2).toFixed(2)}`;
    for (const pts of [leftTri, rightTri]) {
      g.appendChild(
        createSvgEl('polygon', {
          points: pts,
          fill: '#1F1A17',
          stroke: '#FFFFFF',
          'stroke-width': '1.2',
        })
      );
    }
    return g;
  }

  function renderBreakdown(step) {
    const grid = dom.breakdownGrid;
    grid.textContent = '';
    const bd = step.breakdown || {};
    const tiles = [];

    if (bd.type === 'yoke') {
      tiles.push({ label: 'Right Back', val: `${bd.rBack} sts` });
      tiles.push({ label: 'Right Sleeve', val: `${bd.rSleeve} sts` });
      tiles.push({ label: 'Front', val: `${bd.front} sts` });
      tiles.push({ label: 'Left Sleeve', val: `${bd.lSleeve} sts` });
      tiles.push({ label: 'Left Back', val: `${bd.lBack} sts` });
      tiles.push({ label: 'Total', val: `${bd.total} sts`, total: true });
    } else if (bd.type === 'body') {
      tiles.push({ label: 'Body Active', val: `${bd.bodySts} sts`, total: true });
      tiles.push({ label: 'Held Sleeves', val: `${bd.heldSleeve} × 2` });
      tiles.push({ label: 'Underarm CO', val: `${bd.underarmCO} / side` });
    } else if (bd.type === 'sleeve') {
      tiles.push({ label: 'Active Sleeve', val: `${bd.sleeveSts} sts`, total: true });
      tiles.push({ label: 'Decreases', val: `${bd.decCount} / ${bd.decTotal || 4}` });
      tiles.push({ label: 'Underarm Pickup', val: `${bd.pickupSts || 4} sts` });
    } else if (bd.type === 'hem') {
      tiles.push({ label: 'Rolled Hem', val: `${bd.bodySts} sts`, total: true });
      tiles.push({ label: 'Needle', val: step.needleSize });
    } else if (bd.type === 'cuff') {
      tiles.push({ label: 'Rolled Cuff', val: `${bd.sleeveSts} sts`, total: true });
      tiles.push({ label: 'Needle', val: step.needleSize });
    } else {
      tiles.push({ label: 'Neckband Cast-On', val: `${bd.total || step.activeSts} sts`, total: true });
      tiles.push({ label: 'Needle', val: step.needleSize });
      tiles.push({ label: 'Reserved Tail', val: '30 cm' });
    }

    const frag = document.createDocumentFragment();
    for (const t of tiles) {
      const div = document.createElement('div');
      div.className = `breakdown-tile${t.total ? ' is-total' : ''}`;
      const lbl = document.createElement('span');
      lbl.className = 'breakdown-label';
      lbl.textContent = t.label;
      const val = document.createElement('span');
      val.className = 'breakdown-val nowrap';
      val.textContent = t.val;
      div.appendChild(lbl);
      div.appendChild(val);
      frag.appendChild(div);
    }
    grid.appendChild(frag);
  }

  function renderPlanningPanel(data) {
    const { stripes, cleanEnding, yarnBudget, session } = data;

    // Presets
    for (const btn of dom.presetBtns) {
      const m = Number(btn.dataset.main);
      const st = Number(btn.dataset.stripe);
      const isActive = m === stripes.mainRows && st === stripes.stripeRows;
      btn.setAttribute('aria-pressed', String(isActive));
    }

    // Sliders
    dom.sliderMainRows.value = String(stripes.mainRows);
    dom.sliderMainRows.setAttribute('aria-valuetext', pluralRow(stripes.mainRows));
    dom.valMainRows.textContent = pluralRow(stripes.mainRows);

    dom.sliderStripeRows.value = String(stripes.stripeRows);
    dom.sliderStripeRows.setAttribute('aria-valuetext', pluralRow(stripes.stripeRows));
    dom.valStripeRows.textContent = pluralRow(stripes.stripeRows);

    // Stripe counts
    dom.stripeCountsSummary.innerHTML =
      `Contrast stripes: <strong>Yoke ${stripes.yokeStripes}</strong> · ` +
      `<strong>Body ${stripes.bodyStripes}</strong> · ` +
      `<strong>${stripes.sleeveStripes} per sleeve</strong>`;

    // Clean-ending validator (no bogus ±2 advice)
    dom.cleanEndingBody.className = `clean-ending-line ${cleanEnding.body.clean ? 'is-clean' : 'is-warn'}`;
    dom.cleanEndingBody.textContent = `${cleanEnding.body.clean ? '✓' : '⚠'} ${cleanEnding.body.message}`;

    dom.cleanEndingSleeves.className = `clean-ending-line ${cleanEnding.sleeves.clean ? 'is-clean' : 'is-warn'}`;
    dom.cleanEndingSleeves.textContent = `${cleanEnding.sleeves.clean ? '✓' : '⚠'} ${cleanEnding.sleeves.message}`;

    // Yarn Budget header & calibration disclosure
    dom.budgetTotalPill.innerHTML =
      `${formatInt(yarnBudget.totalStitches)} sts · <span class="nowrap">~${yarnBudget.totalGramsDisplay}&nbsp;g</span>`;

    // Update each of the 3 static color cards IN PLACE (never recreating <input> or dropping focus!)
    for (const roleKey of ['main', 'stripe', 'trim']) {
      const r = yarnBudget.roles[roleKey];
      const els = dom.roleDom[roleKey];

      els.status.className = `status-pill status-${r.status}`;
      if (r.status === 'short') {
        els.status.innerHTML = `Short <span class="nowrap">${r.deficitDisplay}&nbsp;g</span>`;
      } else {
        els.status.textContent = r.statusLabel;
      }

      // P6: Non-breaking numeric+unit spans so "g" and "m" never orphan onto a new line on 390px mobile
      els.stats.innerHTML =
        `${formatInt(r.stitches)} sts · ` +
        `<span class="nowrap">${r.metersRounded}&nbsp;m</span> · ` +
        `<span class="nowrap">${r.gramsDisplay}&nbsp;g</span> base · ` +
        `<span class="nowrap">${r.safeNeedDisplay}&nbsp;g</span> (+10%)`;

      // NEVER overwrite the focused input value while the user is typing!
      if (document.activeElement !== els.input) {
        els.input.value = String(session.onHand[roleKey]);
      }

      els.covText.textContent = `${r.coveragePercent}%`;
      els.covTrack.setAttribute('aria-valuenow', String(r.barPercent));
      els.covFill.style.width = `${r.barPercent}%`;
      els.covFill.className = `coverage-fill fill-${r.status}`;
    }
  }

  function renderAll() {
    const data = appState.data;
    if (!data) return;
    const { session, activeStep, totalSteps, progressPercent, sections, abbreviations } = data;
    const isPlanning = session.mode === 'planning';
    const isLocked = session.locked;

    // Persistence notice
    if (!session.persistenceAvailable && session.persistenceNotice) {
      dom.persistenceNotice.textContent = session.persistenceNotice;
      dom.persistenceNotice.hidden = false;
    } else {
      dom.persistenceNotice.hidden = true;
    }

    // Header Mode Switch
    dom.btnModeActive.classList.toggle('is-selected', !isPlanning);
    dom.btnModeActive.setAttribute('aria-checked', String(!isPlanning));
    dom.btnModePlanning.classList.toggle('is-selected', isPlanning);
    dom.btnModePlanning.setAttribute('aria-checked', String(isPlanning));

    // P1: Hide Active Knitting touch-lock toggle while in Planning Mode!
    dom.btnLockToggle.hidden = isPlanning;
    dom.btnLockToggle.setAttribute('aria-checked', String(isLocked));
    dom.btnLockToggle.classList.toggle('is-locked', isLocked);
    dom.btnLockToggle.classList.toggle('is-unlocked', !isLocked);
    dom.btnLockToggle.querySelector('.lock-icon').textContent = isLocked ? '🔒' : '🔓';
    dom.lockLabel.textContent = isLocked ? 'Locked' : 'Unlocked';

    // Strict hidden toggle for mode panels
    dom.activePanel.hidden = isPlanning;
    dom.planningPanel.hidden = !isPlanning;

    // Caption above garment view
    dom.vizCaption.textContent = isPlanning
      ? `Full finished garment preview (${session.mainRows}/${session.stripeRows}) · Saved active step stays at Step ${session.currentStep} / ${totalSteps}`
      : `Progress: Step ${session.currentStep} / ${totalSteps} (${progressPercent}%) · ${activeStep.sectionTitle}`;

    // Active Knitting Inspector
    dom.stepNumber.textContent = String(session.currentStep);
    dom.stepProgressPct.textContent = `${progressPercent}%`;
    dom.stepModePill.textContent = activeStep.mode;
    dom.btnPrev.disabled = session.currentStep <= 1;
    dom.btnNext.disabled = session.currentStep >= totalSteps;

    dom.inspectorSectionTitle.textContent = activeStep.sectionTitle;
    dom.badgeColorChange.hidden = !activeStep.colorChange;
    dom.badgeNeedleChange.hidden = !activeStep.needleChange;
    if (activeStep.needleChange) {
      dom.badgeNeedleText.textContent = activeStep.needleSize;
    }

    dom.chipColorSwatch.className = `swatch swatch-${activeStep.role}`;
    dom.chipColorText.textContent = activeStep.stripePosText;
    dom.chipNeedle.textContent = activeStep.needle;
    dom.instructionEn.textContent = activeStep.instruction;
    dom.instructionSe.textContent = `SE: ${activeStep.swedish}`;

    renderBreakdown(activeStep);
    renderAbbreviations(abbreviations);

    // Timeline controls & lock state
    dom.stepScrubber.value = String(session.currentStep);
    dom.stepScrubber.setAttribute('aria-valuetext', `Step ${session.currentStep} of ${totalSteps}`);
    dom.stepScrubber.disabled = isLocked;
    dom.btnPlay.disabled = isLocked;
    dom.btnReset.disabled = isLocked;
    dom.btnFinish.disabled = isLocked;
    dom.lockStatusHint.textContent = isLocked
      ? 'Touch lock active — single-step − / + stays ready. Unlock to scrub, play, or jump.'
      : 'Unlocked — scrubber, playback, Reset/Finish, and Row-by-Row Log jumps are active.';

    if (isLocked && appState.isPlaying) {
      stopPlayback();
    }
    if (isLocked && appState.pendingConfirm) {
      appState.pendingConfirm = null;
    }

    renderGuardBanners();
    buildSectionJumpButtons(sections);
    syncLogState();
    renderPlanningPanel(data);
    renderGarmentSvg();
  }

  // Action Handlers
  async function handleModeSwitch(targetMode) {
    if (!appState.data || appState.data.session.mode === targetMode) return;
    stopPlayback();
    appState.pendingConfirm = null;
    const { data } = await apiPost('/api/mode', { mode: targetMode });
    if (data && data.state) {
      appState.data = data.state;
      await ensureStepsLoaded(data.state.session.mainRows, data.state.session.stripeRows);
      renderAll();
      announce(targetMode === 'planning' ? 'Switched to Planning Mode.' : 'Switched to Active Knitting Mode.');
    }
  }

  async function handleLockToggle() {
    if (!appState.data) return;
    const nextLocked = !appState.data.session.locked;
    if (nextLocked) {
      stopPlayback();
      appState.pendingConfirm = null;
    }
    const { data } = await apiPost('/api/lock', { locked: nextLocked });
    if (data && data.state) {
      appState.data = data.state;
      renderAll();
      announce(nextLocked ? 'Touch lock enabled.' : 'Touch lock disabled.');
    }
  }

  async function handleStep(delta) {
    if (!appState.data) return;
    appState.pendingConfirm = null;
    const { data } = await apiPost('/api/step', { delta });
    if (data && data.state) {
      appState.data = data.state;
      renderAll();
      if (appState.activeTab === 'log') {
        scrollLogRowIntoView(data.state.session.currentStep);
      }
      announce(`Step ${data.state.session.currentStep} of ${data.state.totalSteps}: ${data.state.activeStep.sectionTitle}`);
    }
  }

  async function handleSectionJump(targetStep, label) {
    if (!appState.data || appState.data.session.locked) return;
    stopPlayback();
    appState.pendingConfirm = null;
    // SPEC-GAP-01: Unlocked section quick-jumps (including Neck) jump immediately with Undo
    const { data } = await apiPost('/api/jump', {
      step: targetStep,
      confirmed: true,
      source: 'section',
    });
    if (data && data.state) {
      appState.data = data.state;
      renderAll();
      if (appState.activeTab === 'log') {
        scrollLogRowIntoView(data.state.session.currentStep);
      }
      announce(`Jumped to ${label} (Step ${data.state.session.currentStep} of 233).`);
    }
  }

  async function handleScrubberJump(targetStep) {
    if (!appState.data || appState.data.session.locked) return;
    stopPlayback();
    appState.pendingConfirm = null;
    const { data } = await apiPost('/api/jump', {
      step: targetStep,
      confirmed: true,
      source: 'scrubber',
    });
    if (data && data.state) {
      appState.data = data.state;
      renderAll();
      if (appState.activeTab === 'log') {
        scrollLogRowIntoView(data.state.session.currentStep);
      }
    }
  }

  async function handleConfirmDestructive() {
    if (!appState.pendingConfirm) return;
    const { targetStep } = appState.pendingConfirm;
    appState.pendingConfirm = null;
    stopPlayback();
    const { data } = await apiPost('/api/jump', {
      step: targetStep,
      confirmed: true,
      source: 'destructive',
    });
    if (data && data.state) {
      appState.data = data.state;
      renderAll();
      if (appState.activeTab === 'log') {
        scrollLogRowIntoView(data.state.session.currentStep);
      }
      announce(`Jumped to Step ${data.state.session.currentStep} of 233. Undo is available.`);
    }
  }

  async function handleUndo() {
    const { data } = await apiPost('/api/undo', {});
    if (data && data.state) {
      appState.data = data.state;
      renderAll();
      if (appState.activeTab === 'log') {
        scrollLogRowIntoView(data.state.session.currentStep);
      }
      announce(`Restored Step ${data.state.session.currentStep} of 233.`);
    }
  }

  async function handleDismissUndo() {
    const { data } = await apiPost('/api/undo', { dismiss: true });
    if (data && data.state) {
      appState.data = data.state;
      renderGuardBanners();
      announce('Undo dismissed.');
    }
  }

  function handlePlayToggle() {
    if (!appState.data || appState.data.session.locked) return;
    if (appState.isPlaying) {
      stopPlayback();
      announce('Playback paused.');
      return;
    }
    const cur = appState.data.session.currentStep;
    const total = appState.data.totalSteps;
    // @item-01-009: At step 233, Play must NOT silently overwrite progress back to step 1!
    if (cur >= total) {
      stopPlayback();
      announce('Already at final Step 233. Use Reset if you want to return to Step 1.');
      return;
    }

    appState.isPlaying = true;
    dom.playBtnLabel.textContent = 'Pause';
    dom.btnPlay.setAttribute('aria-label', 'Pause row animation');
    announce('Playback started.');

    let inFlight = false;
    appState.playTimer = setInterval(async () => {
      if (inFlight || !appState.isPlaying || !appState.data) return;
      if (appState.data.session.currentStep >= appState.data.totalSteps || appState.data.session.locked) {
        stopPlayback();
        announce('Playback reached final Step 233 and paused.');
        return;
      }
      inFlight = true;
      try {
        const { data } = await apiPost('/api/step', { delta: 1 });
        if (data && data.state) {
          appState.data = data.state;
          renderAll();
          if (data.state.session.currentStep >= data.state.totalSteps) {
            stopPlayback();
            announce('Playback reached final Step 233 and paused.');
          }
        }
      } finally {
        inFlight = false;
      }
    }, 220);
  }

  async function handleStripeChange(mainRows, stripeRows) {
    const { data } = await apiPost('/api/stripes', { mainRows, stripeRows });
    if (data && data.state) {
      appState.data = data.state;
      await ensureStepsLoaded(data.state.session.mainRows, data.state.session.stripeRows);
      renderAll();
      announce(`Stripe rhythm updated to ${mainRows} Main and ${stripeRows} Stripe.`);
    }
  }

  async function handleStashInput(roleKey, rawStr) {
    const trimmed = String(rawStr).trim();
    if (trimmed === '') return;
    const val = Number(trimmed);
    if (!Number.isFinite(val) || val < 0) {
      dom.stashValidationError.textContent = 'On-hand grams cannot be negative.';
      dom.stashValidationError.hidden = false;
      return;
    }
    dom.stashValidationError.hidden = true;
    const reqSeq = ++appState.stashReqSeq;
    const { status, data } = await apiPost('/api/stash', { [roleKey]: val });
    if (reqSeq !== appState.stashReqSeq) return;
    if (status === 200 && data && data.state) {
      appState.data = data.state;
      renderPlanningPanel(data.state);
    } else if (data && data.error) {
      dom.stashValidationError.textContent = data.error;
      dom.stashValidationError.hidden = false;
    }
  }

  function bindEvents() {
    dom.btnModeActive.addEventListener('click', () => handleModeSwitch('active'));
    dom.btnModePlanning.addEventListener('click', () => handleModeSwitch('planning'));
    dom.btnLockToggle.addEventListener('click', handleLockToggle);

    dom.tabCanvas.addEventListener('click', () => setActiveTab('canvas'));
    dom.tabLog.addEventListener('click', () => setActiveTab('log'));
    dom.toggleGuides.addEventListener('change', () => {
      appState.showGuides = dom.toggleGuides.checked;
      renderGarmentSvg();
    });

    dom.btnPrev.addEventListener('click', () => handleStep(-1));
    dom.btnNext.addEventListener('click', () => handleStep(1));

    dom.stepScrubber.addEventListener('input', () => {
      const val = Number(dom.stepScrubber.value);
      dom.stepScrubber.setAttribute('aria-valuetext', `Step ${val} of 233`);
    });
    dom.stepScrubber.addEventListener('change', () => {
      handleScrubberJump(Number(dom.stepScrubber.value));
    });

    dom.btnPlay.addEventListener('click', handlePlayToggle);
    dom.btnReset.addEventListener('click', () => {
      if (!appState.data || appState.data.session.locked) return;
      openConfirm(1, `Reset progress from Step ${appState.data.session.currentStep} back to Step 1?`);
    });
    dom.btnFinish.addEventListener('click', () => {
      if (!appState.data || appState.data.session.locked) return;
      openConfirm(233, `Jump from Step ${appState.data.session.currentStep} to Finish (Step 233)?`);
    });
    dom.btnConfirmYes.addEventListener('click', handleConfirmDestructive);
    dom.btnConfirmCancel.addEventListener('click', closeConfirm);
    dom.btnUndo.addEventListener('click', handleUndo);
    dom.btnDismissUndo.addEventListener('click', handleDismissUndo);

    for (const btn of dom.presetBtns) {
      btn.addEventListener('click', () => {
        handleStripeChange(Number(btn.dataset.main), Number(btn.dataset.stripe));
      });
    }

    dom.sliderMainRows.addEventListener('input', () => {
      const m = Number(dom.sliderMainRows.value);
      const st = Number(dom.sliderStripeRows.value);
      dom.valMainRows.textContent = pluralRow(m);
      dom.sliderMainRows.setAttribute('aria-valuetext', pluralRow(m));
      handleStripeChange(m, st);
    });
    dom.sliderStripeRows.addEventListener('input', () => {
      const m = Number(dom.sliderMainRows.value);
      const st = Number(dom.sliderStripeRows.value);
      dom.valStripeRows.textContent = pluralRow(st);
      dom.sliderStripeRows.setAttribute('aria-valuetext', pluralRow(st));
      handleStripeChange(m, st);
    });

    for (const roleKey of ['main', 'stripe', 'trim']) {
      const input = dom.roleDom[roleKey].input;
      input.addEventListener('input', () => handleStashInput(roleKey, input.value));
    }

    // Safe keyboard shortcuts (UX-19: never hijack Space or Ctrl/Meta/Alt modifiers)
    document.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!appState.data || appState.data.session.mode !== 'active') return;

      if (e.key === 'j' || e.key === 'J' || e.key === 'ArrowRight') {
        e.preventDefault();
        handleStep(1);
      } else if (e.key === 'k' || e.key === 'K' || e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStep(-1);
      }
    });
  }

  async function init() {
    bindEvents();
    const { data } = await apiGet('/api/state');
    appState.data = data;
    await ensureStepsLoaded(data.session.mainRows, data.session.stripeRows);
    setActiveTab('canvas');
    renderAll();
  }

  init().catch((err) => {
    dom.persistenceNotice.textContent = `Initialization error: ${err.message}`;
    dom.persistenceNotice.hidden = false;
  });
})();
