// Levant Map Studio — Main Application Controller
import {
  REGION_PRESETS,
  MAP_FONTS,
  LABEL_CATEGORIES,
  LABEL_WEIGHT_OPTIONS,
  DEFAULT_LABEL_STYLES,
  getLabelCategory,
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
  normalizeHex,
  darkenHex,
  createCartographicColorPicker
} from './color-picker.js';

import {
  getPaperTextureDataUrl,
  drawCoordinateGrid,
  drawInsetLocator,
  computeScaleBar,
  buildExportAttribution,
  downloadTextFile,
  exportMapToPNG,
  exportMapToPDF,
  getLabelPriority,
  resolveLabelStyle,
  boxesOverlap,
  hexToRgba
} from './utils.js?v=35';

const STORAGE_KEY = 'levant_map_studio_state_v1';
const STORAGE_VERSION = 1;
const FIVE_YEARS_MS = 5 * 365 * 24 * 60 * 60 * 1000;
const SAVE_DEBOUNCE_MS = 150;

// Single source of truth for persisted `state` keys.
// Future settings can be added here and will automatically load/save via saveSettings().
const PERSISTED_KEYS = [
  // Topbar
  'regionId',
  'aspectId',
  // Style tab
  'paletteId',
  'fontFamily',
  'labelScale',
  'labelGlobalBold',
  'labelGlobalItalic',
  'labelHaloEnabled',
  'labelHaloColor',
  'labelHaloStrength',
  'labelStyles',
  'paperOpacity',
  'showTerrain',
  'terrainStrength',
  'showFolds',
  // Lines tab
  'disputedBorderStyle',
  'lastDisputedStyle',
  'disputedBorderColor',
  'showGolan1923',
  'golan1923Color',
  'showUndofZone',
  'undofZoneColor',
  'showAdmin4',
  'admin4Color',
  'showGrid',
  'gridColor',
  'gridColorCustom',
  'gridStep',
  'showGridLabels',
  'showRivers',
  'riversColor',
  'showRoads',
  'roadsColor',
  'showUrban',
  'urbanColor',
  'showFrame',
  'frameColor',
  'showInset',
  'insetPosition',
  'insetAccentColor',
  'showCompass',
  'compassColor',
  'showScale',
  'scaleBarColor',
  // Draw tab
  'drawLinePattern',
  'drawLineColor',
  'customLineColor',
  'drawZoneStyle',
  'customZoneColor',
  'zoneOpacity',
  'overlays',
  // Labels
  'labels',
  'showCityDots',
  'villageSplitMigrated',
  'labelHierarchyMigrated',
  'labelHierarchyVersion',

  // Export modal
  'exportScale',
  // Map viewport
  'center',
  'zoom',
  'bearing',
  'pitch',
  // Reserved for upcoming features
  'savedColors',
  'savedShapes'
];

const VALID_LABEL_TYPES = new Set(['country', 'region', 'water', 'city', 'village', 'peak', 'custom']);
const VALID_LABEL_WEIGHTS = new Set(LABEL_WEIGHT_OPTIONS.map((w) => w.value));

function cloneDefaultLabelStyles() {
  const out = {};
  for (const cat of LABEL_CATEGORIES) {
    out[cat.id] = { ...DEFAULT_LABEL_STYLES[cat.id] };
  }
  return out;
}

const state = {
  regionId: 'golan-south',
  paletteId: 'os-survey',
  aspectId: 'free',
  fontFamily: 'Readex Pro',
  labelScale: 1.0,
  labelGlobalBold: false,
  labelGlobalItalic: false,
  labelHaloEnabled: true,
  labelHaloColor: null,
  labelHaloStrength: 1.0,
  labelStyles: cloneDefaultLabelStyles(),
  paperOpacity: 0.20,
  terrainStrength: 1.0,
  showTerrain: false,
  showRivers: true,
  riversColor: null,
  showRoads: true,
  roadsColor: null,
  showAdmin4: true,
  admin4Color: null,
  showUrban: true,
  urbanColor: null,
  showFolds: false,
  showFrame: true,
  frameColor: null,
  showGrid: true,
  gridColor: 'survey-blue',
  gridColorCustom: null,
  gridStep: 'auto',
  showGridLabels: true,
  disputedBorderStyle: 'dotted',
  lastDisputedStyle: 'dotted',
  disputedBorderColor: null,
  showGolan1923: true,
  golan1923Color: null,
  showUndofZone: false,
  undofZoneColor: null,
  showInset: true,
  insetPosition: 'right',
  insetAccentColor: null,
  showCompass: true,
  compassColor: null,
  showScale: true,
  scaleBarColor: null,
  exportScale: 2,
  exportFormat: 'png',
  exportPdfSourcesPage: true,
  exportDownloadTxt: false,
  exportCustomFilename: '',
  center: null, // [lng, lat]
  zoom: null,
  bearing: 0,
  pitch: 0,
  labels: INITIAL_LABELS.map((l) => ({ ...l })),
  showCityDots: true,
  villageSplitMigrated: true,
  labelHierarchyMigrated: true,
  labelHierarchyVersion: 2,
  selectedLabelId: null,
  interactionMode: null, // null | 'add-label' | 'draw-line' | 'draw-zone'
  draftCoords: [],
  drawLinePattern: 'solid',
  drawLineColor: 'amber',
  customLineColor: '#B56E2D',
  drawZoneStyle: 'buffer-slate',
  customZoneColor: '#5F849E',
  zoneOpacity: 0.34,
  overlays: [], // { id, name, kind: 'line'|'zone'|'geojson', styleKey, geojson }
  savedColors: [],
  savedShapes: [],
  toastTimer: null
};

let map = null;
let resizeObserver = null;
let styleReady = false;
let baseBannerText = '';
let saveTimer = null;
let lineColorPickerCtrl = null;
let zoneColorPickerCtrl = null;
let disputedColorPickerCtrl = null;
let golan1923ColorPickerCtrl = null;
let undofZoneColorPickerCtrl = null;
let admin4ColorPickerCtrl = null;
let gridColorPickerCtrl = null;
let riversColorPickerCtrl = null;
let roadsColorPickerCtrl = null;
let urbanColorPickerCtrl = null;
let frameColorPickerCtrl = null;
let insetColorPickerCtrl = null;
let compassColorPickerCtrl = null;
let scaleColorPickerCtrl = null;
let labelHaloColorPickerCtrl = null;
const labelCategoryColorPickerCtrls = new Map();
let overlayRafId = null;
let overlayNeedsFull = false;
let overlayNeedsCompass = false;
let lastScaleKm = null;
let lastScalePx = null;
let lastCompassBearing = null;
let cachedArtboardW = 0;
let cachedArtboardH = 0;
let cachedGridCanvas = null;
let cachedGridCtx = null;
let cachedInsetCanvas = null;
let cachedInsetCtx = null;
let cachedCompassSvg = null;
let cachedScaleKmLabel = null;
let cachedScaleBarLine = null;
let labelCollisionTimer = null;
let labelCollisionIdleId = null;
let lastCollisionRunAt = 0;
const LABEL_COLLISION_INTERVAL_MS = 100;
const labelNodes = new Map();
let visibleLabelEntries = [];
let hiddenLabelEntries = [];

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

function refreshSavedColorsUI() {
  lineColorPickerCtrl?.refreshSavedColors();
  zoneColorPickerCtrl?.refreshSavedColors();
  disputedColorPickerCtrl?.refreshSavedColors();
  golan1923ColorPickerCtrl?.refreshSavedColors();
  undofZoneColorPickerCtrl?.refreshSavedColors();
  admin4ColorPickerCtrl?.refreshSavedColors();
  gridColorPickerCtrl?.refreshSavedColors();
  riversColorPickerCtrl?.refreshSavedColors();
  roadsColorPickerCtrl?.refreshSavedColors();
  urbanColorPickerCtrl?.refreshSavedColors();
  frameColorPickerCtrl?.refreshSavedColors();
  insetColorPickerCtrl?.refreshSavedColors();
  compassColorPickerCtrl?.refreshSavedColors();
  scaleColorPickerCtrl?.refreshSavedColors();
  labelHaloColorPickerCtrl?.refreshSavedColors();
  labelCategoryColorPickerCtrls.forEach((ctrl) => ctrl?.refreshSavedColors());
}

function mountColorPicker({ container, initialHex, labelPrefix, onChange }) {
  return createCartographicColorPicker({
    container,
    initialHex,
    labelPrefix,
    getSavedColors: () => state.savedColors,
    onSaveColor: (hex) => {
      state.savedColors.push(hex);
      saveSettings();
      refreshSavedColorsUI();
    },
    onRemoveSavedColor: (hex) => {
      state.savedColors = state.savedColors.filter((c) => normalizeHex(c) !== hex);
      saveSettings();
      refreshSavedColorsUI();
    },
    onNotify: (msg, isError) => showToast(msg, isError),
    onChange
  });
}

function getEffectiveBorderColors() {
  const p = getPalette();
  const disputedCfg = DISPUTED_BORDER_STYLES[state.disputedBorderStyle] || DISPUTED_BORDER_STYLES.dotted;
  const undofFill = state.undofZoneColor || '#5F849E';
  const gridPreset = GRID_COLORS[state.gridColor] || GRID_COLORS['survey-blue'];
  return {
    disputed: state.disputedBorderColor || disputedCfg.color || p.boundaryAdmin2,
    golan1923: state.golan1923Color || p.boundaryAdmin2,
    undofFill,
    undofLine: state.undofZoneColor ? darkenHex(state.undofZoneColor, 0.28) : '#3B5C73',
    admin4: state.admin4Color || p.boundaryAdmin4,
    grid: state.gridColorCustom || gridPreset.hex || '#5494B2',
    rivers: state.riversColor || p.waterLine,
    roadsMajor: state.roadsColor || p.roadMajor,
    roadsMinor: state.roadsColor || p.roadMinor,
    urban: state.urbanColor || p.urban,
    frame: state.frameColor || p.frameColor,
    inset: state.insetAccentColor || p.insetHighlight,
    compass: state.compassColor || p.frameColor,
    scale: state.scaleBarColor || '#2D241B'
  };
}

function applyBorderColors() {
  if (!map) return;
  const colors = getEffectiveBorderColors();
  applyDisputedBorderStyle();
  if (map.getLayer('ne-golan-1923-line')) {
    map.setPaintProperty('ne-golan-1923-line', 'line-color', colors.golan1923);
  }
  if (map.getLayer('ne-undof-zone-fill')) {
    map.setPaintProperty('ne-undof-zone-fill', 'fill-color', colors.undofFill);
  }
  if (map.getLayer('ne-undof-alpha-line')) {
    map.setPaintProperty('ne-undof-alpha-line', 'line-color', colors.undofLine);
  }
  if (map.getLayer('ne-undof-bravo-line')) {
    map.setPaintProperty('ne-undof-bravo-line', 'line-color', colors.undofLine);
  }
  if (map.getLayer('boundary-admin4')) {
    map.setPaintProperty('boundary-admin4', 'line-color', colors.admin4);
  }
  if (map.getLayer('waterway-rivers')) {
    map.setPaintProperty('waterway-rivers', 'line-color', colors.rivers);
  }
  if (map.getLayer('roads-major')) {
    map.setPaintProperty('roads-major', 'line-color', colors.roadsMajor);
  }
  if (map.getLayer('roads-minor')) {
    map.setPaintProperty('roads-minor', 'line-color', colors.roadsMinor);
  }
  if (map.getLayer('landuse-residential')) {
    map.setPaintProperty('landuse-residential', 'fill-color', colors.urban);
  }
}

