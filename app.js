// Levant Map Studio — Main Application Controller
import {
  REGION_PRESETS,
  MAP_FONTS,
  STYLE_PALETTES,
  GRID_COLORS,
  DISPUTED_BORDER_STYLES,
  INITIAL_LABELS,
  REGION_LABEL_SETS,
  ASPECT_PRESETS,
  LINE_STYLES,
  ZONE_STYLES,
  buildMapLibreStyle
} from './data.js';

import {
  GOLAN_1923_LINE,
  GOLAN_1974_ALPHA,
  GOLAN_1974_BRAVO,
  GOLAN_UNDOF_ZONE
} from './golan-natural-earth.js';

import {
  getPaperTextureDataUrl,
  drawCoordinateGrid,
  drawInsetLocator,
  computeScaleBar,
  exportMapToPNG,
  getLabelPriority,
  boxesOverlap
} from './utils.js';

const state = {
  regionId: 'golan-south',
  paletteId: 'os-survey',
  aspectId: 'free',
  fontFamily: 'Readex Pro',
  paperOpacity: 0.20,
  terrainStrength: 1.0,
  showTerrain: false,
  showRoads: true,
  showAdmin4: true,
  showUrban: true,
  showFolds: false,
  showFrame: true,
  showGrid: true,
  gridColor: 'survey-blue',
  gridStep: 'auto',
  showGridLabels: true,
  disputedBorderStyle: 'dotted',
  showGolan1923: true,
  showUndofZone: false,
  showInset: true,
  insetPosition: 'right',
  showCompass: true,
  showScale: true,
  exportScale: 2,
  labels: INITIAL_LABELS.map((l) => ({ ...l })),
  selectedLabelId: null,
  interactionMode: null, // null | 'add-label' | 'draw-line' | 'draw-zone'
  draftCoords: [],
  overlays: [], // { id, name, kind: 'line'|'zone'|'geojson', styleKey, geojson }
  toastTimer: null
};

let map = null;
let resizeObserver = null;
let styleReady = false;
let baseBannerText = '';

const el = (id) => document.getElementById(id);

const LINE_PATTERNS = {
  solid: { label: 'Solid', dash: [1, 0], dashKey: 'solid', width: 2.8 },
  dashed: { label: 'Dashed', dash: [5, 3], dashKey: 'dashed', width: 2.6 },
  dotted: { label: 'Dotted', dash: [1.2, 2.2], dashKey: 'dotted', width: 2.4 }
};

const LINE_COLORS = {
  amber: { label: 'Amber', color: '#C98A32' },
  crimson: { label: 'Crimson', color: '#A8382B' },
  espresso: { label: 'Espresso', color: '#2A2117' },
  slate: { label: 'Slate Blue', color: '#456D85' },
  olive: { label: 'Olive', color: '#5F7347' }
};

function getSelectedLineStyle() {
  const pattern = LINE_PATTERNS[el('draw-line-pattern')?.value] || LINE_PATTERNS.solid;
  const colorCfg = LINE_COLORS[el('draw-line-color')?.value] || LINE_COLORS.amber;
  return {
    label: `${colorCfg.label} ${pattern.label}`,
    color: colorCfg.color,
    dash: pattern.dash,
    dashKey: pattern.dashKey,
    width: pattern.width
  };
}

function getPalette() {
  return STYLE_PALETTES[state.paletteId] || STYLE_PALETTES['os-survey'];
}

function showToast(message, isError = false) {
  const toast = el('toast');
  toast.textContent = message;
  toast.classList.toggle('is-error', isError);
  toast.classList.remove('is-hidden');
  clearTimeout(state.toastTimer);
  state.toastTimer = setTimeout(() => {
    toast.classList.add('is-hidden');
  }, 3400);
}

function updateModeBannerCount() {
  if (state.interactionMode !== 'draw-line' && state.interactionMode !== 'draw-zone') return;
  const n = state.draftCoords.length;
  const unit = n === 1 ? 'point' : 'points';
  el('mode-banner-text').textContent = n > 0 ? `${baseBannerText} (${n} ${unit})` : baseBannerText;
}

function setMode(mode, bannerText = '') {
  state.interactionMode = mode;
  state.draftCoords = [];
  baseBannerText = bannerText;
  const banner = el('mode-banner');
  const finishBtn = el('finish-draw-btn');
  const addLabelBtn = el('add-label-mode-btn');
  const artboard = el('artboard');

  if (!mode) {
    banner.classList.add('is-hidden');
    finishBtn.hidden = true;
    addLabelBtn.textContent = '+ Click map to place';
    if (artboard) artboard.classList.remove('is-interaction-mode');
    if (map) map.getCanvas().style.cursor = '';
    updateDraftSource();
    return;
  }

  el('mode-banner-text').textContent = bannerText;
  banner.classList.remove('is-hidden');
  if (artboard) artboard.classList.add('is-interaction-mode');
  if (map) map.getCanvas().style.cursor = 'crosshair';
  finishBtn.hidden = mode === 'add-label';
  addLabelBtn.textContent = mode === 'add-label' ? 'Placing...' : '+ Click map to place';
  if (mode === 'draw-line' || mode === 'draw-zone') applyDraftPreviewStyle();
  updateDraftSource();
}

