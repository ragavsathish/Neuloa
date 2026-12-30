(() => {
  'use strict';

  const NBSP = '\u00A0';
  const SVG_NS = 'http://www.w3.org/2000/svg';

  const state = {
    serverState: null,
    steps: [],
    stashInventory: null,
    activeTab: 'canvas',
    showActiveGuides: true,
    showPlanningGuides: true,
    isPlaying: false,
    playTimer: null,
    confirmBanner: null, // { action: 'reset' | 'finish', targetStep: 1 | 233 }
    stashFilter: 'all',
    stashGaugeOnly: false,
    stashSearch: '',
    editingEntryId: null,
    // P8: Per-role edit sequence & serialized partial-patch queue
    roleEditSeq: { main: 0, stripe: 0, trim: 0 },
    pendingOnHand: {},
    onHandInFlight: false,
    onHandNeedsFlush: false
  };

  // DOM references
  const dom = {
    liveAnnouncer: document.getElementById('liveAnnouncer'),
    persistenceBanner: document.getElementById('persistenceBanner'),
    modeBtns: [
      document.getElementById('modeBtnActive'),
      document.getElementById('modeBtnPlanning'),
      document.getElementById('modeBtnStash')
    ],
    lockToggleWrap: document.getElementById('lockToggleWrap'),
    btnLockToggle: document.getElementById('btnLockToggle'),
    lockIcon: document.getElementById('lockIcon'),
    lockText: document.getElementById('lockText'),

    viewActive: document.getElementById('viewActive'),
    viewPlanning: document.getElementById('viewPlanning'),
    viewStash: document.getElementById('viewStash'),

    tabFlatFront: document.getElementById('tabFlatFront'),
    tabRowLog: document.getElementById('tabRowLog'),
    activeGuidesLabel: document.getElementById('activeGuidesLabel'),
    activeGuidesCheckbox: document.getElementById('activeGuidesCheckbox'),
    panelFlatFront: document.getElementById('panelFlatFront'),
    panelRowLog: document.getElementById('panelRowLog'),
    activeGarmentSvg: document.getElementById('activeGarmentSvg'),
    logLockHint: document.getElementById('logLockHint'),
    sectionJumps: document.getElementById('sectionJumps'),
    rowLogList: document.getElementById('rowLogList'),

    inspColorSwatch: document.getElementById('inspColorSwatch'),
    inspSectionTitle: document.getElementById('inspSectionTitle'),
    inspStepBadge: document.getElementById('inspStepBadge'),
    inspModeBadge: document.getElementById('inspModeBadge'),
    inspAlertColor: document.getElementById('inspAlertColor'),
    inspAlertNeedle: document.getElementById('inspAlertNeedle'),
    inspStripePos: document.getElementById('inspStripePos'),
    inspNeedleBadge: document.getElementById('inspNeedleBadge'),
    btnStepPrev: document.getElementById('btnStepPrev'),
    btnStepNext: document.getElementById('btnStepNext'),
    actionBanner: document.getElementById('actionBanner'),
    inspInstruction: document.getElementById('inspInstruction'),
    inspSwedish: document.getElementById('inspSwedish'),
    inspBreakdown: document.getElementById('inspBreakdown'),

    timelineCard: document.getElementById('timelineCard'),
    timelineLockPill: document.getElementById('timelineLockPill'),
    timelineHint: document.getElementById('timelineHint'),
    rowScrubber: document.getElementById('rowScrubber'),
    scrubberReadout: document.getElementById('scrubberReadout'),
    btnPlayPause: document.getElementById('btnPlayPause'),
    btnReset: document.getElementById('btnReset'),
    btnFinish: document.getElementById('btnFinish'),

    planningStepNote: document.getElementById('planningStepNote'),
    planningGuidesCheckbox: document.getElementById('planningGuidesCheckbox'),
    planningGarmentSvg: document.getElementById('planningGarmentSvg'),
    presetBtns: Array.from(document.querySelectorAll('.preset-btn')),
    sliderMainRows: document.getElementById('sliderMainRows'),
    sliderStripeRows: document.getElementById('sliderStripeRows'),
    outMainRows: document.getElementById('outMainRows'),
    outStripeRows: document.getElementById('outStripeRows'),
    stripeCountsSummary: document.getElementById('stripeCountsSummary'),
    cleanEndingBadges: document.getElementById('cleanEndingBadges'),
    budgetCalibrationPill: document.getElementById('budgetCalibrationPill'),
    budgetTotalSummary: document.getElementById('budgetTotalSummary'),
    budgetErrorBanner: document.getElementById('budgetErrorBanner'),

    roles: {
      main: {
        mpg: document.getElementById('mpgMain'),
        status: document.getElementById('statusMain'),
        metrics: document.getElementById('metricsMain'),
        input: document.getElementById('onHandMain'),
        select: document.getElementById('linkMain'),
        unlink: document.getElementById('unlinkMain'),
        linkInfo: document.getElementById('linkInfoMain'),
        covBar: document.getElementById('covBarMain'),
        covPct: document.getElementById('covPctMain')
      },
      stripe: {
        mpg: document.getElementById('mpgStripe'),
        status: document.getElementById('statusStripe'),
        metrics: document.getElementById('metricsStripe'),
        input: document.getElementById('onHandStripe'),
        select: document.getElementById('linkStripe'),
        unlink: document.getElementById('unlinkStripe'),
        linkInfo: document.getElementById('linkInfoStripe'),
        covBar: document.getElementById('covBarStripe'),
        covPct: document.getElementById('covPctStripe')
      },
      trim: {
        mpg: document.getElementById('mpgTrim'),
        status: document.getElementById('statusTrim'),
        metrics: document.getElementById('metricsTrim'),
        input: document.getElementById('onHandTrim'),
        select: document.getElementById('linkTrim'),
        unlink: document.getElementById('unlinkTrim'),
        linkInfo: document.getElementById('linkInfoTrim'),
        covBar: document.getElementById('covBarTrim'),
        covPct: document.getElementById('covPctTrim')
      }
    },

    statEntries: document.getElementById('statEntries'),
    statSkeins: document.getElementById('statSkeins'),
    statConfirmed: document.getElementById('statConfirmed'),
    statPartial: document.getElementById('statPartial'),
    statObscured: document.getElementById('statObscured'),
    statUnlabeled: document.getElementById('statUnlabeled'),
    filterPills: Array.from(document.querySelectorAll('.filter-pill')),
    filterGaugeMatch: document.getElementById('filterGaugeMatch'),
    stashSearchInput: document.getElementById('stashSearchInput'),
    stashVisibleCount: document.getElementById('stashVisibleCount'),
    stashList: document.getElementById('stashList'),

    addYarnForm: document.getElementById('addYarnForm'),
    addColor: document.getElementById('addColor'),
    addTexture: document.getElementById('addTexture'),
    addLocation: document.getElementById('addLocation'),
    addQuantity: document.getElementById('addQuantity'),
    addKnownGrams: document.getElementById('addKnownGrams'),
    addConfidence: document.getElementById('addConfidence'),
    addReference: document.getElementById('addReference'),
    addNotes: document.getElementById('addNotes'),
    addYarnFeedback: document.getElementById('addYarnFeedback'),

    btnExportBackup: document.getElementById('btnExportBackup'),
    inputImportBackup: document.getElementById('inputImportBackup'),
    backupFeedback: document.getElementById('backupFeedback')
  };

  function announce(msg) {
    if (!dom.liveAnnouncer) return;
    dom.liveAnnouncer.textContent = '';
    setTimeout(() => {
      dom.liveAnnouncer.textContent = msg;
    }, 10);
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  async function api(method, url, body) {
    const opts = { method, headers: {} };
    if (body !== undefined) {
      opts.headers['Content-Type'] = 'application/json';
      opts.body = typeof body === 'string' ? body : JSON.stringify(body);
    }
    const res = await fetch(url, opts);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  // =========================================================================
  // SVG FLAT FRONT GARMENT RENDERER (P2 & P7 collision-free layout)
  // =========================================================================
  function svgEl(tag, attrs = {}, text = null) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, String(v));
    }
    if (text !== null) el.textContent = text;
    return el;
  }

  function renderGarmentSvg(svgNode, steps, pattern, currentStep, previewFull, showGuides) {
    if (!svgNode || !steps.length || !pattern) return;
    while (svgNode.firstChild) svgNode.removeChild(svgNode.firstChild);

    const maxStepToDraw = previewFull ? steps.length : currentStep;
    const palette = {
      yellow: pattern.palette.main,
      lightBlue: pattern.palette.stripe,
      red: pattern.palette.trim
    };

    const cx = 235;
    const topY = 46;
    const rowH = 2.55;
    const neckW = 74;
    const bodyW = 152;
    const yokeStartY = topY + pattern.neckRows * rowH; // 58.75
    const bodyStartY = yokeStartY + pattern.yokeTotalRows * rowH; // 163.3
    const hemStartY = bodyStartY + pattern.bodyRounds * rowH; // 306.1
    const hemEndY = hemStartY + pattern.hemRows * rowH; // 318.85

    const totalSleeveRows = (pattern.sleeveDecCycle * pattern.sleeveDecRepeats) + pattern.sleeveExtraPlain; // 58
    const totalSleeveWithCuff = totalSleeveRows + pattern.cuffRows; // 63
    const sleeveTopW = 54;
    const sleeveCuffW = 40;
    const sleeveLen = totalSleeveWithCuff * rowH; // 160.65
    const sleeveAngleDeg = 30;

    // 1. Body ghost silhouette
    const bodyOutlinePoints = [
      `${cx - neckW / 2},${topY}`,
      `${cx + neckW / 2},${topY}`,
      `${cx + neckW / 2},${yokeStartY}`,
      `${cx + bodyW / 2},${bodyStartY}`,
      `${cx + bodyW / 2},${hemEndY}`,
      `${cx - bodyW / 2},${hemEndY}`,
      `${cx - bodyW / 2},${bodyStartY}`,
      `${cx - neckW / 2},${yokeStartY}`
    ].join(' ');
    svgNode.appendChild(svgEl('polygon', {
      points: bodyOutlinePoints,
      fill: 'rgba(229, 220, 206, 0.45)',
      stroke: 'rgba(109, 97, 85, 0.55)',
      'stroke-width': '1',
      'stroke-dasharray': '4 3'
    }));

    function drawActiveMarkerLine(parent, x1, x2, y) {
      const g = svgEl('g', { 'data-active-marker': 'true' });
      g.appendChild(svgEl('line', {
        x1: x1 - 5, y1: y, x2: x2 + 5, y2: y,
        stroke: '#FFFFFF',
        'stroke-width': '5.4',
        'stroke-linecap': 'round'
      }));
      g.appendChild(svgEl('line', {
        x1: x1 - 5, y1: y, x2: x2 + 5, y2: y,
        stroke: '#1F1A17',
        'stroke-width': '2.4',
        'stroke-linecap': 'round'
      }));
      g.appendChild(svgEl('circle', {
        cx: x1 - 5, cy: y, r: '3.2',
        fill: '#1F1A17', stroke: '#FFFFFF', 'stroke-width': '1.3'
      }));
      g.appendChild(svgEl('circle', {
        cx: x2 + 5, cy: y, r: '3.2',
        fill: '#1F1A17', stroke: '#FFFFFF', 'stroke-width': '1.3'
      }));
      parent.appendChild(g);
    }

    // 2. Left & Right Sleeves
    const sleeveConfigs = [
      { side: -1, attr: 'left', mainSec: 'leftSleeve', cuffSec: 'leftCuff', anchorX: cx - bodyW / 2 + 1, rotDeg: sleeveAngleDeg },
      { side: 1, attr: 'right', mainSec: 'rightSleeve', cuffSec: 'rightCuff', anchorX: cx + bodyW / 2 - 1, rotDeg: -sleeveAngleDeg }
    ];

    let activeSleeveDraw = null;

    for (const sc of sleeveConfigs) {
      const slGroup = svgEl('g', {
        transform: `translate(${sc.anchorX.toFixed(1)}, ${bodyStartY.toFixed(1)}) rotate(${sc.rotDeg})`,
        'data-sleeve': sc.attr
      });

      const ghostPts = [
        `0,0`,
        `${sc.side * sleeveTopW},${(-sleeveTopW * 0.16).toFixed(1)}`,
        `${sc.side * sleeveCuffW},${sleeveLen.toFixed(1)}`,
        `0,${sleeveLen.toFixed(1)}`
      ].join(' ');
      slGroup.appendChild(svgEl('polygon', {
        points: ghostPts,
        fill: 'rgba(229, 220, 206, 0.45)',
        stroke: 'rgba(109, 97, 85, 0.55)',
        'stroke-width': '1',
        'stroke-dasharray': '4 3'
      }));

      const slSteps = steps.filter(st => st.section === sc.mainSec || st.section === sc.cuffSec);
      slSteps.forEach((st, idx) => {
        if (st.step > maxStepToDraw) return;
        const y = idx * rowH;
        const t = idx / Math.max(1, totalSleeveRows);
        const curW = idx < totalSleeveRows
          ? sleeveTopW + (sleeveCuffW - sleeveTopW) * t
          : sleeveCuffW;
        const xLeft = sc.side === 1 ? 0 : -curW;
        const pal = palette[st.colorKey];

        slGroup.appendChild(svgEl('rect', {
          x: xLeft.toFixed(1),
          y: y.toFixed(2),
          width: curW.toFixed(1),
          height: (rowH + 0.35).toFixed(2),
          fill: pal.hex
        }));

        if (st.stitchType === 'rolled') {
          slGroup.appendChild(svgEl('line', {
            x1: xLeft.toFixed(1), y1: (y + rowH * 0.5).toFixed(2),
            x2: (xLeft + curW).toFixed(1), y2: (y + rowH * 0.5).toFixed(2),
            stroke: pal.dark, 'stroke-width': '0.6', 'stroke-dasharray': '2 2'
          }));
        }

        if (!previewFull && st.step === currentStep) {
          activeSleeveDraw = { group: slGroup, x1: xLeft, x2: xLeft + curW, y: y + rowH * 0.5 };
        }
      });

      svgNode.appendChild(slGroup);
    }

    // 3. Back neck collar & keyhole slit
    if (maxStepToDraw >= 1) {
      svgNode.appendChild(svgEl('ellipse', {
        cx, cy: (topY + pattern.neckRows * rowH * 0.4).toFixed(1),
        rx: (neckW * 0.46).toFixed(1),
        ry: (pattern.neckRows * rowH * 0.65).toFixed(1),
        fill: palette.red.dark
      }));
      svgNode.appendChild(svgEl('rect', {
        x: (cx - 2.2).toFixed(1),
        y: (topY - 1).toFixed(1),
        width: '4.4',
        height: (pattern.neckRows * rowH * 0.85).toFixed(1),
        fill: '#F6F0E6'
      }));
    }

    // 4. Neck, Yoke, Body, Hem rows
    let activeBodyDraw = null;

    for (const st of steps) {
      if (st.step > maxStepToDraw) break;
      const pal = palette[st.colorKey];
      let xLeft = 0, w = 0, y = 0;

      if (st.section === 'neck') {
        xLeft = cx - neckW / 2;
        w = neckW;
        y = topY + (st.rowInSection - 1) * rowH;
      } else if (st.section === 'yokeFlat' || st.section === 'yokeRound') {
        const t = st.rowInSection / pattern.yokeTotalRows;
        w = neckW + (bodyW - neckW) * t;
        xLeft = cx - w / 2;
        y = yokeStartY + (st.rowInSection - 1) * rowH;
      } else if (st.section === 'body') {
        xLeft = cx - bodyW / 2;
        w = bodyW;
        y = bodyStartY + (st.rowInSection - 1) * rowH;
      } else if (st.section === 'hem') {
        xLeft = cx - bodyW / 2;
        w = bodyW;
        y = hemStartY + (st.rowInSection - 1) * rowH;
      } else {
        continue;
      }

      svgNode.appendChild(svgEl('rect', {
        x: xLeft.toFixed(1),
        y: y.toFixed(2),
        width: w.toFixed(1),
        height: (rowH + 0.35).toFixed(2),
        fill: pal.hex
      }));

      if (st.stitchType === 'rolled') {
        svgNode.appendChild(svgEl('line', {
          x1: xLeft.toFixed(1), y1: (y + rowH * 0.5).toFixed(2),
          x2: (xLeft + w).toFixed(1), y2: (y + rowH * 0.5).toFixed(2),
          stroke: pal.dark, 'stroke-width': '0.6', 'stroke-dasharray': '2.5 2'
        }));
      }

      if (!previewFull && st.step === currentStep) {
        activeBodyDraw = { x1: xLeft, x2: xLeft + w, y: y + rowH * 0.5 };
      }
    }

    // 5. Raglan increase lines
    if (maxStepToDraw > pattern.neckRows) {
      const yokeProg = Math.min(1, (maxStepToDraw - pattern.neckRows) / pattern.yokeTotalRows);
      const endY = yokeStartY + yokeProg * pattern.yokeTotalRows * rowH;
      const endW = neckW + (bodyW - neckW) * yokeProg;

      svgNode.appendChild(svgEl('line', {
        x1: (cx - neckW * 0.42).toFixed(1), y1: yokeStartY.toFixed(1),
        x2: (cx - endW * 0.48).toFixed(1), y2: endY.toFixed(1),
        stroke: 'rgba(43, 37, 32, 0.38)', 'stroke-width': '1.6', 'stroke-dasharray': '3 2'
      }));
      svgNode.appendChild(svgEl('line', {
        x1: (cx + neckW * 0.42).toFixed(1), y1: yokeStartY.toFixed(1),
        x2: (cx + endW * 0.48).toFixed(1), y2: endY.toFixed(1),
        stroke: 'rgba(43, 37, 32, 0.38)', 'stroke-width': '1.6', 'stroke-dasharray': '3 2'
      }));
    }

    // 6. Active-row high-contrast dual-tone marker
    if (activeSleeveDraw) {
      drawActiveMarkerLine(activeSleeveDraw.group, activeSleeveDraw.x1, activeSleeveDraw.x2, activeSleeveDraw.y);
    }
    if (activeBodyDraw) {
      drawActiveMarkerLine(svgNode, activeBodyDraw.x1, activeBodyDraw.x2, activeBodyDraw.y);
    }

    // 7. Guides layer (P2 & P7: sleeve labels cleanly outside sleeves + generous clearance from Length 28 cm line)
    if (showGuides) {
      const guides = svgEl('g', { 'data-guide-layer': 'true' });

      // Top keyhole annotation
      guides.appendChild(svgEl('text', {
        x: cx, y: 26,
        'text-anchor': 'middle',
        fill: '#C82828',
        'font-size': '11.5',
        'font-weight': '700',
        'data-guide': 'keyhole-label'
      }, 'Back Keyhole (Rows 1–16 Flat) · 20 Raglan Incs'));

      // Chest dimension line
      const chestY = hemEndY + 20;
      guides.appendChild(svgEl('line', {
        x1: cx - bodyW / 2, y1: chestY, x2: cx + bodyW / 2, y2: chestY,
        stroke: '#6D6155', 'stroke-width': '1.1'
      }));
      guides.appendChild(svgEl('line', {
        x1: cx - bodyW / 2, y1: chestY - 4, x2: cx - bodyW / 2, y2: chestY + 4,
        stroke: '#6D6155', 'stroke-width': '1.1'
      }));
      guides.appendChild(svgEl('line', {
        x1: cx + bodyW / 2, y1: chestY - 4, x2: cx + bodyW / 2, y2: chestY + 4,
        stroke: '#6D6155', 'stroke-width': '1.1'
      }));
      guides.appendChild(svgEl('text', {
        x: cx, y: chestY + 15,
        'text-anchor': 'middle',
        fill: '#2B2520',
        'font-size': '11.5',
        'font-weight': '700',
        'data-guide': 'chest-label'
      }, 'Chest 52 cm (146 body sts)'));

      // L Sleeve label cleanly OUTSIDE Left Sleeve outer fabric (x_outer at y=166 is ~98)
      guides.appendChild(svgEl('text', {
        x: 72, y: 166,
        'text-anchor': 'end',
        fill: '#2B2520',
        'font-size': '11.5',
        'font-weight': '700',
        'data-guide': 'l-sleeve'
      }, 'L Sleeve'));

      // R Sleeve label cleanly OUTSIDE Right Sleeve outer fabric (x_outer at y=166 is ~372)
      // AND well left of the vertical Length 28 cm dimension line at x=516 (P2 & P7!)
      guides.appendChild(svgEl('text', {
        x: 398, y: 166,
        'text-anchor': 'start',
        fill: '#2B2520',
        'font-size': '11.5',
        'font-weight': '700',
        'data-guide': 'r-sleeve'
      }, 'R Sleeve'));

      // Vertical Length 28 cm (107 rows) dimension line far right at x=516
      const lenX = 516;
      guides.appendChild(svgEl('line', {
        x1: lenX, y1: topY, x2: lenX, y2: hemEndY,
        stroke: '#6D6155', 'stroke-width': '1.1',
        'data-guide': 'length-line'
      }));
      guides.appendChild(svgEl('line', {
        x1: lenX - 4, y1: topY, x2: lenX + 4, y2: topY,
        stroke: '#6D6155', 'stroke-width': '1.1'
      }));
      guides.appendChild(svgEl('line', {
        x1: lenX - 4, y1: hemEndY, x2: lenX + 4, y2: hemEndY,
        stroke: '#6D6155', 'stroke-width': '1.1'
      }));

      const midY = (topY + hemEndY) / 2;
      guides.appendChild(svgEl('text', {
        x: lenX + 18, y: midY.toFixed(1),
        'text-anchor': 'middle',
        fill: '#2B2520',
        'font-size': '11.5',
        'font-weight': '700',
        transform: `rotate(-90 ${(lenX + 18)} ${midY.toFixed(1)})`,
        'data-guide': 'length-label'
      }, 'Length 28 cm (107 rows)'));

      svgNode.appendChild(guides);
    }
  }

  // =========================================================================
  // RENDERING VIEWS FROM AUTHORITATIVE STATE
  // =========================================================================
  function renderHeaderAndModes() {
    const s = state.serverState;
    if (!s) return;
    const { mode, locked } = s.session;

    // Mode radio buttons
    for (const btn of dom.modeBtns) {
      const isCurrent = btn.dataset.mode === mode;
      btn.setAttribute('aria-checked', String(isCurrent));
    }

    // P1: Touch lock toggle strictly visible ONLY in Active Knitting Mode (hidden in Planning & Stash)
    dom.lockToggleWrap.hidden = mode !== 'active';
    dom.btnLockToggle.setAttribute('aria-checked', String(locked));
    dom.lockIcon.textContent = locked ? '🔒' : '🔓';
    dom.lockText.textContent = locked ? 'Locked' : 'Unlocked';

    // Strict inactive mode panel hiding
    dom.viewActive.hidden = mode !== 'active';
    dom.viewPlanning.hidden = mode !== 'planning';
    dom.viewStash.hidden = mode !== 'stash';

    if (!s.persistenceAvailable && s.persistenceWarning) {
      dom.persistenceBanner.textContent = s.persistenceWarning;
      dom.persistenceBanner.hidden = false;
    } else {
      dom.persistenceBanner.hidden = true;
    }
  }

  function renderActionBanner() {
    const s = state.serverState;
    if (!s) return;
    const el = dom.actionBanner;
    el.innerHTML = '';

    // P3: Never stack Confirm and Undo simultaneously
    if (state.confirmBanner) {
      el.className = 'action-banner banner-confirm';
      const label = state.confirmBanner.action === 'reset'
        ? 'Reset knitting progress back to Step 1?'
        : 'Jump directly to Finish (Step 233)?';
      const confirmBtnLabel = state.confirmBanner.action === 'reset' ? 'Confirm Reset' : 'Confirm Finish';

      const msgSpan = document.createElement('span');
      msgSpan.textContent = label;

      const actions = document.createElement('div');
      actions.className = 'banner-actions';

      const btnYes = document.createElement('button');
      btnYes.type = 'button';
      btnYes.className = 'btn-banner btn-banner-danger';
      btnYes.id = 'btnConfirmDestructive';
      btnYes.textContent = confirmBtnLabel;
      btnYes.addEventListener('click', () => executeConfirmedDestructiveJump());

      const btnCancel = document.createElement('button');
      btnCancel.type = 'button';
      btnCancel.className = 'btn-banner';
      btnCancel.id = 'btnCancelDestructive';
      btnCancel.textContent = 'Cancel';
      btnCancel.addEventListener('click', () => {
        state.confirmBanner = null;
        renderActionBanner();
      });

      actions.appendChild(btnYes);
      actions.appendChild(btnCancel);
      el.appendChild(msgSpan);
      el.appendChild(actions);
      el.hidden = false;
      return;
    }

    if (s.session.lastUndoStep !== null && s.session.lastUndoStep !== undefined) {
      const prevStep = s.session.lastUndoStep;
      el.className = 'action-banner banner-undo';

      const msgSpan = document.createElement('span');
      msgSpan.textContent = `Jumped from Step ${prevStep}.`;

      const actions = document.createElement('div');
      actions.className = 'banner-actions';

      const btnUndo = document.createElement('button');
      btnUndo.type = 'button';
      btnUndo.className = 'btn-banner';
      btnUndo.id = 'btnUndoJump';
      btnUndo.textContent = `Undo (Step ${prevStep})`;
      btnUndo.addEventListener('click', () => handleUndoJump());

      const btnDismiss = document.createElement('button');
      btnDismiss.type = 'button';
      btnDismiss.className = 'btn-banner-dismiss';
      btnDismiss.id = 'btnDismissUndo';
      btnDismiss.setAttribute('aria-label', 'Dismiss undo banner');
      btnDismiss.textContent = '×';
      btnDismiss.addEventListener('click', () => handleDismissUndo());

      actions.appendChild(btnUndo);
      actions.appendChild(btnDismiss);
      el.appendChild(msgSpan);
      el.appendChild(actions);
      el.hidden = false;
      return;
    }

    el.hidden = true;
  }

  function renderBreakdown(step) {
    const b = step.breakdown;
    const cells = [];
    if (b.type === 'neck') {
      cells.push(['Neckband Sts', b.total]);
    } else if (b.type === 'yoke') {
      cells.push(['Right Back', b.rBack]);
      cells.push(['Right Sleeve', b.rSleeve]);
      cells.push(['Front', b.front]);
      cells.push(['Left Sleeve', b.lSleeve]);
      cells.push(['Left Back', b.lBack]);
      cells.push(['Total Yoke', b.total]);
    } else if (b.type === 'body') {
      cells.push(['Body Active', b.bodySts]);
      cells.push(['Held Sleeves', `${b.heldSleeve} × 2`]);
      cells.push(['Underarm CO', `${b.underarmCO} / side`]);
    } else if (b.type === 'hem') {
      cells.push(['Rolled Hem Sts', b.bodySts]);
    } else if (b.type === 'sleeve') {
      cells.push(['Sleeve Active', b.sleeveSts]);
      cells.push(['Decreases Done', `${b.decCount} / ${b.totalDecs}`]);
    } else if (b.type === 'cuff') {
      cells.push(['Rolled Cuff Sts', b.sleeveSts]);
    }

    dom.inspBreakdown.innerHTML = cells.map(([label, val]) => `
      <div class="breakdown-cell">
        <span class="breakdown-label">${escapeHtml(label)}</span>
        <span class="breakdown-value">${escapeHtml(val)}</span>
      </div>
    `).join('');
  }

  function renderActiveView() {
    const s = state.serverState;
    if (!s) return;
    const { currentStep, locked } = s.session;
    const step = s.activeStep;
    const palMap = {
      yellow: s.pattern.palette.main.hex,
      lightBlue: s.pattern.palette.stripe.hex,
      red: s.pattern.palette.trim.hex
    };

    // Tabs & P4 (hide Guides when Row-by-Row Log tab is active)
    const isLog = state.activeTab === 'log';
    dom.tabFlatFront.setAttribute('aria-selected', String(!isLog));
    dom.tabRowLog.setAttribute('aria-selected', String(isLog));
    dom.panelFlatFront.hidden = isLog;
    dom.panelRowLog.hidden = !isLog;
    dom.activeGuidesLabel.hidden = isLog;

    // Inspector
    dom.inspColorSwatch.style.backgroundColor = palMap[step.colorKey] || '#FAF7F2';
    dom.inspSectionTitle.textContent = step.sectionTitle;
    dom.inspStepBadge.textContent = `Row ${step.step} / ${s.meta.totalSteps}`;
    dom.inspModeBadge.textContent = step.mode;
    dom.inspAlertColor.hidden = !step.colorChange;
    dom.inspAlertNeedle.hidden = !step.needleChange;
    if (step.needleChange) dom.inspAlertNeedle.textContent = `Needle ${step.needleSize}`;
    dom.inspStripePos.textContent = step.stripePosText;
    dom.inspNeedleBadge.textContent = step.needle;
    dom.inspInstruction.textContent = step.instruction;
    dom.inspSwedish.textContent = `SE: ${step.swedish}`;
    renderBreakdown(step);

    // Zero-shift steppers (always active regardless of touch lock, bounded at 1 and 233)
    dom.btnStepPrev.disabled = currentStep <= 1;
    dom.btnStepNext.disabled = currentStep >= s.meta.totalSteps;

    // Banner
    renderActionBanner();

    // Timeline lock state
    dom.timelineCard.classList.toggle('is-unlocked', !locked);
    dom.timelineLockPill.textContent = locked ? 'Locked' : 'Unlocked';
    dom.timelineHint.textContent = locked
      ? 'Locked against accidental touches — use − / + above.'
      : 'Unlocked — scrub timeline, play, or jump to any section.';

    dom.rowScrubber.disabled = locked;
    dom.rowScrubber.value = String(currentStep);
    dom.rowScrubber.setAttribute('aria-valuenow', String(currentStep));
    dom.scrubberReadout.textContent = `${currentStep} / ${s.meta.totalSteps}`;

    dom.btnPlayPause.disabled = locked;
    dom.btnPlayPause.textContent = state.isPlaying ? '⏸ Pause' : '▶ Play';
    dom.btnReset.disabled = locked;
    dom.btnFinish.disabled = locked;

    if (locked && state.isPlaying) {
      stopPlayback();
    }

    // SVG
    if (!isLog) {
      renderGarmentSvg(dom.activeGarmentSvg, state.steps, s.pattern, currentStep, false, state.showActiveGuides);
    }

    // Row-by-Row Log lock states & active highlight
    dom.logLockHint.textContent = locked
      ? 'Locked — unlock touch lock to jump by clicking a section or row.'
      : 'Unlocked — click any section button or row below to jump immediately.';
    updateRowLogState(false);
  }

  function buildRowLogDom() {
    const s = state.serverState;
    if (!s || !state.steps.length) return;

    // 9 Section jump buttons
    dom.sectionJumps.innerHTML = '';
    for (const sec of s.meta.sections) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'section-jump-btn';
      btn.dataset.section = sec.key;
      btn.dataset.startStep = String(sec.startStep);
      btn.textContent = sec.label;
      btn.addEventListener('click', () => handleSectionJump(sec.startStep, sec.label));
      dom.sectionJumps.appendChild(btn);
    }

    // All 233 rows
    const frag = document.createDocumentFragment();
    const palMap = {
      yellow: s.pattern.palette.main.hex,
      lightBlue: s.pattern.palette.stripe.hex,
      red: s.pattern.palette.trim.hex
    };
    const secShort = {
      neck: 'Neck',
      yokeFlat: 'Yoke Flat',
      yokeRound: 'Yoke Rnd',
      body: 'Body',
      hem: 'Hem',
      leftSleeve: 'L Sleeve',
      leftCuff: 'L Cuff',
      rightSleeve: 'R Sleeve',
      rightCuff: 'R Cuff'
    };

    for (const st of state.steps) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'log-row';
      btn.setAttribute('role', 'listitem');
      btn.dataset.step = String(st.step);
      btn.innerHTML = `
        <span class="log-step-num">#${st.step}</span>
        <i class="dot" style="background:${palMap[st.colorKey]}"></i>
        <span class="log-section-tag">${escapeHtml(secShort[st.section] || st.section)}</span>
        <span class="log-text">${escapeHtml(st.instruction)}</span>
        <span class="log-sts">${st.activeSts}${NBSP}sts</span>
      `;
      btn.addEventListener('click', () => handleRowLogJump(st.step));
      frag.appendChild(btn);
    }

    dom.rowLogList.innerHTML = '';
    dom.rowLogList.appendChild(frag);
  }

  function scrollLogRowIntoView(stepNum) {
    if (state.activeTab !== 'log') return;
    const list = dom.rowLogList;
    const rowEl = list.querySelector(`.log-row[data-step="${stepNum}"]`);
    if (!rowEl) return;

    // Exact scroll positioning relative to scrollable container (never overshoots!)
    const targetTop = rowEl.offsetTop - Math.floor((list.clientHeight - rowEl.offsetHeight) / 3);
    const maxScroll = Math.max(0, list.scrollHeight - list.clientHeight);
    list.scrollTop = Math.max(0, Math.min(maxScroll, targetTop));
  }

  function updateRowLogState(shouldScroll) {
    const s = state.serverState;
    if (!s) return;
    const { currentStep, locked } = s.session;
    const activeSection = s.activeStep.section;

    const jumpBtns = dom.sectionJumps.querySelectorAll('.section-jump-btn');
    for (const btn of jumpBtns) {
      btn.disabled = locked;
      btn.classList.toggle('is-current', btn.dataset.section === activeSection);
    }

    const rows = dom.rowLogList.querySelectorAll('.log-row');
    for (const row of rows) {
      row.disabled = locked;
      const isCur = Number(row.dataset.step) === currentStep;
      row.classList.toggle('is-active', isCur);
      row.setAttribute('aria-current', isCur ? 'step' : 'false');
    }

    if (shouldScroll) {
      scrollLogRowIntoView(currentStep);
    }
  }

  // =========================================================================
  // PLANNING MODE RENDERING (P5, P6, P8 focus-preserving in-place updates)
  // =========================================================================
  function populateRoleLinkSelectors() {
    if (!state.stashInventory) return;
    const entries = state.stashInventory.entries;
    const links = state.serverState ? state.serverState.roleLinks : { main: null, stripe: null, trim: null };

    for (const roleKey of ['main', 'stripe', 'trim']) {
      const sel = dom.roles[roleKey].select;
      const currentVal = links[roleKey] || '';
      const frag = document.createDocumentFragment();
      const optNone = document.createElement('option');
      optNone.value = '';
      optNone.textContent = 'Manual (unlinked)';
      frag.appendChild(optNone);

      for (const e of entries) {
        const opt = document.createElement('option');
        opt.value = e.id;
        const labelBrand = e.confidence === 'confirmed' ? `${e.brand} ${e.yarnLine}` : `${e.brand}`;
        opt.textContent = `${e.id} · ${e.color} (${labelBrand})`;
        frag.appendChild(opt);
      }

      sel.innerHTML = '';
      sel.appendChild(frag);
      sel.value = currentVal;
    }
  }

  function updateBudgetRoleCardInPlace(roleKey, roleBudget, syncInputValue) {
    const ui = dom.roles[roleKey];
    const b = roleBudget;

    ui.mpg.textContent = b.metersPerGramLabel.replace(' ', NBSP);

    // Status pill
    ui.status.className = `status-pill status-${b.status}`;
    if (b.status === 'pass') {
      ui.status.textContent = 'Pass (+10% safe)';
    } else if (b.status === 'tight') {
      ui.status.textContent = 'Tight (<10% buffer)';
    } else {
      ui.status.textContent = `Short (${b.deficitGrams.toFixed(1)}${NBSP}g)`;
    }

    // Metrics with non-breaking spaces so units never orphan on 390px mobile (P6)
    ui.metrics.innerHTML = `
      <span class="nowrap-num">${b.stitches.toLocaleString('en-US')}${NBSP}sts</span>
      <span class="nowrap-num">~${b.metersRounded}${NBSP}m</span>
      <span class="nowrap-num">Base:${NBSP}<strong>${b.grams.toFixed(1)}${NBSP}g</strong></span>
      <span class="nowrap-num">+10%:${NBSP}<strong>${b.safeNeedGrams.toFixed(1)}${NBSP}g</strong></span>
    `;

    // P8: NEVER overwrite input while user is actively editing it or has pending local edits
    const hasPending = Object.prototype.hasOwnProperty.call(state.pendingOnHand, roleKey);
    if (syncInputValue && !hasPending && document.activeElement !== ui.input) {
      ui.input.value = String(b.onHandGrams);
    }

    // Stash link state
    if (ui.select.value !== (b.linkedEntryId || '')) {
      ui.select.value = b.linkedEntryId || '';
    }
    ui.unlink.hidden = !b.linkedEntryId;

    if (b.linkedEntryId && b.linkedEntrySummary) {
      const badges = [];
      const le = b.linkedEntrySummary;
      if (b.weightUnverified || b.meterageFallback) {
        badges.push(`<span class="link-badge link-badge-warn">${escapeHtml(le.id)} linked · Weight &amp; meterage unverified (${state.serverState.budget.defaultMetersPerGram}${NBSP}m/g fallback)</span>`);
      } else {
        badges.push(`<span class="link-badge link-badge-match">${escapeHtml(le.id)} · ${escapeHtml(le.brand)} ${escapeHtml(le.yarnLine)}</span>`);
      }
      if (b.gauge.status === 'match') {
        badges.push(`<span class="link-badge link-badge-match">${escapeHtml(b.gauge.label)}</span>`);
      } else if (b.gauge.status === 'mismatch') {
        badges.push(`<span class="link-badge link-badge-mismatch">${escapeHtml(b.gauge.label)}</span>`);
      }
      ui.linkInfo.innerHTML = badges.join('');
      ui.linkInfo.hidden = false;
    } else {
      ui.linkInfo.innerHTML = '';
      ui.linkInfo.hidden = true;
    }

    // Coverage bar (0% at 0 g)
    ui.covBar.style.width = `${b.coveragePct}%`;
    ui.covBar.className = `coverage-fill cov-${b.status}`;
    ui.covPct.textContent = `${b.coveragePct}%`;
  }

  function recomputeLocalRoleBudget(roleKey, onHandGrams) {
    const b = state.serverState.budget.roles[roleKey];
    const grams = b.gramsExact;
    const safeNeed = b.safeNeedExact;
    let status = 'short';
    let deficitGrams = 0;
    if (onHandGrams >= safeNeed) status = 'pass';
    else if (onHandGrams >= grams) status = 'tight';
    else {
      status = 'short';
      deficitGrams = grams - onHandGrams;
    }
    const coverageRatio = onHandGrams <= 0 ? 0 : Math.min(1, safeNeed > 0 ? onHandGrams / safeNeed : 1);
    const coveragePct = Math.round(coverageRatio * 100);
    return {
      ...b,
      onHandGrams,
      status,
      deficitGrams: Math.round(deficitGrams * 10) / 10,
      coverageRatio,
      coveragePct
    };
  }

  function renderPlanningView(syncGramInputs = true) {
    const s = state.serverState;
    if (!s) return;
    const { currentStep, mainRows, stripeRows } = s.session;

    dom.planningStepNote.textContent = `Active row stays at Step ${currentStep}`;

    // Full finished garment preview (always all 233 steps!)
    renderGarmentSvg(dom.planningGarmentSvg, state.steps, s.pattern, s.meta.totalSteps, true, state.showPlanningGuides);

    // Presets & sliders
    for (const btn of dom.presetBtns) {
      const m = Number(btn.dataset.main);
      const st = Number(btn.dataset.stripe);
      btn.classList.toggle('active', m === mainRows && st === stripeRows);
    }
    dom.sliderMainRows.value = String(mainRows);
    dom.outMainRows.textContent = String(mainRows);
    dom.sliderStripeRows.value = String(stripeRows);
    dom.outStripeRows.textContent = String(stripeRows);

    // Stripe summary & Clean-ending validator
    dom.stripeCountsSummary.textContent = `Stripes — Yoke: ${s.meta.yokeStripes} · Body: ${s.meta.bodyStripes} · per Sleeve: ${s.meta.sleeveStripes}`;
    const ce = s.meta.cleanEnding;
    dom.cleanEndingBadges.innerHTML = `
      <span class="ending-pill ${ce.bodyClean ? 'ending-pass' : 'ending-warn'}">
        Body (${ce.bodyRounds}${NBSP}rnds): ${ce.bodyClean ? 'Ends on Main ✓' : 'Ends on Stripe ⚠'}
      </span>
      <span class="ending-pill ${ce.sleevesClean ? 'ending-pass' : 'ending-warn'}">
        Sleeves (${ce.sleeveRounds}${NBSP}rnds): ${ce.sleevesClean ? 'Ends on Main ✓' : 'Ends on Stripe ⚠'}
      </span>
    `;

    // Budget header
    dom.budgetCalibrationPill.textContent = `${s.budget.defaultMetersPerGram}${NBSP}m/g calibration`;
    dom.budgetTotalSummary.textContent = `${s.budget.totalStitches.toLocaleString('en-US')}${NBSP}sts · ~${s.budget.totalGrams.toFixed(1)}${NBSP}g`;

    // Update 3 role cards in place
    for (const roleKey of ['main', 'stripe', 'trim']) {
      updateBudgetRoleCardInPlace(roleKey, s.budget.roles[roleKey], syncGramInputs);
    }
  }

  // =========================================================================
  // STASH & BACKUP MODE RENDERING
  // =========================================================================
  function populateReferenceSelects() {
    if (!state.stashInventory) return;
    const refs = state.stashInventory.referenceCatalog;
    const frag = document.createDocumentFragment();
    const noneOpt = document.createElement('option');
    noneOpt.value = '';
    noneOpt.textContent = 'None (keep manual / unlabeled)';
    frag.appendChild(noneOpt);
    for (const r of refs) {
      const opt = document.createElement('option');
      opt.value = r.catalogId;
      opt.textContent = `${r.displayName} (${r.metersPerGram.toFixed(2)} m/g · ${r.gaugeLabel})`;
      frag.appendChild(opt);
    }
    dom.addReference.innerHTML = '';
    dom.addReference.appendChild(frag);
  }

  function renderStashView() {
    if (!state.stashInventory) return;
    const { summary, entries, referenceCatalog } = state.stashInventory;

    dom.statEntries.textContent = String(summary.totalEntries);
    dom.statSkeins.textContent = String(summary.totalSkeins);
    dom.statConfirmed.textContent = String(summary.confirmed);
    dom.statPartial.textContent = String(summary.partial);
    dom.statObscured.textContent = String(summary.obscured);
    dom.statUnlabeled.textContent = String(summary.unlabeled);

    for (const pill of dom.filterPills) {
      const active = pill.dataset.filter === state.stashFilter;
      pill.classList.toggle('active', active);
      pill.setAttribute('aria-pressed', String(active));
    }

    const q = state.stashSearch.trim().toLowerCase();
    const filtered = entries.filter(e => {
      if (state.stashFilter !== 'all' && e.confidence !== state.stashFilter) return false;
      if (state.stashGaugeOnly && !e.gaugeMatch3mm) return false;
      if (q) {
        const hay = `${e.id} ${e.brand} ${e.yarnLine} ${e.color} ${e.textureWeight} ${e.location} ${e.notes} ${e.fiberContent}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    dom.stashVisibleCount.textContent = `Showing ${filtered.length} of ${entries.length}`;

    const frag = document.createDocumentFragment();
    for (const e of filtered) {
      const card = document.createElement('article');
      card.className = 'stash-card';
      card.dataset.entryId = e.id;

      const isEditing = state.editingEntryId === e.id;
      const mpgText = typeof e.metersPerGram === 'number' ? `${e.metersPerGram.toFixed(2)}${NBSP}m/g` : 'Unknown';
      const gaugeText = e.gaugeLabel ? `${e.gaugeLabel}${e.needleLabel ? ` (${e.needleLabel})` : ''}` : 'Unknown';
      const weightText = e.knownGrams !== null ? `${e.knownGrams}${NBSP}g weighed` : e.weightLengthLabel;
      const gaugeChip = e.gaugeMatch3mm
        ? `<span class="link-badge link-badge-match">Matches 28${NBSP}sts / 3.0${NBSP}mm</span>`
        : '';

      card.innerHTML = `
        <div class="stash-card-top">
          <div class="stash-id-cluster">
            <span class="stash-id">${escapeHtml(e.id)}</span>
            <span class="conf-badge conf-${escapeHtml(e.confidence)}">${escapeHtml(e.confidence)}</span>
            <span class="stash-brand-title">${escapeHtml(e.brand)} — ${escapeHtml(e.yarnLine)}</span>
            ${gaugeChip}
          </div>
          <button type="button" class="btn-secondary btn-edit-entry" data-entry-id="${escapeHtml(e.id)}">
            ${isEditing ? 'Close' : 'Edit / Identify'}
          </button>
        </div>
        <div class="stash-meta-grid">
          <span><strong>Color:</strong> ${escapeHtml(e.color)}</span>
          <span><strong>Texture:</strong> ${escapeHtml(e.textureWeight)}</span>
          <span><strong>Qty:</strong> ${escapeHtml(e.quantity)}</span>
          <span><strong>Weight:</strong> ${escapeHtml(weightText)}</span>
          <span><strong>Meterage:</strong> ${escapeHtml(mpgText)}</span>
          <span><strong>Gauge:</strong> ${escapeHtml(gaugeText)}</span>
          <span><strong>Location:</strong> ${escapeHtml(e.location)}</span>
        </div>
        ${e.notes ? `<p class="stash-notes">${escapeHtml(e.notes)}</p>` : ''}
      `;

      const editBtn = card.querySelector('.btn-edit-entry');
      editBtn.addEventListener('click', () => {
        state.editingEntryId = isEditing ? null : e.id;
        renderStashView();
      });

      if (isEditing) {
        const form = document.createElement('form');
        form.className = 'stash-edit-panel';
        form.noValidate = true;

        const refOptions = [
          `<option value="">Keep current / manual</option>`,
          ...referenceCatalog.map(r =>
            `<option value="${escapeHtml(r.catalogId)}" ${e.referenceCatalogId === r.catalogId ? 'selected' : ''}>${escapeHtml(r.displayName)} (${r.metersPerGram.toFixed(2)} m/g · ${escapeHtml(r.gaugeLabel)})</option>`
          )
        ].join('');

        form.innerHTML = `
          <div class="stash-edit-grid">
            <label class="form-field">
              <span>Identify via Verified Nordic Yarn</span>
              <select name="referenceId" aria-label="Verified Nordic yarn for ${escapeHtml(e.id)}">${refOptions}</select>
            </label>
            <label class="form-field">
              <span>Identification confidence</span>
              <select name="confidence" aria-label="Confidence for ${escapeHtml(e.id)}">
                <option value="confirmed" ${e.confidence === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                <option value="partial" ${e.confidence === 'partial' ? 'selected' : ''}>Partial</option>
                <option value="obscured" ${e.confidence === 'obscured' ? 'selected' : ''}>Obscured</option>
                <option value="unlabeled" ${e.confidence === 'unlabeled' ? 'selected' : ''}>Unlabeled</option>
              </select>
            </label>
            <label class="form-field">
              <span>Weighed grams</span>
              <input type="number" step="0.1" name="knownGrams" value="${e.knownGrams !== null ? escapeHtml(e.knownGrams) : ''}" placeholder="e.g. 50" aria-label="Weighed grams for ${escapeHtml(e.id)}">
            </label>
            <label class="form-field">
              <span>Estimated skeins</span>
              <input type="number" step="0.5" name="quantity" value="${escapeHtml(e.quantity)}" aria-label="Estimated skeins for ${escapeHtml(e.id)}">
            </label>
            <label class="form-field">
              <span>Storage location</span>
              <input type="text" name="location" value="${escapeHtml(e.location)}" aria-label="Storage location for ${escapeHtml(e.id)}">
            </label>
            <label class="form-field">
              <span>Notes</span>
              <input type="text" name="notes" value="${escapeHtml(e.notes)}" aria-label="Notes for ${escapeHtml(e.id)}">
            </label>
          </div>
          <div class="form-feedback err edit-feedback" role="alert" hidden></div>
          <div class="stash-edit-actions">
            <button type="submit" class="btn-primary">Save yarn</button>
            <button type="button" class="btn-secondary btn-cancel-edit">Cancel</button>
          </div>
        `;

        form.querySelector('.btn-cancel-edit').addEventListener('click', () => {
          state.editingEntryId = null;
          renderStashView();
        });

        form.addEventListener('submit', async ev => {
          ev.preventDefault();
          const fb = form.querySelector('.edit-feedback');
          fb.hidden = true;
          const fd = new FormData(form);
          const payload = {
            id: e.id,
            confidence: fd.get('confidence'),
            referenceId: fd.get('referenceId') || undefined,
            quantity: fd.get('quantity'),
            knownGrams: fd.get('knownGrams') === '' ? null : fd.get('knownGrams'),
            location: fd.get('location'),
            notes: fd.get('notes')
          };
          try {
            const res = await api('POST', '/api/stash-inventory/update', payload);
            state.serverState = res.state;
            state.stashInventory = res.stashInventory;
            state.editingEntryId = null;
            populateRoleLinkSelectors();
            renderAll();
            announce(res.message);
          } catch (err) {
            fb.textContent = err.message;
            fb.hidden = false;
          }
        });

        card.appendChild(form);
      }

      frag.appendChild(card);
    }

    dom.stashList.innerHTML = '';
    if (filtered.length === 0) {
      dom.stashList.innerHTML = '<div class="card compact-card">No stash entries match your filter.</div>';
    } else {
      dom.stashList.appendChild(frag);
    }
  }

  function renderAll(options = {}) {
    const syncGramInputs = options.syncGramInputs !== false;
    renderHeaderAndModes();
    renderActiveView();
    renderPlanningView(syncGramInputs);
    renderStashView();
  }

  // =========================================================================
  // INTERACTIONS & COMMAND HANDLERS
  // =========================================================================
  async function handleSwitchMode(mode) {
    if (state.isPlaying) stopPlayback();
    state.confirmBanner = null;
    try {
      const res = await api('POST', '/api/mode', { mode });
      state.serverState = res.state;
      renderAll();
      announce(res.message);
    } catch (err) {
      announce(err.message);
    }
  }

  async function handleToggleLock() {
    const nextLocked = !state.serverState.session.locked;
    if (nextLocked) {
      state.confirmBanner = null;
      if (state.isPlaying) stopPlayback();
    }
    try {
      const res = await api('POST', '/api/lock', { locked: nextLocked });
      state.serverState = res.state;
      renderAll();
      announce(res.message);
    } catch (err) {
      announce(err.message);
    }
  }

  async function handleStep(delta) {
    // P3: single step auto-clears any confirm or undo banner
    state.confirmBanner = null;
    try {
      const res = await api('POST', '/api/step', { delta });
      state.serverState = res.state;
      renderAll();
      updateRowLogState(true);
      announce(res.message);
    } catch (err) {
      announce(err.message);
    }
  }

  async function handleSectionJump(targetStep, label) {
    if (state.serverState.session.locked) return;
    state.confirmBanner = null;
    try {
      const res = await api('POST', '/api/jump', { step: targetStep, confirmed: true, source: 'section' });
      state.serverState = res.state;
      renderAll();
      updateRowLogState(true);
      announce(`Jumped to ${label} (${res.message})`);
    } catch (err) {
      announce(err.message);
    }
  }

  async function handleRowLogJump(targetStep) {
    if (state.serverState.session.locked) return;
    state.confirmBanner = null;
    try {
      const res = await api('POST', '/api/jump', { step: targetStep, confirmed: true, source: 'log' });
      state.serverState = res.state;
      renderAll();
      updateRowLogState(true);
      announce(res.message);
    } catch (err) {
      announce(err.message);
    }
  }

  async function handleScrubberJump(targetStep) {
    if (state.serverState.session.locked) return;
    state.confirmBanner = null;
    try {
      const res = await api('POST', '/api/jump', { step: targetStep, confirmed: true, source: 'scrubber' });
      state.serverState = res.state;
      renderAll();
      announce(res.message);
    } catch (err) {
      announce(err.message);
    }
  }

  function requestDestructiveJump(action, targetStep) {
    if (state.serverState.session.locked) return;
    if (state.isPlaying) stopPlayback();
    // P3: opening confirm replaces any visible Undo banner so they never stack
    state.confirmBanner = { action, targetStep };
    renderActionBanner();
  }

  async function executeConfirmedDestructiveJump() {
    if (!state.confirmBanner) return;
    const { action, targetStep } = state.confirmBanner;
    state.confirmBanner = null;
    try {
      const res = await api('POST', '/api/jump', { step: targetStep, confirmed: true, source: action });
      state.serverState = res.state;
      renderAll();
      updateRowLogState(true);
      announce(res.message);
    } catch (err) {
      renderActionBanner();
      announce(err.message);
    }
  }

  async function handleUndoJump() {
    state.confirmBanner = null;
    try {
      const res = await api('POST', '/api/undo', {});
      state.serverState = res.state;
      renderAll();
      updateRowLogState(true);
      announce(res.message);
    } catch (err) {
      announce(err.message);
    }
  }

  async function handleDismissUndo() {
    try {
      const res = await api('POST', '/api/undo/dismiss', {});
      state.serverState = res.state;
      renderActionBanner();
    } catch (err) {
      announce(err.message);
    }
  }

  function stopPlayback() {
    state.isPlaying = false;
    if (state.playTimer) {
      clearInterval(state.playTimer);
      state.playTimer = null;
    }
    if (dom.btnPlayPause) dom.btnPlayPause.textContent = '▶ Play';
  }

  function handlePlayPause() {
    const s = state.serverState;
    if (!s || s.session.locked) return;
    if (state.isPlaying) {
      stopPlayback();
      return;
    }
    // @item-01-009: at Step 233, playback must NOT silently overwrite back to Step 1
    if (s.session.currentStep >= s.meta.totalSteps) {
      stopPlayback();
      announce('Already at Step 233 (finished). Playback paused.');
      return;
    }
    state.isPlaying = true;
    dom.btnPlayPause.textContent = '⏸ Pause';
    state.playTimer = setInterval(async () => {
      if (!state.isPlaying || state.serverState.session.locked) {
        stopPlayback();
        return;
      }
      if (state.serverState.session.currentStep >= state.serverState.meta.totalSteps) {
        stopPlayback();
        announce('Reached Step 233. Playback paused.');
        return;
      }
      await handleStep(1);
      if (state.serverState.session.currentStep >= state.serverState.meta.totalSteps) {
        stopPlayback();
      }
    }, 350);
  }

  async function handleSetStripeRhythm(mainRows, stripeRows) {
    try {
      const res = await api('POST', '/api/stripes', { mainRows, stripeRows });
      state.serverState = res.state;
      const stepsRes = await api('GET', '/api/steps');
      state.steps = stepsRes.steps;
      buildRowLogDom();
      renderAll({ syncGramInputs: false });
      announce(res.message);
    } catch (err) {
      announce(err.message);
    }
  }

  // P8: Bulletproof per-role dirty-tracking + serialized partial-patch flush
  function handleGramInput(roleKey) {
    const input = dom.roles[roleKey].input;
    const raw = input.value.trim();
    dom.budgetErrorBanner.hidden = true;

    if (raw === '') return; // Allow user to clear while typing next digit
    const val = Number(raw);
    if (!Number.isFinite(val) || val < 0) {
      dom.budgetErrorBanner.textContent = 'On-hand grams cannot be negative.';
      dom.budgetErrorBanner.hidden = false;
      return;
    }

    state.roleEditSeq[roleKey] += 1;
    state.pendingOnHand[roleKey] = val;

    // Immediate local UI update in place (never recreates input or steals focus)
    if (state.serverState) {
      state.serverState.session.onHand[roleKey] = val;
      const updatedRole = recomputeLocalRoleBudget(roleKey, val);
      state.serverState.budget.roles[roleKey] = updatedRole;
      updateBudgetRoleCardInPlace(roleKey, updatedRole, false);
    }

    // Schedule immediate microtask flush (coalesces same-tick edits, serializes across ticks, never drops earlier roles)
    queueMicrotask(() => flushOnHandQueue());
  }

  async function flushOnHandQueue() {
    if (state.onHandInFlight) {
      state.onHandNeedsFlush = true;
      return;
    }
    const keys = Object.keys(state.pendingOnHand);
    if (keys.length === 0) return;

    const batch = {};
    const sentSeq = {};
    for (const k of keys) {
      batch[k] = state.pendingOnHand[k];
      sentSeq[k] = state.roleEditSeq[k];
      delete state.pendingOnHand[k];
    }

    state.onHandInFlight = true;
    state.onHandNeedsFlush = false;

    try {
      const res = await api('POST', '/api/stash', batch);
      const returned = res.state;
      // Merge server response ONLY for roles that have NOT been edited again while this request was in flight!
      for (const roleKey of ['main', 'stripe', 'trim']) {
        const wasEditedSinceSend =
          Object.prototype.hasOwnProperty.call(state.pendingOnHand, roleKey) ||
          (sentSeq[roleKey] !== undefined && state.roleEditSeq[roleKey] !== sentSeq[roleKey]) ||
          (sentSeq[roleKey] === undefined && state.roleEditSeq[roleKey] > 0 && state.serverState && state.serverState.session.onHand[roleKey] !== returned.session.onHand[roleKey]);

        if (wasEditedSinceSend && state.serverState) {
          // Keep our newer local value for this role
          returned.session.onHand[roleKey] = state.serverState.session.onHand[roleKey];
          returned.budget.roles[roleKey] = recomputeLocalRoleBudget(roleKey, returned.session.onHand[roleKey]);
        }
      }
      state.serverState = returned;
      for (const roleKey of ['main', 'stripe', 'trim']) {
        updateBudgetRoleCardInPlace(roleKey, state.serverState.budget.roles[roleKey], false);
      }
    } catch (err) {
      dom.budgetErrorBanner.textContent = err.message;
      dom.budgetErrorBanner.hidden = false;
    } finally {
      state.onHandInFlight = false;
      if (state.onHandNeedsFlush || Object.keys(state.pendingOnHand).length > 0) {
        flushOnHandQueue();
      }
    }
  }

  async function handleRoleLinkChange(roleKey, entryId) {
    dom.budgetErrorBanner.hidden = true;
    try {
      const res = await api('POST', '/api/role-link', { role: roleKey, entryId: entryId || null });
      // Clear any stale local edit for this role when explicitly linking a verified yarn
      delete state.pendingOnHand[roleKey];
      state.serverState = res.state;
      renderPlanningView(true);
      announce(res.message);
    } catch (err) {
      dom.budgetErrorBanner.textContent = err.message;
      dom.budgetErrorBanner.hidden = false;
    }
  }

  async function handleAddYarnSubmit(ev) {
    ev.preventDefault();
    dom.addYarnFeedback.hidden = true;
    const payload = {
      color: dom.addColor.value,
      textureWeight: dom.addTexture.value,
      location: dom.addLocation.value,
      quantity: dom.addQuantity.value,
      knownGrams: dom.addKnownGrams.value === '' ? null : dom.addKnownGrams.value,
      confidence: dom.addConfidence.value,
      referenceId: dom.addReference.value || undefined,
      notes: dom.addNotes.value
    };
    try {
      const res = await api('POST', '/api/stash-inventory', payload);
      state.serverState = res.state;
      state.stashInventory = res.stashInventory;
      dom.addYarnForm.reset();
      dom.addQuantity.value = '1';
      populateRoleLinkSelectors();
      renderAll();
      dom.addYarnFeedback.className = 'form-feedback ok';
      dom.addYarnFeedback.textContent = res.message;
      dom.addYarnFeedback.hidden = false;
      announce(res.message);
    } catch (err) {
      dom.addYarnFeedback.className = 'form-feedback err';
      dom.addYarnFeedback.textContent = err.message;
      dom.addYarnFeedback.hidden = false;
    }
  }

  async function handleExportBackup() {
    dom.backupFeedback.hidden = true;
    try {
      const snapshot = await api('GET', '/api/snapshot');
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'neuloa-workspace-snapshot.json';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      dom.backupFeedback.className = 'form-feedback ok';
      dom.backupFeedback.textContent = `Exported backup (${snapshot.stashEntries.length} stash entries, Step ${snapshot.session.currentStep} / 233).`;
      dom.backupFeedback.hidden = false;
      announce('Workspace backup exported.');
    } catch (err) {
      dom.backupFeedback.className = 'form-feedback err';
      dom.backupFeedback.textContent = err.message;
      dom.backupFeedback.hidden = false;
    }
  }

  async function handleImportBackup(ev) {
    const file = ev.target.files && ev.target.files[0];
    if (!file) return;
    dom.backupFeedback.hidden = true;
    try {
      const text = await file.text();
      const res = await api('POST', '/api/snapshot/import', text);
      state.serverState = res.state;
      state.stashInventory = res.stashInventory;
      state.pendingOnHand = {};
      state.confirmBanner = null;
      const stepsRes = await api('GET', '/api/steps');
      state.steps = stepsRes.steps;
      buildRowLogDom();
      populateRoleLinkSelectors();
      renderAll(true);
      dom.backupFeedback.className = 'form-feedback ok';
      dom.backupFeedback.textContent = res.message;
      dom.backupFeedback.hidden = false;
      announce(res.message);
    } catch (err) {
      dom.backupFeedback.className = 'form-feedback err';
      dom.backupFeedback.textContent = err.message || 'Invalid or corrupted backup file. Existing workspace was not changed.';
      dom.backupFeedback.hidden = false;
      announce(dom.backupFeedback.textContent);
    } finally {
      dom.inputImportBackup.value = '';
    }
  }

  // =========================================================================
  // EVENT WIRING & BOOTSTRAP
  // =========================================================================
  function wireEvents() {
    for (const btn of dom.modeBtns) {
      btn.addEventListener('click', () => handleSwitchMode(btn.dataset.mode));
    }

    dom.btnLockToggle.addEventListener('click', () => handleToggleLock());

    dom.tabFlatFront.addEventListener('click', () => {
      state.activeTab = 'canvas';
      renderActiveView();
    });
    dom.tabRowLog.addEventListener('click', () => {
      state.activeTab = 'log';
      renderActiveView();
      updateRowLogState(true);
    });

    dom.activeGuidesCheckbox.addEventListener('change', () => {
      state.showActiveGuides = dom.activeGuidesCheckbox.checked;
      renderActiveView();
    });
    dom.planningGuidesCheckbox.addEventListener('change', () => {
      state.showPlanningGuides = dom.planningGuidesCheckbox.checked;
      renderPlanningView(false);
    });

    dom.btnStepPrev.addEventListener('click', () => handleStep(-1));
    dom.btnStepNext.addEventListener('click', () => handleStep(1));

    dom.rowScrubber.addEventListener('input', () => {
      dom.scrubberReadout.textContent = `${dom.rowScrubber.value} / ${state.serverState.meta.totalSteps}`;
    });
    dom.rowScrubber.addEventListener('change', () => {
      handleScrubberJump(Number(dom.rowScrubber.value));
    });

    dom.btnPlayPause.addEventListener('click', () => handlePlayPause());
    dom.btnReset.addEventListener('click', () => requestDestructiveJump('reset', 1));
    dom.btnFinish.addEventListener('click', () => requestDestructiveJump('finish', 233));

    for (const btn of dom.presetBtns) {
      btn.addEventListener('click', () => {
        handleSetStripeRhythm(Number(btn.dataset.main), Number(btn.dataset.stripe));
      });
    }

    dom.sliderMainRows.addEventListener('input', () => {
      dom.outMainRows.textContent = dom.sliderMainRows.value;
    });
    dom.sliderMainRows.addEventListener('change', () => {
      handleSetStripeRhythm(Number(dom.sliderMainRows.value), Number(dom.sliderStripeRows.value));
    });

    dom.sliderStripeRows.addEventListener('input', () => {
      dom.outStripeRows.textContent = dom.sliderStripeRows.value;
    });
    dom.sliderStripeRows.addEventListener('change', () => {
      handleSetStripeRhythm(Number(dom.sliderMainRows.value), Number(dom.sliderStripeRows.value));
    });

    // P8: in-place gram inputs & role linkers
    for (const roleKey of ['main', 'stripe', 'trim']) {
      dom.roles[roleKey].input.addEventListener('input', () => handleGramInput(roleKey));
      dom.roles[roleKey].select.addEventListener('change', () => {
        handleRoleLinkChange(roleKey, dom.roles[roleKey].select.value);
      });
      dom.roles[roleKey].unlink.addEventListener('click', () => {
        handleRoleLinkChange(roleKey, null);
      });
    }

    // Stash filters & search
    for (const pill of dom.filterPills) {
      pill.addEventListener('click', () => {
        state.stashFilter = pill.dataset.filter;
        renderStashView();
      });
    }
    dom.filterGaugeMatch.addEventListener('change', () => {
      state.stashGaugeOnly = dom.filterGaugeMatch.checked;
      renderStashView();
    });
    dom.stashSearchInput.addEventListener('input', () => {
      state.stashSearch = dom.stashSearchInput.value;
      renderStashView();
    });

    dom.addYarnForm.addEventListener('submit', handleAddYarnSubmit);
    dom.btnExportBackup.addEventListener('click', handleExportBackup);
    dom.inputImportBackup.addEventListener('change', handleImportBackup);
  }

  async function init() {
    wireEvents();
    const [st, stepsRes, stashRes] = await Promise.all([
      api('GET', '/api/state'),
      api('GET', '/api/steps'),
      api('GET', '/api/stash-inventory')
    ]);
    state.serverState = st;
    state.steps = stepsRes.steps;
    state.stashInventory = stashRes;
    buildRowLogDom();
    populateReferenceSelects();
    populateRoleLinkSelectors();
    renderAll({ syncGramInputs: true });
  }

  init().catch(err => {
    dom.persistenceBanner.textContent = `Failed to initialize Neuloa: ${err.message}`;
    dom.persistenceBanner.hidden = false;
  });
})();