function cssColorToHex(cssColor, fallback = '#F5F0E3') {
  const norm = normalizeHex(cssColor);
  if (norm) return norm;
  const m = String(cssColor || '').match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!m) return fallback;
  const toHex = (n) => Math.max(0, Math.min(255, Number(n))).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(m[1])}${toHex(m[2])}${toHex(m[3])}`;
}

function getEffectiveTypographyColors() {
  const p = getPalette();
  const colors = {
    halo: state.labelHaloColor || cssColorToHex(p.haloColor, '#F5F0E3')
  };
  for (const cat of LABEL_CATEGORIES) {
    const catStyle = state.labelStyles[cat.id] || DEFAULT_LABEL_STYLES[cat.id];
    colors[cat.id] = catStyle.color || p.labelColors[cat.id] || p.labelColors.custom || '#28221A';
  }
  return colors;
}

function getAvailableWeightOptions(fontFamily) {
  const fontMeta = MAP_FONTS.find((f) => f.id === fontFamily);
  const allowed = Array.isArray(fontMeta?.weights) && fontMeta.weights.length > 0
    ? new Set(fontMeta.weights.map(String))
    : null;
  return LABEL_WEIGHT_OPTIONS.filter((w) => w.value === 'default' || !allowed || allowed.has(w.value));
}

function formatCategoryScaleLabel(catId, catScale) {
  const multStr = `${catScale.toFixed(2).replace(/\.00$/, '.0')}×`;
  const globalScale = (typeof state.labelScale === 'number' && Number.isFinite(state.labelScale))
    ? state.labelScale
    : 1.0;
  let minPx = Infinity;
  let maxPx = -Infinity;
  for (const lbl of state.labels) {
    if (getLabelCategory(lbl.type) !== catId) continue;
    const baseSize = (typeof lbl.size === 'number' && Number.isFinite(lbl.size)) ? lbl.size : 13;
    const px = Math.round(baseSize * globalScale * catScale);
    if (px < minPx) minPx = px;
    if (px > maxPx) maxPx = px;
  }
  if (!Number.isFinite(minPx)) return multStr;
  const pxStr = minPx === maxPx ? `${minPx}px` : `${minPx}–${maxPx}px`;
  return `${multStr} · ${pxStr}`;
}

function syncTypographyControls() {
  const scaleEl = el('label-global-scale');
  const scaleValEl = el('label-global-scale-val');
  if (scaleEl) scaleEl.value = String(state.labelScale);
  if (scaleValEl) scaleValEl.textContent = `${state.labelScale.toFixed(2).replace(/\.00$/, '.0')}×`;

  if (el('toggle-label-global-bold')) el('toggle-label-global-bold').checked = state.labelGlobalBold;
  if (el('toggle-label-global-italic')) el('toggle-label-global-italic').checked = state.labelGlobalItalic;
  if (el('toggle-label-halo')) el('toggle-label-halo').checked = state.labelHaloEnabled;

  const haloStrEl = el('label-halo-strength');
  const haloStrValEl = el('label-halo-strength-val');
  if (haloStrEl) haloStrEl.value = String(state.labelHaloStrength);
  if (haloStrValEl) haloStrValEl.textContent = `${state.labelHaloStrength.toFixed(2).replace(/\.00$/, '.0')}×`;

  const colors = getEffectiveTypographyColors();
  const haloSwatch = el('label-halo-color-swatch');
  if (haloSwatch) haloSwatch.style.backgroundColor = colors.halo;
  labelHaloColorPickerCtrl?.setHex(colors.halo);

  if (el('label-halo-strength-field')) {
    el('label-halo-strength-field').hidden = !state.labelHaloEnabled;
  }

  const overriddenCategories = LABEL_CATEGORIES
    .filter((cat) => {
      const st = state.labelStyles[cat.id];
      return Boolean(st && st.fontFamily && st.fontFamily !== 'default');
    })
    .map((cat) => cat.label);
  const globalFontWrap = el('global-font-family-wrap');
  if (globalFontWrap) globalFontWrap.hidden = false;
  const overrideNote = el('global-font-override-note');
  if (overrideNote) {
    if (overriddenCategories.length === 0) {
      overrideNote.hidden = true;
      overrideNote.textContent = '';
    } else {
      const verb = overriddenCategories.length === 1 ? 'uses its' : 'use their';
      overrideNote.textContent = `${overriddenCategories.join(', ')} ${verb} own font.`;
      overrideNote.hidden = false;
    }
  }

  for (const cat of LABEL_CATEGORIES) {
    const st = state.labelStyles[cat.id] || DEFAULT_LABEL_STYLES[cat.id];
    const visCb = el(`typo-cat-show-${cat.id}`);
    if (visCb) visCb.checked = st.visible !== false;

    const swatch = el(`typo-cat-swatch-${cat.id}`);
    if (swatch) swatch.style.backgroundColor = colors[cat.id];

    const ctrl = labelCategoryColorPickerCtrls.get(cat.id);
    if (ctrl) ctrl.setHex(colors[cat.id]);

    const catFontVal = (st.fontFamily && st.fontFamily !== 'default') ? st.fontFamily : 'default';
    const fontSel = el(`typo-cat-font-${cat.id}`);
    if (fontSel) fontSel.value = catFontVal;

    const effectiveFont = catFontVal !== 'default' ? catFontVal : state.fontFamily;
    const weightOptions = getAvailableWeightOptions(effectiveFont);
    const allowedWeights = new Set(weightOptions.map((w) => w.value));
    const weightSig = weightOptions.map((w) => w.value).join(',');

    const weightSel = el(`typo-cat-weight-${cat.id}`);
    if (weightSel) {
      if (weightSel.dataset.weightSig !== weightSig) {
        weightSel.innerHTML = weightOptions
          .map((w) => `<option value="${w.value}">${w.label}</option>`)
          .join('');
        weightSel.dataset.weightSig = weightSig;
      }
      const savedWeight = st.weight || 'default';
      weightSel.value = allowedWeights.has(savedWeight) ? savedWeight : 'default';
    }

    const catScaleEl = el(`typo-cat-scale-${cat.id}`);
    const catScaleValEl = el(`typo-cat-scale-val-${cat.id}`);
    if (catScaleEl) catScaleEl.value = String(st.scale);
    if (catScaleValEl) catScaleValEl.textContent = formatCategoryScaleLabel(cat.id, st.scale);

    const italicCb = el(`typo-cat-italic-${cat.id}`);
    if (italicCb) italicCb.checked = Boolean(st.italic);

    const dragCb = el(`typo-cat-drag-${cat.id}`);
    if (dragCb) dragCb.checked = Boolean(st.draggable);

    const dotCb = el(`typo-cat-dot-${cat.id}`);
    if (dotCb) dotCb.checked = Boolean(st.showDot);
  }
}

function initTypographyControls() {
  const closeAllTypoPickers = () => {
    const haloWrap = el('label-halo-color-picker-wrap');
    const haloBtn = el('label-halo-color-btn');
    if (haloWrap) haloWrap.hidden = true;
    if (haloBtn) haloBtn.setAttribute('aria-expanded', 'false');
    for (const cat of LABEL_CATEGORIES) {
      const wrap = el(`typo-cat-picker-wrap-${cat.id}`);
      const btn = el(`typo-cat-color-btn-${cat.id}`);
      if (wrap) wrap.hidden = true;
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  };

  // Global scale
  const globalScaleEl = el('label-global-scale');
  if (globalScaleEl) {
    globalScaleEl.addEventListener('input', () => {
      state.labelScale = Number(globalScaleEl.value);
      const valEl = el('label-global-scale-val');
      if (valEl) valEl.textContent = `${state.labelScale.toFixed(2).replace(/\.00$/, '.0')}×`;
      for (const cat of LABEL_CATEGORIES) {
        const catValEl = el(`typo-cat-scale-val-${cat.id}`);
        if (catValEl) catValEl.textContent = formatCategoryScaleLabel(cat.id, state.labelStyles[cat.id].scale);
      }
      renderLabels();
      saveSettings();
    });
  }

  // Global Bold / Italic toggles
  el('toggle-label-global-bold')?.addEventListener('change', (e) => {
    state.labelGlobalBold = e.target.checked;
    renderLabels();
    saveSettings();
  });

  el('toggle-label-global-italic')?.addEventListener('change', (e) => {
    state.labelGlobalItalic = e.target.checked;
    renderLabels();
    saveSettings();
  });

  // Halo toggle, strength & color picker
  el('toggle-label-halo')?.addEventListener('change', (e) => {
    state.labelHaloEnabled = e.target.checked;
    syncConditionalControls();
    renderLabels();
    saveSettings();
  });

  const haloStrengthEl = el('label-halo-strength');
  if (haloStrengthEl) {
    haloStrengthEl.addEventListener('input', () => {
      state.labelHaloStrength = Number(haloStrengthEl.value);
      const valEl = el('label-halo-strength-val');
      if (valEl) valEl.textContent = `${state.labelHaloStrength.toFixed(2).replace(/\.00$/, '.0')}×`;
      renderLabels();
      saveSettings();
    });
  }

  const haloPickerContainer = el('label-halo-color-picker');
  const haloBtn = el('label-halo-color-btn');
  const haloWrap = el('label-halo-color-picker-wrap');
  const haloReset = el('label-halo-color-reset');
  if (haloPickerContainer) {
    labelHaloColorPickerCtrl = mountColorPicker({
      container: haloPickerContainer,
      initialHex: getEffectiveTypographyColors().halo,
      labelPrefix: 'Text halo',
      onChange: (hex) => {
        state.labelHaloColor = hex;
        syncTypographyControls();
        renderLabels();
        saveSettings();
      }
    });
  }
  haloBtn?.addEventListener('click', () => {
    const opening = haloWrap?.hidden;
    closeAllTypoPickers();
    if (opening && haloWrap) {
      haloWrap.hidden = false;
      haloBtn.setAttribute('aria-expanded', 'true');
      syncTypographyControls();
    }
  });
  haloReset?.addEventListener('click', () => {
    state.labelHaloColor = null;
    syncTypographyControls();
    renderLabels();
    saveSettings();
  });

  // Category controls
  const catList = el('typo-category-list');
  const toggleAllBtn = el('toggle-all-typo-cats-btn');
  if (!catList) return;
  catList.innerHTML = '';
  labelCategoryColorPickerCtrls.clear();

  const updateExpandAllLabel = () => {
    if (!toggleAllBtn) return;
    const bodies = catList.querySelectorAll('.typo-cat-body');
    const allOpen = bodies.length > 0 && Array.from(bodies).every((b) => !b.hidden);
    toggleAllBtn.textContent = allOpen ? 'Collapse all' : 'Expand all';
  };

  toggleAllBtn?.addEventListener('click', () => {
    const bodies = Array.from(catList.querySelectorAll('.typo-cat-body'));
    const allOpen = bodies.every((b) => !b.hidden);
    const shouldOpen = !allOpen;
    bodies.forEach((b) => { b.hidden = !shouldOpen; });
    catList.querySelectorAll('.typo-cat-expand-btn').forEach((btn) => {
      btn.setAttribute('aria-expanded', shouldOpen ? 'true' : 'false');
    });
    updateExpandAllLabel();
  });

  const initialColors = getEffectiveTypographyColors();
  const fontOptionsHtml = [
    '<option value="default">Global default</option>',
    ...MAP_FONTS.map((f) => `<option value="${f.id}">${f.label}</option>`)
  ].join('');

  LABEL_CATEGORIES.forEach((cat) => {
    const st = state.labelStyles[cat.id] || { ...DEFAULT_LABEL_STYLES[cat.id] };
    state.labelStyles[cat.id] = st;
    const catFontVal = (st.fontFamily && st.fontFamily !== 'default') ? st.fontFamily : 'default';
    const effectiveFont = catFontVal !== 'default' ? catFontVal : state.fontFamily;
    const initialWeightOptions = getAvailableWeightOptions(effectiveFont);
    const initialWeightSig = initialWeightOptions.map((w) => w.value).join(',');
    const weightOptionsHtml = initialWeightOptions
      .map((w) => `<option value="${w.value}">${w.label}</option>`)
      .join('');

    const block = document.createElement('div');
    block.className = 'typo-cat-block';

    block.innerHTML = `
      <div class="typo-cat-header">
        <label class="toggle-row" for="typo-cat-show-${cat.id}">
          <span>${cat.label}</span>
          <input id="typo-cat-show-${cat.id}" type="checkbox" ${st.visible !== false ? 'checked' : ''} />
        </label>
        <button id="typo-cat-color-btn-${cat.id}" class="border-color-btn" type="button" aria-expanded="false"
          aria-controls="typo-cat-picker-${cat.id}" aria-label="Change ${cat.label} color"
          title="Change ${cat.label} color">
          <span id="typo-cat-swatch-${cat.id}" class="border-color-swatch" style="background-color: ${initialColors[cat.id]}"></span>
        </button>
        <button id="typo-cat-expand-${cat.id}" class="typo-cat-expand-btn" type="button" aria-expanded="false"
          aria-controls="typo-cat-body-${cat.id}" aria-label="Toggle ${cat.label} typography options" title="More options">▾</button>
      </div>
      <div id="typo-cat-picker-wrap-${cat.id}" class="border-picker-wrap" hidden>
        <div class="border-picker-header">
          <span>${cat.label} color</span>
          <button id="typo-cat-color-reset-${cat.id}" class="label-icon-btn" type="button">Reset</button>
        </div>
        <div id="typo-cat-picker-${cat.id}" class="custom-color-picker" aria-label="${cat.label} color picker"></div>
      </div>
      <div id="typo-cat-body-${cat.id}" class="typo-cat-body" hidden>
        <div class="field">
          <label class="field-label" for="typo-cat-font-${cat.id}">Font family</label>
          <select id="typo-cat-font-${cat.id}" class="select">${fontOptionsHtml}</select>
        </div>
        <div class="row-2">
          <div class="field">
            <label class="field-label" for="typo-cat-weight-${cat.id}">Weight</label>
            <select id="typo-cat-weight-${cat.id}" class="select" data-weight-sig="${initialWeightSig}">${weightOptionsHtml}</select>
          </div>
          <div class="field">
            <label class="field-label" for="typo-cat-scale-${cat.id}">
              <span>Scale</span>
              <span id="typo-cat-scale-val-${cat.id}" class="field-value">1.0×</span>
            </label>
            <input id="typo-cat-scale-${cat.id}" class="range" type="range" min="0.7" max="1.6" step="0.05" value="${st.scale}" />
          </div>
        </div>
        <div class="typo-cat-toggles">
          <label class="toggle-row" for="typo-cat-italic-${cat.id}">
            <span>Italic</span>
            <input id="typo-cat-italic-${cat.id}" type="checkbox" ${st.italic ? 'checked' : ''} />
          </label>
          <label class="toggle-row" for="typo-cat-drag-${cat.id}">
            <span>Draggable</span>
            <input id="typo-cat-drag-${cat.id}" type="checkbox" ${st.draggable ? 'checked' : ''} />
          </label>
          <label class="toggle-row" for="typo-cat-dot-${cat.id}">
            <span>Show dot</span>
            <input id="typo-cat-dot-${cat.id}" type="checkbox" ${st.showDot ? 'checked' : ''} />
          </label>
        </div>
        <div class="typo-cat-footer">
          <button id="typo-cat-reset-${cat.id}" class="label-icon-btn" type="button">Reset ${cat.label}</button>
        </div>
      </div>
    `;
    catList.appendChild(block);

    // Mount color picker reusing existing module
    const pickerEl = el(`typo-cat-picker-${cat.id}`);
    const ctrl = mountColorPicker({
      container: pickerEl,
      initialHex: initialColors[cat.id],
      labelPrefix: cat.label,
      onChange: (hex) => {
        state.labelStyles[cat.id].color = hex;
        syncTypographyControls();
        renderLabels();
        saveSettings();
      }
    });
    labelCategoryColorPickerCtrls.set(cat.id, ctrl);

    // Show toggle
    el(`typo-cat-show-${cat.id}`)?.addEventListener('change', (e) => {
      state.labelStyles[cat.id].visible = e.target.checked;
      renderLabels();
      saveSettings();
    });

    // Color swatch toggle & reset
    const cBtn = el(`typo-cat-color-btn-${cat.id}`);
    const cWrap = el(`typo-cat-picker-wrap-${cat.id}`);
    cBtn?.addEventListener('click', () => {
      const opening = cWrap?.hidden;
      closeAllTypoPickers();
      if (opening && cWrap) {
        cWrap.hidden = false;
        cBtn.setAttribute('aria-expanded', 'true');
        syncTypographyControls();
      }
    });
    el(`typo-cat-color-reset-${cat.id}`)?.addEventListener('click', () => {
      state.labelStyles[cat.id].color = null;
      syncTypographyControls();
      renderLabels();
      saveSettings();
    });

    // Expand / collapse body
    const expandBtn = el(`typo-cat-expand-${cat.id}`);
    const bodyEl = el(`typo-cat-body-${cat.id}`);
    expandBtn?.addEventListener('click', () => {
      const opening = bodyEl?.hidden;
      if (bodyEl) bodyEl.hidden = !opening;
      expandBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
      updateExpandAllLabel();
    });

    // Font family
    el(`typo-cat-font-${cat.id}`)?.addEventListener('change', (e) => {
      const val = e.target.value;
      state.labelStyles[cat.id].fontFamily = val === 'default' ? null : val;
      syncTypographyControls();
      renderLabels();
      saveSettings();
    });

    // Weight
    el(`typo-cat-weight-${cat.id}`)?.addEventListener('change', (e) => {
      state.labelStyles[cat.id].weight = e.target.value;
      renderLabels();
      saveSettings();
    });

    // Scale
    const catScaleEl = el(`typo-cat-scale-${cat.id}`);
    catScaleEl?.addEventListener('input', () => {
      state.labelStyles[cat.id].scale = Number(catScaleEl.value);
      const valEl = el(`typo-cat-scale-val-${cat.id}`);
      if (valEl) valEl.textContent = formatCategoryScaleLabel(cat.id, state.labelStyles[cat.id].scale);
      renderLabels();
      saveSettings();
    });

    // Italic, Draggable & Show dot
    el(`typo-cat-italic-${cat.id}`)?.addEventListener('change', (e) => {
      state.labelStyles[cat.id].italic = e.target.checked;
      renderLabels();
      saveSettings();
    });

    el(`typo-cat-drag-${cat.id}`)?.addEventListener('change', (e) => {
      state.labelStyles[cat.id].draggable = e.target.checked;
      renderLabels();
      saveSettings();
    });

    el(`typo-cat-dot-${cat.id}`)?.addEventListener('change', (e) => {
      state.labelStyles[cat.id].showDot = e.target.checked;
      if (cat.id === 'city') state.showCityDots = e.target.checked;
      renderLabels();
      saveSettings();
    });

    // Reset category to default
    el(`typo-cat-reset-${cat.id}`)?.addEventListener('click', () => {
      state.labelStyles[cat.id] = { ...DEFAULT_LABEL_STYLES[cat.id] };
      if (cat.id === 'city') state.showCityDots = Boolean(state.labelStyles.city.showDot);
      syncTypographyControls();
      renderLabels();
      saveSettings();
    });
  });

  syncTypographyControls();
  updateExpandAllLabel();
}

function syncBorderColorControls() {
  const colors = getEffectiveBorderColors();
  const swatches = [
    ['disputed-color-swatch', colors.disputed],
    ['golan-1923-color-swatch', colors.golan1923],
    ['undof-zone-color-swatch', colors.undofFill],
    ['admin4-color-swatch', colors.admin4],
    ['grid-color-swatch', colors.grid],
    ['rivers-color-swatch', colors.rivers],
    ['roads-color-swatch', colors.roadsMajor],
    ['urban-color-swatch', colors.urban],
    ['frame-color-swatch', colors.frame],
    ['inset-color-swatch', colors.inset],
    ['compass-color-swatch', colors.compass],
    ['scale-color-swatch', colors.scale]
  ];
  swatches.forEach(([id, hex]) => {
    const node = el(id);
    if (node) node.style.backgroundColor = hex;
  });

  disputedColorPickerCtrl?.setHex(colors.disputed);
  golan1923ColorPickerCtrl?.setHex(colors.golan1923);
  undofZoneColorPickerCtrl?.setHex(colors.undofFill);
  admin4ColorPickerCtrl?.setHex(colors.admin4);
  gridColorPickerCtrl?.setHex(colors.grid);
  riversColorPickerCtrl?.setHex(colors.rivers);
  roadsColorPickerCtrl?.setHex(colors.roadsMajor);
  urbanColorPickerCtrl?.setHex(colors.urban);
  frameColorPickerCtrl?.setHex(colors.frame);
  insetColorPickerCtrl?.setHex(colors.inset);
  compassColorPickerCtrl?.setHex(colors.compass);
  scaleColorPickerCtrl?.setHex(colors.scale);
}

function buildPersistedData() {
  const data = {};
  for (const key of PERSISTED_KEYS) {
    data[key] = state[key];
  }
  return data;
}

function writeSettingsToStorage() {
  try {
    const now = Date.now();
    const envelope = {
      version: STORAGE_VERSION,
      savedAt: now,
      expiresAt: now + FIVE_YEARS_MS,
      data: buildPersistedData()
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
  } catch {
    // Ignore quota errors or unavailable storage (e.g., private browsing).
  }
}

function saveSettings(immediate = false) {
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  if (immediate) {
    writeSettingsToStorage();
    return;
  }
  saveTimer = setTimeout(() => {
    saveTimer = null;
    writeSettingsToStorage();
  }, SAVE_DEBOUNCE_MS);
}

function mergeLabels(savedLabels, { migrateVillageSplit = false, migrateHierarchy = false } = {}) {
  const defaults = INITIAL_LABELS.map((l) => ({ ...l }));
  if (!Array.isArray(savedLabels)) return defaults;

  const defaultIds = new Set(defaults.map((l) => l.id));
  const savedById = new Map();

  for (const item of savedLabels) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string') continue;
    savedById.set(item.id, item);
  }

  // Apply overrides to built-in labels while preserving newly added defaults.
  for (const lbl of defaults) {
    const saved = savedById.get(lbl.id);
    if (!saved) continue;
    if (typeof saved.text === 'string') lbl.text = saved.text;
    const isLegacyVillageType = migrateVillageSplit && lbl.type === 'village' && saved.type === 'city';
    if (!isLegacyVillageType && typeof saved.type === 'string' && VALID_LABEL_TYPES.has(saved.type)) {
      lbl.type = saved.type;
    }
    if (typeof saved.size === 'number' && Number.isFinite(saved.size)) {
      const isLegacyVillageSize = migrateHierarchy && lbl.type === 'village' && saved.size === 10;
      const isLegacyCitySize = migrateHierarchy && lbl.type === 'city' && saved.size >= 10 && saved.size <= 14;
      if (!isLegacyVillageSize && !isLegacyCitySize) {
        lbl.size = Math.max(9, Math.min(38, saved.size));
      }
    }
    if (typeof saved.visible === 'boolean') lbl.visible = saved.visible;
    if (typeof saved.lng === 'number' && Number.isFinite(saved.lng)) lbl.lng = saved.lng;
    if (typeof saved.lat === 'number' && Number.isFinite(saved.lat)) lbl.lat = saved.lat;
  }

  // Append user-created labels safely.
  for (const item of savedLabels) {
    if (!item || typeof item !== 'object' || typeof item.id !== 'string') continue;
    if (!item.id.startsWith('user-') || defaultIds.has(item.id)) continue;
    if (typeof item.text !== 'string') continue;
    if (typeof item.lng !== 'number' || !Number.isFinite(item.lng)) continue;
    if (typeof item.lat !== 'number' || !Number.isFinite(item.lat)) continue;

    defaults.push({
      id: item.id,
      text: item.text,
      lng: item.lng,
      lat: item.lat,
      type: (typeof item.type === 'string' && VALID_LABEL_TYPES.has(item.type)) ? item.type : 'custom',
      size: (typeof item.size === 'number' && Number.isFinite(item.size))
        ? Math.max(9, Math.min(38, item.size))
        : 13,
      visible: typeof item.visible === 'boolean' ? item.visible : true
    });
  }

  return defaults;
}

function loadSettings() {
  let raw = null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return false;
  }
  if (!raw) return false;

  let envelope;
  try {
    envelope = JSON.parse(raw);
  } catch {
    return false;
  }

  if (!envelope || typeof envelope !== 'object') return false;
  if (envelope.version !== STORAGE_VERSION) return false;
  if (typeof envelope.expiresAt === 'number' && Date.now() > envelope.expiresAt) {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore removal errors.
    }
    return false;
  }

  const data = envelope.data;
  if (!data || typeof data !== 'object') return false;

  // Topbar
  if (typeof data.regionId === 'string' && REGION_PRESETS.some((r) => r.id === data.regionId)) {
    state.regionId = data.regionId;
  }
  if (typeof data.aspectId === 'string' && ASPECT_PRESETS.some((a) => a.id === data.aspectId)) {
    state.aspectId = data.aspectId;
  }

  // Style tab
  if (typeof data.paletteId === 'string' && STYLE_PALETTES[data.paletteId]) {
    state.paletteId = data.paletteId;
  }
  if (typeof data.fontFamily === 'string' && MAP_FONTS.some((f) => f.id === data.fontFamily)) {
    state.fontFamily = data.fontFamily;
  }
  if (typeof data.labelScale === 'number' && Number.isFinite(data.labelScale)) {
    state.labelScale = Math.max(0.7, Math.min(1.6, data.labelScale));
  }
  if (typeof data.labelGlobalBold === 'boolean') state.labelGlobalBold = data.labelGlobalBold;
  if (typeof data.labelGlobalItalic === 'boolean') state.labelGlobalItalic = data.labelGlobalItalic;
  if (typeof data.labelHaloEnabled === 'boolean') state.labelHaloEnabled = data.labelHaloEnabled;
  state.labelHaloColor = normalizeHex(data.labelHaloColor);
  if (typeof data.labelHaloStrength === 'number' && Number.isFinite(data.labelHaloStrength)) {
    state.labelHaloStrength = Math.max(0.5, Math.min(2.0, data.labelHaloStrength));
  }
  state.labelStyles = cloneDefaultLabelStyles();
  if (data.labelStyles && typeof data.labelStyles === 'object') {
    for (const cat of LABEL_CATEGORIES) {
      const saved = data.labelStyles[cat.id];
      if (!saved || typeof saved !== 'object') continue;
      const target = state.labelStyles[cat.id];
      if (typeof saved.visible === 'boolean') target.visible = saved.visible;
      target.color = normalizeHex(saved.color);
      if (typeof saved.fontFamily === 'string' && saved.fontFamily !== 'default' && MAP_FONTS.some((f) => f.id === saved.fontFamily)) {
        target.fontFamily = saved.fontFamily;
      } else if (saved.fontFamily === null || saved.fontFamily === 'default') {
        target.fontFamily = null;
      }
      if (typeof saved.weight === 'string' && VALID_LABEL_WEIGHTS.has(saved.weight)) {
        target.weight = saved.weight;
      }
      if (typeof saved.scale === 'number' && Number.isFinite(saved.scale)) {
        target.scale = Math.max(0.7, Math.min(1.6, saved.scale));
      }
      if (typeof saved.italic === 'boolean') target.italic = saved.italic;
      if (typeof saved.draggable === 'boolean') target.draggable = saved.draggable;
      if (typeof saved.showDot === 'boolean') target.showDot = saved.showDot;
    }
  }
  if (typeof data.paperOpacity === 'number' && Number.isFinite(data.paperOpacity)) {
    state.paperOpacity = Math.max(0, Math.min(0.55, data.paperOpacity));
  }
  if (typeof data.showTerrain === 'boolean') state.showTerrain = data.showTerrain;
  if (typeof data.terrainStrength === 'number' && Number.isFinite(data.terrainStrength)) {
    state.terrainStrength = Math.max(0.2, Math.min(1.6, data.terrainStrength));
  }
  if (typeof data.showFolds === 'boolean') state.showFolds = data.showFolds;

  // Lines tab
  if (typeof data.disputedBorderStyle === 'string' && DISPUTED_BORDER_STYLES[data.disputedBorderStyle]) {
    state.disputedBorderStyle = data.disputedBorderStyle;
  }
  if (typeof data.lastDisputedStyle === 'string' && DISPUTED_BORDER_STYLES[data.lastDisputedStyle]) {
    state.lastDisputedStyle = data.lastDisputedStyle === 'hidden' ? 'dotted' : data.lastDisputedStyle;
  }
  if (typeof data.showGolan1923 === 'boolean') state.showGolan1923 = data.showGolan1923;
  if (typeof data.showUndofZone === 'boolean') state.showUndofZone = data.showUndofZone;
  if (typeof data.showAdmin4 === 'boolean') state.showAdmin4 = data.showAdmin4;
  state.disputedBorderColor = normalizeHex(data.disputedBorderColor);
  state.golan1923Color = normalizeHex(data.golan1923Color);
  state.undofZoneColor = normalizeHex(data.undofZoneColor);
  state.admin4Color = normalizeHex(data.admin4Color);
  state.gridColorCustom = normalizeHex(data.gridColorCustom);
  state.riversColor = normalizeHex(data.riversColor);
  state.roadsColor = normalizeHex(data.roadsColor);
  state.urbanColor = normalizeHex(data.urbanColor);
  state.frameColor = normalizeHex(data.frameColor);
  state.insetAccentColor = normalizeHex(data.insetAccentColor);
  state.compassColor = normalizeHex(data.compassColor);
  state.scaleBarColor = normalizeHex(data.scaleBarColor);
  if (typeof data.showGrid === 'boolean') state.showGrid = data.showGrid;
  if (typeof data.gridColor === 'string' && GRID_COLORS[data.gridColor]) {
    state.gridColor = data.gridColor;
  }
  if (
    typeof data.gridStep === 'string' &&
    ['auto', '0.05', '0.1', '0.2', '0.25', '0.5', '1', '1.5', '2', '3', '4', '5', '10'].includes(data.gridStep)
  ) {
    state.gridStep = data.gridStep;
  }
  if (typeof data.showGridLabels === 'boolean') state.showGridLabels = data.showGridLabels;
  if (typeof data.showRivers === 'boolean') state.showRivers = data.showRivers;
  if (typeof data.showRoads === 'boolean') state.showRoads = data.showRoads;
  if (typeof data.showUrban === 'boolean') state.showUrban = data.showUrban;
  if (typeof data.showFrame === 'boolean') state.showFrame = data.showFrame;
  if (typeof data.showInset === 'boolean') state.showInset = data.showInset;
  if (data.insetPosition === 'left' || data.insetPosition === 'right') {
    state.insetPosition = data.insetPosition;
  }
  if (typeof data.showCompass === 'boolean') state.showCompass = data.showCompass;
  if (typeof data.showScale === 'boolean') state.showScale = data.showScale;

  // Draw tab
  if (typeof data.drawLinePattern === 'string' && LINE_PATTERNS[data.drawLinePattern]) {
    state.drawLinePattern = data.drawLinePattern;
  }
  if (typeof data.drawLineColor === 'string' && (LINE_COLORS[data.drawLineColor] || data.drawLineColor === 'custom')) {
    state.drawLineColor = data.drawLineColor;
  }
  const normLineHex = normalizeHex(data.customLineColor);
  if (normLineHex) state.customLineColor = normLineHex;

  if (typeof data.drawZoneStyle === 'string' && (ZONE_STYLES[data.drawZoneStyle] || data.drawZoneStyle === 'custom')) {
    state.drawZoneStyle = data.drawZoneStyle;
  }
  const normZoneHex = normalizeHex(data.customZoneColor);
  if (normZoneHex) state.customZoneColor = normZoneHex;

  if (typeof data.zoneOpacity === 'number' && Number.isFinite(data.zoneOpacity)) {
    state.zoneOpacity = Math.max(0.05, Math.min(0.9, data.zoneOpacity));
  }
  if (Array.isArray(data.overlays)) {
    state.overlays = data.overlays;
  }

  // Labels
  const needsVillageMigration = data.villageSplitMigrated !== true;
  const needsHierarchyMigration = data.labelHierarchyVersion !== 2;
  if (Array.isArray(data.labels)) {
    state.labels = mergeLabels(data.labels, {
      migrateVillageSplit: needsVillageMigration,
      migrateHierarchy: needsHierarchyMigration
    });
  }
  state.villageSplitMigrated = true;
  state.labelHierarchyMigrated = true;
  state.labelHierarchyVersion = 2;
  if (needsVillageMigration || needsHierarchyMigration) {
    saveSettings();
  }
  const hasSavedCityShowDot = typeof data.labelStyles?.city?.showDot === 'boolean';
  if (typeof data.showCityDots === 'boolean') {
    state.showCityDots = data.showCityDots;
    if (!hasSavedCityShowDot) {
      state.labelStyles.city.showDot = data.showCityDots;
    }
  } else {
    state.showCityDots = Boolean(state.labelStyles.city.showDot);
  }

  // Export modal
  if (data.exportScale === 1 || data.exportScale === 2 || data.exportScale === 3) {
    state.exportScale = data.exportScale;
  }

  // Map viewport
  if (
    Array.isArray(data.center) &&
    data.center.length === 2 &&
    Number.isFinite(data.center[0]) &&
    Number.isFinite(data.center[1])
  ) {
    state.center = [data.center[0], data.center[1]];
  }
  if (typeof data.zoom === 'number' && Number.isFinite(data.zoom)) {
    state.zoom = data.zoom;
  }
  if (typeof data.bearing === 'number' && Number.isFinite(data.bearing)) {
    state.bearing = data.bearing;
  }
  if (typeof data.pitch === 'number' && Number.isFinite(data.pitch)) {
    state.pitch = data.pitch;
  }

  // Saved colors (validated & deduplicated case-insensitively)
  if (Array.isArray(data.savedColors)) {
    const seen = new Set();
    state.savedColors = [];
    for (const rawColor of data.savedColors) {
      const hex = normalizeHex(rawColor);
      if (hex && !seen.has(hex)) {
        seen.add(hex);
        state.savedColors.push(hex);
      }
    }
  } else {
    state.savedColors = [];
  }

  // Saved shapes library
  state.savedShapes = Array.isArray(data.savedShapes)
    ? data.savedShapes.filter(
      (s) =>
        s &&
        typeof s === 'object' &&
        typeof s.id === 'string' &&
        typeof s.name === 'string' &&
        typeof s.kind === 'string' &&
        s.geojson &&
        typeof s.geojson === 'object' &&
        Array.isArray(s.geojson.features)
    )
    : [];

  return true;
}

function applySettingsToUI() {
  // Topbar
  const regionSel = el('region-select');
  if (regionSel) regionSel.value = state.regionId;

  el('aspect-buttons')?.querySelectorAll('button').forEach((btn) => {
    btn.setAttribute('aria-pressed', btn.dataset.aspect === state.aspectId ? 'true' : 'false');
  });

  // Style tab
  document.querySelectorAll('.style-card').forEach((card) => {
    card.setAttribute('aria-pressed', card.dataset.palette === state.paletteId ? 'true' : 'false');
  });

  const p = getPalette();
  const artboard = el('artboard');
  if (artboard) artboard.style.background = p.background;

  if (el('font-select')) el('font-select').value = state.fontFamily;
  syncTypographyControls();

  const paperPct = Math.round(state.paperOpacity * 100);
  if (el('paper-opacity')) el('paper-opacity').value = String(paperPct);
  if (el('paper-opacity-val')) el('paper-opacity-val').textContent = `${paperPct}%`;

  if (el('toggle-terrain')) el('toggle-terrain').checked = state.showTerrain;

  const terrainPct = Math.round(state.terrainStrength * 100);
  if (el('terrain-strength')) el('terrain-strength').value = String(terrainPct);
  if (el('terrain-strength-val')) el('terrain-strength-val').textContent = `${terrainPct}%`;

  if (el('toggle-folds')) el('toggle-folds').checked = state.showFolds;

  // Lines tab
  if (el('toggle-golan-disputed')) {
    el('toggle-golan-disputed').checked = state.disputedBorderStyle !== 'hidden';
  }
  if (el('disputed-border-select')) {
    el('disputed-border-select').value = state.disputedBorderStyle;
  }
  if (el('toggle-golan-1923')) el('toggle-golan-1923').checked = state.showGolan1923;
  if (el('toggle-undof-zone')) el('toggle-undof-zone').checked = state.showUndofZone;
  if (el('toggle-admin4')) el('toggle-admin4').checked = state.showAdmin4;
  if (el('toggle-grid')) el('toggle-grid').checked = state.showGrid;
  if (el('grid-color-select')) el('grid-color-select').value = state.gridColor;
  if (el('grid-step-select')) el('grid-step-select').value = state.gridStep;
  if (el('toggle-grid-labels')) el('toggle-grid-labels').checked = state.showGridLabels;
  if (el('toggle-rivers')) el('toggle-rivers').checked = state.showRivers;
  if (el('toggle-roads')) el('toggle-roads').checked = state.showRoads;
  if (el('toggle-urban')) el('toggle-urban').checked = state.showUrban;
  if (el('toggle-frame')) el('toggle-frame').checked = state.showFrame;
  if (el('toggle-inset')) el('toggle-inset').checked = state.showInset;
  if (el('inset-pos')) el('inset-pos').value = state.insetPosition;
  if (el('toggle-compass')) el('toggle-compass').checked = state.showCompass;
  if (el('toggle-scale')) el('toggle-scale').checked = state.showScale;

  // Draw tab
  if (el('draw-line-pattern')) el('draw-line-pattern').value = state.drawLinePattern;
  if (el('draw-line-color')) el('draw-line-color').value = state.drawLineColor;
  if (el('draw-line-custom-picker')) {
    el('draw-line-custom-picker').hidden = state.drawLineColor !== 'custom';
  }
  if (lineColorPickerCtrl) lineColorPickerCtrl.setHex(state.customLineColor);

  if (el('draw-zone-style')) el('draw-zone-style').value = state.drawZoneStyle;
  if (el('draw-zone-custom-picker')) {
    el('draw-zone-custom-picker').hidden = state.drawZoneStyle !== 'custom';
  }
  if (zoneColorPickerCtrl) zoneColorPickerCtrl.setHex(state.customZoneColor);

  const zonePct = Math.round(state.zoneOpacity * 100);
  if (el('draw-zone-opacity')) el('draw-zone-opacity').value = String(zonePct);
  if (el('draw-zone-opacity-val')) el('draw-zone-opacity-val').textContent = `${zonePct}%`;

  // Export modal
  el('scale-options')?.querySelectorAll('button').forEach((btn) => {
    btn.setAttribute('aria-pressed', Number(btn.dataset.scale) === state.exportScale ? 'true' : 'false');
  });

  syncConditionalControls();
  syncBorderColorControls();
  applyOverlaysUI();
  refreshSavedColorsUI();
  renderLabelList();
  renderOverlayList();
  renderSavedShapesList();
  applyDraftPreviewStyle();
}

function getSelectedLineStyle() {
  const pattern = LINE_PATTERNS[el('draw-line-pattern')?.value] || LINE_PATTERNS.solid;
  const colorKey = el('draw-line-color')?.value;
  if (colorKey === 'custom') {
    return {
      label: `Custom ${pattern.label}`,
      color: state.customLineColor,
      dash: pattern.dash,
      dashKey: pattern.dashKey,
      width: pattern.width
    };
  }
  const colorCfg = LINE_COLORS[colorKey] || LINE_COLORS.amber;
  return {
    label: `${colorCfg.label} ${pattern.label}`,
    color: colorCfg.color,
    dash: pattern.dash,
    dashKey: pattern.dashKey,
    width: pattern.width
  };
}

function getSelectedZoneStyle() {
  const styleKey = el('draw-zone-style')?.value;
  const opacity = state.zoneOpacity;
  if (styleKey === 'custom') {
    return {
      label: 'Custom Zone',
      fill: state.customZoneColor,
      opacity,
      stroke: state.customZoneColor,
      dash: [4, 3]
    };
  }
  const preset = ZONE_STYLES[styleKey] || ZONE_STYLES['buffer-slate'];
  return {
    ...preset,
    opacity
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
      saveSettings();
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
    syncTypographyControls();
    renderLabels();
    renderInset();
    saveSettings();
  });

  initTypographyControls();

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
    state.gridColorCustom = null;
    syncBorderColorControls();
    renderGrid();
    saveSettings();
  });

  el('grid-step-select').addEventListener('change', (e) => {
    state.gridStep = e.target.value;
    renderGrid();
    saveSettings();
  });

  el('toggle-grid').addEventListener('change', (e) => {
    state.showGrid = e.target.checked;
    el('grid-canvas').classList.toggle('is-hidden', !state.showGrid);
    syncConditionalControls();
    renderGrid();
    saveSettings();
  });

  el('toggle-grid-labels').addEventListener('change', (e) => {
    state.showGridLabels = e.target.checked;
    renderGrid();
    saveSettings();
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

  disputedToggle.addEventListener('change', (e) => {
    if (e.target.checked) {
      state.disputedBorderStyle = state.lastDisputedStyle === 'hidden' ? 'dotted' : state.lastDisputedStyle;
      disputedSel.value = state.disputedBorderStyle;
    } else {
      if (state.disputedBorderStyle !== 'hidden') state.lastDisputedStyle = state.disputedBorderStyle;
      state.disputedBorderStyle = 'hidden';
      disputedSel.value = 'hidden';
    }
    syncConditionalControls();
    applyDisputedBorderStyle();
    saveSettings();
  });

  disputedSel.addEventListener('change', () => {
    state.disputedBorderStyle = disputedSel.value;
    const styleCfg = DISPUTED_BORDER_STYLES[disputedSel.value];
    if (styleCfg && styleCfg.color) {
      state.disputedBorderColor = null;
    }
    if (disputedSel.value !== 'hidden') {
      state.lastDisputedStyle = disputedSel.value;
      disputedToggle.checked = true;
    } else {
      disputedToggle.checked = false;
    }
    syncConditionalControls();
    syncBorderColorControls();
    applyDisputedBorderStyle();
    saveSettings();
  });

  // Shared cartographic color pickers for Borders, Grid, Water/Roads/Urban, and Ornaments
  const borderColorConfigs = [
    {
      btnId: 'disputed-color-btn',
      wrapId: 'disputed-color-picker-wrap',
      pickerId: 'disputed-color-picker',
      resetId: 'disputed-color-reset',
      stateKey: 'disputedBorderColor',
      colorKey: 'disputed',
      labelPrefix: 'Golan / disputed border',
      assignCtrl: (ctrl) => { disputedColorPickerCtrl = ctrl; },
      onUpdate: () => applyBorderColors()
    },
    {
      btnId: 'golan-1923-color-btn',
      wrapId: 'golan-1923-color-picker-wrap',
      pickerId: 'golan-1923-color-picker',
      resetId: 'golan-1923-color-reset',
      stateKey: 'golan1923Color',
      colorKey: 'golan1923',
      labelPrefix: '1923 line',
      assignCtrl: (ctrl) => { golan1923ColorPickerCtrl = ctrl; },
      onUpdate: () => applyBorderColors()
    },
    {
      btnId: 'undof-zone-color-btn',
      wrapId: 'undof-zone-color-picker-wrap',
      pickerId: 'undof-zone-color-picker',
      resetId: 'undof-zone-color-reset',
      stateKey: 'undofZoneColor',
      colorKey: 'undofFill',
      labelPrefix: 'UNDOF buffer zone',
      assignCtrl: (ctrl) => { undofZoneColorPickerCtrl = ctrl; },
      onUpdate: () => applyBorderColors()
    },
    {
      btnId: 'admin4-color-btn',
      wrapId: 'admin4-color-picker-wrap',
      pickerId: 'admin4-color-picker',
      resetId: 'admin4-color-reset',
      stateKey: 'admin4Color',
      colorKey: 'admin4',
      labelPrefix: 'Governorate / region lines',
      assignCtrl: (ctrl) => { admin4ColorPickerCtrl = ctrl; },
      onUpdate: () => applyBorderColors()
    },
    {
      btnId: 'grid-color-btn',
      wrapId: 'grid-color-picker-wrap',
      pickerId: 'grid-color-picker',
      resetId: 'grid-color-reset',
      stateKey: 'gridColorCustom',
      colorKey: 'grid',
      labelPrefix: 'Coordinate grid',
      assignCtrl: (ctrl) => { gridColorPickerCtrl = ctrl; },
      onUpdate: () => renderGrid()
    },
    {
      btnId: 'rivers-color-btn',
      wrapId: 'rivers-color-picker-wrap',
      pickerId: 'rivers-color-picker',
      resetId: 'rivers-color-reset',
      stateKey: 'riversColor',
      colorKey: 'rivers',
      labelPrefix: 'Rivers & waterways',
      assignCtrl: (ctrl) => { riversColorPickerCtrl = ctrl; },
      onUpdate: () => applyBorderColors()
    },
    {
      btnId: 'roads-color-btn',
      wrapId: 'roads-color-picker-wrap',
      pickerId: 'roads-color-picker',
      resetId: 'roads-color-reset',
      stateKey: 'roadsColor',
      colorKey: 'roadsMajor',
      labelPrefix: 'Major roads',
      assignCtrl: (ctrl) => { roadsColorPickerCtrl = ctrl; },
      onUpdate: () => applyBorderColors()
    },
    {
      btnId: 'urban-color-btn',
      wrapId: 'urban-color-picker-wrap',
      pickerId: 'urban-color-picker',
      resetId: 'urban-color-reset',
      stateKey: 'urbanColor',
      colorKey: 'urban',
      labelPrefix: 'Urban footprints',
      assignCtrl: (ctrl) => { urbanColorPickerCtrl = ctrl; },
      onUpdate: () => applyBorderColors()
    },
    {
      btnId: 'frame-color-btn',
      wrapId: 'frame-color-picker-wrap',
      pickerId: 'frame-color-picker',
      resetId: 'frame-color-reset',
      stateKey: 'frameColor',
      colorKey: 'frame',
      labelPrefix: 'Double border atlas frame',
      assignCtrl: (ctrl) => { frameColorPickerCtrl = ctrl; },
      onUpdate: () => applyOverlaysUI()
    },
    {
      btnId: 'inset-color-btn',
      wrapId: 'inset-color-picker-wrap',
      pickerId: 'inset-color-picker',
      resetId: 'inset-color-reset',
      stateKey: 'insetAccentColor',
      colorKey: 'inset',
      labelPrefix: 'Inset locator accent',
      assignCtrl: (ctrl) => { insetColorPickerCtrl = ctrl; },
      onUpdate: () => applyOverlaysUI()
    },
    {
      btnId: 'compass-color-btn',
      wrapId: 'compass-color-picker-wrap',
      pickerId: 'compass-color-picker',
      resetId: 'compass-color-reset',
      stateKey: 'compassColor',
      colorKey: 'compass',
      labelPrefix: 'Compass rose',
      assignCtrl: (ctrl) => { compassColorPickerCtrl = ctrl; },
      onUpdate: () => applyOverlaysUI()
    },
    {
      btnId: 'scale-color-btn',
      wrapId: 'scale-color-picker-wrap',
      pickerId: 'scale-color-picker',
      resetId: 'scale-color-reset',
      stateKey: 'scaleBarColor',
      colorKey: 'scale',
      labelPrefix: 'Metric scale bar',
      assignCtrl: (ctrl) => { scaleColorPickerCtrl = ctrl; },
      onUpdate: () => applyOverlaysUI()
    }
  ];

  borderColorConfigs.forEach((cfg) => {
    const btn = el(cfg.btnId);
    const wrap = el(cfg.wrapId);
    const pickerEl = el(cfg.pickerId);
    const resetBtn = el(cfg.resetId);
    const initialColors = getEffectiveBorderColors();

    const ctrl = mountColorPicker({
      container: pickerEl,
      initialHex: initialColors[cfg.colorKey],
      labelPrefix: cfg.labelPrefix,
      onChange: (hex) => {
        state[cfg.stateKey] = hex;
        syncBorderColorControls();
        cfg.onUpdate();
        saveSettings();
      }
    });
    cfg.assignCtrl(ctrl);

    btn?.addEventListener('click', () => {
      const opening = wrap.hidden;
      borderColorConfigs.forEach((other) => {
        const otherWrap = el(other.wrapId);
        const otherBtn = el(other.btnId);
        if (otherWrap) otherWrap.hidden = true;
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
      });
      if (opening) {
        if (wrap) wrap.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
        syncBorderColorControls();
      }
    });

    resetBtn?.addEventListener('click', () => {
      state[cfg.stateKey] = null;
      syncBorderColorControls();
      cfg.onUpdate();
      saveSettings();
    });
  });

  el('toggle-golan-1923').addEventListener('change', (e) => {
    state.showGolan1923 = e.target.checked;
    setLayerVisibility('ne-golan-1923-line', state.showGolan1923);
    saveSettings();
  });

  el('toggle-undof-zone').addEventListener('change', (e) => {
    state.showUndofZone = e.target.checked;
    setLayerVisibility('ne-undof-zone-fill', state.showUndofZone);
    setLayerVisibility('ne-undof-alpha-line', state.showUndofZone);
    setLayerVisibility('ne-undof-bravo-line', state.showUndofZone);
    saveSettings();
  });

  // Paper & relief controls
  const paperRange = el('paper-opacity');
  paperRange.addEventListener('input', () => {
    state.paperOpacity = Number(paperRange.value) / 100;
    el('paper-opacity-val').textContent = `${paperRange.value}%`;
    applyOverlaysUI();
    saveSettings();
  });

  const terrainRange = el('terrain-strength');
  terrainRange.addEventListener('input', () => {
    state.terrainStrength = Number(terrainRange.value) / 100;
    el('terrain-strength-val').textContent = `${terrainRange.value}%`;
    applyTerrainPaint();
    saveSettings();
  });

  el('toggle-folds').addEventListener('change', (e) => {
    state.showFolds = e.target.checked;
    applyOverlaysUI();
    saveSettings();
  });

  el('toggle-frame').addEventListener('change', (e) => {
    state.showFrame = e.target.checked;
    applyOverlaysUI();
    saveSettings();
  });

  // Layer toggles
  el('toggle-terrain').addEventListener('change', (e) => {
    state.showTerrain = e.target.checked;
    setLayerVisibility('hillshade-base', state.showTerrain);
    syncConditionalControls();
    saveSettings();
  });

  el('toggle-admin4').addEventListener('change', (e) => {
    state.showAdmin4 = e.target.checked;
    setLayerVisibility('boundary-admin4', state.showAdmin4);
    saveSettings();
  });

  el('toggle-roads').addEventListener('change', (e) => {
    state.showRoads = e.target.checked;
    setLayerVisibility('roads-major', state.showRoads);
    setLayerVisibility('roads-minor', state.showRoads);
    saveSettings();
  });

  el('toggle-rivers').addEventListener('change', (e) => {
    state.showRivers = e.target.checked;
    setLayerVisibility('waterway-rivers', state.showRivers);
    saveSettings();
  });

  el('toggle-urban').addEventListener('change', (e) => {
    state.showUrban = e.target.checked;
    setLayerVisibility('landuse-residential', state.showUrban);
    saveSettings();
  });

  // Ornaments
  el('toggle-inset').addEventListener('change', (e) => {
    state.showInset = e.target.checked;
    applyOverlaysUI();
    saveSettings();
  });

  el('inset-pos').addEventListener('change', (e) => {
    state.insetPosition = e.target.value;
    applyOverlaysUI();
    saveSettings();
  });

  el('toggle-compass').addEventListener('change', (e) => {
    state.showCompass = e.target.checked;
    applyOverlaysUI();
    saveSettings();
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
    saveSettings();
  });

  // Draw style selects
  const linePatternSel = el('draw-line-pattern');
  Object.entries(LINE_PATTERNS).forEach(([id, cfg]) => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = cfg.label;
    linePatternSel.appendChild(opt);
  });
  linePatternSel.addEventListener('change', () => {
    state.drawLinePattern = linePatternSel.value;
    applyDraftPreviewStyle();
    saveSettings();
  });

  const lineColorSel = el('draw-line-color');
  const lineCustomPicker = el('draw-line-custom-picker');
  Object.entries(LINE_COLORS).forEach(([id, cfg]) => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = cfg.label;
    lineColorSel.appendChild(opt);
  });
  const lineCustomOpt = document.createElement('option');
  lineCustomOpt.value = 'custom';
  lineCustomOpt.textContent = 'Custom...';
  lineColorSel.appendChild(lineCustomOpt);

  lineColorPickerCtrl = mountColorPicker({
    container: lineCustomPicker,
    initialHex: state.customLineColor,
    labelPrefix: 'Line',
    onChange: (hex) => {
      state.customLineColor = hex;
      applyDraftPreviewStyle();
      saveSettings();
    }
  });
  lineColorSel.addEventListener('change', () => {
    state.drawLineColor = lineColorSel.value;
    if (lineCustomPicker) lineCustomPicker.hidden = lineColorSel.value !== 'custom';
    applyDraftPreviewStyle();
    saveSettings();
  });

  const zoneStyleSel = el('draw-zone-style');
  const zoneCustomPicker = el('draw-zone-custom-picker');
  Object.entries(ZONE_STYLES).forEach(([id, cfg]) => {
    const opt = document.createElement('option');
    opt.value = id;
    opt.textContent = cfg.label;
    zoneStyleSel.appendChild(opt);
  });
  const zoneCustomOpt = document.createElement('option');
  zoneCustomOpt.value = 'custom';
  zoneCustomOpt.textContent = 'Custom...';
  zoneStyleSel.appendChild(zoneCustomOpt);

  zoneColorPickerCtrl = mountColorPicker({
    container: zoneCustomPicker,
    initialHex: state.customZoneColor,
    labelPrefix: 'Zone fill',
    onChange: (hex) => {
      state.customZoneColor = hex;
      applyDraftPreviewStyle();
      saveSettings();
    }
  });
  zoneStyleSel.addEventListener('change', () => {
    state.drawZoneStyle = zoneStyleSel.value;
    if (zoneCustomPicker) zoneCustomPicker.hidden = zoneStyleSel.value !== 'custom';
    applyDraftPreviewStyle();
    saveSettings();
  });

  const zoneOpacitySlider = el('draw-zone-opacity');
  const zoneOpacityVal = el('draw-zone-opacity-val');
  if (zoneOpacitySlider) {
    zoneOpacitySlider.addEventListener('input', () => {
      const pct = Number(zoneOpacitySlider.value);
      state.zoneOpacity = pct / 100;
      if (zoneOpacityVal) zoneOpacityVal.textContent = `${pct}%`;
      applyDraftPreviewStyle();
      saveSettings();
    });
  }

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
    saveSettings();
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

  el('show-all-labels-btn').addEventListener('click', () => {
    state.labels.forEach((lbl) => {
      lbl.visible = true;
    });
    renderLabels();
    renderLabelList();
    saveSettings();
    showToast('Showing all labels.');
  });

  el('hide-all-labels-btn').addEventListener('click', () => {
    state.labels.forEach((lbl) => {
      lbl.visible = false;
    });
    state.selectedLabelId = null;
    syncLabelEditor();
    renderLabels();
    renderLabelList();
    saveSettings();
    showToast('Hidden all labels.');
  });

  el('countries-only-labels-btn').addEventListener('click', () => {
    state.labels.forEach((lbl) => {
      lbl.visible = lbl.type === 'country' && lbl.id !== 'c-syria';
    });
    if (state.selectedLabelId) {
      const sel = getSelectedLabel();
      if (!sel || !sel.visible) {
        state.selectedLabelId = null;
        syncLabelEditor();
      }
    }
    renderLabels();
    renderLabelList();
    saveSettings();
    showToast('Showing country names only.');
  });

  el('edit-label-text').addEventListener('input', (e) => {
    const lbl = getSelectedLabel();
    if (!lbl) return;
    lbl.text = e.target.value;
    renderLabels();
    renderLabelList();
    saveSettings();
  });

  el('edit-label-type').addEventListener('change', (e) => {
    const lbl = getSelectedLabel();
    if (!lbl) return;
    lbl.type = e.target.value;
    renderLabels();
    renderLabelList();
    saveSettings();
  });

  el('edit-label-size').addEventListener('input', (e) => {
    const lbl = getSelectedLabel();
    if (!lbl) return;
    lbl.size = Number(e.target.value);
    el('edit-label-size-val').textContent = `${lbl.size}px`;
    renderLabels();
    saveSettings();
  });

  el('delete-label-btn').addEventListener('click', () => {
    if (!state.selectedLabelId) return;
    state.labels = state.labels.filter((l) => l.id !== state.selectedLabelId);
    state.selectedLabelId = null;
    syncLabelEditor();
    renderLabels();
    renderLabelList();
    saveSettings();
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

  el('share-link-btn')?.addEventListener('click', copyShareLink);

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
      saveSettings();
    });
  });

  el('format-options')?.querySelectorAll('button').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.exportFormat = btn.dataset.format === 'pdf' ? 'pdf' : 'png';
      el('format-options').querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      updateExportSizePreview();
    });
  });

  el('export-pdf-sources')?.addEventListener('change', (e) => {
    state.exportPdfSourcesPage = e.target.checked;
    updateExportSizePreview();
  });

  el('export-download-txt')?.addEventListener('change', (e) => {
    state.exportDownloadTxt = e.target.checked;
  });

  el('copy-sources-btn')?.addEventListener('click', async () => {
    if (!map) return;
    const attr = buildExportAttribution({ map, state, palette: getPalette() });
    try {
      await navigator.clipboard.writeText(attr.plainText);
      showToast('Copied exact sources to clipboard.');
    } catch {
      const ta = document.createElement('textarea');
      ta.value = attr.plainText;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Copied exact sources to clipboard.');
    }
  });

  el('export-filename-input')?.addEventListener('input', (e) => {
    state.exportCustomFilename = e.target.value;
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
  refreshSavedColorsUI();
  renderLabelList();
  renderOverlayList();
  renderSavedShapesList();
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
  map.setPaintProperty('boundary-disputed', 'line-color', state.disputedBorderColor || cfg.color || p.boundaryAdmin2);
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
  syncBorderColorControls();
  syncTypographyControls();
  applyOverlaysUI();

  if (map) {
    const style = buildMapLibreStyle(paletteId, {
      showTerrain: state.showTerrain,
      showRivers: state.showRivers,
      riversColor: state.riversColor,
      showRoads: state.showRoads,
      roadsColor: state.roadsColor,
      showAdmin4: state.showAdmin4,
      admin4Color: state.admin4Color,
      showUrban: state.showUrban,
      urbanColor: state.urbanColor,
      terrainStrength: state.terrainStrength,
      disputedBorderStyle: state.disputedBorderStyle,
      disputedBorderColor: state.disputedBorderColor
    });
    styleReady = false;
    map.setStyle(style, { diff: false });
  }
  saveSettings();
}

function applyRegionPreset(regionId) {
  const region = REGION_PRESETS.find((r) => r.id === regionId);
  if (!region) return;
  state.regionId = regionId;
  state.center = [...region.center];
  state.zoom = region.zoom;
  state.bearing = region.bearing;
  state.pitch = region.pitch;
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
  saveSettings();
}

function applyRegionLabels(regionId) {
  const set = new Set(REGION_LABEL_SETS[regionId] || []);
  state.labels.forEach((lbl) => {
    if (lbl.id.startsWith('user-')) return;
    lbl.visible = set.has(lbl.id);
  });
  renderLabels();
  renderLabelList();
  saveSettings();
}

function syncConditionalControls() {
  const isRelief = state.paletteId === 'parchment-relief' || state.paletteId === 'natural-satellite';
  el('terrain-controls').hidden = !isRelief;
  el('terrain-depth-field').hidden = !isRelief || !state.showTerrain;
  el('disputed-style-field').hidden = state.disputedBorderStyle === 'hidden';
  el('grid-options-group').hidden = !state.showGrid;
  el('inset-pos-field').hidden = !state.showInset;
  if (el('label-halo-strength-field')) {
    el('label-halo-strength-field').hidden = !state.labelHaloEnabled;
  }
}

function applyOverlaysUI() {
  const p = getPalette();
  syncConditionalControls();
  const paperEl = el('paper-overlay');
  paperEl.style.opacity = String(state.paperOpacity);
  paperEl.style.display = state.paperOpacity > 0 ? '' : 'none';
  el('grid-canvas').classList.toggle('is-hidden', !state.showGrid);
  el('vignette-overlay').style.background = p.vignetteStrength > 0
    ? `radial-gradient(circle at 50% 50%, rgba(0,0,0,0) 56%, rgba(60,42,20,${p.vignetteStrength}) 100%)`
    : 'none';
  el('fold-overlay').classList.toggle('is-visible', state.showFolds);

  const frameColor = state.frameColor || p.frameColor;
  const frameEl = el('atlas-frame');
  frameEl.classList.toggle('is-hidden', !state.showFrame);
  frameEl.style.borderColor = frameColor;
  frameEl.style.boxShadow = `inset 0 0 0 3px rgba(244, 236, 218, 0.35), inset 0 0 0 4px ${hexToRgba(frameColor, 0.45)}`;

  const compassEl = el('compass-rose');
  compassEl.classList.toggle('is-hidden', !state.showCompass);
  const compassColor = state.compassColor || p.frameColor;
  compassEl.querySelectorAll('.compass-ink-stroke').forEach((node) => {
    node.setAttribute('stroke', compassColor);
  });
  compassEl.querySelectorAll('.compass-ink-fill').forEach((node) => {
    node.setAttribute('fill', compassColor);
  });

  const inset = el('inset-locator');
  inset.classList.toggle('is-hidden', !state.showInset);
  inset.classList.toggle('pos-left', state.insetPosition === 'left');
  inset.style.borderColor = state.insetAccentColor || p.frameColor;

  const scaleColor = state.scaleBarColor || '#2D241B';
  const scaleEl = el('scale-bar-widget');
  scaleEl.classList.toggle('is-hidden', !state.showScale);
  scaleEl.classList.toggle('pos-right', state.insetPosition === 'left');
  scaleEl.style.color = scaleColor;
  scaleEl.style.borderColor = hexToRgba(scaleColor, 0.45);
  const scaleLineEl = el('scale-bar-line');
  if (scaleLineEl) {
    scaleLineEl.style.borderColor = scaleColor;
    scaleLineEl.style.background = `linear-gradient(to right, ${scaleColor} 50%, transparent 50%)`;
  }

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
      const canvas = map.getCanvas();
      cachedArtboardW = canvas.clientWidth;
      cachedArtboardH = canvas.clientHeight;
      scheduleOverlayUpdate(true);
    });
  } else {
    cachedArtboardW = artboard.clientWidth;
    cachedArtboardH = artboard.clientHeight;
  }
}

function getCachedArtboardSize() {
  if (cachedArtboardW > 0 && cachedArtboardH > 0) {
    return { w: cachedArtboardW, h: cachedArtboardH };
  }
  const rect = el('artboard').getBoundingClientRect();
  cachedArtboardW = Math.max(1, Math.round(rect.width));
  cachedArtboardH = Math.max(1, Math.round(rect.height));
  return { w: cachedArtboardW, h: cachedArtboardH };
}

function scheduleOverlayUpdate(full = true) {
  if (full) overlayNeedsFull = true;
  overlayNeedsCompass = true;
  if (overlayRafId !== null) return;
  overlayRafId = requestAnimationFrame(() => {
    overlayRafId = null;
    const doFull = overlayNeedsFull;
    const doCompass = overlayNeedsCompass;
    overlayNeedsFull = false;
    overlayNeedsCompass = false;
    if (doFull) {
      renderGrid();
      positionVisibleLabelsFast();
      renderInset();
      renderScaleBar();
      scheduleLabelCollisionPass(false);
    }
    if (doCompass) {
      renderCompass();
    }
  });
}

function renderGrid() {
  if (!cachedGridCanvas) cachedGridCanvas = el('grid-canvas');
  const canvas = cachedGridCanvas;
  if (!canvas || !map || !state.showGrid) return;

  const { w, h } = getCachedArtboardSize();
  const dpr = window.devicePixelRatio || 1;
  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  if (!cachedGridCtx) cachedGridCtx = canvas.getContext('2d');
  const ctx = cachedGridCtx;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  drawCoordinateGrid(
    ctx,
    w,
    h,
    map,
    {
      colorId: state.gridColor,
      customColor: state.gridColorCustom,
      step: state.gridStep,
      showLabels: state.showGridLabels
    },
    1
  );
}

function renderInset() {
  if (!map || !state.showInset) return;
  if (!cachedInsetCanvas) cachedInsetCanvas = el('inset-canvas');
  if (!cachedInsetCtx && cachedInsetCanvas) cachedInsetCtx = cachedInsetCanvas.getContext('2d');
  if (!cachedInsetCanvas || !cachedInsetCtx) return;
  drawInsetLocator(
    cachedInsetCtx,
    0,
    0,
    cachedInsetCanvas.width,
    cachedInsetCanvas.height,
    map.getBounds(),
    getPalette(),
    state.fontFamily,
    state.insetAccentColor
  );
}

function renderCompass() {
  if (!map) return;
  const bearing = Math.round(-map.getBearing()) || 0;
  if (bearing === lastCompassBearing) return;
  if (!cachedCompassSvg) cachedCompassSvg = el('compass-rose')?.querySelector('svg') || null;
  if (!cachedCompassSvg) return;
  lastCompassBearing = bearing;
  cachedCompassSvg.style.transform = `rotate(${bearing}deg)`;
}

function renderScaleBar() {
  if (!map || !state.showScale) return;
  const { h } = getCachedArtboardSize();
  const sb = computeScaleBar(map, h);
  if (sb.km === lastScaleKm && sb.px === lastScalePx) return;
  lastScaleKm = sb.km;
  lastScalePx = sb.px;
  if (!cachedScaleKmLabel) cachedScaleKmLabel = el('scale-km-label');
  if (!cachedScaleBarLine) cachedScaleBarLine = el('scale-bar-line');
  if (cachedScaleKmLabel) cachedScaleKmLabel.textContent = `${sb.km} km`;
  if (cachedScaleBarLine) cachedScaleBarLine.style.width = `${sb.px}px`;
}

function rebuildLabelNodes() {
  if (!map) return;
  const layer = el('label-layer');
  if (!layer) return;

  const p = getPalette();
  const fontMeta = MAP_FONTS.find((f) => f.id === state.fontFamily);
  const selectedId = state.selectedLabelId;

  labelNodes.clear();
  visibleLabelEntries = [];
  hiddenLabelEntries = [];
  layer.innerHTML = '';

  const frag = document.createDocumentFragment();

  const hiddenLabels = [];
  const visibleLabels = [];
  for (const lbl of state.labels) {
    const resolved = resolveLabelStyle(lbl, state, p, fontMeta);
    const catStyle = state.labelStyles?.[resolved.category];
    if (catStyle && catStyle.visible === false) continue;
    if (!lbl.visible) hiddenLabels.push({ lbl, resolved });
    else visibleLabels.push({ lbl, resolved });
  }

  // Build hidden-label hitboxes (never participate in collision)
  for (const { lbl, resolved } of hiddenLabels) {
    const node = document.createElement('div');
    node.className = 'map-label-node is-hidden-hitbox is-culled';
    node.style.fontFamily = `"${resolved.fontFamily}", "Amiri", "Noto Naskh Arabic", sans-serif`;
    node.style.fontWeight = String(resolved.fontWeight);
    node.style.fontStyle = resolved.italic ? 'italic' : 'normal';
    node.style.transform = 'translate3d(0px, 0px, 0) translate(-50%, -50%)';
    const plainText = lbl.text.replace(/\n/g, ' ');
    node.title = `Hidden: ${plainText} (click to show)`;
    node.setAttribute('aria-label', `Show hidden label ${plainText}`);
    const ghost = document.createElement('span');
    ghost.className = 'hitbox-ghost';
    ghost.textContent = plainText;
    node.appendChild(ghost);
    attachHiddenHitboxHandlers(node, lbl);
    frag.appendChild(node);

    const entry = { lbl, node, w: 0, h: 0, shown: false, lastX: NaN, lastY: NaN };
    labelNodes.set(lbl.id, entry);
    hiddenLabelEntries.push(entry);
  }

  // Sort visible labels once by priority descending (tie-break: selected label first)
  visibleLabels.sort((a, b) => {
    const diff = getLabelPriority(b.lbl) - getLabelPriority(a.lbl);
    if (diff !== 0) return diff;
    if (a.lbl.id === selectedId) return -1;
    if (b.lbl.id === selectedId) return 1;
    return 0;
  });

  // Build all visible nodes before measuring to avoid layout thrashing
  for (const { lbl, resolved } of visibleLabels) {
    const node = document.createElement('div');
    node.className = 'map-label-node';
    if (resolved.draggable) node.classList.add('is-draggable');
    node.style.fontFamily = `"${resolved.fontFamily}", "Amiri", "Noto Naskh Arabic", sans-serif`;
    node.style.fontWeight = String(resolved.fontWeight);
    node.style.fontStyle = resolved.italic ? 'italic' : 'normal';
    node.style.transform = 'translate3d(0px, 0px, 0) translate(-50%, -50%)';

    if (lbl.id === selectedId) node.classList.add('is-selected');
    node.dataset.type = lbl.type;
    node.style.fontSize = `${resolved.fontSize}px`;
    node.style.color = resolved.color;
    if (resolved.haloEnabled) {
      const hs = resolved.haloStrength;
      const hc = resolved.haloColor;
      const b1 = (3 * hs).toFixed(1);
      const b2 = (6 * hs).toFixed(1);
      const o1 = (1 * hs).toFixed(1);
      const b3 = (2 * hs).toFixed(1);
      node.style.textShadow = `0 0 ${b1}px ${hc}, 0 0 ${b2}px ${hc}, ${o1}px 0 ${b3}px ${hc}, -${o1}px 0 ${b3}px ${hc}`;
    } else {
      node.style.textShadow = 'none';
    }
    node.title = resolved.draggable
      ? 'Drag to move | Left-click to hide | Right-click to edit'
      : 'Left-click to hide | Right-click to edit';

    const isPeakTri = lbl.type === 'peak' && lbl.id !== 'r-hermon';
    const dotHaloShadow = resolved.haloEnabled
      ? `0 0 0 ${(1 * resolved.haloStrength).toFixed(1)}px ${resolved.haloColor}`
      : 'none';

    if (isPeakTri && resolved.showDot) {
      node.innerHTML = `<span class="peak-tri" aria-hidden="true"></span><span class="label-text-row"><span></span><span class="city-dot" aria-hidden="true"></span></span>`;
      const row = node.lastChild;
      row.firstChild.textContent = lbl.text;
      row.lastChild.style.boxShadow = dotHaloShadow;
    } else if (isPeakTri) {
      node.innerHTML = `<span class="peak-tri" aria-hidden="true"></span><span></span>`;
      node.lastChild.textContent = lbl.text;
    } else if (resolved.showDot) {
      node.classList.add('has-dot');
      node.innerHTML = `<span></span><span class="city-dot" aria-hidden="true"></span>`;
      node.firstChild.textContent = lbl.text;
      node.lastChild.style.boxShadow = dotHaloShadow;
    } else {
      node.textContent = lbl.text;
    }

    attachLabelDrag(node, lbl, resolved.draggable);
    frag.appendChild(node);

    const entry = { lbl, node, w: 0, h: 0, shown: true, lastX: NaN, lastY: NaN };
    labelNodes.set(lbl.id, entry);
    visibleLabelEntries.push(entry);
  }

  layer.appendChild(frag);

  // Single read pass: measure & cache each visible label's natural { w, h } once
  for (const entry of visibleLabelEntries) {
    const rect = entry.node.getBoundingClientRect();
    entry.w = rect.width;
    entry.h = rect.height;
  }
}

function cancelScheduledLabelCollision() {
  if (labelCollisionTimer !== null) {
    clearTimeout(labelCollisionTimer);
    labelCollisionTimer = null;
  }
  if (labelCollisionIdleId !== null) {
    if (typeof window.cancelIdleCallback === 'function') {
      window.cancelIdleCallback(labelCollisionIdleId);
    } else {
      cancelAnimationFrame(labelCollisionIdleId);
    }
    labelCollisionIdleId = null;
  }
}

function scheduleCollisionIdle() {
  if (typeof window.requestIdleCallback === 'function') {
    labelCollisionIdleId = window.requestIdleCallback(() => {
      labelCollisionIdleId = null;
      lastCollisionRunAt = performance.now();
      updateLabelCollisions();
    }, { timeout: 60 });
  } else {
    labelCollisionIdleId = requestAnimationFrame(() => {
      labelCollisionIdleId = null;
      lastCollisionRunAt = performance.now();
      updateLabelCollisions();
    });
  }
}

function scheduleLabelCollisionPass(immediate = false) {
  if (immediate) {
    cancelScheduledLabelCollision();
    lastCollisionRunAt = performance.now();
    updateLabelCollisions();
    return;
  }

  const now = performance.now();
  const elapsed = now - lastCollisionRunAt;
  if (elapsed >= LABEL_COLLISION_INTERVAL_MS) {
    if (labelCollisionTimer !== null || labelCollisionIdleId !== null) return;
    scheduleCollisionIdle();
    return;
  }

  if (labelCollisionTimer !== null) return;
  const delay = Math.max(16, LABEL_COLLISION_INTERVAL_MS - elapsed);
  labelCollisionTimer = setTimeout(() => {
    labelCollisionTimer = null;
    scheduleCollisionIdle();
  }, delay);
}

// Ultra-light transform-only pass for currently visible labels during active scroll/zoom.
// Zero layout reads, zero collision checks, zero class/visibility toggling.
function positionVisibleLabelsFast() {
  if (!map) return;

  for (const entry of hiddenLabelEntries) {
    if (!entry.shown) continue;
    const pt = map.project([entry.lbl.lng, entry.lbl.lat]);
    if (
      !Number.isFinite(entry.lastX) ||
      !Number.isFinite(entry.lastY) ||
      Math.abs(pt.x - entry.lastX) > 0.05 ||
      Math.abs(pt.y - entry.lastY) > 0.05
    ) {
      entry.lastX = pt.x;
      entry.lastY = pt.y;
      entry.node.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) translate(-50%, -50%)`;
    }
  }

  for (const entry of visibleLabelEntries) {
    if (!entry.shown) continue;
    const pt = map.project([entry.lbl.lng, entry.lbl.lat]);
    if (
      !Number.isFinite(entry.lastX) ||
      !Number.isFinite(entry.lastY) ||
      Math.abs(pt.x - entry.lastX) > 0.05 ||
      Math.abs(pt.y - entry.lastY) > 0.05
    ) {
      entry.lastX = pt.x;
      entry.lastY = pt.y;
      entry.node.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) translate(-50%, -50%)`;
    }
  }
}

function updateLabelCollisions() {
  if (!map) return;
  const { w, h } = getCachedArtboardSize();
  const margin = 80;

  // Position hidden-label hitboxes (no collision)
  for (const entry of hiddenLabelEntries) {
    const pt = map.project([entry.lbl.lng, entry.lbl.lat]);
    if (pt.x < -margin || pt.y < -margin || pt.x > w + margin || pt.y > h + margin) {
      if (entry.shown) {
        entry.node.classList.add('is-culled');
        entry.shown = false;
      }
      continue;
    }
    const justShown = !entry.shown;
    if (justShown) {
      entry.node.classList.remove('is-culled');
      entry.shown = true;
    }
    if (
      justShown ||
      !Number.isFinite(entry.lastX) ||
      !Number.isFinite(entry.lastY) ||
      Math.abs(pt.x - entry.lastX) > 0.05 ||
      Math.abs(pt.y - entry.lastY) > 0.05
    ) {
      entry.lastX = pt.x;
      entry.lastY = pt.y;
      entry.node.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) translate(-50%, -50%)`;
    }
  }

  // Priority-based pure-math collision detection using cached { w, h }
  const acceptedBoxes = [];
  const collisionPad = 6;

  for (const entry of visibleLabelEntries) {
    const pt = map.project([entry.lbl.lng, entry.lbl.lat]);
    if (pt.x < -margin || pt.y < -margin || pt.x > w + margin || pt.y > h + margin) {
      if (entry.shown) {
        entry.node.classList.add('is-culled');
        entry.shown = false;
      }
      continue;
    }

    const halfW = entry.w * 0.5;
    const halfH = entry.h * 0.5;
    const box = {
      left: pt.x - halfW,
      right: pt.x + halfW,
      top: pt.y - halfH,
      bottom: pt.y + halfH
    };

    if (acceptedBoxes.some((accepted) => boxesOverlap(box, accepted, collisionPad))) {
      if (entry.shown) {
        entry.node.classList.add('is-culled');
        entry.shown = false;
      }
      continue;
    }

    acceptedBoxes.push(box);
    const justShown = !entry.shown;
    if (justShown) {
      entry.node.classList.remove('is-culled');
      entry.shown = true;
    }
    if (
      justShown ||
      !Number.isFinite(entry.lastX) ||
      !Number.isFinite(entry.lastY) ||
      Math.abs(pt.x - entry.lastX) > 0.05 ||
      Math.abs(pt.y - entry.lastY) > 0.05
    ) {
      entry.lastX = pt.x;
      entry.lastY = pt.y;
      entry.node.style.transform = `translate3d(${pt.x}px, ${pt.y}px, 0) translate(-50%, -50%)`;
    }
  }
}