function initControls() {
  // Regions dropdown
  const regionSel = el('region-select');
  REGION_PRESETS.forEach((r) => {
    const opt = document.createElement('option');
    opt.value = r.id;
    opt.textContent = r.name;
    regionSel.appendChild(opt);
  });
  regionSel.value = state.regionId;
  regionSel.addEventListener('change', () => applyRegionPreset(regionSel.value));

  // Aspect ratio buttons
  const aspectWrap = el('aspect-buttons');
  ASPECT_PRESETS.forEach((a) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = a.label;
    btn.dataset.aspect = a.id;
    btn.setAttribute('aria-pressed', a.id === state.aspectId ? 'true' : 'false');
    btn.addEventListener('click', () => {
      state.aspectId = a.id;
      aspectWrap.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-pressed', b.dataset.aspect === a.id ? 'true' : 'false');
      });
      applyArtboardSize();
    });
    aspectWrap.appendChild(btn);
  });

  // Style cards
  const styleWrap = el('style-cards');
  Object.values(STYLE_PALETTES).forEach((p) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'style-card';
    card.dataset.palette = p.id;
    card.setAttribute('aria-pressed', p.id === state.paletteId ? 'true' : 'false');
    card.innerHTML = `
      <span class="style-swatch" aria-hidden="true">
        <span class="style-swatch-sea" style="background:${p.water}"></span>
        <span class="style-swatch-land" style="background:${p.land}; border-color:${p.boundaryAdmin2}"></span>
      </span>
      <span class="style-card-meta">
        <span class="style-card-name" style="display:block">${p.name}</span>
        <span class="style-card-desc" style="display:block">${p.subtitle}</span>
      </span>
    `;
    card.addEventListener('click', () => applyPalette(p.id));
    styleWrap.appendChild(card);
  });

  // Fonts dropdown
  const fontSel = el('font-select');
  MAP_FONTS.forEach((f) => {
    const opt = document.createElement('option');
    opt.value = f.id;
    opt.textContent = f.label;
    fontSel.appendChild(opt);
  });
  fontSel.value = state.fontFamily;
  fontSel.addEventListener('change', () => {
    state.fontFamily = fontSel.value;
    renderLabels();
    renderInset();
  });

  // Grid colors dropdown
  const gridColorSel = el('grid-color-select');
  Object.entries(GRID_COLORS).forEach(([id, cfg]) => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = cfg.label;
    gridColorSel.appendChild(opt);
  });
  gridColorSel.value = state.gridColor;
  gridColorSel.addEventListener('change', () => {
    state.gridColor = gridColorSel.value;
    renderGrid();
  });

  el('grid-step-select').addEventListener('change', (e) => {
    state.gridStep = e.target.value;
    renderGrid();
  });

  el('toggle-grid').addEventListener('change', (e) => {
    state.showGrid = e.target.checked;
    el('grid-canvas').classList.toggle('is-hidden', !state.showGrid);
    syncConditionalControls();
    renderGrid();
  });

  el('toggle-grid-labels').addEventListener('change', (e) => {
    state.showGridLabels = e.target.checked;
    renderGrid();
  });

  // Disputed / Golan border selector
  const disputedSel = el('disputed-border-select');
  Object.entries(DISPUTED_BORDER_STYLES).forEach(([id, cfg]) => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = cfg.label;
    disputedSel.appendChild(opt);
  });
  disputedSel.value = state.disputedBorderStyle;
  const disputedToggle = el('toggle-golan-disputed');
  let lastDisputedStyle = 'dotted';

  disputedToggle.addEventListener('change', (e) => {
    if (e.target.checked) {
      state.disputedBorderStyle = lastDisputedStyle === 'hidden' ? 'dotted' : lastDisputedStyle;
      disputedSel.value = state.disputedBorderStyle;
    } else {
      if (state.disputedBorderStyle !== 'hidden') lastDisputedStyle = state.disputedBorderStyle;
      state.disputedBorderStyle = 'hidden';
      disputedSel.value = 'hidden';
    }
    syncConditionalControls();
    applyDisputedBorderStyle();
  });

  disputedSel.addEventListener('change', () => {
    state.disputedBorderStyle = disputedSel.value;
    if (disputedSel.value !== 'hidden') {
      lastDisputedStyle = disputedSel.value;
      disputedToggle.checked = true;
    } else {
      disputedToggle.checked = false;
    }
    syncConditionalControls();
    applyDisputedBorderStyle();
  });

  el('toggle-golan-1923').addEventListener('change', (e) => {
    state.showGolan1923 = e.target.checked;
    setLayerVisibility('ne-golan-1923-line', state.showGolan1923);
  });

  el('toggle-undof-zone').addEventListener('change', (e) => {
    state.showUndofZone = e.target.checked;
    setLayerVisibility('ne-undof-zone-fill', state.showUndofZone);
    setLayerVisibility('ne-undof-alpha-line', state.showUndofZone);
    setLayerVisibility('ne-undof-bravo-line', state.showUndofZone);
  });

  // Paper & relief controls
  const paperRange = el('paper-opacity');
  paperRange.addEventListener('input', () => {
    state.paperOpacity = Number(paperRange.value) / 100;
    el('paper-opacity-val').textContent = `${paperRange.value}%`;
    applyOverlaysUI();
  });

  const terrainRange = el('terrain-strength');
  terrainRange.addEventListener('input', () => {
    state.terrainStrength = Number(terrainRange.value) / 100;
    el('terrain-strength-val').textContent = `${terrainRange.value}%`;
    applyTerrainPaint();
  });

  el('toggle-folds').addEventListener('change', (e) => {
    state.showFolds = e.target.checked;
    applyOverlaysUI();
  });

  el('toggle-frame').addEventListener('change', (e) => {
    state.showFrame = e.target.checked;
    applyOverlaysUI();
  });

  // Layer toggles
  el('toggle-terrain').addEventListener('change', (e) => {
    state.showTerrain = e.target.checked;
    setLayerVisibility('hillshade-base', state.showTerrain);
    syncConditionalControls();
  });

  el('toggle-admin4').addEventListener('change', (e) => {
    state.showAdmin4 = e.target.checked;
    setLayerVisibility('boundary-admin4', state.showAdmin4);
  });

  el('toggle-roads').addEventListener('change', (e) => {
    state.showRoads = e.target.checked;
    setLayerVisibility('roads-major', state.showRoads);
    setLayerVisibility('roads-minor', state.showRoads);
  });

  el('toggle-rivers').addEventListener('change', (e) => {
    setLayerVisibility('waterway-rivers', e.target.checked);
  });

  el('toggle-urban').addEventListener('change', (e) => {
    state.showUrban = e.target.checked;
    setLayerVisibility('landuse-residential', state.showUrban);
  });

  // Ornaments
  el('toggle-inset').addEventListener('change', (e) => {
    state.showInset = e.target.checked;
    applyOverlaysUI();
  });

  el('inset-pos').addEventListener('change', (e) => {
    state.insetPosition = e.target.value;
    applyOverlaysUI();
  });

  el('toggle-compass').addEventListener('change', (e) => {
    state.showCompass = e.target.checked;
    applyOverlaysUI();
  });

  el('compass-rose').addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (map) {
      map.easeTo({ bearing: 0, pitch: 0, duration: 400 });
    }
  });

  el('toggle-scale').addEventListener('change', (e) => {
    state.showScale = e.target.checked;
    applyOverlaysUI();
    renderScaleBar();
  });

  // Draw style selects
  const linePatternSel = el('draw-line-pattern');
  Object.entries(LINE_PATTERNS).forEach(([id, cfg]) => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = cfg.label;
    linePatternSel.appendChild(opt);
  });
  linePatternSel.addEventListener('change', applyDraftPreviewStyle);

  const lineColorSel = el('draw-line-color');
  Object.entries(LINE_COLORS).forEach(([id, cfg]) => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = cfg.label;
    lineColorSel.appendChild(opt);
  });
  lineColorSel.addEventListener('change', applyDraftPreviewStyle);

  const zoneStyleSel = el('draw-zone-style');
  Object.entries(ZONE_STYLES).forEach(([id, cfg]) => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = cfg.label;
    zoneStyleSel.appendChild(opt);
  });
  zoneStyleSel.addEventListener('change', applyDraftPreviewStyle);

  // Draw actions
  el('start-draw-line-btn').addEventListener('click', () => {
    setMode('draw-line', 'Click points on the map to draw a line, then click "Finish shape".');
  });

  el('start-draw-zone-btn').addEventListener('click', () => {
    setMode('draw-zone', 'Click 3+ corners to draw a zone polygon, then click "Finish shape".');
  });

  el('finish-draw-btn').addEventListener('click', finishDrawing);
  el('mode-cancel-btn').addEventListener('click', () => setMode(null));
  el('clear-overlays-btn').addEventListener('click', () => {
    state.overlays = [];
    renderOverlayList();
    syncCustomOverlaysToMap();
    showToast('Cleared all custom overlays.');
  });

  // GeoJSON import
  const fileInput = el('geojson-file-input');
  if (fileInput) {
    fileInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        importGeoJsonText(text, file.name.replace(/\.(geo)?json$/i, ''));
      } catch (err) {
        showToast(`Could not read file: ${err.message}`, true);
      } finally {
        e.target.value = '';
      }
    });
  }

  const importBtn = el('geojson-import-btn');
  if (importBtn) {
    importBtn.addEventListener('click', () => {
      const raw = el('geojson-paste').value.trim();
      if (!raw) {
        showToast('Paste GeoJSON first or upload a file.', true);
        return;
      }
      importGeoJsonText(raw, 'Imported GeoJSON');
      el('geojson-paste').value = '';
    });
  }

  // Tabs
  document.querySelectorAll('.tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        b.setAttribute('aria-selected', b === btn ? 'true' : 'false');
      });
      ['style', 'layers', 'labels', 'draw'].forEach((id) => {
        el(`panel-${id}`).hidden = id !== target;
      });
    });
  });

  // Labels actions
  el('add-label-mode-btn').addEventListener('click', () => {
    if (state.interactionMode === 'add-label') {
      setMode(null);
    } else {
      setMode('add-label', 'Click anywhere on the map to place a new Arabic label.');
    }
  });

  el('apply-region-labels-btn').addEventListener('click', () => {
    applyRegionLabels(state.regionId);
    showToast('Updated labels to match the selected region.');
  });

  el('edit-label-text').addEventListener('input', (e) => {
    const lbl = getSelectedLabel();
    if (!lbl) return;
    lbl.text = e.target.value;
    renderLabels();
    renderLabelList();
  });

  el('edit-label-type').addEventListener('change', (e) => {
    const lbl = getSelectedLabel();
    if (!lbl) return;
    lbl.type = e.target.value;
    renderLabels();
    renderLabelList();
  });

  el('edit-label-size').addEventListener('input', (e) => {
    const lbl = getSelectedLabel();
    if (!lbl) return;
    lbl.size = Number(e.target.value);
    el('edit-label-size-val').textContent = `${lbl.size}px`;
    renderLabels();
  });

  el('delete-label-btn').addEventListener('click', () => {
    if (!state.selectedLabelId) return;
    state.labels = state.labels.filter((l) => l.id !== state.selectedLabelId);
    state.selectedLabelId = null;
    syncLabelEditor();
    renderLabels();
    renderLabelList();
  });

  el('close-label-editor-btn').addEventListener('click', () => {
    state.selectedLabelId = null;
    syncLabelEditor();
    renderLabels();
    renderLabelList();
  });

  // Mobile sidebar drawer
  const mobileBtn = el('mobile-menu-btn');
  const sidebar = el('sidebar');
  mobileBtn.addEventListener('click', () => {
    const open = sidebar.classList.toggle('is-open');
    mobileBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });

  // Export modal
  el('open-export-btn').addEventListener('click', openExportModal);
  el('export-cancel-btn').addEventListener('click', closeExportModal);
  el('export-modal').addEventListener('click', (e) => {
    if (e.target === el('export-modal')) closeExportModal();
  });

  el('scale-options').querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.exportScale = Number(btn.dataset.scale);
      el('scale-options').querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      updateExportSizePreview();
    });
  });

  el('export-confirm-btn').addEventListener('click', runExport);

  // Keyboard Escape handler
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!el('export-modal').classList.contains('is-hidden')) {
        closeExportModal();
      } else if (state.interactionMode) {
        setMode(null);
      } else if (sidebar.classList.contains('is-open')) {
        sidebar.classList.remove('is-open');
        mobileBtn.setAttribute('aria-expanded', 'false');
      }
    }
  });

  // Set paper grain texture data URL once
  el('paper-overlay').style.backgroundImage = `url(${getPaperTextureDataUrl()})`;
  applyOverlaysUI();
  renderLabelList();
  renderOverlayList();
}

