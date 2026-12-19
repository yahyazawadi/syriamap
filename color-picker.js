// Levant Map Studio — Shared Cartographic Color Palette & Picker

export const ATLAS_PIGMENT_SWATCHES = [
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

export function normalizeHex(raw) {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  const match = trimmed.match(/^#?([0-9a-fA-F]{6})$/);
  if (!match) return null;
  return `#${match[1].toUpperCase()}`;
}

export function hexToHsl(hex) {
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

export function hslToHex(h, s, l) {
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

export function darkenHex(hex, amount = 0.28) {
  const norm = normalizeHex(hex);
  if (!norm) return '#3B5C73';
  const factor = Math.max(0, Math.min(1, 1 - amount));
  const toHex = (offset) => {
    const val = parseInt(norm.slice(offset, offset + 2), 16);
    return Math.max(0, Math.min(255, Math.round(val * factor))).toString(16).padStart(2, '0').toUpperCase();
  };
  return `#${toHex(1)}${toHex(3)}${toHex(5)}`;
}

export function createCartographicColorPicker({
  container,
  initialHex,
  labelPrefix,
  getSavedColors = () => [],
  onSaveColor,
  onRemoveSavedColor,
  onNotify,
  onChange
}) {
  if (!container) return null;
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
      if (onNotify) onNotify('Enter a valid #RRGGBB hex color first.', true);
      return;
    }
    applyHex(validHex, true, false);
    const saved = getSavedColors();
    const exists = Array.isArray(saved) && saved.some((c) => normalizeHex(c) === validHex);
    if (exists) {
      if (onNotify) onNotify(`Color ${validHex} is already saved.`);
      return;
    }
    if (onSaveColor) onSaveColor(validHex);
    if (onNotify) onNotify(`Saved color ${validHex}.`);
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
    const savedColors = getSavedColors();
    if (!Array.isArray(savedColors) || savedColors.length === 0) {
      savedSection.hidden = true;
      return;
    }
    savedSection.hidden = false;
    savedColors.forEach((rawHex) => {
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
        if (onRemoveSavedColor) onRemoveSavedColor(hex);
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