function positionLabels() {
  if (!map) return;
  scheduleLabelCollisionPass(true);
}

function renderLabels() {
  if (!map) return;
  rebuildLabelNodes();
  positionLabels();
}

let rightDownX = 0;
let rightDownY = 0;
let rightDragged = false;

document.addEventListener('pointerdown', (e) => {
  if (e.button === 2) {
    rightDownX = e.clientX;
    rightDownY = e.clientY;
    rightDragged = false;
  }
}, { capture: true, passive: true });

document.addEventListener('pointermove', (e) => {
  if ((e.buttons & 2) && Math.hypot(e.clientX - rightDownX, e.clientY - rightDownY) > 4) {
    rightDragged = true;
  }
}, { capture: true, passive: true });

function attachHiddenHitboxHandlers(node, lbl) {
  const show = (e) => {
    e.preventDefault();
    e.stopPropagation();
    lbl.visible = true;
    renderLabels();
    renderLabelList();
    saveSettings();
  };
  node.addEventListener('click', show);
  node.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (rightDragged) return;
    show(e);
  });
}

function attachLabelDrag(node, lbl, isDraggable = false) {
  node.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (rightDragged) return;
    state.selectedLabelId = lbl.id;
    syncLabelEditor();
    renderLabels();
    renderLabelList();
    document.querySelector('.tab-btn[data-tab="labels"]').click();
  });

  if (!isDraggable) {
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
      saveSettings();
    });
    return;
  }

  let dragging = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let startPt = null;

  node.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    startPt = map.project([lbl.lng, lbl.lat]);
    node.setPointerCapture(e.pointerId);
  });

  node.addEventListener('pointermove', (e) => {
    if (!dragging || !startPt) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (!moved && Math.hypot(dx, dy) > 3) {
      moved = true;
    }
    if (!moved) return;
    const x = startPt.x + dx;
    const y = startPt.y + dy;
    const ll = map.unproject([x, y]);
    lbl.lng = ll.lng;
    lbl.lat = ll.lat;
    node.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
  });

  const finishPointer = (e) => {
    if (!dragging) return;
    dragging = false;
    if (node.hasPointerCapture(e.pointerId)) {
      node.releasePointerCapture(e.pointerId);
    }
    if (moved) {
      saveSettings();
      const entry = labelNodes.get(lbl.id);
      if (entry) {
        entry.lastX = NaN;
        entry.lastY = NaN;
      }
      positionLabels();
    } else if (e.type === 'pointerup') {
      lbl.visible = false;
      if (state.selectedLabelId === lbl.id) {
        state.selectedLabelId = null;
        syncLabelEditor();
      }
      renderLabels();
      renderLabelList();
      saveSettings();
    }
    startPt = null;
  };

  node.addEventListener('pointerup', finishPointer);
  node.addEventListener('pointercancel', finishPointer);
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
      saveSettings();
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
      saveSettings();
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

  const borderColors = getEffectiveBorderColors();

  if (!map.getLayer('ne-undof-zone-fill')) {
    map.addLayer({
      id: 'ne-undof-zone-fill',
      type: 'fill',
      source: 'ne-undof-zone',
      layout: { visibility: state.showUndofZone ? 'visible' : 'none' },
      paint: {
        'fill-color': borderColors.undofFill,
        'fill-opacity': 0.34
      }
    });
  } else {
    map.setLayoutProperty('ne-undof-zone-fill', 'visibility', state.showUndofZone ? 'visible' : 'none');
    map.setPaintProperty('ne-undof-zone-fill', 'fill-color', borderColors.undofFill);
  }

  if (!map.getLayer('ne-undof-alpha-line')) {
    map.addLayer({
      id: 'ne-undof-alpha-line',
      type: 'line',
      source: 'ne-undof-alpha',
      layout: { visibility: state.showUndofZone ? 'visible' : 'none', 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': borderColors.undofLine,
        'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.9, 8, 1.4, 11, 1.8],
        'line-dasharray': [3, 2]
      }
    });
  } else {
    map.setLayoutProperty('ne-undof-alpha-line', 'visibility', state.showUndofZone ? 'visible' : 'none');
    map.setPaintProperty('ne-undof-alpha-line', 'line-color', borderColors.undofLine);
  }

  if (!map.getLayer('ne-undof-bravo-line')) {
    map.addLayer({
      id: 'ne-undof-bravo-line',
      type: 'line',
      source: 'ne-undof-bravo',
      layout: { visibility: state.showUndofZone ? 'visible' : 'none', 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': borderColors.undofLine,
        'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.9, 8, 1.4, 11, 1.8],
        'line-dasharray': [3, 2]
      }
    });
  } else {
    map.setLayoutProperty('ne-undof-bravo-line', 'visibility', state.showUndofZone ? 'visible' : 'none');
    map.setPaintProperty('ne-undof-bravo-line', 'line-color', borderColors.undofLine);
  }

  if (!map.getLayer('ne-golan-1923-line')) {
    map.addLayer({
      id: 'ne-golan-1923-line',
      type: 'line',
      source: 'ne-golan-1923',
      layout: { visibility: state.showGolan1923 ? 'visible' : 'none', 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': borderColors.golan1923,
        'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.05, 8, 1.55, 11, 2.0],
        'line-opacity': 0.92
      }
    });
  } else {
    map.setLayoutProperty('ne-golan-1923-line', 'visibility', state.showGolan1923 ? 'visible' : 'none');
    map.setPaintProperty('ne-golan-1923-line', 'line-color', borderColors.golan1923);
  }

  applyBorderColors();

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
  const zoneStyle = getSelectedZoneStyle();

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
    const st = getSelectedZoneStyle();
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
  saveSettings();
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
  const zoneStyle = getSelectedZoneStyle();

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
  saveSettings();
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