function getSelectedLabel() {
  return state.labels.find((l) => l.id === state.selectedLabelId) || null;
}

function setLayerVisibility(layerId, visible) {
  if (!map || !map.getLayer(layerId)) return;
  map.setLayoutProperty(layerId, 'visibility', visible ? 'visible' : 'none');
}

function applyTerrainPaint() {
  if (!map || !map.getLayer('hillshade-base')) return;
  const p = getPalette();
  map.setPaintProperty(
    'hillshade-base',
    'hillshade-exaggeration',
    Math.min(0.85, p.hillshadeExaggeration * state.terrainStrength)
  );
}

function applyDisputedBorderStyle() {
  if (!map || !map.getLayer('boundary-disputed')) return;
  const p = getPalette();
  const cfg = DISPUTED_BORDER_STYLES[state.disputedBorderStyle] || DISPUTED_BORDER_STYLES.dotted;

  if (state.disputedBorderStyle === 'hidden') {
    map.setLayoutProperty('boundary-disputed', 'visibility', 'none');
    return;
  }

  map.setLayoutProperty('boundary-disputed', 'visibility', 'visible');
  map.setPaintProperty('boundary-disputed', 'line-color', cfg.color || p.boundaryAdmin2);
  map.setPaintProperty('boundary-disputed', 'line-width', [
    'interpolate', ['linear'], ['zoom'],
    5, 1.15 * cfg.widthMul,
    8, 1.75 * cfg.widthMul,
    11, 2.2 * cfg.widthMul
  ]);
  if (state.disputedBorderStyle === 'solid') {
    map.setPaintProperty('boundary-disputed', 'line-dasharray', [1, 0]);
  } else {
    map.setPaintProperty('boundary-disputed', 'line-dasharray', cfg.dash);
  }
}

