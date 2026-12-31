'use strict';

(function () {
  // =========================================================================
  // APPLICATION CLIENT STATE
  // =========================================================================
  const ui = {
    state: null,
    steps: [],
    stepsProjectId: null,
    stepsStripeKey: null,
    stash: null,
    projects: null,
    activeViewTab: 'garment', // 'garment' | 'log'
    showGuides: true,
    mobilePreviewOpen: true,
    langMode: 'both', // 'en' | 'se' | 'both'
    stashFilter: 'all',
    stashGaugeOnly: false,
    stashSearch: '',
    pendingConfirm: null, // { type: 'reset' | 'finish', step: number }
    pendingDeleteProjectId: null,
    playTimer: null,
    activeDrawer: null,
    pendingOnHand: {}, // role -> value awaiting server ack (P8)
    stashSyncPromise: Promise.resolve(),
    importSectionsDraft: [
      { name: 'Neckband', rowCount: 8, colorRole: 'trim', instructions: 'Work ribbing in the round' },
      { name: 'Yoke', rowCount: 42, colorRole: 'main', instructions: 'Increase evenly around raglan markers' },
      { name: 'Body', rowCount: 60, colorRole: 'main', instructions: 'Knit straight to hem' }
    ]
  };

  const $ = (id) => document.getElementById(id);

  // =========================================================================
  // HELPERS & API CLIENT
  // =========================================================================
  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function announce(text) {
    const el = $('live-announcer');
    if (!el) return;
    el.textContent = '';
    requestAnimationFrame(() => {
      el.textContent = text;
    });
  }

  async function apiGet(path) {
    const res = await fetch(path, { cache: 'no-store' });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function apiPost(path, body) {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body ?? {})
    });
    const data = await res.json();
    return { ok: res.ok, status: res.status, data };
  }

  function colorDotClass(colorKey) {
    if (colorKey === 'red') return 'dot-trim';
    if (colorKey === 'lightBlue') return 'dot-stripe';
    return 'dot-main';
  }

  function colorFillHex(colorKey) {
    if (colorKey === 'red') return '#C82828';
    if (colorKey === 'lightBlue') return '#A8C8D8';
    return '#F5E6A8';
  }

  function stopPlayback() {
    if (ui.playTimer) {
      clearInterval(ui.playTimer);
      ui.playTimer = null;
      const playBtn = $('btn-play');
      if (playBtn) playBtn.textContent = 'Play';
    }
  }

  // =========================================================================
  // DATA LOADING & SYNCHRONIZATION
  // =========================================================================
  async function ensureStepsLoaded(force = false) {
    const st = ui.state;
    if (!st) return;
    const stripeKey = `${st.mainRows}/${st.stripeRows}`;
    if (!force && ui.steps.length > 0 && ui.stepsProjectId === st.activeProjectId && ui.stepsStripeKey === stripeKey) {
      return;
    }
    const payload = await apiGet('/api/steps');
    ui.steps = payload.steps || [];
    ui.stepsProjectId = payload.projectId;
    ui.stepsStripeKey = stripeKey;
  }

  async function loadAllInitial() {
    const [state, stash, projects] = await Promise.all([
      apiGet('/api/state'),
      apiGet('/api/stash-inventory'),
      apiGet('/api/projects')
    ]);
    ui.state = state;
    ui.stash = stash;
    ui.projects = projects;
    await ensureStepsLoaded(true);
    populateReferenceSelects();
    populatePublisherSelect();
    populatePrelinkSelects();

    // Reveal UI cleanly after initial load (UX2-07)
    $('loading-shell').hidden = true;
    $('app-main').setAttribute('aria-busy', 'false');
    document.body.classList.remove('is-loading');

    renderAll();
  }

  async function refreshStashAndProjects() {
    const [stash, projects] = await Promise.all([
      apiGet('/api/stash-inventory'),
      apiGet('/api/projects')
    ]);
    ui.stash = stash;
    ui.projects = projects;
    populatePrelinkSelects();
  }

  // =========================================================================
  // UNIFIED FLAT-LAY RAGLAN SVG RENDERER (UX2-03, P2, P7)
  // =========================================================================
  function renderRaglanSvg(targetEl, opts) {
    const st = ui.state;
    const spec = st.garmentSpec;
    const steps = ui.steps;
    const limitStep = opts.fullPreview ? st.totalSteps : st.currentStep;
    const showActiveMarker = !opts.fullPreview;
    const showGuides = Boolean(opts.showGuides);
    const uid = opts.idPrefix || 'g';

    // ViewBox with spacious side margins for collision-free L Sleeve / R Sleeve / Length guides (P2, P7)
    const vbW = 600;
    const vbH = 384;
    const cx = 278;

    // Honest boxy sweater aspect ratio (~0.93 for Lille Stribe 6m: 26 cm flat width x 28 cm length)
    const flatWidthCm = (spec.chestCm || 52) / 2;
    const lengthCm = spec.lengthCm || 28;
    const aspect = Math.max(0.76, Math.min(0.98, flatWidthCm / lengthCm));

    const yTop = 58;
    const garmentH = 234;
    const yBot = yTop + garmentH; // 292
    const bodyW = Math.round(garmentH * aspect); // ~217px for 6m (aspect 0.93!)
    const bodyHalf = bodyW / 2; // 108.5
    const xL = cx - bodyHalf;
    const xR = cx + bodyHalf;

    const neckRows = Math.max(1, spec.neckRows || 5);
    const yokeRows = Math.max(1, spec.yokeRows || 41);
    const bodyRows = Math.max(1, spec.bodyRows || 56);
    const hemRows = Math.max(1, spec.hemRows || 5);
    const sleeveRows = Math.max(1, spec.sleeveRows || 58);
    const cuffRows = Math.max(1, spec.cuffRows || 5);

    const neckH = 16;
    const hemH = 16;
    const innerH = garmentH - neckH - hemH;
    const yokeShare = Math.max(0.32, Math.min(0.46, yokeRows / Math.max(1, yokeRows + bodyRows)));
    const yokeH = Math.round(innerH * yokeShare);
    const bodyH = innerH - yokeH;

    const yNeckTop = yTop;
    const yNeckBot = yNeckTop + neckH;       // 74
    const yUnderarm = yNeckBot + yokeH;      // ~156
    const yHemTop = yUnderarm + bodyH;       // 276
    const yHemBot = yBot;                    // 292

    const neckHalf = Math.round(bodyHalf * 0.44); // ~48px
    // Continuous sloping raglan shoulder outer points (flow straight into sleeves with zero hollow triangle!)
    const shHalf = Math.round(bodyHalf + 18); // shoulder outer edge ~126.5px from center
    const yShOuter = yNeckBot + 24;           // sloping natural shoulder drop (~20 deg)

    // Sleeve geometry anchored seamlessly to the shoulder-to-underarm raglan curve
    const sleeveLenRatio = Math.max(0.55, Math.min(0.95, (spec.sleeveCm || 17) / Math.max(16, lengthCm)));
    const sleeveDx = Math.round(62 + sleeveLenRatio * 26); // ~78px horizontal reach
    const sleeveDy = Math.round(88 + sleeveLenRatio * 28); // ~105px vertical drop
    const cuffHalfW = 20;

    // Left sleeve 4-corner polygon (outer shoulder -> outer cuff -> inner cuff -> left underarm)
    const lShX = cx - shHalf;
    const lShY = yShOuter;
    const lUaX = xL;
    const lUaY = yUnderarm;
    const lCuffOutX = Math.max(84, lShX - sleeveDx);
    const lCuffOutY = Math.min(276, lShY + sleeveDy);
    const lCuffInX = lCuffOutX + Math.round(cuffHalfW * 1.45);
    const lCuffInY = lCuffOutY + Math.round(cuffHalfW * 0.92);

    // Mirror for Right sleeve
    const rShX = cx + shHalf;
    const rShY = yShOuter;
    const rUaX = xR;
    const rUaY = yUnderarm;
    const rCuffOutX = cx + (cx - lCuffOutX);
    const rCuffOutY = lCuffOutY;
    const rCuffInX = cx + (cx - lCuffInX);
    const rCuffInY = lCuffInY;

    // Sleeve cuff split fraction (cuff is final portion of sleeve length)
    const cuffFrac = Math.max(0.08, Math.min(0.14, cuffRows / (sleeveRows + cuffRows)));
    const lerp = (a, b, t) => a + (b - a) * t;

    const lCuffTopOutX = lerp(lShX, lCuffOutX, 1 - cuffFrac);
    const lCuffTopOutY = lerp(lShY, lCuffOutY, 1 - cuffFrac);
    const lCuffTopInX = lerp(lUaX, lCuffInX, 1 - cuffFrac);
    const lCuffTopInY = lerp(lUaY, lCuffInY, 1 - cuffFrac);

    const rCuffTopOutX = lerp(rShX, rCuffOutX, 1 - cuffFrac);
    const rCuffTopOutY = lerp(rShY, rCuffOutY, 1 - cuffFrac);
    const rCuffTopInX = lerp(rUaX, rCuffInX, 1 - cuffFrac);
    const rCuffTopInY = lerp(rUaY, rCuffInY, 1 - cuffFrac);

    // Unified organic sweater silhouette (single continuous path, ZERO detached polygons or hollow triangles!)
    const silhouettePath = [
      `M ${cx - neckHalf} ${yNeckTop}`,
      `Q ${cx} ${yNeckTop + 14} ${cx + neckHalf} ${yNeckTop}`,
      `L ${rShX} ${rShY}`,
      `L ${rCuffOutX} ${rCuffOutY}`,
      `L ${rCuffInX} ${rCuffInY}`,
      `L ${rUaX} ${rUaY}`,
      `L ${xR} ${yHemBot}`,
      `Q ${cx} ${yHemBot + 4} ${xL} ${yHemBot}`,
      `L ${lUaX} ${lUaY}`,
      `L ${lCuffInX} ${lCuffInY}`,
      `L ${lCuffOutX} ${lCuffOutY}`,
      `L ${lShX} ${lShY}`,
      'Z'
    ].join(' ');

    // Yoke clip (curved collar down to underarm & raglan shoulder corners — continuous with sleeves!)
    const yokeClipPath = [
      `M ${cx - neckHalf} ${yNeckBot - 4}`,
      `Q ${cx} ${yNeckBot + 10} ${cx + neckHalf} ${yNeckBot - 4}`,
      `L ${rShX} ${rShY}`,
      `L ${rUaX} ${rUaY}`,
      `L ${lUaX} ${lUaY}`,
      `L ${lShX} ${lShY}`,
      'Z'
    ].join(' ');

    // Neckband clip (curved ribbed collar)
    const neckClipPath = [
      `M ${cx - neckHalf} ${yNeckTop}`,
      `Q ${cx} ${yNeckTop + 14} ${cx + neckHalf} ${yNeckTop}`,
      `L ${cx + neckHalf + 6} ${yNeckBot + 2}`,
      `Q ${cx} ${yNeckBot + 16} ${cx - neckHalf - 6} ${yNeckBot + 2}`,
      'Z'
    ].join(' ');

    const bodyClipPath = `M ${xL} ${yUnderarm} L ${xR} ${yUnderarm} L ${xR} ${yHemTop} L ${xL} ${yHemTop} Z`;
    const hemClipPath = `M ${xL} ${yHemTop} L ${xR} ${yHemTop} L ${xR} ${yHemBot + 6} L ${xL} ${yHemBot + 6} Z`;
    const lSleeveClipPath = `M ${lShX} ${lShY} L ${lCuffTopOutX} ${lCuffTopOutY} L ${lCuffTopInX} ${lCuffTopInY} L ${lUaX} ${lUaY} Z`;
    const lCuffClipPath = `M ${lCuffTopOutX} ${lCuffTopOutY} L ${lCuffOutX} ${lCuffOutY} L ${lCuffInX} ${lCuffInY} L ${lCuffTopInX} ${lCuffTopInY} Z`;
    const rSleeveClipPath = `M ${rShX} ${rShY} L ${rCuffTopOutX} ${rCuffTopOutY} L ${rCuffTopInX} ${rCuffTopInY} L ${rUaX} ${rUaY} Z`;
    const rCuffClipPath = `M ${rCuffTopOutX} ${rCuffTopOutY} L ${rCuffOutX} ${rCuffOutY} L ${rCuffInX} ${rCuffInY} L ${rCuffTopInX} ${rCuffTopInY} Z`;

    // Partition steps into visual bands per section
    const neckSteps = [];
    const yokeSteps = [];
    const bodySteps = [];
    const hemSteps = [];
    const lSleeveSteps = [];
    const lCuffSteps = [];
    const rSleeveSteps = [];
    const rCuffSteps = [];

    for (const s of steps) {
      if (s.step > limitStep) break;
      if (s.section === 'neck') neckSteps.push(s);
      else if (s.section === 'yokeFlat' || s.section === 'yokeRound') yokeSteps.push(s);
      else if (s.section === 'body') bodySteps.push(s);
      else if (s.section === 'hem') hemSteps.push(s);
      else if (s.section === 'leftSleeve') lSleeveSteps.push(s);
      else if (s.section === 'leftCuff') lCuffSteps.push(s);
      else if (s.section === 'rightSleeve') rSleeveSteps.push(s);
      else if (s.section === 'rightCuff') rCuffSteps.push(s);
    }

    // Helper: horizontal stripe bands inside a y-range
    function renderHorizBands(list, totalInSec, y0, h, x0, w) {
      if (!list.length) return '';
      const rowH = h / Math.max(1, totalInSec);
      const out = [];
      let i = 0;
      while (i < list.length) {
        const color = colorFillHex(list[i].colorKey);
        let j = i + 1;
        while (j < list.length && list[j].colorKey === list[i].colorKey) j++;
        const by = y0 + i * rowH;
        const bh = (j - i) * rowH + 0.6;
        out.push(`<rect x="${x0}" y="${by.toFixed(2)}" width="${w}" height="${bh.toFixed(2)}" fill="${color}"/>`);
        i = j;
      }
      return out.join('');
    }

    // Helper: tapered sleeve stripe quads along sleeve axis (zero rotation seams!)
    function renderSleeveBands(list, totalInSec, ax1, ay1, bx1, by1, ax2, ay2, bx2, by2) {
      if (!list.length) return '';
      const out = [];
      let i = 0;
      while (i < list.length) {
        const color = colorFillHex(list[i].colorKey);
        let j = i + 1;
        while (j < list.length && list[j].colorKey === list[i].colorKey) j++;
        const t0 = i / Math.max(1, totalInSec);
        const t1 = Math.min(1, (j / Math.max(1, totalInSec)) + 0.006);
        const p1x = lerp(ax1, ax2, t0), p1y = lerp(ay1, ay2, t0);
        const p2x = lerp(bx1, bx2, t0), p2y = lerp(by1, by2, t0);
        const p3x = lerp(bx1, bx2, t1), p3y = lerp(by1, by2, t1);
        const p4x = lerp(ax1, ax2, t1), p4y = lerp(ay1, ay2, t1);
        out.push(`<polygon points="${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)} ${p3x.toFixed(1)},${p3y.toFixed(1)} ${p4x.toFixed(1)},${p4y.toFixed(1)}" fill="${color}"/>`);
        i = j;
      }
      return out.join('');
    }

    // Ribbing texture ticks for knitted craft detail on neck, hem, and cuffs
    const hemTicks = [];
    if (hemSteps.length > 0) {
      for (let tx = xL + 8; tx < xR - 4; tx += 9) {
        hemTicks.push(`<line x1="${tx.toFixed(1)}" y1="${yHemTop + 2}" x2="${tx.toFixed(1)}" y2="${yHemBot - 2}" stroke="rgba(255,255,255,0.28)" stroke-width="1"/>`);
      }
    }
    const neckTicks = [];
    if (neckSteps.length > 0) {
      for (let tx = cx - neckHalf + 7; tx < cx + neckHalf - 5; tx += 8) {
        neckTicks.push(`<line x1="${tx.toFixed(1)}" y1="${yNeckTop + 4}" x2="${tx.toFixed(1)}" y2="${yNeckBot + 6}" stroke="rgba(255,255,255,0.26)" stroke-width="1"/>`);
      }
    }

    // Active-row high-contrast dual-tone needle indicator (#1F1A17 + #FFFFFF >= 8:1 contrast!)
    let activeMarkerSvg = '';
    if (showActiveMarker && st.step) {
      const cur = st.step;
      let mx1 = xL, my1 = yNeckTop, mx2 = xR, my2 = yNeckTop;
      if (cur.section === 'neck') {
        const f = (cur.rowInSection - 0.5) / neckRows;
        my1 = my2 = yNeckTop + 6 + f * neckH;
        mx1 = cx - neckHalf; mx2 = cx + neckHalf;
      } else if (cur.section === 'yokeFlat' || cur.section === 'yokeRound') {
        const f = (cur.rowInSection - 0.5) / yokeRows;
        my1 = my2 = yNeckBot + f * yokeH;
        const half = lerp(neckHalf + 8, shHalf - 6, f);
        mx1 = cx - half; mx2 = cx + half;
      } else if (cur.section === 'body') {
        const f = (cur.rowInSection - 0.5) / bodyRows;
        my1 = my2 = yUnderarm + f * bodyH;
        mx1 = xL; mx2 = xR;
      } else if (cur.section === 'hem') {
        const f = (cur.rowInSection - 0.5) / hemRows;
        my1 = my2 = yHemTop + f * hemH;
        mx1 = xL; mx2 = xR;
      } else if (cur.section === 'leftSleeve') {
        const f = (cur.rowInSection - 0.5) / sleeveRows;
        mx1 = lerp(lShX, lCuffTopOutX, f); my1 = lerp(lShY, lCuffTopOutY, f);
        mx2 = lerp(lUaX, lCuffTopInX, f);  my2 = lerp(lUaY, lCuffTopInY, f);
      } else if (cur.section === 'leftCuff') {
        const f = (cur.rowInSection - 0.5) / cuffRows;
        mx1 = lerp(lCuffTopOutX, lCuffOutX, f); my1 = lerp(lCuffTopOutY, lCuffOutY, f);
        mx2 = lerp(lCuffTopInX, lCuffInX, f);   my2 = lerp(lCuffTopInY, lCuffInY, f);
      } else if (cur.section === 'rightSleeve') {
        const f = (cur.rowInSection - 0.5) / sleeveRows;
        mx1 = lerp(rShX, rCuffTopOutX, f); my1 = lerp(rShY, rCuffTopOutY, f);
        mx2 = lerp(rUaX, rCuffTopInX, f);  my2 = lerp(rUaY, rCuffTopInY, f);
      } else if (cur.section === 'rightCuff') {
        const f = (cur.rowInSection - 0.5) / cuffRows;
        mx1 = lerp(rCuffTopOutX, rCuffOutX, f); my1 = lerp(rCuffTopOutY, rCuffOutY, f);
        mx2 = lerp(rCuffTopInX, rCuffInX, f);   my2 = lerp(rCuffTopInY, rCuffInY, f);
      }

      activeMarkerSvg = `
        <g class="active-row-indicator" data-step="${cur.step}">
          <line x1="${mx1.toFixed(1)}" y1="${my1.toFixed(1)}" x2="${mx2.toFixed(1)}" y2="${my2.toFixed(1)}" stroke="#1F1A17" stroke-width="5" stroke-linecap="round"/>
          <line x1="${mx1.toFixed(1)}" y1="${my1.toFixed(1)}" x2="${mx2.toFixed(1)}" y2="${my2.toFixed(1)}" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
          <circle cx="${mx1.toFixed(1)}" cy="${my1.toFixed(1)}" r="4" fill="#1F1A17" stroke="#FFFFFF" stroke-width="1.5"/>
          <circle cx="${mx2.toFixed(1)}" cy="${my2.toFixed(1)}" r="4" fill="#1F1A17" stroke="#FFFFFF" stroke-width="1.5"/>
        </g>`;
    }

    // Guides: L Sleeve / R Sleeve cleanly outside fabric AND >= 50px clear of vertical Length dimension line (P2, P7)
    let guidesSvg = '';
    if (showGuides) {
      const lLabelX = Math.max(12, lCuffOutX - 24);
      const lLabelY = Math.round((lShY + lCuffOutY) / 2);
      const rLabelX = Math.min(468, rCuffOutX + 18);
      const rLabelY = lLabelY;
      const dimX = 576; // >= 56px clear of R Sleeve label!
      const chestDimY = yHemBot + 32;
      const keyholeLine = spec.hasKeyhole
        ? `<g class="guide-keyhole">
             <line x1="${cx}" y1="${yNeckTop + 4}" x2="${cx}" y2="${yNeckBot + 24}" stroke="#73665A" stroke-width="1.2" stroke-dasharray="3 2"/>
             <text x="${cx}" y="${yNeckTop - 16}" text-anchor="middle" font-size="11" fill="#73665A">Back keyhole (Rows 1–16 flat)</text>
           </g>`
        : '';

      guidesSvg = `
        <g class="garment-guides" data-guides="visible">
          ${keyholeLine}
          <text class="guide-sleeve-label" data-guide="l-sleeve" x="${lLabelX.toFixed(1)}" y="${lLabelY}" text-anchor="end" font-size="11.5" font-weight="500" fill="#5D5146">L Sleeve</text>
          <text class="guide-sleeve-label" data-guide="r-sleeve" x="${rLabelX.toFixed(1)}" y="${rLabelY}" text-anchor="start" font-size="11.5" font-weight="500" fill="#5D5146">R Sleeve</text>

          <!-- Horizontal chest dimension below hem -->
          <line x1="${xL}" y1="${chestDimY}" x2="${xR}" y2="${chestDimY}" stroke="#8C7E70" stroke-width="1"/>
          <line x1="${xL}" y1="${chestDimY - 5}" x2="${xL}" y2="${chestDimY + 5}" stroke="#8C7E70" stroke-width="1"/>
          <line x1="${xR}" y1="${chestDimY - 5}" x2="${xR}" y2="${chestDimY + 5}" stroke="#8C7E70" stroke-width="1"/>
          <text x="${cx}" y="${chestDimY + 18}" text-anchor="middle" font-size="11.5" fill="#73665A">${spec.chestCm} cm chest (${(spec.chestCm / 2).toFixed(0)} cm flat)</text>

          <!-- Vertical length dimension well clear of R Sleeve (P7) -->
          <g class="guide-length-dim" data-guide="length-dim">
            <line x1="${dimX}" y1="${yNeckTop}" x2="${dimX}" y2="${yHemBot}" stroke="#8C7E70" stroke-width="1"/>
            <line x1="${dimX - 5}" y1="${yNeckTop}" x2="${dimX + 5}" y2="${yNeckTop}" stroke="#8C7E70" stroke-width="1"/>
            <line x1="${dimX - 5}" y1="${yHemBot}" x2="${dimX + 5}" y2="${yHemBot}" stroke="#8C7E70" stroke-width="1"/>
            <text x="${dimX + 12}" y="${Math.round((yNeckTop + yHemBot) / 2)}" text-anchor="middle" font-size="11" fill="#73665A" transform="rotate(90 ${dimX + 12} ${Math.round((yNeckTop + yHemBot) / 2)})">Length ${spec.lengthCm} cm (${spec.totalBodyColumnRows} rows)</text>
          </g>
        </g>`;
    }

    targetEl.innerHTML = `
      <svg viewBox="0 0 ${vbW} ${vbH}" role="img" aria-label="${escapeHtml(st.activeProject.title)} flat front garment diagram"
           data-silhouette="unified-flatlay" data-body-width="${bodyW}" data-body-height="${garmentH}" data-aspect="${(bodyW / garmentH).toFixed(3)}">
        <defs>
          <clipPath id="${uid}-clip-all"><path d="${silhouettePath}"/></clipPath>
          <clipPath id="${uid}-clip-neck"><path d="${neckClipPath}"/></clipPath>
          <clipPath id="${uid}-clip-yoke"><path d="${yokeClipPath}"/></clipPath>
          <clipPath id="${uid}-clip-body"><path d="${bodyClipPath}"/></clipPath>
          <clipPath id="${uid}-clip-hem"><path d="${hemClipPath}"/></clipPath>
          <clipPath id="${uid}-clip-ls"><path d="${lSleeveClipPath}"/></clipPath>
          <clipPath id="${uid}-clip-lc"><path d="${lCuffClipPath}"/></clipPath>
          <clipPath id="${uid}-clip-rs"><path d="${rSleeveClipPath}"/></clipPath>
          <clipPath id="${uid}-clip-rc"><path d="${rCuffClipPath}"/></clipPath>
        </defs>

        <!-- Unified Ghost Sweater Silhouette (warm parchment linen, zero detached boxes or hollow triangles) -->
        <path class="garment-silhouette" d="${silhouettePath}" fill="#EAE1D2" stroke="#9C8E7E" stroke-width="1.25" stroke-linejoin="round"/>

        <!-- Knitted Fabric Layers Clipped Seamlessly Inside Unified Silhouette -->
        <g clip-path="url(#${uid}-clip-all)">
          <g clip-path="url(#${uid}-clip-yoke)">
            ${renderHorizBands(yokeSteps, yokeRows, yNeckBot, yokeH, cx - shHalf - 4, shHalf * 2 + 8)}
          </g>
          <g clip-path="url(#${uid}-clip-body)">
            ${renderHorizBands(bodySteps, bodyRows, yUnderarm, bodyH, xL - 2, bodyW + 4)}
          </g>
          <g clip-path="url(#${uid}-clip-hem)">
            ${renderHorizBands(hemSteps, hemRows, yHemTop, hemH + 4, xL - 2, bodyW + 4)}
            ${hemTicks.join('')}
          </g>
          <g clip-path="url(#${uid}-clip-ls)">
            ${renderSleeveBands(lSleeveSteps, sleeveRows, lShX, lShY, lUaX, lUaY, lCuffTopOutX, lCuffTopOutY, lCuffTopInX, lCuffTopInY)}
          </g>
          <g clip-path="url(#${uid}-clip-lc)">
            ${renderSleeveBands(lCuffSteps, cuffRows, lCuffTopOutX, lCuffTopOutY, lCuffTopInX, lCuffTopInY, lCuffOutX, lCuffOutY, lCuffInX, lCuffInY)}
          </g>
          <g clip-path="url(#${uid}-clip-rs)">
            ${renderSleeveBands(rSleeveSteps, sleeveRows, rShX, rShY, rUaX, rUaY, rCuffTopOutX, rCuffTopOutY, rCuffTopInX, rCuffTopInY)}
          </g>
          <g clip-path="url(#${uid}-clip-rc)">
            ${renderSleeveBands(rCuffSteps, cuffRows, rCuffTopOutX, rCuffTopOutY, rCuffTopInX, rCuffTopInY, rCuffOutX, rCuffOutY, rCuffInX, rCuffInY)}
          </g>
          <g clip-path="url(#${uid}-clip-neck)">
            ${renderHorizBands(neckSteps, neckRows, yNeckTop, neckH + 14, cx - neckHalf - 8, neckHalf * 2 + 16)}
            ${neckTicks.join('')}
          </g>

          <!-- Subtle Stitched Raglan Seams -->
          <line x1="${cx - neckHalf + 2}" y1="${yNeckBot}" x2="${lUaX}" y2="${lUaY}" stroke="rgba(42,35,30,0.22)" stroke-width="1.15" stroke-dasharray="3 3"/>
          <line x1="${cx + neckHalf - 2}" y1="${yNeckBot}" x2="${rUaX}" y2="${rUaY}" stroke="rgba(42,35,30,0.22)" stroke-width="1.15" stroke-dasharray="3 3"/>
          <!-- Collar inner seam -->
          <path d="M ${cx - neckHalf} ${yNeckBot} Q ${cx} ${yNeckBot + 12} ${cx + neckHalf} ${yNeckBot}" fill="none" stroke="rgba(42,35,30,0.22)" stroke-width="1"/>
        </g>

        <!-- Clean Silhouette Contour -->
        <path d="${silhouettePath}" fill="none" stroke="#7A6C5E" stroke-width="1.35" stroke-linejoin="round"/>

        ${activeMarkerSvg}
        ${guidesSvg}
      </svg>`;
  }

  // Section-Progress Schematic for Imported Local Patterns
  function renderImportedSvg(targetEl, opts) {
    const st = ui.state;
    const sections = st.sections || [];
    const total = Math.max(1, st.totalSteps);
    const limitStep = opts.fullPreview ? total : st.currentStep;

    const vbW = 540;
    const vbH = 340;
    const padX = 48;
    const padY = 34;
    const barW = 290;
    const availH = vbH - padY * 2;
    const gap = 8;
    const usableH = availH - gap * Math.max(0, sections.length - 1);

    let y = padY;
    const bands = [];
    let markerY = null;

    sections.forEach((sec) => {
      const rows = sec.rowCount || 1;
      const h = Math.max(28, (rows / total) * usableH);
      const secStart = sec.startStep;
      const secEnd = secStart + rows - 1;
      const doneRows = Math.max(0, Math.min(rows, limitStep - secStart + 1));
      const fillH = (doneRows / rows) * h;
      const fillColor = colorFillHex(sec.colorKey || 'yellow');

      if (!opts.fullPreview && st.currentStep >= secStart && st.currentStep <= secEnd) {
        const f = (st.currentStep - secStart + 0.5) / rows;
        markerY = y + f * h;
      }

      bands.push(`
        <g>
          <rect x="${padX}" y="${y.toFixed(1)}" width="${barW}" height="${h.toFixed(1)}" rx="6" fill="#EAE1D2" stroke="#9C8E7E" stroke-width="1.1"/>
          ${doneRows > 0 ? `<rect x="${padX}" y="${y.toFixed(1)}" width="${barW}" height="${fillH.toFixed(1)}" rx="5" fill="${fillColor}"/>` : ''}
          <text x="${padX + barW + 16}" y="${(y + h / 2 - 3).toFixed(1)}" font-size="13" font-weight="600" fill="#2A231E">${escapeHtml(sec.label)}</text>
          <text x="${padX + barW + 16}" y="${(y + h / 2 + 13).toFixed(1)}" font-size="11.5" fill="#73665A">${rows} rows · ${escapeHtml(sec.needleSize || '')}</text>
        </g>
      `);
      y += h + gap;
    });

    const markerSvg = markerY !== null
      ? `<g class="active-row-indicator">
           <line x1="${padX - 6}" y1="${markerY.toFixed(1)}" x2="${padX + barW + 6}" y2="${markerY.toFixed(1)}" stroke="#1F1A17" stroke-width="5" stroke-linecap="round"/>
           <line x1="${padX - 6}" y1="${markerY.toFixed(1)}" x2="${padX + barW + 6}" y2="${markerY.toFixed(1)}" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round"/>
         </g>`
      : '';

    targetEl.innerHTML = `
      <svg viewBox="0 0 ${vbW} ${vbH}" role="img" aria-label="${escapeHtml(st.activeProject.title)} section progress schematic">
        <text x="${padX}" y="20" font-size="12" fill="#73665A">${escapeHtml(st.activeProject.publisher)} · ${st.activeProject.gaugeStsPer10cm} sts × ${st.activeProject.gaugeRowsPer10cm} rows / 10 cm (${st.activeProject.needleMm} mm)</text>
        ${bands.join('')}
        ${markerSvg}
      </svg>`;
  }

  function renderGarmentInto(targetEl, opts) {
    if (!ui.state) return;
    if (ui.state.garmentSpec && ui.state.garmentSpec.kind === 'imported') {
      renderImportedSvg(targetEl, opts);
    } else {
      renderRaglanSvg(targetEl, opts);
    }
  }

  // =========================================================================
  // RENDER HEADER & MODE VISIBILITY (UX2-02, P1)
  // =========================================================================
  function renderHeader() {
    const st = ui.state;
    if (!st) return;

    const proj = st.activeProject;
    const badge = $('header-project-badge');
    badge.textContent = proj.id === 'lille-stribe-6m' ? '6m (68 cl)' : proj.title;
    badge.title = `${proj.title} · ${proj.sizeLabel}`;

    document.querySelectorAll('.mode-tab').forEach((btn) => {
      const isCurrent = btn.dataset.mode === st.mode;
      btn.setAttribute('aria-checked', String(isCurrent));
    });

    // P1: Hide Touch Lock toggle in Planning, Stash, and Projects; show ONLY in Active Knitting
    const lockBtn = $('touch-lock-btn');
    const inActive = st.mode === 'active';
    lockBtn.hidden = !inActive;
    lockBtn.setAttribute('aria-checked', String(st.locked));
    $('touch-lock-label').textContent = st.locked ? 'Locked' : 'Unlocked';
    lockBtn.querySelector('.lock-icon-locked').hidden = !st.locked;
    lockBtn.querySelector('.lock-icon-unlocked').hidden = st.locked;

    // Strictly hide inactive mode panels from display and interaction
    $('panel-active').hidden = st.mode !== 'active';
    $('panel-planning').hidden = st.mode !== 'planning';
    $('panel-stash').hidden = st.mode !== 'stash';
    $('panel-projects').hidden = st.mode !== 'projects';

    $('persistence-banner').hidden = !st.persistenceWarning;
  }

  // =========================================================================
  // RENDER ACTIVE KNITTING MODE
  // =========================================================================
  function renderActiveMode() {
    const st = ui.state;
    if (!st) return;
    const cur = st.step;
    const proj = st.activeProject;
    const isImported = proj.kind === 'imported_pattern';

    // View tabs & Guides button (P4: hide Guides when Row-by-Row Log tab is active or on imported schematic)
    const onGarment = ui.activeViewTab === 'garment';
    $('tab-garment').classList.toggle('is-active', onGarment);
    $('tab-garment').setAttribute('aria-selected', String(onGarment));
    $('tab-log').classList.toggle('is-active', !onGarment);
    $('tab-log').setAttribute('aria-selected', String(!onGarment));

    const guidesBtn = $('guides-toggle-btn');
    guidesBtn.hidden = !onGarment || isImported;
    guidesBtn.setAttribute('aria-checked', String(ui.showGuides));

    const mobileToggle = $('mobile-preview-toggle');
    mobileToggle.hidden = !onGarment;
    mobileToggle.setAttribute('aria-expanded', String(ui.mobilePreviewOpen));
    mobileToggle.textContent = ui.mobilePreviewOpen ? 'Hide preview' : 'Show preview';

    $('pane-garment').hidden = !onGarment || !ui.mobilePreviewOpen;
    $('pane-log').hidden = onGarment;

    if (onGarment && ui.mobilePreviewOpen) {
      renderGarmentInto($('active-garment-stage'), {
        fullPreview: false,
        showGuides: ui.showGuides,
        idPrefix: 'act'
      });
    }

    // Inspector header & hero row readout
    $('inspector-project-meta').textContent = `${proj.title} · ${proj.sizeLabel}`;
    $('inspector-section-title').textContent = cur.sectionTitle;
    $('hero-step-num').textContent = `Row ${st.currentStep}`;
    $('hero-step-total').textContent = `/ ${st.totalSteps}`;

    const dot = $('step-color-dot');
    dot.className = `yarn-dot ${colorDotClass(cur.colorKey)}`;
    $('step-color-text').textContent = cur.stripePosText;
    $('step-needle-text').textContent = cur.needle || cur.needleSize;
    $('step-work-mode').textContent = cur.mode;

    // Steppers (always active even while locked; prev disabled at step 1, next disabled at final step)
    const atStart = st.currentStep <= 1;
    const atEnd = st.currentStep >= st.totalSteps;
    $('btn-step-prev').disabled = atStart;
    $('btn-step-next').disabled = atEnd;

    // Mobile sticky thumb bar
    $('mobile-step-prev').disabled = atStart;
    $('mobile-step-next').disabled = atEnd;
    $('mobile-thumb-dot').className = `yarn-dot ${colorDotClass(cur.colorKey)}`;
    $('mobile-thumb-label').textContent = `Row ${st.currentStep} / ${st.totalSteps}`;

    // Transition alerts (color / needle change)
    const alertsEl = $('transition-alerts');
    const chips = [];
    if (cur.colorChange) {
      chips.push(`<span class="alert-chip alert-chip-color">COLOR CHANGE · ${escapeHtml(cur.stripePosText.split('·')[0].trim())}</span>`);
    }
    if (cur.needleChange) {
      chips.push(`<span class="alert-chip alert-chip-needle">NEEDLE CHANGE → ${escapeHtml(cur.needleSize)}</span>`);
    }
    alertsEl.innerHTML = chips.join('');
    alertsEl.hidden = chips.length === 0;

    // Language toggle & arm's-length instructions
    const hasSwedish = Boolean(cur.swedish && cur.swedish.trim());
    $('lang-toggle').hidden = !hasSwedish;
    document.querySelectorAll('.lang-btn').forEach((b) => {
      const active = b.dataset.lang === ui.langMode;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-checked', String(active));
    });

    const enEl = $('instruction-en');
    const seEl = $('instruction-se');
    enEl.textContent = cur.instruction;
    seEl.textContent = hasSwedish ? `SE: ${cur.swedish}` : '';
    if (!hasSwedish) {
      enEl.hidden = false;
      seEl.hidden = true;
    } else {
      enEl.hidden = ui.langMode === 'se';
      seEl.hidden = ui.langMode === 'en';
    }

    $('abbr-details').hidden = !hasSwedish;

    // Phase-specific stitch breakdown
    renderBreakdown(cur);

    // Timeline card: collapses quietly while locked (UX2-10)
    const pct = st.totalSteps <= 1 ? 100 : Math.round(((st.currentStep - 1) / (st.totalSteps - 1)) * 100);
    $('locked-progress-fill').style.width = `${pct}%`;
    $('locked-strip-text').textContent = `${pct}% complete · Touch lock active`;
    $('timeline-locked-strip').hidden = !st.locked;
    $('timeline-unlocked-body').hidden = st.locked;

    const scrubber = $('timeline-scrubber');
    scrubber.max = String(st.totalSteps);
    scrubber.value = String(st.currentStep);
    scrubber.disabled = st.locked;
    $('timeline-pct').textContent = `${pct}%`;

    const playBtn = $('btn-play');
    const resetBtn = $('btn-reset');
    const finishBtn = $('btn-finish');
    playBtn.disabled = st.locked;
    resetBtn.disabled = st.locked || st.currentStep === 1;
    finishBtn.disabled = st.locked || st.currentStep === st.totalSteps;

    if (st.locked) {
      stopPlayback();
      ui.pendingConfirm = null;
    }

    // Inline confirmation vs Undo banner (P3: NEVER stack simultaneously!)
    const confirmBanner = $('confirm-jump-banner');
    const undoBanner = $('undo-banner');
    if (ui.pendingConfirm && !st.locked) {
      $('confirm-jump-text').textContent = ui.pendingConfirm.type === 'reset'
        ? `Reset knitting progress from Row ${st.currentStep} back to Row 1?`
        : `Jump from Row ${st.currentStep} to final Row ${st.totalSteps}?`;
      confirmBanner.hidden = false;
      undoBanner.hidden = true;
    } else if (st.lastUndoStep !== null && st.lastUndoStep !== undefined) {
      $('undo-banner-text').textContent = `Jumped from Row ${st.lastUndoStep}.`;
      undoBanner.hidden = false;
      confirmBanner.hidden = true;
    } else {
      confirmBanner.hidden = true;
      undoBanner.hidden = true;
    }

    // Render Row-by-Row Log (keep updated when log tab is active)
    if (!onGarment) {
      renderRowLog();
    }
  }

  function renderBreakdown(step) {
    const panel = $('breakdown-panel');
    const b = step.breakdown || {};
    let title = 'Active Stitch Breakdown';
    let cells = [];

    if (b.type === 'yoke') {
      title = `5 Yoke Sections · Total ${b.total} sts`;
      cells = [
        { label: 'Right Back', val: b.rBack },
        { label: 'Right Sleeve', val: b.rSleeve },
        { label: 'Front', val: b.front },
        { label: 'Left Sleeve', val: b.lSleeve },
        { label: 'Left Back', val: b.lBack }
      ];
    } else if (b.type === 'body') {
      title = 'Body & Held Sleeves';
      cells = [
        { label: 'Body Active', val: `${b.bodySts} sts` },
        { label: 'Held / Sleeve', val: `${b.heldSleeve} sts × 2` },
        { label: 'Underarm CO', val: `${b.underarmCO || 3} sts / side` }
      ];
    } else if (b.type === 'sleeve') {
      title = 'Sleeve Taper Progress';
      cells = [
        { label: 'Active Sleeve', val: `${b.sleeveSts} sts` },
        { label: 'Decreases Done', val: `${b.decCount} / ${b.totalDecs || 4}` }
      ];
    } else if (b.type === 'neck') {
      title = 'Neckband Stitches';
      cells = [{ label: 'Active Cast-On', val: `${b.total} sts` }];
    } else if (b.type === 'hem') {
      title = 'Hem Stitches';
      cells = [{ label: 'Active Hem', val: `${b.bodySts} sts` }];
    } else if (b.type === 'cuff') {
      title = 'Cuff Stitches';
      cells = [{ label: 'Active Cuff', val: `${b.sleeveSts} sts` }];
    } else if (b.type === 'imported') {
      title = `${b.sectionName} Progress`;
      cells = [
        { label: 'Section Row', val: `${b.rowInSection} / ${b.sectionTotalRows}` },
        { label: b.stitchesEstimated ? 'Est. Stitches' : 'Stitches / Row', val: `${b.activeSts} sts` }
      ];
    } else {
      cells = [{ label: 'Active Stitches', val: `${step.activeSts} sts` }];
    }

    panel.innerHTML = `
      <p class="breakdown-title">${escapeHtml(title)}</p>
      <div class="breakdown-grid">
        ${cells.map((c) => `
          <div class="breakdown-cell">
            <span class="breakdown-cell-label">${escapeHtml(c.label)}</span>
            <span class="breakdown-cell-val">${escapeHtml(c.val)}</span>
          </div>
        `).join('')}
      </div>`;
  }

  function renderRowLog(scrollToCurrent = false) {
    const st = ui.state;
    if (!st) return;

    const jumpsEl = $('section-jumps');
    jumpsEl.innerHTML = (st.sections || []).map((sec) => {
      const isCur = st.step && st.step.section === sec.key;
      return `<button type="button" class="section-jump-btn${isCur ? ' is-current' : ''}" data-jump-step="${sec.startStep}" data-section-key="${escapeHtml(sec.key)}" ${st.locked ? 'disabled' : ''}>${escapeHtml(sec.label)}</button>`;
    }).join('');

    const listEl = $('row-log-list');
    listEl.innerHTML = ui.steps.map((s) => {
      const isActive = s.step === st.currentStep;
      const changes = [];
      if (s.colorChange) changes.push('Color');
      if (s.needleChange) changes.push(s.needleSize);
      const changeTag = changes.length ? `<span class="log-change-mark">${escapeHtml(changes.join(' · '))}</span>` : '';
      return `
        <button type="button" class="log-row-item${isActive ? ' is-active' : ''}" role="listitem" data-log-step="${s.step}" ${st.locked ? 'disabled' : ''}>
          <span class="log-row-num">#${s.step}</span>
          <span class="yarn-dot ${colorDotClass(s.colorKey)}" style="margin-top:4px"></span>
          <span class="log-row-body">
            <span class="log-row-top">
              <span class="log-row-sec">${escapeHtml(s.sectionTitle)}${changeTag}</span>
              <span class="log-row-sts">${s.activeSts} sts</span>
            </span>
            <span class="log-row-text">${escapeHtml(s.instruction)}</span>
          </span>
        </button>`;
    }).join('');

    if (scrollToCurrent) {
      scrollLogToStep(st.currentStep);
    }
  }

  function scrollLogToStep(stepNum) {
    const listEl = $('row-log-list');
    if (!listEl || $('pane-log').hidden) return;
    const target = listEl.querySelector(`[data-log-step="${stepNum}"]`);
    if (!target) return;
    // Deterministic scroll-into-view inside log container (01-010, UX2-01)
    const maxScroll = Math.max(0, listEl.scrollHeight - listEl.clientHeight);
    const desired = target.offsetTop - Math.floor(listEl.clientHeight * 0.35);
    listEl.scrollTop = Math.max(0, Math.min(maxScroll, desired));
  }

  // =========================================================================
  // RENDER PLANNING MODE (UX2-06, UX2-11, P5, P6, P8)
  // =========================================================================
  function buildGroupedYarnOptions(targetGaugeSts, targetNeedleMm, selectedId) {
    const entries = (ui.stash && ui.stash.entries) || [];
    const matched = [];
    const otherConfirmed = [];
    const unverified = [];

    for (const e of entries) {
      if (e.confidence === 'confirmed' && Number.isFinite(e.gaugeSts) && Math.abs(e.gaugeSts - targetGaugeSts) <= 1.5) {
        matched.push(e);
      } else if (e.confidence === 'confirmed') {
        otherConfirmed.push(e);
      } else {
        unverified.push(e);
      }
    }

    const fmtOpt = (e) => {
      const label = e.confidence === 'confirmed'
        ? `${e.id} · ${e.brand} ${e.yarnLine} (${e.color}, ${e.metersPerGram.toFixed(2)} m/g)`
        : `${e.id} · ${e.color} (${e.confidence})`;
      const sel = e.id === selectedId ? ' selected' : '';
      return `<option value="${escapeHtml(e.id)}"${sel}>${escapeHtml(label)}</option>`;
    };

    let html = `<option value="">Manual grams (4.2 m/g)</option>`;
    if (matched.length) {
      html += `<optgroup label="Matches ${targetNeedleMm} mm gauge (${targetGaugeSts} sts)">${matched.map(fmtOpt).join('')}</optgroup>`;
    }
    if (otherConfirmed.length) {
      html += `<optgroup label="Other confirmed yarns">${otherConfirmed.map(fmtOpt).join('')}</optgroup>`;
    }
    if (unverified.length) {
      html += `<optgroup label="Unlabeled / needs ID">${unverified.map(fmtOpt).join('')}</optgroup>`;
    }
    return html;
  }

  function renderPlanningMode() {
    const st = ui.state;
    if (!st) return;
    const proj = st.activeProject;
    const isImported = proj.kind === 'imported_pattern';

    $('planning-project-title').textContent = proj.title;
    $('planning-project-subtitle').textContent = isImported
      ? `${proj.publisher} · Private local pattern`
      : `Full finished garment preview · ${proj.sizeLabel}`;
    $('planning-saved-step-note').textContent = `Saved step: Row ${st.currentStep} / ${st.totalSteps}`;

    renderGarmentInto($('planning-garment-stage'), {
      fullPreview: true,
      showGuides: !isImported,
      idPrefix: 'plan'
    });

    const impMeta = $('planning-imported-meta');
    if (isImported) {
      const linkHtml = proj.sourceLink
        ? `<span>Reference: <a href="${escapeHtml(proj.sourceLink)}" target="_blank" rel="noopener noreferrer">${escapeHtml(proj.sourceLink)}</a></span>`
        : '';
      impMeta.innerHTML = `
        <span>Publisher: <strong>${escapeHtml(proj.publisher)}</strong></span>
        <span>Target gauge: <strong>${proj.gaugeStsPer10cm} sts × ${proj.gaugeRowsPer10cm} rows / 10 cm</strong></span>
        <span>Needle: <strong>${proj.needleMm} mm</strong></span>
        ${linkHtml}
      `;
      impMeta.hidden = false;
    } else {
      impMeta.hidden = true;
    }

    // Stripe Rhythm Card (visible for pinned & parametric raglans)
    const stripeCard = $('planning-stripe-card');
    stripeCard.hidden = isImported;
    if (!isImported) {
      $('slider-main-rows').value = String(st.mainRows);
      $('slider-stripe-rows').value = String(st.stripeRows);
      $('val-main-rows').textContent = String(st.mainRows);
      $('val-stripe-rows').textContent = String(st.stripeRows);

      document.querySelectorAll('.preset-btn').forEach((btn) => {
        const match = Number(btn.dataset.main) === st.mainRows && Number(btn.dataset.stripe) === st.stripeRows;
        btn.classList.toggle('is-active', match);
      });

      if (st.stripeSummary) {
        $('stripe-counts-text').textContent =
          `Stripes: Yoke ${st.stripeSummary.yokeStripes} · Body ${st.stripeSummary.bodyStripes} · Sleeve ${st.stripeSummary.sleeveStripes} each`;
      }

      if (st.cleanEnding) {
        const ce = st.cleanEnding;
        const endEl = $('clean-ending-status');
        if (ce.allClean) {
          endEl.className = 'ending-status is-pass';
          endEl.textContent = `Clean endings: Body (${ce.bodyRounds} rnds) & Sleeves (${ce.sleeveRounds} rnds) end on Main`;
        } else {
          const parts = [];
          if (!ce.bodyClean) parts.push(`Body (${ce.bodyRounds} rnds) ends on Stripe before Trim`);
          if (!ce.sleeveClean) parts.push(`Sleeves (${ce.sleeveRounds} rnds) end on Stripe before Trim`);
          endEl.className = 'ending-status is-warn';
          endEl.textContent = `Ending warning: ${parts.join('; ')}`;
        }
      }
    }

    // Yarn Budget (Pill Detox: max 1 status signal + slim bar + concise single inline note)
    const budget = st.budget;
    $('budget-calibration-note').textContent =
      `Default calibration: ${budget.defaultCalibrationMpg} m/g · Target gauge ${budget.targetGaugeSts} sts / ${budget.targetNeedleMm} mm · +10% buffer`;
    $('budget-total-summary').innerHTML =
      `<span class="nowrap">${budget.totalSts.toLocaleString('en-US')} sts</span> · <span class="nowrap">~${budget.totalGrams.toFixed(1)} g</span>`;

    for (const role of ['main', 'stripe', 'trim']) {
      const r = budget.roles[role];
      const reqEl = $(`req-${role}`);
      reqEl.innerHTML =
        `<span class="nowrap">${r.sts.toLocaleString('en-US')} sts</span> · ` +
        `<span class="nowrap">${r.meters} m</span> · ` +
        `<span class="nowrap">${r.grams.toFixed(1)} g</span> ` +
        `(<span class="nowrap">${r.safeNeed.toFixed(1)} g</span> +10% @ <span class="nowrap">${r.metersPerGram.toFixed(2)} m/g</span>)`;

      const statusEl = $(`status-${role}`);
      statusEl.className = `status-tag is-${r.status}`;
      if (r.status === 'pass') statusEl.textContent = `Pass · ${r.coveragePercent}%`;
      else if (r.status === 'tight') statusEl.textContent = `Tight · ${r.coveragePercent}%`;
      else statusEl.textContent = `Short ${r.deficitGrams.toFixed(1)} g · ${r.coveragePercent}%`;

      const barEl = $(`bar-${role}`);
      barEl.style.width = `${r.coveragePercent}%`;
      barEl.className = `slim-fill${r.status === 'pass' ? '' : ` is-${r.status}`}`;

      // Update grouped select options without breaking active focus
      const selEl = $(`link-select-${role}`);
      const optionsHtml = buildGroupedYarnOptions(budget.targetGaugeSts, budget.targetNeedleMm, r.linkedEntryId);
      if (selEl.dataset.renderedSig !== `${budget.targetGaugeSts}:${(ui.stash && ui.stash.entries.length) || 0}:${r.linkedEntryId || ''}:${ui.stash ? ui.stash.summary.confirmed : 0}`) {
        selEl.innerHTML = optionsHtml;
        selEl.value = r.linkedEntryId || '';
        selEl.dataset.renderedSig = `${budget.targetGaugeSts}:${(ui.stash && ui.stash.entries.length) || 0}:${r.linkedEntryId || ''}:${ui.stash ? ui.stash.summary.confirmed : 0}`;
      } else {
        selEl.value = r.linkedEntryId || '';
      }

      $(`unlink-${role}`).hidden = !r.linkedEntryId;

      // Update numeric input ONLY if not currently focused AND no pending edit for this role (UX-01, P8)
      const inpEl = $(`onhand-${role}`);
      if (document.activeElement !== inpEl && !(role in ui.pendingOnHand)) {
        inpEl.value = String(r.onHand);
      }

      // Single concise inline note ONLY when meaningful (UX2-06, UX2-11)
      const noteEl = $(`note-${role}`);
      const notes = [];
      let noteTone = 'is-info';
      if (r.weightUnverified) {
        notes.push('Weight & meterage unverified — 4.2 m/g fallback (enter manual grams)');
        noteTone = 'is-warn';
      } else if (r.gaugeStatus === 'mismatch') {
        notes.push(r.gaugeNote);
        noteTone = 'is-warn';
      } else if (r.gaugeStatus === 'match') {
        notes.push(r.gaugeNote);
        noteTone = 'is-match';
      }
      if (r.manualOverride && r.linkedDerivedGrams !== null) {
        notes.push(`Manual override · Stash: ${r.linkedDerivedGrams} g`);
      }

      if (notes.length > 0) {
        noteEl.textContent = notes.join(' · ');
        noteEl.className = `role-inline-note ${noteTone}`;
        noteEl.hidden = false;
      } else {
        noteEl.hidden = true;
      }
    }
  }

  // =========================================================================
  // RENDER STASH MODE — Tactile Yarn Shelf (UX2-04, UX2-11)
  // =========================================================================
  function renderStashMode() {
    if (!ui.stash) return;
    const { entries, summary } = ui.stash;

    $('stash-skein-meta').textContent = `${summary.totalEntries} unique entries · ${summary.totalSkeins} estimated skeins`;
    $('count-all').textContent = String(summary.totalEntries);
    $('count-confirmed').textContent = String(summary.confirmed);
    $('count-partial').textContent = String(summary.partial);
    $('count-obscured').textContent = String(summary.obscured);
    $('count-unlabeled').textContent = String(summary.unlabeled);

    document.querySelectorAll('#stash-filter-chips .filter-chip[data-filter]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.filter === ui.stashFilter);
    });
    const gBtn = $('filter-gauge-match');
    gBtn.setAttribute('aria-pressed', String(ui.stashGaugeOnly));

    const q = ui.stashSearch.trim().toLowerCase();
    const baseFiltered = entries.filter((e) => {
      if (ui.stashFilter !== 'all' && e.confidence !== ui.stashFilter) return false;
      if (ui.stashGaugeOnly && !(Number.isFinite(e.gaugeSts) && Math.abs(e.gaugeSts - 28) <= 1.5)) return false;
      return true;
    });
    let filtered = baseFiltered;
    if (q) {
      const primaryMatches = baseFiltered.filter((e) => {
        const primary = `${e.id} ${e.brand} ${e.yarnLine} ${e.color} ${e.textureWeight} ${e.fiberContent} ${e.location} ${e.gaugeText}`.toLowerCase();
        return primary.includes(q);
      });
      filtered = primaryMatches.length > 0
        ? primaryMatches
        : baseFiltered.filter((e) => String(e.notes || '').toLowerCase().includes(q));
    }

    const gallery = $('stash-gallery');
    if (filtered.length === 0) {
      gallery.innerHTML = `<div class="surface-card"><p class="quiet-body">No yarns match the active filter or search.</p></div>`;
      return;
    }

    gallery.innerHTML = filtered.map((e) => {
      const isIdentified = e.confidence === 'confirmed' || e.confidence === 'partial';
      const primaryTitle = isIdentified
        ? `${e.brand} · ${e.yarnLine}`
        : `${e.color} · ${e.textureWeight}`;
      const secondarySub = isIdentified
        ? `${e.color} · ${e.textureWeight}`
        : (e.fiberContent && e.fiberContent !== 'Unknown' ? e.fiberContent : e.location);

      const confLabel = e.confidence.charAt(0).toUpperCase() + e.confidence.slice(1);
      const specs = [];
      if (e.metersPerGram) specs.push(`<span><strong>${e.metersPerGram.toFixed(2)} m/g</strong> (${escapeHtml(e.weightLengthText)})</span>`);
      else if (e.knownGrams !== null) specs.push(`<span>Weighed: <strong>${e.knownGrams} g</strong></span>`);
      if (e.gaugeText && e.gaugeText !== '—' && e.gaugeText !== 'TBD') specs.push(`<span>Gauge: <strong>${escapeHtml(e.gaugeText)}</strong></span>`);
      if (e.needleText && e.needleText !== '—' && e.needleText !== 'TBD') specs.push(`<span>Needles: <strong>${escapeHtml(e.needleText)}</strong></span>`);
      specs.push(`<span>Qty: <strong>${e.quantity}</strong></span>`);
      specs.push(`<span>${escapeHtml(e.location)}</span>`);

      const ctaLabel = e.confidence === 'confirmed' ? 'Edit' : 'Identify';

      return `
        <article class="yarn-card conf-${escapeHtml(e.confidence)}" data-yarn-id="${escapeHtml(e.id)}">
          <div class="yarn-card-top">
            <span class="yarn-swatch-disc${e.isFuzzy ? ' is-fuzzy' : ''}"
                  data-swatch-hex="${escapeHtml(e.swatchHex)}"
                  style="--swatch-hex:${escapeHtml(e.swatchHex)};--swatch-rim:${escapeHtml(e.swatchRim)}"
                  title="${escapeHtml(e.color)}${e.isFuzzy ? ' (fuzzy/brushed)' : ''}"
                  aria-hidden="true"></span>
            <div class="yarn-card-head">
              <div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;">
                <h3 class="yarn-card-title">${escapeHtml(primaryTitle)}</h3>
                <span class="yarn-meta-code">${escapeHtml(e.id)} · ${escapeHtml(confLabel)}</span>
              </div>
              <p class="yarn-card-sub">${escapeHtml(secondarySub)}</p>
            </div>
          </div>
          <div class="yarn-specs-row">${specs.join('')}</div>
          ${e.notes ? `<p class="yarn-notes-line">${escapeHtml(e.notes)}</p>` : ''}
          <div class="yarn-card-actions">
            <button type="button" class="btn-quiet-sm" data-action="edit-yarn" data-id="${escapeHtml(e.id)}">${ctaLabel}</button>
            <button type="button" class="btn-secondary" data-action="discover-yarn" data-id="${escapeHtml(e.id)}">Find Patterns for This Yarn</button>
          </div>
        </article>`;
    }).join('');
  }

  // =========================================================================
  // RENDER PROJECTS MODE
  // =========================================================================
  function renderProjectsMode() {
    if (!ui.projects) return;
    const list = ui.projects.projects || [];
    $('projects-summary-meta').textContent = `${list.length} saved project${list.length === 1 ? '' : 's'} · Independent row progress, touch lock, and yarn links`;

    const gallery = $('projects-gallery');
    gallery.innerHTML = list.map((p) => {
      const kindLabel = p.kind === 'pinned_preset'
        ? 'Starter Preset'
        : p.kind === 'parametric_raglan'
          ? 'Parametric Raglan'
          : 'Private Local Import';
      const confirmingDelete = ui.pendingDeleteProjectId === p.id;

      const deleteBlock = p.pinned
        ? `<span class="quiet-meta">Pinned starter project (protected)</span>`
        : confirmingDelete
          ? `<div class="delete-confirm-inline">
               <span>Delete "${escapeHtml(p.title)}" permanently?</span>
               <div class="banner-btns">
                 <button type="button" class="btn-danger-sm" data-action="confirm-delete-project" data-id="${escapeHtml(p.id)}">Confirm Delete</button>
                 <button type="button" class="btn-quiet-sm" data-action="cancel-delete-project">Cancel</button>
               </div>
             </div>`
          : `<button type="button" class="btn-quiet-sm" data-action="ask-delete-project" data-id="${escapeHtml(p.id)}">Delete</button>`;

      return `
        <article class="project-card${p.isActive ? ' is-active-project' : ''}" data-project-id="${escapeHtml(p.id)}">
          <div class="project-card-head">
            <div>
              <p class="eyebrow-meta">${escapeHtml(p.publisher)} · ${escapeHtml(kindLabel)}</p>
              <h3 class="project-card-title">${escapeHtml(p.title)}</h3>
            </div>
            <div class="project-badges">
              ${p.pinned ? '<span class="quiet-badge is-pinned">Pinned</span>' : ''}
              ${p.isActive ? '<span class="quiet-badge is-active">Active</span>' : ''}
            </div>
          </div>

          <div class="project-stats">
            <span><strong>${p.totalSteps}</strong> steps</span>
            <span><strong>${p.totalStitches.toLocaleString('en-US')}</strong> stitches</span>
            <span>Gauge: <strong>${p.gaugeStsPer10cm} sts × ${p.gaugeRowsPer10cm} rows</strong> (${p.needleMm} mm)</span>
            <span>Size: <strong>${escapeHtml(p.sizeLabel)}</strong></span>
          </div>

          <div class="project-progress-row">
            <div class="slim-track" style="flex:1"><div class="slim-fill" style="width:${p.progressPercent}%"></div></div>
            <span class="nowrap">Step ${p.currentStep} / ${p.totalSteps} (${p.progressPercent}%)</span>
          </div>

          <div class="project-card-actions">
            ${p.isActive
              ? `<button type="button" class="btn-primary" data-action="resume-project">Continue Knitting</button>`
              : `<button type="button" class="btn-primary" data-action="select-project" data-id="${escapeHtml(p.id)}">Open Project</button>`}
            ${deleteBlock}
          </div>
        </article>`;
    }).join('');
  }

  function renderAll() {
    renderHeader();
    if (ui.state.mode === 'active') renderActiveMode();
    if (ui.state.mode === 'planning') renderPlanningMode();
    if (ui.state.mode === 'stash') renderStashMode();
    if (ui.state.mode === 'projects') renderProjectsMode();
  }

  // =========================================================================
  // DRAWER SYSTEM
  // =========================================================================
  function openDrawer(kind, eyebrow, title) {
    ui.activeDrawer = kind;
    $('drawer-eyebrow').textContent = eyebrow;
    $('drawer-title').textContent = title;

    ['form-add-yarn', 'form-edit-yarn', 'drawer-backup', 'drawer-discover', 'form-parametric', 'form-import-pattern'].forEach((id) => {
      $(id).hidden = true;
    });

    const map = {
      'add-yarn': 'form-add-yarn',
      'edit-yarn': 'form-edit-yarn',
      'backup': 'drawer-backup',
      'discover': 'drawer-discover',
      'parametric': 'form-parametric',
      'import-pattern': 'form-import-pattern'
    };
    if (map[kind]) $(map[kind]).hidden = false;

    $('drawer-backdrop').hidden = false;
    $('atelier-drawer').hidden = false;
    $('drawer-close-btn').focus();
  }

  function closeDrawer() {
    ui.activeDrawer = null;
    $('drawer-backdrop').hidden = true;
    $('atelier-drawer').hidden = true;
  }

  function populateReferenceSelects() {
    const refs = (ui.stash && ui.stash.referenceCatalog) || [];
    const html = `<option value="">— None (keep custom / unlabeled) —</option>` +
      refs.map((r) => `<option value="${escapeHtml(r.id)}">${escapeHtml(`${r.brand} ${r.yarnLine} (${r.metersPerGram.toFixed(2)} m/g · ${r.gaugeText})`)}</option>`).join('');
    $('add-yarn-ref').innerHTML = html;
    $('edit-yarn-ref').innerHTML = html;
  }

  function populatePublisherSelect() {
    const pubs = (ui.projects && ui.projects.publishers) || ['DROPS Design', 'Novita', 'Filcolana', 'Järbo', 'House of Yarn', 'Sandnes Garn', 'Personal Notes'];
    $('imp-publisher').innerHTML = pubs.map((p) => `<option value="${escapeHtml(p)}">${escapeHtml(p)}</option>`).join('');
  }

  function populatePrelinkSelects() {
    const entries = (ui.stash && ui.stash.entries) || [];
    const html = `<option value="">— Do not pre-link yet —</option>` +
      entries.map((e) => {
        const label = e.confidence === 'confirmed'
          ? `${e.id} · ${e.brand} ${e.yarnLine} (${e.color}, ${e.gaugeText})`
          : `${e.id} · ${e.color} (${e.confidence})`;
        return `<option value="${escapeHtml(e.id)}">${escapeHtml(label)}</option>`;
      }).join('');
    $('param-prelink').innerHTML = html;
    $('imp-prelink').innerHTML = html;
  }

  function openEditYarnDrawer(id) {
    const entry = ui.stash.entries.find((e) => e.id === id);
    if (!entry) return;
    $('edit-yarn-id').value = entry.id;
    $('edit-yarn-ref').value = entry.referenceId || '';
    $('edit-yarn-grams').value = entry.knownGrams !== null ? String(entry.knownGrams) : '';
    $('edit-yarn-qty').value = String(entry.quantity);
    $('edit-yarn-color').value = entry.color;
    $('edit-yarn-texture').value = entry.textureWeight;
    $('edit-yarn-confidence').value = entry.confidence;
    $('edit-yarn-location').value = entry.location;
    $('edit-yarn-notes').value = entry.notes || '';
    $('edit-yarn-error').hidden = true;
    openDrawer('edit-yarn', entry.id, entry.confidence === 'confirmed' ? `Edit ${entry.brand} ${entry.yarnLine}` : `Identify ${entry.color}`);
  }

  async function openDiscoverDrawer(entryId) {
    try {
      const data = await apiGet(`/api/stash-inventory/${encodeURIComponent(entryId)}/discover`);
      const entry = ui.stash.entries.find((e) => e.id === entryId);
      const sum = data.entrySummary;
      const ld = data.launchDefaults;

      $('discover-yarn-summary').innerHTML = `
        <span class="yarn-swatch-disc${entry && entry.isFuzzy ? ' is-fuzzy' : ''}"
              style="--swatch-hex:${escapeHtml(entry ? entry.swatchHex : '#C8BEB0')};--swatch-rim:${escapeHtml(entry ? entry.swatchRim : '#999')}"></span>
        <div>
          <div style="font-weight:600;font-size:15px;">${escapeHtml(sum.id)} · ${escapeHtml(sum.label)}</div>
          <div class="quiet-meta">${escapeHtml(sum.color)} · Yarn Group ${escapeHtml(data.yarnGroup)} · ${escapeHtml(sum.gaugeText !== '—' ? sum.gaugeText : 'Gauge unverified')} (${escapeHtml(sum.needleText !== '—' ? sum.needleText : `${ld.needleMm} mm est.`)})</div>
        </div>`;

      $('discover-launchers').innerHTML = `
        <button type="button" class="btn-primary" id="btn-launch-param-yarn">Start Parametric Project with ${escapeHtml(sum.id)}</button>
        <button type="button" class="btn-secondary" id="btn-launch-import-yarn">Import Pattern with ${escapeHtml(sum.id)}</button>`;

      $('btn-launch-param-yarn').addEventListener('click', async () => {
        closeDrawer();
        await switchMode('projects');
        $('param-title').value = ld.suggestedParametricTitle;
        $('param-size').value = 'adult_m';
        $('param-gauge-sts').value = String(ld.gaugeStsPer10cm);
        $('param-gauge-rows').value = String(ld.gaugeRowsPer10cm);
        $('param-needle').value = String(ld.needleMm);
        $('param-main-rows').value = '8';
        $('param-stripe-rows').value = '2';
        $('param-prelink').value = ld.prelinkStashEntryId;
        $('param-error').hidden = true;
        openDrawer('parametric', `Pre-linked to ${ld.prelinkStashEntryId}`, 'New Parametric Raglan');
      });

      $('btn-launch-import-yarn').addEventListener('click', async () => {
        closeDrawer();
        await switchMode('projects');
        $('imp-title').value = ld.suggestedImportTitle;
        $('imp-publisher').value = ld.suggestedPublisher;
        $('imp-weight').value = ld.yarnWeightGroup;
        $('imp-link').value = '';
        $('imp-gauge-sts').value = String(ld.gaugeStsPer10cm);
        $('imp-gauge-rows').value = String(ld.gaugeRowsPer10cm);
        $('imp-needle').value = String(ld.needleMm);
        $('imp-prelink').value = ld.prelinkStashEntryId;
        $('imp-error').hidden = true;
        renderImportSectionsDraft();
        openDrawer('import-pattern', `Pre-linked to ${ld.prelinkStashEntryId}`, 'Import Local Pattern');
      });

      $('discover-catalog-list').innerHTML = data.catalogs.map((c) => `
        <div class="discover-catalog-card${c.directMatch ? ' is-direct' : ''}">
          <div class="discover-catalog-top">
            <a class="discover-catalog-link" href="${escapeHtml(c.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(c.publisher)}</a>
            <span class="discover-catalog-lang">${escapeHtml(c.languages)}</span>
          </div>
          <p class="discover-catalog-reason">${escapeHtml(c.matchReason)}</p>
        </div>
      `).join('');

      openDrawer('discover', 'Stash-to-Pattern Discovery', `Patterns for ${sum.id}`);
    } catch (err) {
      announce(err.message);
    }
  }

  function renderImportSectionsDraft() {
    const host = $('import-sections-list');
    host.innerHTML = ui.importSectionsDraft.map((s, idx) => `
      <div class="import-sec-item" data-sec-idx="${idx}">
        <div class="import-sec-row1">
          <input type="text" class="atelier-input imp-sec-name" aria-label="Section ${idx + 1} name" placeholder="Section name" value="${escapeHtml(s.name)}">
          <input type="number" class="atelier-input imp-sec-rows" aria-label="Section ${idx + 1} rows" min="1" placeholder="Rows" value="${escapeHtml(s.rowCount)}">
          <select class="atelier-select imp-sec-role" aria-label="Section ${idx + 1} yarn role">
            <option value="main"${s.colorRole === 'main' ? ' selected' : ''}>Main</option>
            <option value="stripe"${s.colorRole === 'stripe' ? ' selected' : ''}>Stripe</option>
            <option value="trim"${s.colorRole === 'trim' ? ' selected' : ''}>Trim</option>
          </select>
          <button type="button" class="btn-quiet-sm imp-sec-remove" data-remove-idx="${idx}" aria-label="Remove section ${idx + 1}">×</button>
        </div>
        <input type="text" class="atelier-input imp-sec-instr" aria-label="Section ${idx + 1} instructions" placeholder="Short section instructions" value="${escapeHtml(s.instructions)}">
      </div>
    `).join('');
  }

  function syncDraftFromDom() {
    const items = document.querySelectorAll('#import-sections-list .import-sec-item');
    ui.importSectionsDraft = Array.from(items).map((el) => ({
      name: el.querySelector('.imp-sec-name').value.trim(),
      rowCount: Number(el.querySelector('.imp-sec-rows').value),
      colorRole: el.querySelector('.imp-sec-role').value,
      instructions: el.querySelector('.imp-sec-instr').value.trim()
    }));
  }

  // =========================================================================
  // MUTATION ACTIONS
  // =========================================================================
  async function switchMode(mode) {
    stopPlayback();
    ui.pendingConfirm = null;
    const { ok, data } = await apiPost('/api/mode', { mode });
    if (!ok) return;
    ui.state = data.state;
    await ensureStepsLoaded();
    if (mode === 'stash' || mode === 'projects') {
      await refreshStashAndProjects();
    }
    renderAll();
    announce(`Switched to ${mode} mode.`);
  }

  async function stepRow(delta) {
    ui.pendingConfirm = null;
    const { ok, data } = await apiPost('/api/step', { delta });
    if (!ok) return;
    ui.state = data.state;
    renderAll();
    if (ui.activeViewTab === 'log') scrollLogToStep(ui.state.currentStep);
    announce(`Row ${ui.state.currentStep} of ${ui.state.totalSteps}.`);
  }

  async function setLocked(locked) {
    if (locked) {
      stopPlayback();
      ui.pendingConfirm = null;
    }
    const { ok, data } = await apiPost('/api/lock', { locked });
    if (!ok) return;
    ui.state = data.state;
    renderAll();
    announce(locked ? 'Touch lock enabled.' : 'Touch lock unlocked.');
  }

  async function performJump(step, source, confirmed = false) {
    const { ok, data } = await apiPost('/api/jump', { step, source, confirmed });
    if (!ok) {
      announce(data.error || 'Jump failed.');
      return false;
    }
    ui.pendingConfirm = null;
    ui.state = data.state;
    renderAll();
    if (ui.activeViewTab === 'log') scrollLogToStep(ui.state.currentStep);
    announce(`Jumped to row ${ui.state.currentStep} of ${ui.state.totalSteps}.`);
    return true;
  }

  async function applyStripeRhythm(mainRows, stripeRows) {
    const { ok, data } = await apiPost('/api/stripes', { mainRows, stripeRows });
    if (!ok) return;
    ui.state = data.state;
    await ensureStepsLoaded(true);
    renderAll();
    announce(`Stripe rhythm updated to ${mainRows} Main / ${stripeRows} Stripe.`);
  }

  // Serialized per-role PATCH queue (P8: rapid 0ms edits across Main/Stripe/Trim never lose updates or focus!)
  function queueOnHandUpdate(role, rawVal) {
    const errEl = $('budget-error');
    if (rawVal === '' || rawVal === null) return;
    const num = Number(rawVal);
    if (!Number.isFinite(num) || num < 0) {
      errEl.textContent = 'On-hand grams cannot be negative.';
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;
    ui.pendingOnHand[role] = num;

    ui.stashSyncPromise = ui.stashSyncPromise.then(async () => {
      const valToSend = ui.pendingOnHand[role];
      if (valToSend === undefined) return;
      const { ok, data } = await apiPost('/api/stash', { [role]: valToSend });
      if (ui.pendingOnHand[role] === valToSend) {
        delete ui.pendingOnHand[role];
      }
      if (!ok) {
        errEl.textContent = data.error || 'Invalid gram weight.';
        errEl.hidden = false;
        return;
      }
      ui.state = data.state;
      renderPlanningMode();
    });
  }

  // =========================================================================
  // EVENT WIRING
  // =========================================================================
  function bindEvents() {
    // Mode switcher
    $('mode-switcher').addEventListener('click', (e) => {
      const btn = e.target.closest('.mode-tab');
      if (!btn || !btn.dataset.mode) return;
      switchMode(btn.dataset.mode);
    });

    // Header Touch Lock toggle
    $('touch-lock-btn').addEventListener('click', () => {
      if (!ui.state) return;
      setLocked(!ui.state.locked);
    });

    // Timeline locked strip quick unlock
    $('timeline-unlock-btn').addEventListener('click', () => setLocked(false));

    // Active Knitting View Tabs (Flat Front vs Row-by-Row Log)
    document.querySelectorAll('.view-tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        ui.activeViewTab = btn.dataset.view;
        if (ui.activeViewTab === 'log') {
          await ensureStepsLoaded();
        }
        renderActiveMode();
        if (ui.activeViewTab === 'log') {
          requestAnimationFrame(() => scrollLogToStep(ui.state.currentStep));
        }
      });
    });

    // Guides toggle
    $('guides-toggle-btn').addEventListener('click', () => {
      ui.showGuides = !ui.showGuides;
      renderActiveMode();
    });

    // Mobile garment preview collapse toggle
    $('mobile-preview-toggle').addEventListener('click', () => {
      ui.mobilePreviewOpen = !ui.mobilePreviewOpen;
      renderActiveMode();
    });

    // Language toggle (EN / SE / Both)
    $('lang-toggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.lang-btn');
      if (!btn) return;
      ui.langMode = btn.dataset.lang;
      renderActiveMode();
    });

    // Steppers (Inspector + Mobile Sticky Thumb Bar)
    $('btn-step-prev').addEventListener('click', () => stepRow(-1));
    $('btn-step-next').addEventListener('click', () => stepRow(1));
    $('mobile-step-prev').addEventListener('click', () => stepRow(-1));
    $('mobile-step-next').addEventListener('click', () => stepRow(1));

    // Row-by-Row Log section jumps & row clicks (unlocked jumps immediately with Undo, SPEC-GAP-01)
    $('section-jumps').addEventListener('click', (e) => {
      const btn = e.target.closest('.section-jump-btn');
      if (!btn || btn.disabled) return;
      performJump(Number(btn.dataset.jumpStep), 'section', true);
    });

    $('row-log-list').addEventListener('click', (e) => {
      const btn = e.target.closest('.log-row-item');
      if (!btn || btn.disabled) return;
      performJump(Number(btn.dataset.logStep), 'log', true);
    });

    // Timeline Scrubber
    $('timeline-scrubber').addEventListener('change', (e) => {
      if (ui.state.locked) return;
      performJump(Number(e.target.value), 'scrubber', true);
    });

    // Play / Pause (pauses cleanly at final step without overwriting back to step 1! 01-009)
    $('btn-play').addEventListener('click', () => {
      if (ui.state.locked) return;
      if (ui.playTimer) {
        stopPlayback();
        return;
      }
      if (ui.state.currentStep >= ui.state.totalSteps) {
        announce(`Already at final step ${ui.state.totalSteps}. Use Reset to restart.`);
        return;
      }
      $('btn-play').textContent = 'Pause';
      ui.playTimer = setInterval(async () => {
        if (!ui.state || ui.state.locked || ui.state.currentStep >= ui.state.totalSteps) {
          stopPlayback();
          return;
        }
        await stepRow(1);
        if (ui.state.currentStep >= ui.state.totalSteps) {
          stopPlayback();
        }
      }, 450);
    });

    // Guarded Reset & Finish (inline confirmation right next to Reset/Finish — UX2-10, P3)
    $('btn-reset').addEventListener('click', () => {
      if (ui.state.locked) return;
      stopPlayback();
      ui.pendingConfirm = { type: 'reset', step: 1 };
      renderActiveMode();
    });

    $('btn-finish').addEventListener('click', () => {
      if (ui.state.locked) return;
      stopPlayback();
      ui.pendingConfirm = { type: 'finish', step: ui.state.totalSteps };
      renderActiveMode();
    });

    $('btn-confirm-jump').addEventListener('click', () => {
      if (!ui.pendingConfirm) return;
      const { type, step } = ui.pendingConfirm;
      performJump(step, type, true);
    });

    $('btn-cancel-jump').addEventListener('click', () => {
      ui.pendingConfirm = null;
      renderActiveMode();
    });

    $('btn-undo-jump').addEventListener('click', async () => {
      const { ok, data } = await apiPost('/api/undo', {});
      if (!ok) return;
      ui.state = data.state;
      renderAll();
      if (ui.activeViewTab === 'log') scrollLogToStep(ui.state.currentStep);
      announce(data.message);
    });

    $('btn-dismiss-undo').addEventListener('click', async () => {
      const { ok, data } = await apiPost('/api/undo/dismiss', {});
      if (!ok) return;
      ui.state = data.state;
      renderActiveMode();
    });

    // Planning Mode: Stripe Presets & Sliders
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        applyStripeRhythm(Number(btn.dataset.main), Number(btn.dataset.stripe));
      });
    });

    $('slider-main-rows').addEventListener('input', (e) => {
      $('val-main-rows').textContent = e.target.value;
    });
    $('slider-main-rows').addEventListener('change', (e) => {
      applyStripeRhythm(Number(e.target.value), Number($('slider-stripe-rows').value));
    });
    $('slider-stripe-rows').addEventListener('input', (e) => {
      $('val-stripe-rows').textContent = e.target.value;
    });
    $('slider-stripe-rows').addEventListener('change', (e) => {
      applyStripeRhythm(Number($('slider-main-rows').value), Number(e.target.value));
    });

    // Planning Mode: Role Linking & In-Place On-Hand Grams (P8, UX-01)
    for (const role of ['main', 'stripe', 'trim']) {
      $(`onhand-${role}`).addEventListener('input', (e) => {
        queueOnHandUpdate(role, e.target.value);
      });

      $(`link-select-${role}`).addEventListener('change', async (e) => {
        const entryId = e.target.value || null;
        delete ui.pendingOnHand[role];
        const { ok, data } = await apiPost('/api/role-link', { role, entryId });
        if (!ok) return;
        ui.state = data.state;
        renderPlanningMode();
        announce(data.message);
      });

      $(`unlink-${role}`).addEventListener('click', async () => {
        delete ui.pendingOnHand[role];
        const { ok, data } = await apiPost('/api/role-link', { role, entryId: null });
        if (!ok) return;
        ui.state = data.state;
        renderPlanningMode();
        announce(data.message);
      });
    }

    // Stash Mode: Unified Filter Bar & Search
    $('stash-filter-chips').addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-chip');
      if (!btn) return;
      if (btn.id === 'filter-gauge-match') {
        ui.stashGaugeOnly = !ui.stashGaugeOnly;
      } else if (btn.dataset.filter) {
        ui.stashFilter = btn.dataset.filter;
      }
      renderStashMode();
    });

    $('stash-search-input').addEventListener('input', (e) => {
      ui.stashSearch = e.target.value;
      renderStashMode();
    });

    // Stash Toolbar Drawers (0 scrolls on desktop & mobile! UX2-04)
    $('btn-open-add-yarn').addEventListener('click', () => {
      $('form-add-yarn').reset();
      $('add-yarn-qty').value = '1';
      $('add-yarn-error').hidden = true;
      openDrawer('add-yarn', 'Yarn Stash', 'Add Yarn Entry');
    });

    $('btn-open-backup').addEventListener('click', () => {
      $('backup-error').hidden = true;
      $('backup-success').hidden = true;
      $('input-import-snapshot').value = '';
      $('dropzone-filename').textContent = 'Choose a workspace snapshot (.json)';
      openDrawer('backup', 'Portable Workspace', 'Backup & Restore');
    });

    // Stash Gallery Card Actions (Identify/Edit & Find Patterns)
    $('stash-gallery').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      if (btn.dataset.action === 'edit-yarn') {
        openEditYarnDrawer(btn.dataset.id);
      } else if (btn.dataset.action === 'discover-yarn') {
        openDiscoverDrawer(btn.dataset.id);
      }
    });

    // Add Yarn Submit
    $('form-add-yarn').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = $('add-yarn-error');
      errEl.hidden = true;
      const payload = {
        color: $('add-yarn-color').value.trim(),
        textureWeight: $('add-yarn-texture').value.trim(),
        location: $('add-yarn-location').value.trim(),
        quantity: Number($('add-yarn-qty').value),
        confidence: $('add-yarn-confidence').value,
        knownGrams: $('add-yarn-grams').value === '' ? null : Number($('add-yarn-grams').value),
        referenceId: $('add-yarn-ref').value || null,
        notes: $('add-yarn-notes').value.trim()
      };
      const { ok, data } = await apiPost('/api/stash-inventory', payload);
      if (!ok) {
        errEl.textContent = data.error || 'Could not add yarn.';
        errEl.hidden = false;
        return;
      }
      ui.stash = { entries: data.entries, summary: data.summary, referenceCatalog: data.referenceCatalog };
      populatePrelinkSelects();
      closeDrawer();
      const fb = $('stash-feedback');
      fb.textContent = data.message;
      fb.hidden = false;
      renderStashMode();
      announce(data.message);
    });

    // Edit / Identify Yarn Submit
    $('form-edit-yarn').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = $('edit-yarn-error');
      errEl.hidden = true;
      const payload = {
        id: $('edit-yarn-id').value,
        referenceId: $('edit-yarn-ref').value || null,
        knownGrams: $('edit-yarn-grams').value === '' ? null : Number($('edit-yarn-grams').value),
        quantity: Number($('edit-yarn-qty').value),
        color: $('edit-yarn-color').value.trim(),
        textureWeight: $('edit-yarn-texture').value.trim(),
        confidence: $('edit-yarn-confidence').value,
        location: $('edit-yarn-location').value.trim(),
        notes: $('edit-yarn-notes').value.trim()
      };
      const { ok, data } = await apiPost('/api/stash-inventory/update', payload);
      if (!ok) {
        errEl.textContent = data.error || 'Could not save yarn.';
        errEl.hidden = false;
        return;
      }
      ui.stash = { entries: data.entries, summary: data.summary, referenceCatalog: data.referenceCatalog };
      if (data.state) ui.state = data.state;
      populatePrelinkSelects();
      closeDrawer();
      const fb = $('stash-feedback');
      fb.textContent = data.message;
      fb.hidden = false;
      renderStashMode();
      announce(data.message);
    });

    // Backup Export & Import
    $('btn-export-snapshot').addEventListener('click', async () => {
      const snap = await apiGet('/api/snapshot');
      const blob = new Blob([JSON.stringify(snap, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `neuloa-workspace-snapshot-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      const succ = $('backup-success');
      succ.textContent = `Exported workspace snapshot (${snap.stashEntries.length} yarns, ${snap.projects.length} projects).`;
      succ.hidden = false;
      $('backup-error').hidden = true;
      announce(succ.textContent);
    });

    $('input-import-snapshot').addEventListener('change', (e) => {
      const file = e.target.files && e.target.files[0];
      $('dropzone-filename').textContent = file ? file.name : 'Choose a workspace snapshot (.json)';
      $('backup-error').hidden = true;
      $('backup-success').hidden = true;
    });

    $('btn-import-snapshot').addEventListener('click', async () => {
      const errEl = $('backup-error');
      const succEl = $('backup-success');
      errEl.hidden = true;
      succEl.hidden = true;
      const input = $('input-import-snapshot');
      const file = input.files && input.files[0];
      if (!file) {
        errEl.textContent = 'Select a workspace snapshot (.json) file first.';
        errEl.hidden = false;
        return;
      }
      let parsed;
      try {
        const text = await file.text();
        parsed = JSON.parse(text);
      } catch {
        errEl.textContent = 'Invalid or corrupted backup file. Existing workspace was not changed.';
        errEl.hidden = false;
        announce(errEl.textContent);
        return;
      }
      const { ok, data } = await apiPost('/api/snapshot/import', parsed);
      if (!ok) {
        errEl.textContent = data.error || 'Invalid or corrupted backup file. Existing workspace was not changed.';
        errEl.hidden = false;
        announce(errEl.textContent);
        return;
      }
      ui.state = data.state;
      ui.stash = data.stash;
      ui.projects = data.projects;
      await ensureStepsLoaded(true);
      populatePrelinkSelects();
      succEl.textContent = data.message;
      succEl.hidden = false;
      renderAll();
      announce(data.message);
    });

    // Projects Mode: Open Parametric & Import Drawers
    $('btn-open-parametric').addEventListener('click', () => {
      $('form-parametric').reset();
      $('param-size').value = 'adult_m';
      $('param-gauge-sts').value = '21';
      $('param-gauge-rows').value = '28';
      $('param-needle').value = '4.0';
      $('param-main-rows').value = '8';
      $('param-stripe-rows').value = '2';
      $('param-error').hidden = true;
      openDrawer('parametric', 'Neuloa Parametric Engine', 'New Parametric Raglan');
    });

    $('btn-open-import').addEventListener('click', () => {
      $('form-import-pattern').reset();
      $('imp-gauge-sts').value = '21';
      $('imp-gauge-rows').value = '28';
      $('imp-needle').value = '4.0';
      $('imp-error').hidden = true;
      ui.importSectionsDraft = [
        { name: 'Neckband', rowCount: 8, colorRole: 'trim', instructions: 'Work ribbing in the round' },
        { name: 'Yoke', rowCount: 42, colorRole: 'main', instructions: 'Increase evenly around raglan markers' },
        { name: 'Body', rowCount: 60, colorRole: 'main', instructions: 'Knit straight to hem' }
      ];
      renderImportSectionsDraft();
      openDrawer('import-pattern', 'Private Local Workspace', 'Import Local Pattern');
    });

    // Projects Gallery Actions
    $('projects-gallery').addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const act = btn.dataset.action;
      if (act === 'select-project') {
        const { ok, data } = await apiPost('/api/projects/select', { projectId: btn.dataset.id });
        if (!ok) return;
        ui.state = data.state;
        ui.projects = data.projects;
        ui.pendingDeleteProjectId = null;
        await ensureStepsLoaded(true);
        const fb = $('projects-feedback');
        fb.textContent = data.message;
        fb.hidden = false;
        renderAll();
        announce(data.message);
      } else if (act === 'resume-project') {
        switchMode('active');
      } else if (act === 'ask-delete-project') {
        ui.pendingDeleteProjectId = btn.dataset.id;
        renderProjectsMode();
      } else if (act === 'cancel-delete-project') {
        ui.pendingDeleteProjectId = null;
        renderProjectsMode();
      } else if (act === 'confirm-delete-project') {
        const { ok, data } = await apiPost('/api/projects/delete', { projectId: btn.dataset.id, confirmed: true });
        if (!ok) return;
        ui.state = data.state;
        ui.projects = data.projects;
        ui.pendingDeleteProjectId = null;
        await ensureStepsLoaded(true);
        const fb = $('projects-feedback');
        fb.textContent = data.message;
        fb.hidden = false;
        renderAll();
        announce(data.message);
      }
    });

    // Parametric Form Submit
    $('form-parametric').addEventListener('submit', async (e) => {
      e.preventDefault();
      const errEl = $('param-error');
      errEl.hidden = true;
      const payload = {
        title: $('param-title').value.trim(),
        sizePreset: $('param-size').value,
        gaugeStsPer10cm: Number($('param-gauge-sts').value),
        gaugeRowsPer10cm: Number($('param-gauge-rows').value),
        needleMm: Number($('param-needle').value),
        mainRows: Number($('param-main-rows').value),
        stripeRows: Number($('param-stripe-rows').value),
        prelinkStashEntryId: $('param-prelink').value || null
      };
      const { ok, data } = await apiPost('/api/projects/parametric', payload);
      if (!ok) {
        errEl.textContent = data.error || 'Invalid parametric raglan settings.';
        errEl.hidden = false;
        return;
      }
      ui.state = data.state;
      ui.projects = data.projects;
      await ensureStepsLoaded(true);
      closeDrawer();
      const fb = $('projects-feedback');
      fb.textContent = data.message;
      fb.hidden = false;
      renderAll();
      announce(data.message);
    });

    // Import Local Pattern: Sections Builder + Quick Paste + Submit
    $('btn-add-import-section').addEventListener('click', () => {
      syncDraftFromDom();
      ui.importSectionsDraft.push({ name: '', rowCount: 20, colorRole: 'main', instructions: '' });
      renderImportSectionsDraft();
    });

    $('import-sections-list').addEventListener('click', (e) => {
      const btn = e.target.closest('.imp-sec-remove');
      if (!btn) return;
      syncDraftFromDom();
      ui.importSectionsDraft.splice(Number(btn.dataset.removeIdx), 1);
      renderImportSectionsDraft();
    });

    $('btn-parse-quick-paste').addEventListener('click', () => {
      const lines = $('imp-quick-paste').value.split('\n').map((l) => l.trim()).filter(Boolean);
      const parsed = [];
      for (const line of lines) {
        const parts = line.split('|').map((p) => p.trim());
        if (parts.length >= 2) {
          const rows = Number(parts[1]);
          if (parts[0] && Number.isInteger(rows) && rows > 0) {
            parsed.push({ name: parts[0], rowCount: rows, colorRole: 'main', instructions: parts[2] || `Work ${parts[0]}.` });
          }
        }
      }
      if (parsed.length > 0) {
        ui.importSectionsDraft = parsed;
        renderImportSectionsDraft();
      }
    });

    $('form-import-pattern').addEventListener('submit', async (e) => {
      e.preventDefault();
      syncDraftFromDom();
      const errEl = $('imp-error');
      errEl.hidden = true;
      const payload = {
        title: $('imp-title').value.trim(),
        publisher: $('imp-publisher').value,
        yarnWeightGroup: $('imp-weight').value.trim(),
        sourceLink: $('imp-link').value.trim(),
        gaugeStsPer10cm: Number($('imp-gauge-sts').value),
        gaugeRowsPer10cm: Number($('imp-gauge-rows').value),
        needleMm: Number($('imp-needle').value),
        prelinkStashEntryId: $('imp-prelink').value || null,
        sections: ui.importSectionsDraft
      };
      const { ok, data } = await apiPost('/api/projects/import', payload);
      if (!ok) {
        errEl.textContent = data.error || 'Please check pattern title and sections.';
        errEl.hidden = false;
        return;
      }
      ui.state = data.state;
      ui.projects = data.projects;
      await ensureStepsLoaded(true);
      closeDrawer();
      const fb = $('projects-feedback');
      fb.textContent = data.message;
      fb.hidden = false;
      renderAll();
      announce(data.message);
    });

    // Drawer close bindings
    $('drawer-close-btn').addEventListener('click', closeDrawer);
    $('drawer-backdrop').addEventListener('click', closeDrawer);
    document.querySelectorAll('[data-close-drawer]').forEach((btn) => {
      btn.addEventListener('click', closeDrawer);
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && ui.activeDrawer) {
        closeDrawer();
      }
    });
  }

  // Boot
  bindEvents();
  loadAllInitial().catch((err) => {
    $('loading-shell').innerHTML = `<div class="surface-card"><p class="inline-error">Could not load Neuloa workspace: ${escapeHtml(err.message)}</p></div>`;
  });
})();