function cloneGeoJson(geojson) {
  return JSON.parse(JSON.stringify(geojson));
}

function saveOverlayToLibrary(ov) {
  state.savedShapes.push({
    id: `sh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: ov.name,
    kind: ov.kind || 'shape',
    swatch: ov.swatch,
    geojson: cloneGeoJson(ov.geojson)
  });
  renderSavedShapesList();
  saveSettings();
  showToast('Saved shape to library.');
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
    name.title = ov.name;

    const actions = document.createElement('div');
    actions.className = 'feature-actions';

    const saveBtn = document.createElement('button');
    saveBtn.type = 'button';
    saveBtn.className = 'feature-action-btn';
    saveBtn.textContent = 'Save';
    saveBtn.setAttribute('aria-label', `Save ${ov.name} to library`);
    saveBtn.addEventListener('click', () => saveOverlayToLibrary(ov));

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'label-icon-btn';
    del.textContent = '×';
    del.setAttribute('aria-label', `Remove ${ov.name}`);
    del.addEventListener('click', () => {
      state.overlays = state.overlays.filter((x) => x.id !== ov.id);
      syncCustomOverlaysToMap();
      renderOverlayList();
      saveSettings();
    });

    actions.append(saveBtn, del);
    row.append(swatch, name, actions);
    list.appendChild(row);
  });
}

function renderSavedShapesList() {
  const list = el('saved-shapes-list');
  if (!list) return;
  list.innerHTML = '';

  if (state.savedShapes.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-state';
    empty.textContent = 'No saved shapes yet. Click Save on any custom overlay to reuse it later.';
    list.appendChild(empty);
    return;
  }

  state.savedShapes.forEach((shape) => {
    const row = document.createElement('div');
    row.className = 'feature-item';

    const swatch = document.createElement('span');
    swatch.className = 'feature-swatch';
    swatch.style.background = shape.swatch || '#5F849E';

    const name = document.createElement('span');
    name.className = 'feature-name';
    name.textContent = shape.name;
    name.title = shape.name;

    const badge = document.createElement('span');
    badge.className = 'feature-type-badge';
    badge.textContent = shape.kind || 'shape';

    const actions = document.createElement('div');
    actions.className = 'feature-actions';

    const addBtn = document.createElement('button');
    addBtn.type = 'button';
    addBtn.className = 'feature-action-btn';
    addBtn.textContent = '+ Add';
    addBtn.setAttribute('aria-label', `Add ${shape.name} to map`);
    addBtn.addEventListener('click', () => {
      state.overlays.push({
        id: `ov-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: shape.name,
        kind: shape.kind || 'shape',
        swatch: shape.swatch,
        geojson: cloneGeoJson(shape.geojson)
      });
      syncCustomOverlaysToMap();
      renderOverlayList();
      saveSettings();
      showToast(`Added "${shape.name}" to map.`);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'label-icon-btn';
    delBtn.textContent = '×';
    delBtn.setAttribute('aria-label', `Delete saved shape ${shape.name}`);
    delBtn.addEventListener('click', () => {
      state.savedShapes = state.savedShapes.filter((s) => s.id !== shape.id);
      renderSavedShapesList();
      saveSettings();
    });

    actions.append(addBtn, delBtn);
    row.append(swatch, name, badge, actions);
    list.appendChild(row);
  });
}