function applyPalette(paletteId) {
  state.paletteId = paletteId;
  const p = getPalette();

  document.querySelectorAll('.style-card').forEach((card) => {
    card.setAttribute('aria-pressed', card.dataset.palette === paletteId ? 'true' : 'false');
  });

  state.fontFamily = p.defaultFont;
  el('font-select').value = p.defaultFont;
  state.paperOpacity = p.paperOpacity;
  el('paper-opacity').value = Math.round(p.paperOpacity * 100);
  el('paper-opacity-val').textContent = `${Math.round(p.paperOpacity * 100)}%`;

  state.showTerrain = Boolean(p.defaultTerrainOn);
  el('toggle-terrain').checked = state.showTerrain;
  state.showGrid = Boolean(p.defaultGridOn);
  el('toggle-grid').checked = state.showGrid;
  state.gridColor = p.defaultGridColor;
  el('grid-color-select').value = p.defaultGridColor;

  el('artboard').style.background = p.background;
  applyOverlaysUI();

  if (map) {
    const style = buildMapLibreStyle(paletteId, {
      showTerrain: state.showTerrain,
      showRoads: state.showRoads,
      showAdmin4: state.showAdmin4,
      showUrban: state.showUrban,
      terrainStrength: state.terrainStrength,
      disputedBorderStyle: state.disputedBorderStyle
    });
    styleReady = false;
    map.setStyle(style, { diff: false });
  }
}

function applyRegionPreset(regionId) {
  const region = REGION_PRESETS.find((r) => r.id === regionId);
  if (!region) return;
  state.regionId = regionId;
  applyRegionLabels(regionId);
  if (map) {
    map.flyTo({
      center: region.center,
      zoom: region.zoom,
      bearing: region.bearing,
      pitch: region.pitch,
      duration: 550
    });
  }
}

function applyRegionLabels(regionId) {
  const set = new Set(REGION_LABEL_SETS[regionId] || []);
  state.labels.forEach((lbl) => {
    if (lbl.id.startsWith('user-')) return;
    lbl.visible = set.has(lbl.id);
  });
  renderLabels();
  renderLabelList();
}

function syncConditionalControls() {
  const isRelief = state.paletteId === 'parchment-relief' || state.paletteId === 'natural-satellite';
  el('terrain-controls').hidden = !isRelief;
  el('terrain-depth-field').hidden = !isRelief || !state.showTerrain;
  el('disputed-style-field').hidden = state.disputedBorderStyle === 'hidden';
  el('grid-options-group').hidden = !state.showGrid;
  el('inset-pos-field').hidden = !state.showInset;
}

function applyOverlaysUI() {
  const p = getPalette();
  syncConditionalControls();
  el('paper-overlay').style.opacity = String(state.paperOpacity);
  el('grid-canvas').classList.toggle('is-hidden', !state.showGrid);
  el('vignette-overlay').style.background = p.vignetteStrength > 0
    ? `radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 56%, rgba(60,42,20,${p.vignetteStrength}) 100%)`
    : 'none';
  el('fold-overlay').classList.toggle('is-visible', state.showFolds);
  el('atlas-frame').classList.toggle('is-hidden', !state.showFrame);
  el('atlas-frame').style.borderColor = p.frameColor;

  el('compass-rose').classList.toggle('is-hidden', !state.showCompass);

  const inset = el('inset-locator');
  inset.classList.toggle('is-hidden', !state.showInset);
  inset.classList.toggle('pos-left', state.insetPosition === 'left');
  inset.style.borderColor = p.frameColor;

  const scaleEl = el('scale-bar-widget');
  scaleEl.classList.toggle('is-hidden', !state.showScale);
  scaleEl.classList.toggle('pos-right', state.insetPosition === 'left');

  renderGrid();
  renderInset();
  renderLabels();
}

function applyArtboardSize() {
  const stage = el('stage');
  const artboard = el('artboard');
  const preset = ASPECT_PRESETS.find((a) => a.id === state.aspectId) || ASPECT_PRESETS[0];

  stage.classList.toggle('mode-free', !preset.ratio);

  if (!preset.ratio) {
    artboard.style.width = '100%';
    artboard.style.height = '100%';
  } else {
    const pad = window.innerWidth <= 900 ? 16 : 36;
    const maxW = Math.max(200, stage.clientWidth - pad);
    const maxH = Math.max(200, stage.clientHeight - pad);
    let w = maxW;
    let h = w / preset.ratio;
    if (h > maxH) {
      h = maxH;
      w = h * preset.ratio;
    }
    artboard.style.width = `${Math.round(w)}px`;
    artboard.style.height = `${Math.round(h)}px`;
  }

  if (map) {
    requestAnimationFrame(() => {
      map.resize();
      renderGrid();
      renderLabels();
      renderInset();
      renderScaleBar();
    });
  }
}

function renderGrid() {
  const canvas = el('grid-canvas');
  if (!canvas || !map || !state.showGrid) return;

  const rect = el('artboard').getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));

  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  drawCoordinateGrid(
    ctx,
    w,
    h,
    map,
    {
      colorId: state.gridColor,
      step: state.gridStep,
      showLabels: state.showGridLabels
    },
    1
  );
}

function renderInset() {
  if (!map || !state.showInset) return;
  const canvas = el('inset-canvas');
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  drawInsetLocator(ctx, 0, 0, canvas.width, canvas.height, map.getBounds(), getPalette(), state.fontFamily);
}

function renderCompass() {
  if (!map) return;
  const svg = el('compass-rose')?.querySelector('svg');
  if (!svg) return;
  svg.style.transform = `rotate(${-map.getBearing()}deg)`;
}

function renderScaleBar() {
  if (!map || !state.showScale) return;
  const sb = computeScaleBar(map);
  el('scale-km-label').textContent = `${sb.km} km`;
  el('scale-bar-line').style.width = `${sb.px}px`;
}

