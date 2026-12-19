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
  'paperOpacity',
  'showTerrain',
  'terrainStrength',
  'showFolds',
  // Lines tab
  'disputedBorderStyle',
  'lastDisputedStyle',
  'showGolan1923',
  'showUndofZone',
  'showAdmin4',
  'showGrid',
  'gridColor',
  'gridStep',
  'showGridLabels',
  'showRivers',
  'showRoads',
  'showUrban',
  'showFrame',
  'showInset',
  'insetPosition',
  'showCompass',
  'showScale',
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

  // Export modal
  'exportScale',
  'exportIncludeCredit',
  // Map viewport
  'center',
  'zoom',
  'bearing',
  'pitch',
  // Reserved for upcoming features
  'savedColors',
  'savedShapes'
];

const VALID_LABEL_TYPES = new Set(['country', 'region', 'water', 'city', 'peak', 'custom']);

const state = {
  regionId: 'golan-south',
  paletteId: 'os-survey',
  aspectId: 'free',
  fontFamily: 'Readex Pro',
  paperOpacity: 0.20,
  terrainStrength: 1.0,
  showTerrain: false,
  showRivers: true,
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
  lastDisputedStyle: 'dotted',
  showGolan1923: true,
  showUndofZone: false,
  showInset: true,
  insetPosition: 'right',
  showCompass: true,
  showScale: true,
  exportScale: 2,
  exportIncludeCredit: false,
  center: null, // [lng, lat]
  zoom: null,
  bearing: 0,
  pitch: 0,
  labels: INITIAL_LABELS.map((l) => ({ ...l })),
  showCityDots: true,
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
let overlayRafId = null;
let overlayNeedsFull = false;
let overlayNeedsCompass = false;
let lastScaleKm = null;
let lastScalePx = null;
let lastCompassBearing = null;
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

const ATLAS_PIGMENT_SWATCHES = [
  { hex: '#B56E2D', name: 'Ochre Amber' },
  { hex: '#A8382B', name: 'Vermilion Crimson' },
  { hex: '#456D85', name: 'Slate Indigo' },
  { hex: '#5F7347', name: 'Olive Sage' },
  { hex: '#8C5A3C', name: 'Burnt Sienna' },
  { hex: '#6F5A78', name: 'Imperial Plum' },
  { hex: '#3B6E68', name: 'Levantine Teal' },
  { hex: '#C9A24B', name: 'Gilded Brass' },
  { hex: '#2A2117', name: 'Espresso Ink' },
  { hex: '#7A4F5A', name: 'Damask Rose' }
];

function normalizeHex(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = trimmed.match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return null;
  return `#${match[1].toUpperCase()}`;
}

function hexToHsl(hex) {
  const norm = normalizeHex(hex) || '#B56E2D';
  const r = parseInt(norm.slice(1, 3), 16) / 255;
  const g = parseInt(norm.slice(3, 5), 16) / 255;
  const b = parseInt(norm.slice(5, 7), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (d !== 0) {
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)); break;
      case g: h = ((b - r) / d + 2); break;
      case b: h = ((r - g) / d + 4); break;
    }
    h *= 60;
  }

  return {
    h: Math.round(h) % 360,
    s: Math.round(s * 100),
    l: Math.max(12, Math.min(88, Math.round(l * 100)))
  };
}