function getDefaultExportBaseName() {
  const d = new Date();
  const stamp = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return `levant-map-${state.regionId}-${state.paletteId}-${state.exportScale}x-${stamp}`;
}

function sanitizeExportBaseName(raw) {
  let clean = String(raw || '').trim();
  // Strip any accidental trailing .png / .pdf / .jpg typed by the user
  clean = clean.replace(/\.(png|pdf|jpe?g|txt)$/i, '');
  // Replace filesystem-unsafe characters with dashes
  clean = clean.replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return clean || getDefaultExportBaseName();
}

// Export Modal
function openExportModal() {
  if (el('format-options')) {
    el('format-options').querySelectorAll('button').forEach((b) => {
      b.setAttribute('aria-pressed', b.dataset.format === state.exportFormat ? 'true' : 'false');
    });
  }
  if (el('export-pdf-sources')) el('export-pdf-sources').checked = state.exportPdfSourcesPage !== false;
  if (el('export-download-txt')) el('export-download-txt').checked = Boolean(state.exportDownloadTxt);
  const fnInput = el('export-filename-input');
  if (fnInput) {
    fnInput.value = state.exportCustomFilename || getDefaultExportBaseName();
  }
  updateExportSizePreview();
  renderExportSourcesList();
  el('export-modal').classList.remove('is-hidden');
}