function renderLabels() {
  if (!map) return;
  const layer = el('label-layer');
  const p = getPalette();
  const w = map.getCanvas().clientWidth;
  const h = map.getCanvas().clientHeight;
  const fontMeta = MAP_FONTS.find((f) => f.id === state.fontFamily);
  const selectedId = state.selectedLabelId;

  layer.innerHTML = '';

  const visibleLabels = [];
  const hiddenLabels = [];

  state.labels.forEach((lbl) => {
    const pt = map.project([lbl.lng, lbl.lat]);
    if (pt.x < -80 || pt.y < -80 || pt.x > w + 80 || pt.y > h + 80) return;
    if (!lbl.visible) {
      hiddenLabels.push({ lbl, pt });
    } else {
      visibleLabels.push({ lbl, pt });
    }
  });

  // Render hidden-label hitboxes unchanged (never participate in collision)
  hiddenLabels.forEach(({ lbl, pt }) => {
    const node = document.createElement('div');
    node.className = 'map-label-node';
    node.style.left = `${pt.x}px`;
    node.style.top = `${pt.y}px`;
    const labelWeight = lbl.type === 'water' ? 400 : (fontMeta?.weight || 700);
    node.style.fontFamily = `"${state.fontFamily}", "Amiri", "Noto Naskh Arabic", sans-serif`;
    node.style.fontWeight = String(labelWeight);
    node.classList.add('is-hidden-hitbox');
    node.title = `Hidden: ${lbl.text.replace(/\n/g, ' ')} (click to show)`;
    node.setAttribute('aria-label', `Show hidden label ${lbl.text.replace(/\n/g, ' ')}`);
    const ghost = document.createElement('span');
    ghost.className = 'hitbox-ghost';
    ghost.textContent = lbl.text.replace(/\n/g, ' ');
    node.appendChild(ghost);
    attachHiddenHitboxHandlers(node, lbl);
    layer.appendChild(node);
  });

  // Sort visible labels by priority descending (tie-break: selected label first)
  visibleLabels.sort((a, b) => {
    const diff = getLabelPriority(b.lbl) - getLabelPriority(a.lbl);
    if (diff !== 0) return diff;
    if (a.lbl.id === selectedId) return -1;
    if (b.lbl.id === selectedId) return 1;
    return 0;
  });

  // Append all visible nodes in priority order before measuring to avoid layout thrashing
  const candidateNodes = visibleLabels.map(({ lbl, pt }) => {
    const node = document.createElement('div');
    node.className = 'map-label-node';
    node.style.left = `${pt.x}px`;
    node.style.top = `${pt.y}px`;
    const labelWeight = lbl.type === 'water' ? 400 : (fontMeta?.weight || 700);
    node.style.fontFamily = `"${state.fontFamily}", "Amiri", "Noto Naskh Arabic", sans-serif`;
    node.style.fontWeight = String(labelWeight);

    if (lbl.id === selectedId) node.classList.add('is-selected');
    node.dataset.type = lbl.type;
    node.style.fontSize = `${lbl.size}px`;
    node.style.color = p.labelColors[lbl.type] || p.labelColors.custom;
    node.style.textShadow = `0 0 3px ${p.haloColor}, 0 0 6px ${p.haloColor}, 1px 0 2px ${p.haloColor}, -1px 0 2px ${p.haloColor}`;
    node.title = 'Left-click to hide | Right-click to edit';

    if (lbl.type === 'city') {
      node.innerHTML = `<span></span><span class="city-dot" aria-hidden="true"></span>`;
      node.firstChild.textContent = lbl.text;
    } else if (lbl.type === 'peak') {
      node.innerHTML = `<span class="peak-tri" aria-hidden="true"></span><span></span>`;
      node.lastChild.textContent = lbl.text;
    } else {
      node.textContent = lbl.text;
    }

    attachLabelDrag(node, lbl);
    layer.appendChild(node);
    return node;
  });

  // Measure bounding boxes and remove colliding lower-priority labels (6px margin)
  const acceptedBoxes = [];
  const collisionPad = 6;
  const toRemove = [];

  for (const node of candidateNodes) {
    const rect = node.getBoundingClientRect();
    const box = {
      left: rect.left,
      top: rect.top,
      right: rect.right,
      bottom: rect.bottom
    };
    if (acceptedBoxes.some((accepted) => boxesOverlap(box, accepted, collisionPad))) {
      toRemove.push(node);
    } else {
      acceptedBoxes.push(box);
    }
  }

  for (const node of toRemove) {
    node.remove();
  }
}

function attachHiddenHitboxHandlers(node, lbl) {
  const show = (e) => {
    e.preventDefault();
    e.stopPropagation();
    lbl.visible = true;
    renderLabels();
    renderLabelList();
  };
  node.addEventListener('click', show);
  node.addEventListener('contextmenu', show);
}

function attachLabelDrag(node, lbl) {
  node.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    state.selectedLabelId = lbl.id;
    syncLabelEditor();
    renderLabels();
    renderLabelList();
    document.querySelector('.tab-btn[data-tab="labels"]').click();
  });

  node.addEventListener('click', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    lbl.visible = false;
    if (state.selectedLabelId === lbl.id) {
      state.selectedLabelId = null;
      syncLabelEditor();
    }
    renderLabels();
    renderLabelList();
  });
}

function syncLabelEditor() {
  const lbl = getSelectedLabel();
  const editor = el('label-editor');
  if (!lbl) {
    editor.hidden = true;
    return;
  }
  editor.hidden = false;
  el('edit-label-text').value = lbl.text;
  el('edit-label-type').value = lbl.type;
  el('edit-label-size').value = lbl.size;
  el('edit-label-size-val').textContent = `${lbl.size}px`;
}

function renderLabelList() {
  const list = el('label-list');
  list.innerHTML = '';

  state.labels.forEach((lbl) => {
    const row = document.createElement('div');
    row.className = 'label-item';
    if (lbl.id === state.selectedLabelId) row.classList.add('is-selected');

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = lbl.visible;
    cb.setAttribute('aria-label', `Show ${lbl.text}`);
    cb.addEventListener('change', () => {
      lbl.visible = cb.checked;
      renderLabels();
    });

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'label-item-text';
    btn.textContent = lbl.text.replace(/\n/g, ' ');
    btn.addEventListener('click', () => {
      state.selectedLabelId = lbl.id;
      syncLabelEditor();
      renderLabels();
      renderLabelList();
      if (map && lbl.visible) {
        map.easeTo({ center: [lbl.lng, lbl.lat], duration: 350 });
      }
    });

    const tag = document.createElement('span');
    tag.className = 'label-type-tag';
    tag.textContent = lbl.type;

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'label-icon-btn';
    del.setAttribute('aria-label', `Remove ${lbl.text}`);
    del.textContent = '×';
    del.addEventListener('click', () => {
      state.labels = state.labels.filter((item) => item.id !== lbl.id);
      if (state.selectedLabelId === lbl.id) {
        state.selectedLabelId = null;
        syncLabelEditor();
      }
      renderLabels();
      renderLabelList();
    });

    row.append(cb, btn, tag, del);
    list.appendChild(row);
  });
}