function hslToHex(h, s, l) {
  const hh = ((Number(h) % 360) + 360) % 360;
  const ss = Math.max(0, Math.min(100, Number(s))) / 100;
  const ll = Math.max(0, Math.min(100, Number(l))) / 100;
  const c = (1 - Math.abs(2 * ll - 1)) * ss;
  const x = c * (1 - Math.abs(((hh / 60) % 2) - 1));
  const m = ll - c / 2;
  let r = 0, g = 0, b = 0;

  if (hh < 60) { r = c; g = x; }
  else if (hh < 120) { r = x; g = c; }
  else if (hh < 180) { g = c; b = x; }
  else if (hh < 240) { g = x; b = c; }
  else if (hh < 300) { r = x; b = c; }
  else { r = c; b = x; }

  const toHex = (v) => Math.round((v + m) * 255).toString(16).padStart(2, '0').toUpperCase();
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function refreshSavedColorsUI() {
  lineColorPickerCtrl?.refreshSavedColors();
  zoneColorPickerCtrl?.refreshSavedColors();
}

function createCartographicColorPicker({ container, initialHex, labelPrefix, onChange }) {
  if (!container) return;
  let currentHex = normalizeHex(initialHex) || '#B56E2D';
  let { h, s, l } = hexToHsl(currentHex);
  let savedSwatchBtns = [];

  const swatchGrid = document.createElement('div');
  swatchGrid.className = 'atlas-swatches';
  swatchGrid.setAttribute('role', 'group');
  swatchGrid.setAttribute('aria-label', `${labelPrefix} pigment swatches`);

  const swatchBtns = ATLAS_PIGMENT_SWATCHES.map((sw) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'atlas-swatch';
    btn.style.backgroundColor = sw.hex;
    btn.dataset.hex = sw.hex;
    btn.setAttribute('aria-label', `${labelPrefix} color ${sw.name} (${sw.hex})`);
    btn.title = `${sw.name} (${sw.hex})`;
    btn.addEventListener('click', () => {
      applyHex(sw.hex, true);
    });
    swatchGrid.appendChild(btn);
    return btn;
  });

  const slidersWrap = document.createElement('div');
  slidersWrap.className = 'hsl-sliders';

  function makeSliderRow(label, key, min, max, initialVal, extraClass = '') {
    const row = document.createElement('div');
    row.className = 'hsl-row';

    const lbl = document.createElement('span');
    lbl.className = 'hsl-row-label';
    lbl.textContent = label;

    const input = document.createElement('input');
    input.type = 'range';
    input.className = `hsl-range${extraClass ? ` ${extraClass}` : ''}`;
    input.min = String(min);
    input.max = String(max);
    input.value = String(initialVal);
    input.setAttribute('aria-label', `${labelPrefix} ${key}`);

    const val = document.createElement('span');
    val.className = 'hsl-row-val';
    val.textContent = key === 'hue' ? `${initialVal}°` : `${initialVal}%`;

    row.append(lbl, input, val);
    slidersWrap.appendChild(row);
    return { input, val };
  }

  const hCtrl = makeSliderRow('H', 'hue', 0, 360, h, 'is-hue');
  const sCtrl = makeSliderRow('S', 'saturation', 0, 100, s);
  const lCtrl = makeSliderRow('L', 'lightness', 12, 88, l);

  const hexRow = document.createElement('div');
  hexRow.className = 'color-hex-row';

  const chip = document.createElement('span');
  chip.className = 'color-preview-chip';
  chip.setAttribute('aria-hidden', 'true');

  const hexInput = document.createElement('input');
  hexInput.type = 'text';
  hexInput.className = 'color-hex-input';
  hexInput.maxLength = 7;
  hexInput.spellcheck = false;
  hexInput.autocomplete = 'off';
  hexInput.placeholder = '#RRGGBB';
  hexInput.setAttribute('aria-label', `${labelPrefix} hex color code`);

  const saveColorBtn = document.createElement('button');
  saveColorBtn.type = 'button';
  saveColorBtn.className = 'color-save-btn';
  saveColorBtn.textContent = 'Save color';
  saveColorBtn.addEventListener('click', () => {
    const validHex = normalizeHex(hexInput.value);
    if (!validHex) {
      hexInput.classList.add('is-invalid');
      showToast('Enter a valid #RRGGBB hex color first.', true);
      return;
    }
    applyHex(validHex, true, false);
    const exists = state.savedColors.some((c) => normalizeHex(c) === validHex);
    if (exists) {
      showToast(`Color ${validHex} is already saved.`);
      return;
    }
    state.savedColors.push(validHex);
    saveSettings();
    refreshSavedColorsUI();
    showToast(`Saved color ${validHex}.`);
  });

  hexRow.append(chip, hexInput, saveColorBtn);

  const savedSection = document.createElement('div');
  savedSection.className = 'saved-colors-section';
  savedSection.hidden = true;

  const savedLabel = document.createElement('span');
  savedLabel.className = 'saved-colors-label';
  savedLabel.textContent = 'Saved colors';

  const savedRow = document.createElement('div');
  savedRow.className = 'saved-swatches-row';
  savedRow.setAttribute('role', 'group');
  savedRow.setAttribute('aria-label', `${labelPrefix} saved colors`);

  savedSection.append(savedLabel, savedRow);
  container.append(swatchGrid, slidersWrap, hexRow, savedSection);

  function renderSavedColors() {
    savedRow.innerHTML = '';
    savedSwatchBtns = [];
    if (!Array.isArray(state.savedColors) || state.savedColors.length === 0) {
      savedSection.hidden = true;
      return;
    }
    savedSection.hidden = false;
    state.savedColors.forEach((rawHex) => {
      const hex = normalizeHex(rawHex);
      if (!hex) return;
      const wrap = document.createElement('div');
      wrap.className = 'saved-swatch-wrap';

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'saved-swatch-btn';
      btn.style.backgroundColor = hex;
      btn.dataset.hex = hex;
      btn.title = hex;
      btn.setAttribute('aria-label', `${labelPrefix} saved color ${hex}`);
      const isActive = hex === currentHex;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
      btn.addEventListener('click', () => {
        applyHex(hex, true);
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'saved-swatch-del';
      delBtn.textContent = '×';
      delBtn.title = `Remove ${hex}`;
      delBtn.setAttribute('aria-label', `Remove saved color ${hex}`);
      delBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        state.savedColors = state.savedColors.filter((c) => normalizeHex(c) !== hex);
        saveSettings();
        refreshSavedColorsUI();
      });

      wrap.append(btn, delBtn);
      savedRow.appendChild(wrap);
      savedSwatchBtns.push(btn);
    });
  }

  function syncUI(skipHexInput = false) {
    chip.style.backgroundColor = currentHex;
    hCtrl.input.value = String(h);
    hCtrl.val.textContent = `${h}°`;
    sCtrl.input.value = String(s);
    sCtrl.val.textContent = `${s}%`;
    lCtrl.input.value = String(l);
    lCtrl.val.textContent = `${l}%`;

    sCtrl.input.style.background = `linear-gradient(to right, hsl(${h}, 0%, ${l}%), hsl(${h}, 100%, ${l}%))`;
    lCtrl.input.style.background = `linear-gradient(to right, hsl(${h}, ${s}%, 12%), hsl(${h}, ${s}%, 50%), hsl(${h}, ${s}%, 88%))`;

    if (!skipHexInput) {
      hexInput.value = currentHex;
      hexInput.classList.remove('is-invalid');
    }

    swatchBtns.forEach((btn) => {
      const isActive = btn.dataset.hex === currentHex;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });

    savedSwatchBtns.forEach((btn) => {
      const isActive = btn.dataset.hex === currentHex;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
  }

  function applyHex(rawHex, emit = false, skipHexInput = false) {
    const norm = normalizeHex(rawHex);
    if (!norm) return false;
    currentHex = norm;
    ({ h, s, l } = hexToHsl(currentHex));
    syncUI(skipHexInput);
    if (emit && onChange) onChange(currentHex);
    return true;
  }

  function handleHslInput() {
    h = Number(hCtrl.input.value);
    s = Number(sCtrl.input.value);
    l = Number(lCtrl.input.value);
    currentHex = hslToHex(h, s, l);
    syncUI(false);
    if (onChange) onChange(currentHex);
  }

  hCtrl.input.addEventListener('input', handleHslInput);
  sCtrl.input.addEventListener('input', handleHslInput);
  lCtrl.input.addEventListener('input', handleHslInput);

  hexInput.addEventListener('input', () => {
    const raw = hexInput.value.trim();
    if (!raw) {
      hexInput.classList.add('is-invalid');
      return;
    }
    const ok = applyHex(raw, true, true);
    hexInput.classList.toggle('is-invalid', !ok);
  });

  hexInput.addEventListener('blur', () => {
    const norm = normalizeHex(hexInput.value);
    if (norm) {
      hexInput.value = norm;
      hexInput.classList.remove('is-invalid');
    } else {
      hexInput.value = currentHex;
      hexInput.classList.remove('is-invalid');
    }
  });

  syncUI(false);
  renderSavedColors();
  return {
    setHex: (hex) => applyHex(hex, false, false),
    refreshSavedColors: renderSavedColors
  };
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

function mergeLabels(savedLabels) {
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
    if (typeof saved.type === 'string' && VALID_LABEL_TYPES.has(saved.type)) lbl.type = saved.type;
    if (typeof saved.size === 'number' && Number.isFinite(saved.size)) {
      lbl.size = Math.max(9, Math.min(38, saved.size));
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
  if (typeof data.showGrid === 'boolean') state.showGrid = data.showGrid;
  if (typeof data.gridColor === 'string' && GRID_COLORS[data.gridColor]) {
    state.gridColor = data.gridColor;
  }
  if (typeof data.gridStep === 'string' && ['auto', '0.25', '0.5', '1', '2'].includes(data.gridStep)) {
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
  if (Array.isArray(data.labels)) {
    state.labels = mergeLabels(data.labels);
  }
  state.showCityDots = typeof data.showCityDots === 'boolean' ? data.showCityDots : true;

  // Export modal
  if (data.exportScale === 1 || data.exportScale === 2 || data.exportScale === 3) {
    state.exportScale = data.exportScale;
  }
  if (typeof data.exportIncludeCredit === 'boolean') {
    state.exportIncludeCredit = data.exportIncludeCredit;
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

  // Labels
  if (el('toggle-city-dots')) el('toggle-city-dots').checked = state.showCityDots;
  el('label-layer')?.classList.toggle('hide-city-dots', !state.showCityDots);

  // Export modal
  el('scale-options')?.querySelectorAll('button').forEach((btn) => {
    btn.setAttribute('aria-pressed', Number(btn.dataset.scale) === state.exportScale ? 'true' : 'false');
  });
  if (el('export-include-credit')) {
    el('export-include-credit').checked = Boolean(state.exportIncludeCredit);
  }

  syncConditionalControls();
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
    renderLabels();
    renderInset();
    saveSettings();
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
    if (disputedSel.value !== 'hidden') {
      state.lastDisputedStyle = disputedSel.value;
      disputedToggle.checked = true;
    } else {
      disputedToggle.checked = false;
    }
    syncConditionalControls();
    applyDisputedBorderStyle();
    saveSettings();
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

  lineColorPickerCtrl = createCartographicColorPicker({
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

  zoneColorPickerCtrl = createCartographicColorPicker({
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

  el('toggle-city-dots').addEventListener('change', (e) => {
    state.showCityDots = e.target.checked;
    el('label-layer').classList.toggle('hide-city-dots', !state.showCityDots);
    renderLabels();
    saveSettings();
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

  el('export-include-credit').addEventListener('change', (e) => {
    state.exportIncludeCredit = e.target.checked;
    saveSettings();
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
      showRivers: state.showRivers,
      showRoads: state.showRoads,
      showAdmin4: state.showAdmin4,
      showUrban: state.showUrban,
      terrainStrength: state.terrainStrength,
      disputedBorderStyle: state.disputedBorderStyle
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
      scheduleOverlayUpdate(true);
    });
  }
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
      positionLabels();
      renderInset();
      renderScaleBar();
    }
    if (doCompass) {
      renderCompass();
    }
  });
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
  const bearing = Math.round(-map.getBearing()) || 0;
  if (bearing === lastCompassBearing) return;
  const svg = el('compass-rose')?.querySelector('svg');
  if (!svg) return;
  lastCompassBearing = bearing;
  svg.style.transform = `rotate(${bearing}deg)`;
}

function renderScaleBar() {
  if (!map || !state.showScale) return;
  const sb = computeScaleBar(map);
  if (sb.km === lastScaleKm && sb.px === lastScalePx) return;
  lastScaleKm = sb.km;
  lastScalePx = sb.px;
  el('scale-km-label').textContent = `${sb.km} km`;
  el('scale-bar-line').style.width = `${sb.px}px`;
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
    if (!lbl.visible) hiddenLabels.push(lbl);
    else visibleLabels.push(lbl);
  }

  // Build hidden-label hitboxes (never participate in collision)
  for (const lbl of hiddenLabels) {
    const node = document.createElement('div');
    node.className = 'map-label-node is-hidden-hitbox';
    const labelWeight = lbl.type === 'water' ? 400 : (fontMeta?.weight || 700);
    node.style.fontFamily = `"${state.fontFamily}", "Amiri", "Noto Naskh Arabic", sans-serif`;
    node.style.fontWeight = String(labelWeight);
    node.style.transform = 'translate3d(0px, 0px, 0) translate(-50%, -50%)';
    node.style.display = 'none';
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
    const diff = getLabelPriority(b) - getLabelPriority(a);
    if (diff !== 0) return diff;
    if (a.id === selectedId) return -1;
    if (b.id === selectedId) return 1;
    return 0;
  });

  // Build all visible nodes before measuring to avoid layout thrashing
  for (const lbl of visibleLabels) {
    const node = document.createElement('div');
    node.className = 'map-label-node';
    const labelWeight = lbl.type === 'water' ? 400 : (fontMeta?.weight || 700);
    node.style.fontFamily = `"${state.fontFamily}", "Amiri", "Noto Naskh Arabic", sans-serif`;
    node.style.fontWeight = String(labelWeight);
    node.style.transform = 'translate3d(0px, 0px, 0) translate(-50%, -50%)';

    if (lbl.id === selectedId) node.classList.add('is-selected');
    node.dataset.type = lbl.type;
    node.style.fontSize = `${lbl.size}px`;
    node.style.color = p.labelColors[lbl.type] || p.labelColors.custom;
    node.style.textShadow = `0 0 3px ${p.haloColor}, 0 0 6px ${p.haloColor}, 1px 0 2px ${p.haloColor}, -1px 0 2px ${p.haloColor}`;
    node.title = lbl.type === 'country'
      ? 'Drag to move | Left-click to hide | Right-click to edit'
      : 'Left-click to hide | Right-click to edit';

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

function positionLabels() {
  if (!map) return;
  const canvas = map.getCanvas();
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const margin = 80;

  // Position hidden-label hitboxes (no collision)
  for (const entry of hiddenLabelEntries) {
    const pt = map.project([entry.lbl.lng, entry.lbl.lat]);
    if (pt.x < -margin || pt.y < -margin || pt.x > w + margin || pt.y > h + margin) {
      if (entry.shown) {
        entry.node.style.display = 'none';
        entry.shown = false;
      }
      continue;
    }
    if (!entry.shown) {
      entry.node.style.display = '';
      entry.shown = true;
    }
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

  // Priority-based pure-math collision detection using cached { w, h }
  const acceptedBoxes = [];
  const collisionPad = 6;

  for (const entry of visibleLabelEntries) {
    const pt = map.project([entry.lbl.lng, entry.lbl.lat]);
    if (pt.x < -margin || pt.y < -margin || pt.x > w + margin || pt.y > h + margin) {
      if (entry.shown) {
        entry.node.style.display = 'none';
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
        entry.node.style.display = 'none';
        entry.shown = false;
      }
      continue;
    }

    acceptedBoxes.push(box);
    if (!entry.shown) {
      entry.node.style.display = '';
      entry.shown = true;
    }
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
}, true);

document.addEventListener('pointermove', (e) => {
  if ((e.buttons & 2) && Math.hypot(e.clientX - rightDownX, e.clientY - rightDownY) > 4) {
    rightDragged = true;
  }
}, true);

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

function attachLabelDrag(node, lbl) {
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

  if (lbl.type !== 'country') {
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
  const initialCenter = Array.isArray(state.center) ? state.center : startRegion.center;
  const initialZoom = Number.isFinite(state.zoom) ? state.zoom : startRegion.zoom;
  const initialBearing = Number.isFinite(state.bearing) ? state.bearing : (startRegion.bearing || 0);
  const initialPitch = Number.isFinite(state.pitch) ? state.pitch : (startRegion.pitch || 0);

  map = new window.maplibregl.Map({
    container: 'map',
    style: buildMapLibreStyle(state.paletteId, {
      showTerrain: state.showTerrain,
      showRivers: state.showRivers,
      showRoads: state.showRoads,
      showAdmin4: state.showAdmin4,
      showUrban: state.showUrban,
      terrainStrength: state.terrainStrength,
      disputedBorderStyle: state.disputedBorderStyle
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

loadSettings();
initControls();
applySettingsToUI();
initMap();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.warn('Service worker registration failed:', err);
    });
  });
}