function closeExportModal() {
  el('export-modal').classList.add('is-hidden');
}

function renderExportSourcesList() {
  const list = el('export-sources-list');
  if (!list || !map) return;
  const attr = buildExportAttribution({ map, state, palette: getPalette() });
  list.innerHTML = '';
  attr.sources.forEach((s) => {
    const row = document.createElement('div');
    row.className = 'export-source-row';
    const title = document.createElement('strong');
    title.textContent = s.license ? `${s.title} ` : s.title;
    if (s.license) {
      const lic = document.createElement('span');
      lic.className = 'export-source-license';
      lic.textContent = `[${s.license}]`;
      title.appendChild(lic);
    }
    row.appendChild(title);
    const detail = document.createElement('span');
    detail.textContent = s.detail;
    row.appendChild(detail);
    if (s.url) {
      const line = document.createElement('span');
      if (s.urlLabel) line.appendChild(document.createTextNode(`${s.urlLabel}: `));
      const link = document.createElement('a');
      link.href = s.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = s.url;
      line.appendChild(link);
      row.appendChild(line);
    }
    if (s.secondaryUrl) {
      const line = document.createElement('span');
      if (s.secondaryLabel) line.appendChild(document.createTextNode(`${s.secondaryLabel}: `));
      const link = document.createElement('a');
      link.href = s.secondaryUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = s.secondaryUrl;
      line.appendChild(link);
      row.appendChild(line);
    }
    if (s.endpoint) {
      const ep = document.createElement('span');
      ep.className = 'export-source-endpoint';
      ep.textContent = `${s.endpointLabel || 'Endpoint'}: ${s.endpoint}`;
      row.appendChild(ep);
    }
    list.appendChild(row);
  });
}