// Custom vector overlays (Natural Earth Golan lines + user lines, zones, GeoJSON)
function ensureCustomSourcesAndLayers() {
  if (!map) return;

  const p = getPalette();

  // Official Natural Earth 10m Golan 1923 line & 1974 UNDOF Buffer Zone
  if (!map.getSource('ne-golan-1923')) {
    map.addSource('ne-golan-1923', { type: 'geojson', data: GOLAN_1923_LINE });
  }
  if (!map.getSource('ne-undof-zone')) {
    map.addSource('ne-undof-zone', { type: 'geojson', data: GOLAN_UNDOF_ZONE });
  }
  if (!map.getSource('ne-undof-alpha')) {
    map.addSource('ne-undof-alpha', { type: 'geojson', data: GOLAN_1974_ALPHA });
  }
  if (!map.getSource('ne-undof-bravo')) {
    map.addSource('ne-undof-bravo', { type: 'geojson', data: GOLAN_1974_BRAVO });
  }

  if (!map.getLayer('ne-undof-zone-fill')) {
    map.addLayer({
      id: 'ne-undof-zone-fill',
      type: 'fill',
      source: 'ne-undof-zone',
      layout: { visibility: state.showUndofZone ? 'visible' : 'none' },
      paint: {
        'fill-color': '#5F849E',
        'fill-opacity': 0.34
      }
    });
  } else {
    map.setLayoutProperty('ne-undof-zone-fill', 'visibility', state.showUndofZone ? 'visible' : 'none');
  }

  if (!map.getLayer('ne-undof-alpha-line')) {
    map.addLayer({
      id: 'ne-undof-alpha-line',
      type: 'line',
      source: 'ne-undof-alpha',
      layout: { visibility: state.showUndofZone ? 'visible' : 'none', 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#3B5C73',
        'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.9, 8, 1.4, 11, 1.8],
        'line-dasharray': [3, 2]
      }
    });
  } else {
    map.setLayoutProperty('ne-undof-alpha-line', 'visibility', state.showUndofZone ? 'visible' : 'none');
  }

  if (!map.getLayer('ne-undof-bravo-line')) {
    map.addLayer({
      id: 'ne-undof-bravo-line',
      type: 'line',
      source: 'ne-undof-bravo',
      layout: { visibility: state.showUndofZone ? 'visible' : 'none', 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#3B5C73',
        'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.9, 8, 1.4, 11, 1.8],
        'line-dasharray': [3, 2]
      }
    });
  } else {
    map.setLayoutProperty('ne-undof-bravo-line', 'visibility', state.showUndofZone ? 'visible' : 'none');
  }

  if (!map.getLayer('ne-golan-1923-line')) {
    map.addLayer({
      id: 'ne-golan-1923-line',
      type: 'line',
      source: 'ne-golan-1923',
      layout: { visibility: state.showGolan1923 ? 'visible' : 'none', 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': p.boundaryAdmin2,
        'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.05, 8, 1.55, 11, 2.0],
        'line-opacity': 0.92
      }
    });
  } else {
    map.setLayoutProperty('ne-golan-1923-line', 'visibility', state.showGolan1923 ? 'visible' : 'none');
    map.setPaintProperty('ne-golan-1923-line', 'line-color', p.boundaryAdmin2);
  }

  if (!map.getSource('custom-overlays')) {
    map.addSource('custom-overlays', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] }
    });
  }

  if (!map.getSource('draft-overlay')) {
    map.addSource('draft-overlay', {
      type: 'geojson',
      data: { type: 'FeatureCollection', features: [] }
    });
  }

  if (!map.getLayer('custom-zones-fill')) {
    map.addLayer({
      id: 'custom-zones-fill',
      type: 'fill',
      source: 'custom-overlays',
      filter: ['in', ['geometry-type'], ['literal', ['Polygon', 'MultiPolygon']]],
      paint: {
        'fill-color': ['coalesce', ['get', '_fill'], '#5F849E'],
        'fill-opacity': ['coalesce', ['get', '_opacity'], 0.34]
      }
    });
  }

  if (!map.getLayer('custom-zones-stroke')) {
    map.addLayer({
      id: 'custom-zones-stroke',
      type: 'line',
      source: 'custom-overlays',
      filter: [
        'all',
        ['in', ['geometry-type'], ['literal', ['Polygon', 'MultiPolygon']]],
        ['==', ['coalesce', ['get', '_dashKey'], 'solid'], 'solid']
      ],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['coalesce', ['get', '_stroke'], '#3B5C73'],
        'line-width': ['coalesce', ['get', '_strokeWidth'], 1.8]
      }
    });
  }

  if (!map.getLayer('custom-zones-stroke-dotted')) {
    map.addLayer({
      id: 'custom-zones-stroke-dotted',
      type: 'line',
      source: 'custom-overlays',
      filter: [
        'all',
        ['in', ['geometry-type'], ['literal', ['Polygon', 'MultiPolygon']]],
        ['==', ['get', '_dashKey'], 'dotted']
      ],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['coalesce', ['get', '_stroke'], '#3B5C73'],
        'line-width': ['coalesce', ['get', '_strokeWidth'], 1.8],
        'line-dasharray': [1.2, 2.2]
      }
    });
  }

  if (!map.getLayer('custom-zones-stroke-dashed')) {
    map.addLayer({
      id: 'custom-zones-stroke-dashed',
      type: 'line',
      source: 'custom-overlays',
      filter: [
        'all',
        ['in', ['geometry-type'], ['literal', ['Polygon', 'MultiPolygon']]],
        ['==', ['get', '_dashKey'], 'dashed']
      ],
      layout: { 'line-cap': 'butt', 'line-join': 'round' },
      paint: {
        'line-color': ['coalesce', ['get', '_stroke'], '#3B5C73'],
        'line-width': ['coalesce', ['get', '_strokeWidth'], 1.8],
        'line-dasharray': [5, 3]
      }
    });
  }

  if (!map.getLayer('custom-lines-casing')) {
    map.addLayer({
      id: 'custom-lines-casing',
      type: 'line',
      source: 'custom-overlays',
      filter: ['all', ['in', ['geometry-type'], ['literal', ['LineString', 'MultiLineString']]], ['has', '_casing']],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['coalesce', ['get', '_casing'], '#2D241B'],
        'line-width': ['+', ['coalesce', ['get', '_width'], 3], 2.4],
        'line-opacity': 0.85
      }
    });
  }

  if (!map.getLayer('custom-lines-main')) {
    map.addLayer({
      id: 'custom-lines-main',
      type: 'line',
      source: 'custom-overlays',
      filter: [
        'all',
        ['in', ['geometry-type'], ['literal', ['LineString', 'MultiLineString']]],
        ['==', ['coalesce', ['get', '_dashKey'], 'solid'], 'solid']
      ],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['coalesce', ['get', '_color'], '#C98A32'],
        'line-width': ['coalesce', ['get', '_width'], 3.2]
      }
    });
  }

  if (!map.getLayer('custom-lines-dotted')) {
    map.addLayer({
      id: 'custom-lines-dotted',
      type: 'line',
      source: 'custom-overlays',
      filter: [
        'all',
        ['in', ['geometry-type'], ['literal', ['LineString', 'MultiLineString']]],
        ['==', ['get', '_dashKey'], 'dotted']
      ],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['coalesce', ['get', '_color'], '#2D2720'],
        'line-width': ['coalesce', ['get', '_width'], 2.4],
        'line-dasharray': [1.2, 2.2]
      }
    });
  }

  if (!map.getLayer('custom-lines-dashed')) {
    map.addLayer({
      id: 'custom-lines-dashed',
      type: 'line',
      source: 'custom-overlays',
      filter: [
        'all',
        ['in', ['geometry-type'], ['literal', ['LineString', 'MultiLineString']]],
        ['==', ['get', '_dashKey'], 'dashed']
      ],
      layout: { 'line-cap': 'butt', 'line-join': 'round' },
      paint: {
        'line-color': ['coalesce', ['get', '_color'], '#A8382B'],
        'line-width': ['coalesce', ['get', '_width'], 2.6],
        'line-dasharray': [5, 3]
      }
    });
  }

  if (!map.getLayer('draft-zone-fill')) {
    map.addLayer({
      id: 'draft-zone-fill',
      type: 'fill',
      source: 'draft-overlay',
      filter: ['==', ['geometry-type'], 'Polygon'],
      paint: {
        'fill-color': '#A95F22',
        'fill-opacity': 0.20
      }
    });
  }

  if (!map.getLayer('draft-line')) {
    map.addLayer({
      id: 'draft-line',
      type: 'line',
      source: 'draft-overlay',
      filter: ['==', ['geometry-type'], 'LineString'],
      paint: {
        'line-color': '#A95F22',
        'line-width': 2.5,
        'line-dasharray': [3, 2]
      }
    });
  }

  if (!map.getLayer('draft-points')) {
    map.addLayer({
      id: 'draft-points',
      type: 'circle',
      source: 'draft-overlay',
      filter: ['==', ['geometry-type'], 'Point'],
      paint: {
        'circle-radius': 5,
        'circle-color': '#FAF6ED',
        'circle-stroke-color': '#A95F22',
        'circle-stroke-width': 2.2
      }
    });
  }

  applyDraftPreviewStyle();
}

function applyDraftPreviewStyle() {
  if (!map) return;
  const lineStyle = getSelectedLineStyle();
  const zoneStyle = ZONE_STYLES[el('draw-zone-style')?.value] || ZONE_STYLES['buffer-slate'];

  if (map.getLayer('draft-line')) {
    map.setPaintProperty('draft-line', 'line-color', lineStyle.color);
    map.setPaintProperty('draft-line', 'line-width', lineStyle.width);
    map.setPaintProperty('draft-line', 'line-dasharray', lineStyle.dash);
  }
  if (map.getLayer('draft-points')) {
    map.setPaintProperty('draft-points', 'circle-stroke-color', lineStyle.color);
  }
  if (map.getLayer('draft-zone-fill')) {
    map.setPaintProperty('draft-zone-fill', 'fill-color', zoneStyle.fill);
    map.setPaintProperty('draft-zone-fill', 'fill-opacity', zoneStyle.opacity);
  }
}

function getLineDashKey(dash) {
  if (!Array.isArray(dash) || dash.length === 0) return 'solid';
  return dash[0] <= 2.5 ? 'dotted' : 'dashed';
}

function updateDraftSource() {
  if (!map) return;
  if (!map.getSource('draft-overlay') && styleReady) {
    ensureCustomSourcesAndLayers();
  }
  const source = map.getSource('draft-overlay');
  if (!source) return;

  const features = state.draftCoords.map((c) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: c },
    properties: {}
  }));
  if (state.interactionMode === 'draw-zone' && state.draftCoords.length >= 3) {
    const closed = [...state.draftCoords, state.draftCoords[0]];
    features.push({
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [closed] },
      properties: {}
    });
    features.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: closed },
      properties: {}
    });
  } else if (state.draftCoords.length >= 2) {
    features.push({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: state.draftCoords },
      properties: {}
    });
  }
  source.setData({ type: 'FeatureCollection', features });
  updateModeBannerCount();
}

function finishDrawing() {
  const mode = state.interactionMode;
  const coords = [...state.draftCoords];
  if (mode === 'draw-line') {
    if (coords.length < 2) {
      showToast('Click at least 2 points to finish a line.', true);
      return;
    }
    const st = getSelectedLineStyle();
    const props = {
      _color: st.color,
      _width: st.width,
      _dashKey: st.dashKey
    };
    state.overlays.push({
      id: `ov-${Date.now()}`,
      name: `${st.label} line`,
      kind: 'line',
      swatch: st.color,
      geojson: {
        type: 'FeatureCollection',
        features: [{
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: coords },
          properties: props
        }]
      }
    });
  } else if (mode === 'draw-zone') {
    if (coords.length < 3) {
      showToast('Click at least 3 corners to finish a zone.', true);
      return;
    }
    const closed = [...coords, coords[0]];
    const styleKey = el('draw-zone-style').value;
    const st = ZONE_STYLES[styleKey] || ZONE_STYLES['buffer-slate'];
    const lineStyle = getSelectedLineStyle();
    state.overlays.push({
      id: `ov-${Date.now()}`,
      name: `${st.label}`,
      kind: 'zone',
      swatch: st.fill,
      geojson: {
        type: 'FeatureCollection',
        features: [{
          type: 'Feature',
          geometry: { type: 'Polygon', coordinates: [closed] },
          properties: {
            _fill: st.fill,
            _opacity: st.opacity,
            _stroke: lineStyle.color,
            _strokeWidth: lineStyle.width,
            _dashKey: lineStyle.dashKey
          }
        }]
      }
    });
  }

  setMode(null);
  syncCustomOverlaysToMap();
  renderOverlayList();
  showToast('Added custom overlay to map.');
}