function updateExportSizePreview() {
  if (!map) return;
  const w = Math.round(map.getCanvas().clientWidth * state.exportScale);
  const h = Math.round(map.getCanvas().clientHeight * state.exportScale);
  const isPdf = state.exportFormat === 'pdf';
  const includeSourcesPage = state.exportPdfSourcesPage !== false;
  const pdfSourcesRow = el('export-pdf-sources-row');
  if (pdfSourcesRow) pdfSourcesRow.hidden = !isPdf;
  const fmt = isPdf
    ? (includeSourcesPage ? 'PDF (2 pages: map + clickable sources)' : 'PDF (1 page: map only)')
    : 'PNG';
  el('export-size-preview').textContent = `Output dimensions: ${w} x ${h} px ${fmt}`;
  const extEl = el('export-filename-ext');
  if (extEl) {
    extEl.textContent = isPdf ? '.pdf' : '.png';
  }
  const btn = el('export-confirm-btn');
  if (btn && !btn.disabled) {
    btn.textContent = isPdf ? 'Download PDF' : 'Download PNG';
  }
}

async function runExport() {
  const btn = el('export-confirm-btn');
  const isPdf = state.exportFormat === 'pdf';
  const rawName = el('export-filename-input')?.value ?? state.exportCustomFilename;
  const baseName = sanitizeExportBaseName(rawName);
  btn.disabled = true;
  btn.textContent = 'Exporting...';
  try {
    const result = isPdf
      ? await exportMapToPDF({
        map,
        state,
        palette: getPalette(),
        scale: state.exportScale,
        showCreditLine: false,
        includeSourcesPage: state.exportPdfSourcesPage !== false,
        filename: `${baseName}.pdf`
      })
      : await exportMapToPNG({
        map,
        state,
        palette: getPalette(),
        scale: state.exportScale,
        showCreditLine: false,
        filename: `${baseName}.png`
      });

    if (state.exportDownloadTxt && result.attribution) {
      downloadTextFile(`${baseName}-sources.txt`, result.attribution.plainText);
    }

    closeExportModal();
    showToast(`Saved ${result.width} x ${result.height} ${isPdf ? 'PDF' : 'PNG'}.`);
  } catch (err) {
    showToast(`Export failed: ${err.message}`, true);
  } finally {
    btn.disabled = false;
    btn.textContent = isPdf ? 'Download PDF' : 'Download PNG';
  }
}

// Initialize MapLibre
function initMap() {
  if (typeof window.maplibregl === 'undefined') {
    setTimeout(initMap, 80);
    return;
  }

  const startRegion = REGION_PRESETS.find((r) => r.id === state.regionId) || REGION_PRESETS[0];
  const initialCenter = Array.isArray(state.center) ? state.center : startRegion.center;
  const initialZoom = Number.isFinite(state.zoom) ? state.zoom : startRegion.zoom;
  const initialBearing = Number.isFinite(state.bearing) ? state.bearing : (startRegion.bearing || 0);
  const initialPitch = Number.isFinite(state.pitch) ? state.pitch : (startRegion.pitch || 0);

  map = new window.maplibregl.Map({
    container: 'map',
    style: buildMapLibreStyle(state.paletteId, {
      showTerrain: state.showTerrain,
      showRivers: state.showRivers,
      riversColor: state.riversColor,
      showRoads: state.showRoads,
      roadsColor: state.roadsColor,
      showAdmin4: state.showAdmin4,
      admin4Color: state.admin4Color,
      showUrban: state.showUrban,
      urbanColor: state.urbanColor,
      terrainStrength: state.terrainStrength,
      disputedBorderStyle: state.disputedBorderStyle,
      disputedBorderColor: state.disputedBorderColor
    }),
    center: initialCenter,
    zoom: initialZoom,
    bearing: initialBearing,
    pitch: initialPitch,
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
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (map) {
          renderLabels();
          renderInset();
        }
      });
    }
  });

  map.on('error', (e) => {
    if (e && e.error && String(e.error).includes('tile')) {
      el('loading-banner').textContent = 'Some map tiles failed to load. Check your connection.';
    }
  });

  map.on('move', () => {
    scheduleOverlayUpdate(true);
  });

  map.on('moveend', () => {
    scheduleLabelCollisionPass(true);
    const c = map.getCenter();
    state.center = [c.lng, c.lat];
    state.zoom = map.getZoom();
    state.bearing = map.getBearing();
    state.pitch = map.getPitch();
    saveSettings();
  });

  map.on('rotate', () => {
    scheduleOverlayUpdate(false);
  });

  map.on('resize', () => {
    const canvas = map.getCanvas();
    cachedArtboardW = canvas.clientWidth;
    cachedArtboardH = canvas.clientHeight;
    scheduleOverlayUpdate(true);
  });

  map.on('click', (e) => {
    if (!state.interactionMode) {
      if (state.selectedLabelId) {
        state.selectedLabelId = null;
        syncLabelEditor();
        renderLabels();
        renderLabelList();
      }
      return;
    }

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
      saveSettings();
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

window.addEventListener('pagehide', () => {
  if (saveTimer !== null) saveSettings(true);
});

// Shareable URL hash (#s=...) with label diff + deflate-raw compression
const SHARE_HASH_PREFIX = '#s=';
const SHARE_MAX_URL_LEN = 6000;

function bytesToBase64Url(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  let b64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (b64.length % 4) b64 += '=';
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function compressSharePayload(obj) {
  const jsonBytes = new TextEncoder().encode(JSON.stringify(obj));
  if (typeof CompressionStream === 'function') {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    writer.write(jsonBytes);
    writer.close();
    const compressed = new Uint8Array(await new Response(cs.readable).arrayBuffer());
    return `z:${bytesToBase64Url(compressed)}`;
  }
  return `j:${bytesToBase64Url(jsonBytes)}`;
}

async function decompressSharePayload(token) {
  if (!token || typeof token !== 'string') return null;
  if (token.startsWith('z:')) {
    if (typeof DecompressionStream !== 'function') return null;
    const raw = base64UrlToBytes(token.slice(2));
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    writer.write(raw);
    writer.close();
    const jsonBytes = new Uint8Array(await new Response(ds.readable).arrayBuffer());
    return JSON.parse(new TextDecoder().decode(jsonBytes));
  }
  if (token.startsWith('j:')) {
    const jsonBytes = base64UrlToBytes(token.slice(2));
    return JSON.parse(new TextDecoder().decode(jsonBytes));
  }
  return null;
}

function buildSharePayload(includeOverlays = true) {
  const cfg = {};
  for (const key of PERSISTED_KEYS) {
    if (key === 'labels' || key === 'overlays') continue;
    cfg[key] = state[key];
  }
  if (map) {
    const c = map.getCenter();
    cfg.center = [Number(c.lng.toFixed(4)), Number(c.lat.toFixed(4))];
    cfg.zoom = Number(map.getZoom().toFixed(2));
    cfg.bearing = Number(map.getBearing().toFixed(1));
    cfg.pitch = Number(map.getPitch().toFixed(1));
  }

  // Diff labels against INITIAL_LABELS so hiding 200+ villages stays tiny
  const baseById = new Map(INITIAL_LABELS.map((l) => [l.id, l]));
  const seenIds = new Set();
  const h = []; // hidden (default visible)
  const s = []; // shown (default hidden)
  const m = {}; // modified fields
  const a = []; // added custom labels

  const diffKeys = ['text', 'lng', 'lat', 'type', 'size', 'color', 'fontFamily', 'weight', 'italic', 'scale', 'showDot'];
  for (const lbl of state.labels) {
    const base = baseById.get(lbl.id);
    if (!base) {
      a.push(lbl);
      continue;
    }
    seenIds.add(lbl.id);
    if (Boolean(lbl.visible) !== Boolean(base.visible)) {
      if (lbl.visible) s.push(lbl.id);
      else h.push(lbl.id);
    }
    const patch = {};
    let changed = false;
    for (const k of diffKeys) {
      const lv = lbl[k];
      const bv = base[k];
      if (k === 'lng' || k === 'lat') {
        if (Math.abs((Number(lv) || 0) - (Number(bv) || 0)) > 1e-5) {
          patch[k] = Number(Number(lv).toFixed(5));
          changed = true;
        }
      } else if (lv !== bv && !(lv === undefined && bv === undefined)) {
        patch[k] = lv === undefined ? null : lv;
        changed = true;
      }
    }
    if (changed) m[lbl.id] = patch;
  }
  const d = []; // deleted default labels
  for (const base of INITIAL_LABELS) {
    if (!seenIds.has(base.id)) d.push(base.id);
  }

  const labelDiff = {};
  if (h.length) labelDiff.h = h;
  if (s.length) labelDiff.s = s;
  if (d.length) labelDiff.d = d;
  if (Object.keys(m).length) labelDiff.m = m;
  if (a.length) labelDiff.a = a;

  const payload = { v: 1, c: cfg, l: labelDiff };
  if (includeOverlays && Array.isArray(state.overlays) && state.overlays.length > 0) {
    payload.o = state.overlays;
  }
  return payload;
}

function expandSharePayloadToEnvelope(payload) {
  if (!payload || typeof payload !== 'object' || !payload.c) return null;
  const data = { ...payload.c };
  const l = payload.l || {};
  const hiddenSet = new Set(Array.isArray(l.h) ? l.h : []);
  const shownSet = new Set(Array.isArray(l.s) ? l.s : []);
  const deletedSet = new Set(Array.isArray(l.d) ? l.d : []);
  const mods = (l.m && typeof l.m === 'object') ? l.m : {};
  const added = Array.isArray(l.a) ? l.a : [];

  const labels = [];
  for (const base of INITIAL_LABELS) {
    if (deletedSet.has(base.id)) continue;
    const item = { ...base };
    if (hiddenSet.has(base.id)) item.visible = false;
    else if (shownSet.has(base.id)) item.visible = true;
    const patch = mods[base.id];
    if (patch && typeof patch === 'object') {
      Object.assign(item, patch);
    }
    labels.push(item);
  }
  for (const extra of added) {
    if (extra && typeof extra === 'object') labels.push(extra);
  }
  data.labels = labels;
  data.overlays = Array.isArray(payload.o) ? payload.o : [];
  return {
    version: STORAGE_VERSION,
    expiresAt: Date.now() + FIVE_YEARS_MS,
    data
  };
}

async function copyShareLink() {
  const btn = el('share-link-btn');
  if (btn) btn.disabled = true;
  try {
    const baseUrl = `${window.location.origin}${window.location.pathname}`;
    let skippedOverlays = false;
    let encoded = await compressSharePayload(buildSharePayload(true));
    let shareUrl = `${baseUrl}${SHARE_HASH_PREFIX}${encodeURIComponent(encoded)}`;

    if (shareUrl.length > SHARE_MAX_URL_LEN && state.overlays?.length > 0) {
      encoded = await compressSharePayload(buildSharePayload(false));
      shareUrl = `${baseUrl}${SHARE_HASH_PREFIX}${encodeURIComponent(encoded)}`;
      skippedOverlays = true;
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = shareUrl;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }

    if (skippedOverlays) {
      showToast(`Link copied (${shareUrl.length} chars). Large overlays were omitted.`);
    } else if (shareUrl.length > SHARE_MAX_URL_LEN) {
      showToast(`Long link copied (${shareUrl.length} chars) — messaging apps may truncate it.`);
    } else {
      showToast(`Share link copied (${shareUrl.length} chars).`);
    }
  } catch (err) {
    showToast(`Could not create share link: ${err.message}`, true);
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function applyShareHashIfPresent() {
  const hash = window.location.hash || '';
  if (!hash.startsWith(SHARE_HASH_PREFIX)) return false;
  try {
    const token = decodeURIComponent(hash.slice(SHARE_HASH_PREFIX.length));
    const payload = await decompressSharePayload(token);
    const envelope = expandSharePayloadToEnvelope(payload);
    if (!envelope) return false;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    // Clean hash so later edits persist cleanly on refresh
    window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    return true;
  } catch {
    return false;
  }
}

// Boot
(async function boot() {
  const loadedFromShare = await applyShareHashIfPresent();
  loadSettings();
  initControls();
  applySettingsToUI();
  initMap();
  if (loadedFromShare) {
    showToast('Loaded shared map view & settings.');
  }
})();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('Service worker registration failed:', err);
    });
  });
}