function importGeoJsonText(rawText, name) {
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch (err) {
    showToast('Invalid JSON format. Check your GeoJSON and try again.', true);
    return;
  }

  let features = [];
  if (parsed.type === 'FeatureCollection' && Array.isArray(parsed.features)) {
    features = parsed.features;
  } else if (parsed.type === 'Feature') {
    features = [parsed];
  } else if (parsed.type && parsed.coordinates) {
    features = [{ type: 'Feature', geometry: parsed, properties: {} }];
  } else {
    showToast('Unsupported GeoJSON structure.', true);
    return;
  }

  const lineStyle = getSelectedLineStyle();
  const zoneStyle = ZONE_STYLES[el('draw-zone-style').value] || ZONE_STYLES['buffer-slate'];

  const styledFeatures = features.map((f) => {
    const props = {
      ...(f.properties || {}),
      _color: f.properties?._color || lineStyle.color,
      _width: f.properties?._width || lineStyle.width,
      _dashKey: f.properties?._dashKey || lineStyle.dashKey,
      _fill: f.properties?._fill || zoneStyle.fill,
      _opacity: f.properties?._opacity ?? zoneStyle.opacity,
      _stroke: f.properties?._stroke || lineStyle.color,
      _strokeWidth: f.properties?._strokeWidth || lineStyle.width
    };
    const casing = f.properties?._casing;
    if (casing) props._casing = casing;
    else delete props._casing;
    return { ...f, properties: props };
  });

  state.overlays.push({
    id: `ov-${Date.now()}`,
    name,
    kind: 'geojson',
    swatch: lineStyle.color,
    geojson: { type: 'FeatureCollection', features: styledFeatures }
  });

  syncCustomOverlaysToMap();
  renderOverlayList();
  showToast(`Imported "${name}" (${styledFeatures.length} feature${styledFeatures.length === 1 ? '' : 's'}).`);
}

function syncCustomOverlaysToMap() {
  if (!map || !map.getSource('custom-overlays')) return;
  const allFeatures = state.overlays.flatMap((ov) => ov.geojson.features || []);
  map.getSource('custom-overlays').setData({
    type: 'FeatureCollection',
    features: allFeatures
  });
}

function renderOverlayList() {
  const list = el('overlay-list');
  list.innerHTML = '';

  if (state.overlays.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No custom lines or zones yet. Draw one above or import verified GeoJSON.';
    list.appendChild(empty);
    return;
  }

  state.overlays.forEach((ov) => {
    const row = document.createElement('div');
    row.className = 'feature-item';

    const swatch = document.createElement('span');
    swatch.className = 'feature-swatch';
    swatch.style.background = ov.swatch;

    const name = document.createElement('span');
    name.className = 'feature-name';
    name.textContent = ov.name;

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'label-icon-btn';
    del.textContent = '×';
    del.setAttribute('aria-label', `Remove ${ov.name}`);
    del.addEventListener('click', () => {
      state.overlays = state.overlays.filter((x) => x.id !== ov.id);
      syncCustomOverlaysToMap();
      renderOverlayList();
    });

    row.append(swatch, name, del);
    list.appendChild(row);
  });
}

// Export Modal
function openExportModal() {
  updateExportSizePreview();
  el('export-modal').classList.remove('is-hidden');
}

function closeExportModal() {
  el('export-modal').classList.add('is-hidden');
}

function updateExportSizePreview() {
  if (!map) return;
  const w = Math.round(map.getCanvas().clientWidth * state.exportScale);
  const h = Math.round(map.getCanvas().clientHeight * state.exportScale);
  el('export-size-preview').textContent = `Output dimensions: ${w} x ${h} px PNG`;
}

async function runExport() {
  const btn = el('export-confirm-btn');
  btn.disabled = true;
  btn.textContent = 'Exporting...';
  try {
    const includeCredit = el('export-include-credit').checked;
    const filename = `levant-map-${state.regionId}-${state.paletteId}-${state.exportScale}x.png`;
    const result = await exportMapToPNG({
      map,
      state,
      palette: getPalette(),
      scale: state.exportScale,
      includeCredit,
      filename
    });
    closeExportModal();
    showToast(`Saved ${result.width} x ${result.height} PNG.`);
  } catch (err) {
    showToast(`Export failed: ${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Download PNG';
  }
}

// Initialize MapLibre
function initMap() {
  if (typeof window.maplibregl === 'undefined') {
    setTimeout(initMap, 80);
    return;
  }

  const startRegion = REGION_PRESETS.find((r) => r.id === state.regionId) || REGION_PRESETS[0];

  map = new window.maplibregl.Map({
    container: 'map',
    style: buildMapLibreStyle(state.paletteId, {
      showTerrain: state.showTerrain,
      showRoads: state.showRoads,
      showAdmin4: state.showAdmin4,
      showUrban: state.showUrban,
      terrainStrength: state.terrainStrength,
      disputedBorderStyle: state.disputedBorderStyle
    }),
    center: startRegion.center,
    zoom: startRegion.zoom,
    attributionControl: false,
    preserveDrawingBuffer: true
  });

  map.addControl(new window.maplibregl.NavigationControl({ showCompass: false }), 'top-right');

  map.on('style.load', () => {
    styleReady = true;
    ensureCustomSourcesAndLayers();
    syncCustomOverlaysToMap();
    updateDraftSource();
    renderGrid();
    renderLabels();
    renderInset();
  });

  map.on('load', () => {
    styleReady = true;
    el('loading-banner').classList.add('is-hidden');
    ensureCustomSourcesAndLayers();
    syncCustomOverlaysToMap();
    updateDraftSource();
    renderGrid();
    renderLabels();
    renderInset();
    renderScaleBar();
    renderCompass();
  });

  map.on('error', (e) => {
    if (e && e.error && String(e.error).includes('tile')) {
      el('loading-banner').textContent = 'Some map tiles failed to load. Check your connection.';
    }
  });

  map.on('move', () => {
    renderGrid();
    renderLabels();
    renderInset();
    renderScaleBar();
    renderCompass();
  });

  map.on('rotate', () => {
    renderCompass();
  });

  map.on('resize', () => {
    renderGrid();
    renderLabels();
    renderInset();
    renderScaleBar();
  });

  map.on('click', (e) => {
    if (!state.interactionMode) return;

    if (state.interactionMode === 'add-label') {
      const newLabel = {
        id: `user-${Date.now()}`,
        text: 'تسمية جديدة',
        lng: e.lngLat.lng,
        lat: e.lngLat.lat,
        type: 'city',
        size: 13,
        visible: true
      };
      state.labels.push(newLabel);
      state.selectedLabelId = newLabel.id;
      setMode(null);
      syncLabelEditor();
      renderLabels();
      renderLabelList();
      el('edit-label-text').focus();
      el('edit-label-text').select();
      return;
    }

    if (state.interactionMode === 'draw-line' || state.interactionMode === 'draw-zone') {
      state.draftCoords.push([e.lngLat.lng, e.lngLat.lat]);
      updateDraftSource();
    }
  });

  resizeObserver = new ResizeObserver(() => applyArtboardSize());
  resizeObserver.observe(el('stage'));
  applyArtboardSize();
}

initControls();
initMap();

