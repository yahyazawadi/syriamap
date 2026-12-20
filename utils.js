// Levant Map Studio — Texture, Inset Locator, Compass & High-Res PNG Export Compositor
import { GRID_COLORS, MAP_FONTS, getLabelCategory } from './data.js';
import { INSET_BOUNDS, INSET_COUNTRIES } from './inset-natural-earth.js';
import { normalizeHex } from './color-picker.js';

export function resolveLabelStyle(label, state, palette, fontMeta = null) {
  const category = getLabelCategory(label?.type);
  const catStyle = state?.labelStyles?.[category] || {};
  const visible = Boolean(label?.visible) && catStyle.visible !== false;

  const catFont = (catStyle.fontFamily && catStyle.fontFamily !== 'default') ? catStyle.fontFamily : null;
  const fontFamily = catFont || state?.fontFamily || palette?.defaultFont || 'Readex Pro';
  const resolvedFontMeta = (fontMeta && fontMeta.id === fontFamily)
    ? fontMeta
    : (MAP_FONTS.find((f) => f.id === fontFamily) || null);
  const defaultWeight = label?.type === 'water'
    ? 400
    : (resolvedFontMeta?.weight || ((fontFamily === 'Readex Pro' || fontFamily === 'Majalla') ? 400 : 700));
  const parsedWeight = (catStyle.weight && catStyle.weight !== 'default') ? Number(catStyle.weight) : NaN;
  const globalBold = Boolean(state?.labelGlobalBold);
  const availableWeights = Array.isArray(resolvedFontMeta?.weights) && resolvedFontMeta.weights.length > 0
    ? resolvedFontMeta.weights
    : null;
  const resolveAvailableWeight = (desired) => {
    if (!availableWeights || availableWeights.includes(desired)) return desired;
    let best = availableWeights[0];
    let bestDist = Math.abs(best - desired);
    for (let i = 1; i < availableWeights.length; i++) {
      const w = availableWeights[i];
      const dist = Math.abs(w - desired);
      if (dist < bestDist || (dist === bestDist && w < best)) {
        best = w;
        bestDist = dist;
      }
    }
    return best;
  };
  const fontWeight = (Number.isFinite(parsedWeight) && (!availableWeights || availableWeights.includes(parsedWeight)))
    ? parsedWeight
    : (globalBold ? resolveAvailableWeight(700) : resolveAvailableWeight(defaultWeight));

  const globalItalic = Boolean(state?.labelGlobalItalic);
  const catItalic = typeof catStyle.italic === 'boolean'
    ? catStyle.italic
    : (label?.type === 'water');
  const italic = globalItalic || catItalic;

  const globalScale = (typeof state?.labelScale === 'number' && Number.isFinite(state.labelScale))
    ? Math.max(0.7, Math.min(1.6, state.labelScale))
    : 1.0;
  const catScale = (typeof catStyle.scale === 'number' && Number.isFinite(catStyle.scale))
    ? Math.max(0.7, Math.min(1.6, catStyle.scale))
    : 1.0;
  const baseSize = (typeof label?.size === 'number' && Number.isFinite(label.size)) ? label.size : 13;
  const fontSize = Math.round(baseSize * globalScale * catScale * 100) / 100;

  const color = normalizeHex(catStyle.color)
    || palette?.labelColors?.[label?.type]
    || (label?.type === 'village' ? palette?.labelColors?.city : null)
    || palette?.labelColors?.custom
    || '#28221A';

  const haloEnabled = state?.labelHaloEnabled !== false;
  const haloCustomHex = normalizeHex(state?.labelHaloColor);
  const haloColor = haloCustomHex
    ? hexToRgba(haloCustomHex, 0.90)
    : (palette?.haloColor || 'rgba(245, 240, 227, 0.90)');
  const haloStrength = (typeof state?.labelHaloStrength === 'number' && Number.isFinite(state.labelHaloStrength))
    ? Math.max(0.5, Math.min(2.0, state.labelHaloStrength))
    : 1.0;

  const draggable = typeof catStyle.draggable === 'boolean'
    ? catStyle.draggable
    : (category === 'country');

  const showDot = typeof catStyle.showDot === 'boolean'
    ? catStyle.showDot
    : (category === 'city' ? (state?.showCityDots !== false) : (category === 'village'));

  return {
    category,
    visible,
    fontFamily,
    fontWeight,
    italic,
    fontSize,
    color,
    haloEnabled,
    haloColor,
    haloStrength,
    draggable,
    showDot
  };
}

export function hexToRgba(hex, alpha = 1) {
  const norm = normalizeHex(hex);
  if (!norm) return `rgba(58, 48, 37, ${alpha})`;
  const r = parseInt(norm.slice(1, 3), 16);
  const g = parseInt(norm.slice(3, 5), 16);
  const b = parseInt(norm.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

const MAJOR_WATER_IDS = new Set([
  'w-med', 'w-deadsea', 'w-assad', 'w-euphrates',
  'w-redsea', 'w-blacksea', 'w-persian-gulf', 'w-gulf-oman',
  'w-arabian-sea', 'w-gulf-aden', 'w-caspian',
  'w-atlantic', 'w-indian-ocean', 'w-nasser'
]);
const MAJOR_CITY_IDS = new Set([
  't-damascus', 't-beirut', 't-amman', 't-cairo',
  't-aleppo', 't-homs', 't-latakia', 't-raqqa', 't-deir', 't-hasakah',
  't-baghdad', 't-ankara', 't-jerusalem', 't-tehran', 't-riyadh',
  't-kuwait-city', 't-manama', 't-doha', 't-abu-dhabi', 't-dubai',
  't-muscat', 't-sanaa', 't-khartoum', 't-tripoli-ly', 't-tunis',
  't-algiers', 't-rabat', 't-nouakchott', 't-mogadishu', 't-djibouti-city'
]);
const SECONDARY_CITY_IDS = new Set([
  't-daraa', 't-hama', 't-palmyra', 't-tartus',
  't-qamishli', 't-quneitra', 't-suwayda'
]);
const MINOR_LABEL_IDS = new Set(['t-kiswah', 't-safed', 'w-tiberias']);

export function getLabelPriority(lbl) {
  if (!lbl) return 0;
  const id = String(lbl.id || '');
  if (id.startsWith('user-')) return 72;
  if (lbl.type === 'country') return 100;
  if (MAJOR_WATER_IDS.has(id)) return 88;
  if (MAJOR_CITY_IDS.has(id)) return 78;
  if (id === 'r-badia') return 68;
  if (lbl.type === 'region' || lbl.type === 'peak') return 60;
  if (SECONDARY_CITY_IDS.has(id)) return 48;
  if (MINOR_LABEL_IDS.has(id)) return 34;
  if (lbl.type === 'city') return 48;
  if (lbl.type === 'village') return 36;
  if (lbl.type === 'water') return 34;
  return 50;
}

export function boxesOverlap(a, b, pad = 6) {
  return !(
    a.right + pad <= b.left ||
    a.left - pad >= b.right ||
    a.bottom + pad <= b.top ||
    a.top - pad >= b.bottom
  );
}

let cachedPaperCanvas = null;
let cachedPaperDataUrl = null;

export function getPaperTextureCanvas() {
  if (cachedPaperCanvas) return cachedPaperCanvas;

  const size = 320;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Warm paper base
  ctx.fillStyle = '#EFE6D2';
  ctx.fillRect(0, 0, size, size);

  // Subtle multi-frequency grain
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  let seed = 19740531;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 34;
    const warm = (rand() - 0.5) * 10;
    d[i] = Math.max(0, Math.min(255, d[i] + n + warm));
    d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
    d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n - warm * 0.6));
    d[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);

  // Soft blotches for natural antique rag-paper variation
  for (let i = 0; i < 24; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 20 + rand() * 55;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    const dark = rand() > 0.5;
    grad.addColorStop(0, dark ? 'rgba(138, 114, 78, 0.08)' : 'rgba(255, 250, 236, 0.12)');
    grad.addColorStop(1, 'rgba(138, 114, 78, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine paper fibers
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 14;
    const angle = rand() * Math.PI * 2;
    ctx.strokeStyle = rand() > 0.45 ? 'rgba(125, 102, 72, 0.09)' : 'rgba(255, 252, 240, 0.14)';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
    ctx.stroke();
  }

  cachedPaperCanvas = canvas;
  return canvas;
}

export function getPaperTextureDataUrl() {
  if (!cachedPaperDataUrl) {
    cachedPaperDataUrl = getPaperTextureCanvas().toDataURL('image/png');
  }
  return cachedPaperDataUrl;
}

export function computeScaleBar(map, cachedHeight = null) {
  const center = map.getCenter();
  const maxWidthPx = 110;
  const y = (cachedHeight !== null ? cachedHeight : map.getCanvas().clientHeight) / 2;
  const p1 = map.unproject([10, y]);
  const p2 = map.unproject([10 + maxWidthPx, y]);
  const distMeters = haversineMeters(p1.lat, p1.lng, p2.lat, p2.lng);
  const niceKm = pickNiceDistanceKm(distMeters / 1000);
  const px = (niceKm * 1000 / Math.max(distMeters, 1)) * maxWidthPx;
  return {
    km: niceKm,
    px: Math.max(36, Math.min(130, Math.round(px))),
    lat: center.lat
  };
}

function haversineMeters(lat1, lon1, lat2, lon2) {
  const R = 6371000;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

function pickNiceDistanceKm(maxKm) {
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 150, 200, 250, 500];
  let best = steps[0];
  for (const s of steps) {
    if (s <= maxKm) best = s;
  }
  return best;
}

export function pickGridStep(bounds) {
  const span = Math.max(bounds.getEast() - bounds.getWest(), bounds.getNorth() - bounds.getSouth());
  if (span <= 1.6) return 0.25;
  if (span <= 3.6) return 0.5;
  if (span <= 8.5) return 1;
  return 2;
}

function findEdgeIntersectionY(points, targetY, minX, maxX) {
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dy = b.y - a.y;
    if (Math.abs(dy) < 1e-6) continue;
    const t = (targetY - a.y) / dy;
    if (t >= 0 && t <= 1) {
      const x = a.x + t * (b.x - a.x);
      if (x > minX && x < maxX) return { x, y: targetY };
    }
  }
  return null;
}

function findEdgeIntersectionX(points, targetX, minY, maxY) {
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    if (Math.abs(dx) < 1e-6) continue;
    const t = (targetX - a.x) / dx;
    if (t >= 0 && t <= 1) {
      const y = a.y + t * (b.y - a.y);
      if (y > minY && y < maxY) return { x: targetX, y };
    }
  }
  return null;
}

export function drawCoordinateGrid(ctx, width, height, map, options = {}, scale = 1) {
  const bounds = map.getBounds();
  const baseColorCfg = GRID_COLORS[options.colorId] || GRID_COLORS['survey-blue'];
  const customHex = normalizeHex(options.customColor);
  const colorCfg = customHex
    ? { stroke: hexToRgba(customHex, 0.42), text: hexToRgba(customHex, 0.88) }
    : baseColorCfg;
  let step = options.step === 'auto' || !options.step ? pickGridStep(bounds) : parseFloat(options.step);
  if (!Number.isFinite(step) || step <= 0) return;

  // Cap total grid lines per axis so extreme zoom-out with fine spacing (e.g. 0.05 deg) never freezes the tab
  const maxLinesPerAxis = 60;
  const lngSpan = Math.max(0.01, bounds.getEast() - bounds.getWest());
  const latSpan = Math.max(0.01, bounds.getNorth() - bounds.getSouth());
  const maxSpan = Math.max(lngSpan, latSpan);
  if (maxSpan / step > maxLinesPerAxis) {
    const mult = Math.ceil(maxSpan / step / maxLinesPerAxis);
    step = step * mult;
  }

  const west = Math.floor(bounds.getWest() / step) * step;
  const east = Math.ceil(bounds.getEast() / step) * step;
  const south = Math.floor(bounds.getSouth() / step) * step;
  const north = Math.ceil(bounds.getNorth() / step) * step;

  const minLng = west - step;
  const maxLng = east + step;
  const minLat = south - step;
  const maxLat = north + step;
  const pitch = map.getPitch();
  const bearing = map.getBearing();
  // In Web Mercator with zero pitch and zero bearing, meridians and parallels are exact straight lines.
  const samples = (Math.abs(pitch) <= 0.5 && Math.abs(bearing) <= 0.1) ? 1 : 16;
  const showEdgeLabels = Boolean(options.showLabels) && Math.abs(pitch) <= 10;
  const cornerMargin = 24 * scale;
  const formatDeg = (val, suffix) => {
    const clean = Math.abs(val) < 1e-6 ? 0 : val;
    const decimals = Number.isInteger(step) ? 0 : 2;
    const str = clean.toFixed(decimals).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    return `${str}°${suffix}`;
  };

  ctx.save();
  ctx.strokeStyle = colorCfg.stroke;
  ctx.lineWidth = Math.max(0.75, 0.85 * scale);

  const labelFontSize = Math.round(9.5 * scale);
  ctx.font = `500 ${labelFontSize}px "IBM Plex Sans", sans-serif`;
  ctx.fillStyle = colorCfg.text;

  // Meridian polylines (longitude)
  for (let lng = minLng; lng <= maxLng + step * 0.01; lng += step) {
    const cleanLng = Math.round(lng * 100) / 100;
    const points = [];

    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const sampleLat = minLat + ((maxLat - minLat) * i) / samples;
      const pt = map.project([cleanLng, sampleLat]);
      const px = pt.x * scale;
      const py = pt.y * scale;
      points.push({ x: px, y: py });
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    if (showEdgeLabels) {
      const hit = findEdgeIntersectionY(points, 14 * scale, cornerMargin, width - cornerMargin);
      if (hit) {
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(formatDeg(cleanLng, 'E'), hit.x, hit.y);
      }
    }
  }

  // Parallel polylines (latitude)
  for (let lat = minLat; lat <= maxLat + step * 0.01; lat += step) {
    const cleanLat = Math.round(lat * 100) / 100;
    const points = [];

    ctx.beginPath();
    for (let i = 0; i <= samples; i++) {
      const sampleLng = minLng + ((maxLng - minLng) * i) / samples;
      const pt = map.project([sampleLng, cleanLat]);
      const px = pt.x * scale;
      const py = pt.y * scale;
      points.push({ x: px, y: py });
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    if (showEdgeLabels) {
      const hit = findEdgeIntersectionX(points, width - 14 * scale, cornerMargin, height - cornerMargin);
      if (hit) {
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.fillText(formatDeg(cleanLat, 'N'), hit.x, hit.y - 2 * scale);
      }
    }
  }

  ctx.restore();
}

const insetBaseCache = new Map();
const MAX_INSET_CACHE = 12;

if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
  document.fonts.ready.then(() => {
    insetBaseCache.clear();
  });
}

function getInsetBaseCanvas(w, h, palette, fontFamily) {
  const key = `${w}x${h}|${palette.id}|${fontFamily}`;
  const cached = insetBaseCache.get(key);
  if (cached) return cached;

  const { minLng, maxLng, minLat, maxLat } = INSET_BOUNDS;
  const project = (lng, lat) => [
    ((lng - minLng) / (maxLng - minLng)) * w,
    (1 - (lat - minLat) / (maxLat - minLat)) * h
  ];

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const octx = off.getContext('2d');

  // Ocean background
  octx.fillStyle = palette.insetOcean;
  octx.fillRect(0, 0, w, h);

  // Countries (real Natural Earth 50m MultiPolygons)
  const strokeW = Math.max(0.6, w * 0.0045);
  for (const country of INSET_COUNTRIES) {
    octx.beginPath();
    for (const ring of country.polys) {
      ring.forEach(([lng, lat], idx) => {
        const [px, py] = project(lng, lat);
        if (idx === 0) octx.moveTo(px, py);
        else octx.lineTo(px, py);
      });
      octx.closePath();
    }
    octx.fillStyle = country.highlight ? '#E6D0A0' : palette.insetLand;
    octx.fill();
    octx.lineWidth = strokeW;
    octx.strokeStyle = 'rgba(58, 48, 37, 0.72)';
    octx.stroke();
  }

  // Subtle Arabic country labels with delicate parchment halo
  octx.textAlign = 'center';
  octx.textBaseline = 'middle';
  octx.direction = 'rtl';
  octx.lineJoin = 'round';
  const labelSize = Math.max(9, Math.round(w * 0.068));
  octx.font = `400 ${labelSize}px "${fontFamily}", "Majalla", "Amiri", sans-serif`;
  for (const country of INSET_COUNTRIES) {
    if (!country.name || !country.labelPos) continue;
    const [lx, ly] = project(country.labelPos[0], country.labelPos[1]);
    octx.strokeStyle = 'rgba(245, 240, 227, 0.85)';
    octx.lineWidth = Math.max(1.8, w * 0.014);
    octx.strokeText(country.name, lx, ly);
    octx.fillStyle = '#2B231A';
    octx.fillText(country.name, lx, ly);
  }

  if (insetBaseCache.size >= MAX_INSET_CACHE) {
    const oldestKey = insetBaseCache.keys().next().value;
    insetBaseCache.delete(oldestKey);
  }
  insetBaseCache.set(key, off);
  return off;
}

export function drawInsetLocator(ctx, x, y, w, h, mapBounds, palette, fontFamily, customAccentColor = null) {
  const { minLng, maxLng, minLat, maxLat } = INSET_BOUNDS;
  const project = (lng, lat) => [
    x + ((lng - minLng) / (maxLng - minLng)) * w,
    y + (1 - (lat - minLat) / (maxLat - minLat)) * h
  ];

  const baseCanvas = getInsetBaseCanvas(w, h, palette, fontFamily);
  const accentHex = normalizeHex(customAccentColor);
  const highlightStroke = accentHex || palette.insetHighlight;
  const highlightFill = accentHex ? hexToRgba(accentHex, 0.24) : 'rgba(184, 74, 50, 0.24)';
  const frameStroke = accentHex || palette.frameColor;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();

  ctx.drawImage(baseCanvas, x, y, w, h);

  // Active viewport highlight box
  if (mapBounds) {
    const [x1, y1] = project(mapBounds.getWest(), mapBounds.getNorth());
    const [x2, y2] = project(mapBounds.getEast(), mapBounds.getSouth());
    const bx = Math.max(x + 2, x1);
    const by = Math.max(y + 2, y1);
    const bw = Math.max(7, Math.min(x + w - 2, x2) - bx);
    const bh = Math.max(7, Math.min(y + h - 2, y2) - by);
    ctx.fillStyle = highlightFill;
    ctx.fillRect(bx, by, bw, bh);
    ctx.lineWidth = Math.max(1.6, w * 0.012);
    ctx.strokeStyle = highlightStroke;
    ctx.strokeRect(bx, by, bw, bh);
  }

  ctx.restore();

  // Crisp double inset border frame
  ctx.save();
  ctx.lineWidth = Math.max(1.4, w * 0.011);
  ctx.strokeStyle = frameStroke;
  ctx.strokeRect(x, y, w, h);
  ctx.restore();
}

export function drawCompassRose(ctx, cx, cy, radius, color, bearingDeg = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate((-bearingDeg * Math.PI) / 180);
  ctx.globalAlpha = 0.88;

  // Outer circle
  ctx.strokeStyle = color;
  ctx.lineWidth = radius * 0.055;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  // Cardinal 4-point star
  const dirs = [0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2];
  dirs.forEach((angle, i) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.88);
    ctx.lineTo(radius * 0.14, 0);
    ctx.lineTo(0, -radius * 0.16);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -radius * 0.88);
    ctx.lineTo(-radius * 0.14, 0);
    ctx.lineTo(0, -radius * 0.16);
    ctx.closePath();
    ctx.fillStyle = i === 0 ? '#A95F22' : 'rgba(244, 236, 218, 0.88)';
    ctx.fill();
    ctx.strokeStyle = color;
    ctx.lineWidth = radius * 0.035;
    ctx.stroke();
    ctx.restore();
  });

  // N label
  ctx.fillStyle = color;
  ctx.font = `700 ${Math.round(radius * 0.36)}px "IBM Plex Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('N', 0, -radius * 0.92);

  ctx.restore();
}

export function buildExportAttribution({ map, state, palette }) {
  const center = map ? map.getCenter() : null;
  const zoom = map ? map.getZoom() : null;
  const osmZoom = Number.isFinite(zoom) ? Math.max(1, Math.min(18, Math.round(zoom))) : 7;
  const terrZoom = Number.isFinite(zoom) ? Math.max(1, Math.min(15, Math.round(zoom))) : 7;
  const osmViewUrl = center
    ? `https://www.openstreetmap.org/#map=${osmZoom}/${center.lat.toFixed(4)}/${center.lng.toFixed(4)}`
    : 'https://www.openstreetmap.org/';
  const esriViewerUrl = center
    ? `https://www.arcgis.com/apps/mapviewer/index.html?basemapUrl=https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer&center=${center.lng.toFixed(4)},${center.lat.toFixed(4)}&level=${osmZoom}`
    : 'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f5a7f08febac2a9';
  const terrainViewerUrl = center
    ? `https://tangrams.github.io/heightmapper/#${terrZoom}/${center.lat.toFixed(4)}/${center.lng.toFixed(4)}`
    : 'https://tangrams.github.io/heightmapper/';

  const sources = [];
  const shortParts = ['OpenStreetMap contributors'];

  sources.push({
    title: 'Base Map Vector Tiles',
    license: 'ODbL (OpenStreetMap) / OpenFreeMap',
    detail: 'Interactive map zoomed to this exact view. Built from OpenStreetMap & Natural Earth via OpenFreeMap.',
    urlLabel: 'Interactive map (this view)',
    url: osmViewUrl,
    secondaryLabel: 'Provider',
    secondaryUrl: 'https://openfreemap.org/',
    endpointLabel: 'TileJSON endpoint',
    endpoint: 'https://tiles.openfreemap.org/planet'
  });

  if (palette?.useSatelliteUnderlay) {
    sources.push({
      title: 'Satellite Imagery Underlay',
      license: 'Esri, Maxar, Earthstar Geographics',
      detail: 'Esri World Imagery raster basemap (Natural Satellite Atlas style).',
      urlLabel: 'Interactive map (this view)',
      url: esriViewerUrl,
      secondaryLabel: 'Official item page',
      secondaryUrl: 'https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f5a7f08febac2a9',
      endpointLabel: 'Tile endpoint',
      endpoint: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
    });
    shortParts.push('Esri World Imagery');
  }

  if (state?.showTerrain) {
    sources.push({
      title: 'Terrain / Hillshade DEM',
      license: 'Open Data (AWS / Mapzen)',
      detail: 'AWS Open Data Terrain Tiles (Mapzen Terrarium elevation encoding).',
      urlLabel: 'Interactive terrain (this view)',
      url: terrainViewerUrl,
      secondaryLabel: 'Dataset page',
      secondaryUrl: 'https://registry.opendata.aws/terrain-tiles/',
      endpointLabel: 'Tile endpoint',
      endpoint: 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
    });
    shortParts.push('AWS/Mapzen Terrarium');
  }

  if (state?.disputedBorderStyle && state.disputedBorderStyle !== 'hidden') {
    const inLevant = center && center.lng >= 34 && center.lng <= 42.5 && center.lat >= 31 && center.lat <= 37;
    const disputedZoom = Math.max(9, osmZoom);
    const disputedUrl = (inLevant && osmZoom < 9)
      ? 'https://www.openstreetmap.org/#map=10/33.0500/35.7800'
      : (center
        ? `https://www.openstreetmap.org/#map=${disputedZoom}/${center.lat.toFixed(4)}/${center.lng.toFixed(4)}`
        : 'https://www.openstreetmap.org/#map=10/33.0500/35.7800');
    const disputedLabel = (inLevant && osmZoom < 9)
      ? 'Interactive map (Golan border closeup)'
      : 'Interactive map (zoomed border view)';
    sources.push({
      title: 'Disputed Borders Layer',
      license: 'ODbL / OpenFreeMap',
      detail: 'OpenFreeMap boundary source-layer (admin_level 2/4, disputed=1).',
      urlLabel: disputedLabel,
      url: disputedUrl,
      endpointLabel: 'TileJSON endpoint',
      endpoint: 'https://tiles.openfreemap.org/planet'
    });
  }

  if (state?.showGolan1923) {
    sources.push({
      title: '1923 Western Golan Line',
      license: 'ODbL (OpenStreetMap)',
      detail: 'OpenStreetMap relation 16143349 (Douglas-Peucker 20m simplified).',
      urlLabel: 'Interactive border relation',
      url: 'https://www.openstreetmap.org/relation/16143349'
    });
  }

  let addedNaturalEarth = false;
  if (state?.showUndofZone) {
    sources.push({
      title: '1974 Ceasefire Lines & UNDOF Buffer Zone',
      license: 'Public Domain (Natural Earth)',
      detail: 'Natural Earth 10m vector boundaries (Alpha / Bravo / Area of Separation).',
      urlLabel: 'Boundary lines dataset',
      url: 'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-boundary-lines/',
      secondaryLabel: 'Disputed areas dataset',
      secondaryUrl: 'https://www.naturalearthdata.com/downloads/10m-cultural-vectors/10m-admin-0-breakaway-disputed-areas/',
      endpointLabel: 'Shapefile repo',
      endpoint: 'https://github.com/nvkelso/natural-earth-vector/tree/master/10m_cultural'
    });
    shortParts.push('Natural Earth');
    addedNaturalEarth = true;
  }

  if (state?.showInset) {
    sources.push({
      title: 'Regional Inset Locator Map',
      license: 'Public Domain (Natural Earth)',
      detail: 'Natural Earth 50m country polygons.',
      urlLabel: 'Interactive GeoJSON map',
      url: 'https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_admin_0_countries.geojson',
      secondaryLabel: 'Official dataset',
      secondaryUrl: 'https://www.naturalearthdata.com/downloads/50m-cultural-vectors/'
    });
    if (!addedNaturalEarth) {
      shortParts.push('Natural Earth');
      addedNaturalEarth = true;
    }
  }

  const hasVisibleLabels = Array.isArray(state?.labels) && state.labels.some((l) => l.visible);
  if (hasVisibleLabels) {
    sources.push({
      title: 'Place Labels',
      license: 'Curated',
      detail: 'Standard [lng, lat] coordinates aligned with OpenStreetMap & Natural Earth (not live-fetched from OpenFreeMap).'
    });
  }

  if (Array.isArray(state?.overlays) && state.overlays.length > 0) {
    const names = state.overlays.map((o) => o.name || 'Untitled').slice(0, 6).join(', ');
    const suffix = state.overlays.length > 6 ? ` (+${state.overlays.length - 6} more)` : '';
    sources.push({
      title: `Custom Overlays (${state.overlays.length})`,
      license: 'User-provided',
      detail: `User-drawn or imported GeoJSON: ${names}${suffix}`
    });
  }

  const timestamp = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const meta = {
    styleName: palette?.name || state?.paletteId || 'Unknown',
    regionId: state?.regionId || 'custom',
    aspectId: state?.aspectId || 'free',
    centerText: center ? `${center.lng.toFixed(4)}, ${center.lat.toFixed(4)}` : 'n/a',
    zoomText: Number.isFinite(zoom) ? zoom.toFixed(2) : 'n/a',
    osmViewUrl,
    timestamp
  };

  const creditLine = `Data: ${shortParts.join(' · ')}`;

  const lines = [
    'MAP DATA SOURCES & PROVENANCE',
    '==============================',
    `Style: ${meta.styleName}`,
    `Region preset: ${meta.regionId}  |  Frame: ${meta.aspectId}`,
    `Center (lng, lat): ${meta.centerText}  |  Zoom: ${meta.zoomText}`,
    `Exported: ${meta.timestamp}`,
    '',
    'Sources rendered in this image:',
    ''
  ];

  sources.forEach((s, i) => {
    lines.push(`${i + 1}. ${s.title}${s.license ? ` [${s.license}]` : ''}`);
    lines.push(`   ${s.detail}`);
    if (s.url) lines.push(`   ${s.urlLabel || 'Link'}: ${s.url}`);
    if (s.secondaryUrl) lines.push(`   ${s.secondaryLabel || 'Source'}: ${s.secondaryUrl}`);
    if (s.endpoint) lines.push(`   ${s.endpointLabel || 'Endpoint'}: ${s.endpoint}`);
    lines.push('');
  });

  return {
    meta,
    sources,
    creditLine,
    plainText: lines.join('\n').trim()
  };
}

export function downloadTextFile(filename, content) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function drawCreditStrip(ctx, outW, outH, scale, palette, creditLine) {
  if (!creditLine) return;
  const fontSize = Math.max(8, Math.round(9 * scale));
  ctx.save();
  ctx.font = `500 ${fontSize}px "IBM Plex Sans", system-ui, sans-serif`;
  const padX = Math.round(8 * scale);
  const padY = Math.round(3.5 * scale);
  const textW = ctx.measureText(creditLine).width;
  const maxW = outW - Math.round(28 * scale);
  const displayText = textW <= maxW ? creditLine : creditLine.slice(0, 120) + '...';
  const boxW = Math.min(maxW, ctx.measureText(displayText).width + padX * 2);
  const boxH = fontSize + padY * 2;
  const x = Math.round((outW - boxW) / 2);
  const y = outH - boxH - Math.round(12 * scale);

  ctx.fillStyle = 'rgba(248, 244, 235, 0.84)';
  ctx.fillRect(x, y, boxW, boxH);
  ctx.strokeStyle = hexToRgba(palette?.frameColor || '#3A3228', 0.25);
  ctx.lineWidth = Math.max(0.75, 0.75 * scale);
  ctx.strokeRect(x, y, boxW, boxH);

  ctx.fillStyle = palette?.frameColor || '#2E261E';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayText, x + boxW / 2, y + boxH / 2 + 0.5);
  ctx.restore();
}

async function renderMapToCanvas({
  map,
  state,
  palette,
  scale = 2,
  showCreditLine = true
}) {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  // Wait one animation frame for MapLibre to finish any pending paint
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  const mapCanvas = map.getCanvas();
  const cssW = mapCanvas.clientWidth;
  const cssH = mapCanvas.clientHeight;
  const outW = Math.round(cssW * scale);
  const outH = Math.round(cssH * scale);

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');

  // 1. Base background + MapLibre WebGL canvas
  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(mapCanvas, 0, 0, outW, outH);

  // 1b. Coordinate Grid Squares (printed underneath paper grain texture)
  if (state.showGrid) {
    drawCoordinateGrid(
      ctx,
      outW,
      outH,
      map,
      {
        colorId: state.gridColor,
        customColor: state.gridColorCustom,
        step: state.gridStep,
        showLabels: state.showGridLabels
      },
      scale
    );
  }

  // 2. Paper grain texture (multiply)
  if (state.paperOpacity > 0) {
    ctx.save();
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = state.paperOpacity;
    const pattern = ctx.createPattern(getPaperTextureCanvas(), 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, outW, outH);
    }
    ctx.restore();
  }

  // 3. Vignette overlay
  if (palette.vignetteStrength > 0) {
    ctx.save();
    const grad = ctx.createRadialGradient(
      outW / 2, outH / 2, Math.min(outW, outH) * 0.34,
      outW / 2, outH / 2, Math.max(outW, outH) * 0.76
    );
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, `rgba(60, 42, 20, ${palette.vignetteStrength})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();
  }

  // 4. Optional antique fold creases
  if (state.showFolds) {
    ctx.save();
    ctx.lineWidth = Math.max(1, scale);
    ctx.strokeStyle = 'rgba(65, 49, 30, 0.14)';
    ctx.beginPath();
    ctx.moveTo(outW / 2, 0);
    ctx.lineTo(outW / 2, outH);
    ctx.moveTo(0, outH / 2);
    ctx.lineTo(outW, outH / 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 248, 232, 0.18)';
    ctx.beginPath();
    ctx.moveTo(outW / 2 + scale, 0);
    ctx.lineTo(outW / 2 + scale, outH);
    ctx.moveTo(0, outH / 2 + scale);
    ctx.lineTo(outW, outH / 2 + scale);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Crisp Arabic RTL labels (priority-based collision decluttering)
  const fontFamily = state.fontFamily || palette.defaultFont;
  const fontMeta = MAP_FONTS.find((f) => f.id === fontFamily) || null;
  const selectedId = state.selectedLabelId || null;
  const sortedLabels = state.labels
    .map((label) => ({ label, style: resolveLabelStyle(label, state, palette, fontMeta) }))
    .filter(({ style }) => style.visible)
    .sort((a, b) => {
      const diff = getLabelPriority(b.label) - getLabelPriority(a.label);
      if (diff !== 0) return diff;
      if (a.label.id === selectedId) return -1;
      if (b.label.id === selectedId) return 1;
      return 0;
    });

  const acceptedBoxes = [];
  const collisionPad = 6 * scale;

  for (const { label, style } of sortedLabels) {
    const pt = map.project([label.lng, label.lat]);
    if (pt.x < -60 || pt.y < -60 || pt.x > cssW + 60 || pt.y > cssH + 60) continue;

    const px = pt.x * scale;
    const py = pt.y * scale;
    const fontSize = Math.round(style.fontSize * scale);
    const color = style.color;
    const lines = String(label.text || '').split('\n');
    const lineHeight = fontSize * 1.18;
    const fontStyle = style.italic ? 'italic ' : '';
    const fontWeight = String(style.fontWeight);

    ctx.save();
    ctx.font = `${fontStyle}${fontWeight} ${fontSize}px "${style.fontFamily}", "Amiri", "Noto Naskh Arabic", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.direction = 'rtl';
    ctx.lineJoin = 'round';
    ctx.miterLimit = 2;

    const totalH = lines.length * lineHeight;
    const isPeakTri = label.type === 'peak' && label.id !== 'r-hermon';
    const hasDot = Boolean(style.showDot);
    const dotR = hasDot ? 2.6 * scale : 0;
    const gap = hasDot ? 4 * scale : 0;
    const triSize = isPeakTri ? 4 * scale : 0;
    const maxLineW = lines.reduce((m, line) => Math.max(m, ctx.measureText(line).width), 0);
    const textRowW = hasDot ? maxLineW + dotR * 2 + gap : maxLineW;
    const rowH = Math.max(totalH, dotR * 2);
    const startY = py - totalH / 2 + lineHeight / 2;
    const ty = isPeakTri ? startY - lineHeight * 0.65 : 0;
    const box = {
      left: px - Math.max(textRowW / 2, triSize),
      right: px + Math.max(textRowW / 2, triSize),
      top: isPeakTri
        ? Math.min(py - rowH / 2, ty - triSize * 1.4)
        : py - rowH / 2,
      bottom: py + rowH / 2
    };

    if (acceptedBoxes.some((accepted) => boxesOverlap(box, accepted, collisionPad))) {
      ctx.restore();
      continue;
    }
    acceptedBoxes.push(box);

    const drawTextLine = (line, x, y, baseStrokeW) => {
      if (style.haloEnabled) {
        ctx.strokeStyle = style.haloColor;
        ctx.lineWidth = Math.max(1.2, baseStrokeW * style.haloStrength * scale);
        ctx.strokeText(line, x, y);
      }
      ctx.fillStyle = color;
      ctx.fillText(line, x, y);
    };

    const baseStrokeW = (label.type === 'city' || label.type === 'village' || isPeakTri) ? 3.2 : 3.6;

    if (hasDot) {
      const textX = px - (dotR + gap / 2);
      const dotX = px + textRowW / 2 - dotR;

      lines.forEach((line, idx) => {
        drawTextLine(line, textX, startY + idx * lineHeight, baseStrokeW);
      });

      if (style.haloEnabled) {
        ctx.beginPath();
        ctx.arc(dotX, py, dotR + 0.8 * style.haloStrength * scale, 0, Math.PI * 2);
        ctx.fillStyle = style.haloColor;
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(dotX, py, dotR, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    } else {
      lines.forEach((line, idx) => {
        drawTextLine(line, px, startY + idx * lineHeight, baseStrokeW);
      });
    }

    if (isPeakTri) {
      ctx.beginPath();
      ctx.moveTo(px, ty - triSize * 1.4);
      ctx.lineTo(px + triSize, ty);
      ctx.lineTo(px - triSize, ty);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
    }

    ctx.restore();
  }

  // 6. Atlas border frame
  if (state.showFrame) {
    const frameColor = normalizeHex(state.frameColor) || palette.frameColor;
    const inset = 8 * scale;
    ctx.save();
    ctx.strokeStyle = frameColor;
    ctx.lineWidth = 1.6 * scale;
    ctx.strokeRect(inset, inset, outW - inset * 2, outH - inset * 2);
    ctx.strokeStyle = hexToRgba(frameColor, 0.45);
    ctx.lineWidth = 0.9 * scale;
    const inner = inset + 4 * scale;
    ctx.strokeRect(inner, inner, outW - inner * 2, outH - inner * 2);
    ctx.restore();
  }

  // 7. Compass rose
  if (state.showCompass) {
    const r = Math.min(26, cssW * 0.04) * scale;
    const compassColor = normalizeHex(state.compassColor) || palette.frameColor;
    drawCompassRose(ctx, 20 * scale + r, 20 * scale + r, r, compassColor, map.getBearing());
  }

  // 8. Inset locator map
  if (state.showInset) {
    const iw = Math.round(Math.min(164, cssW * 0.21) * scale);
    const ih = Math.round(iw * 0.77);
    const margin = 18 * scale;
    const ix = state.insetPosition === 'left' ? margin : outW - iw - margin;
    const iy = outH - ih - margin;
    drawInsetLocator(ctx, ix, iy, iw, ih, map.getBounds(), palette, fontFamily, state.insetAccentColor);
  }

  // 9. Metric scale bar
  if (state.showScale) {
    const scaleColor = normalizeHex(state.scaleBarColor) || '#2D241B';
    const sb = computeScaleBar(map);
    const sw = sb.px * scale;
    const padX = 6 * scale;
    const padY = 4 * scale;
    const boxW = sw + padX * 2;
    const boxH = 22 * scale;
    const margin = 18 * scale;
    const sx = state.insetPosition === 'left' ? outW - boxW - margin : margin;
    const sy = outH - boxH - margin;

    ctx.save();
    ctx.fillStyle = 'rgba(244, 236, 218, 0.78)';
    ctx.fillRect(sx, sy, boxW, boxH);
    ctx.strokeStyle = hexToRgba(scaleColor, 0.45);
    ctx.lineWidth = Math.max(1, 0.9 * scale);
    ctx.strokeRect(sx, sy, boxW, boxH);

    ctx.fillStyle = scaleColor;
    ctx.font = `600 ${Math.round(9.5 * scale)}px "IBM Plex Sans", sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText('0', sx + padX, sy + padY);
    ctx.textAlign = 'right';
    ctx.fillText(`${sb.km} km`, sx + padX + sw, sy + padY);

    const barY = sy + boxH - padY - 5 * scale;
    ctx.strokeStyle = scaleColor;
    ctx.lineWidth = 1.2 * scale;
    ctx.strokeRect(sx + padX, barY, sw, 4.5 * scale);
    ctx.fillStyle = scaleColor;
    ctx.fillRect(sx + padX, barY, sw / 2, 4.5 * scale);
    ctx.restore();
  }

  const attribution = buildExportAttribution({ map, state, palette });

  return { canvas, width: outW, height: outH, attribution };
}

export async function exportMapToPNG({
  map,
  state,
  palette,
  scale = 2,
  showCreditLine = true,
  filename = 'levant-map.png'
}) {
  const { canvas, width, height, attribution } = await renderMapToCanvas({
    map,
    state,
    palette,
    scale,
    showCreditLine
  });

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not generate PNG image from canvas.');

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { width, height, bytes: blob.size, attribution };
}

// Escape text for PDF Type1 Helvetica strings (ASCII-safe)
function pdfEscape(str) {
  return String(str || '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function dataUrlToUint8Array(dataUrl) {
  const base64 = dataUrl.split(',')[1];
  const bin = atob(base64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function buildSimplePdfBlob({ jpegBytes, imgW, imgH, attribution, includeSourcesPage = true }) {
  const enc = new TextEncoder();
  const chunks = [];
  const offsets = [0]; // object 0 is unused
  let pos = 0;

  const pushBytes = (arr) => {
    chunks.push(arr);
    pos += arr.length;
  };
  const pushStr = (s) => pushBytes(enc.encode(s));

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const addObj = (id, bodyStr, binaryTail = null) => {
    offsets[id] = pos;
    pushStr(`${id} 0 obj\n${bodyStr}`);
    if (binaryTail) {
      pushBytes(binaryTail);
    }
    pushStr('\nendobj\n');
  };

  // Page 1: flattened map image sized to preserve exact aspect ratio (max side 842pt)
  const maxSide = 842;
  const imgRatio = imgW / imgH;
  const p1W = imgRatio >= 1 ? maxSide : Math.round(maxSide * imgRatio);
  const p1H = imgRatio >= 1 ? Math.round(maxSide / imgRatio) : maxSide;

  // Page 2: A4 portrait Data Sources & Provenance sheet with clickable URI links
  const p2W = 595;
  const p2H = 842;
  const marginX = 48;
  let y = p2H - 56;

  const streamLines = [];
  const linkAnnots = [];

  const drawText = (text, x, ty, size = 10, font = 'F1', color = '0.14 0.12 0.10') => {
    streamLines.push(`${color} rg`);
    streamLines.push(`BT /${font} ${size} Tf 1 0 0 1 ${x} ${ty} Tm (${pdfEscape(text)}) Tj ET`);
  };

  const wrapLine = (text, maxChars) => {
    const words = String(text || '').split(/\s+/);
    const out = [];
    let cur = '';
    for (const w of words) {
      if (!cur) {
        cur = w;
      } else if (cur.length + 1 + w.length <= maxChars) {
        cur += ' ' + w;
      } else {
        out.push(cur);
        cur = w;
      }
    }
    if (cur) out.push(cur);
    return out;
  };

  // Header
  drawText('MAP DATA SOURCES & PROVENANCE', marginX, y, 16, 'F2', '0.14 0.12 0.10');
  y -= 18;
  drawText('Verified open-data sources actually rendered in Page 1 of this document.', marginX, y, 9.5, 'F1', '0.36 0.33 0.29');
  y -= 14;
  streamLines.push('0.80 0.76 0.69 RG 0.8 w');
  streamLines.push(`${marginX} ${y} m ${p2W - marginX} ${y} l S`);
  y -= 20;

  // Snapshot metadata box
  const m = attribution.meta;
  const metaRows = [
    `Style: ${m.styleName}   |   Region preset: ${m.regionId}   |   Frame: ${m.aspectId}`,
    `Center (lng, lat): ${m.centerText}   |   Zoom: ${m.zoomText}`,
    `Exported: ${m.timestamp}`,
    `Dimensions: ${imgW} x ${imgH} px (flattened raster map on Page 1)`
  ];
  streamLines.push('0.96 0.94 0.90 rg');
  streamLines.push(`${marginX} ${y - 62} ${p2W - marginX * 2} 72 re f`);
  streamLines.push('0.82 0.78 0.70 RG 0.6 w');
  streamLines.push(`${marginX} ${y - 62} ${p2W - marginX * 2} 72 re S`);

  let my = y - 8;
  metaRows.forEach((row) => {
    drawText(row, marginX + 12, my, 9, 'F1', '0.20 0.18 0.15');
    my -= 15;
  });
  y -= 86;

  drawText('ACTIVE DATA SOURCES', marginX, y, 10, 'F2', '0.36 0.33 0.29');
  y -= 18;

  const addLink = (url, tx, ty, approxWidth, height = 12) => {
    linkAnnots.push({
      url,
      rect: [tx, ty - 2, Math.min(p2W - marginX, tx + approxWidth), ty + height - 2]
    });
  };

  const drawClickableUrl = (label, url, x, ty) => {
    const prefix = label ? `${label}: ` : '';
    const maxChars = Math.max(20, 92 - prefix.length);
    const urlDisp = url.length > maxChars ? url.slice(0, maxChars) + '...' : url;
    const prefixW = prefix.length * 4.45;
    if (prefix) {
      drawText(prefix, x, ty, 8.3, 'F2', '0.32 0.29 0.25');
    }
    drawText(urlDisp, x + prefixW, ty, 8.3, 'F1', '0.66 0.37 0.13');
    const linkW = Math.max(60, Math.round(urlDisp.length * 4.45));
    streamLines.push('0.66 0.37 0.13 RG 0.45 w');
    streamLines.push(`${x + prefixW} ${ty - 1.5} m ${Math.min(p2W - marginX, x + prefixW + linkW)} ${ty - 1.5} l S`);
    addLink(url, x + prefixW, ty, linkW, 11);
  };

  attribution.sources.forEach((s, idx) => {
    if (y < 64) return; // safety guard
    const header = s.license ? `${idx + 1}. ${s.title}  [${s.license}]` : `${idx + 1}. ${s.title}`;
    drawText(header, marginX, y, 9.8, 'F2', '0.14 0.12 0.10');
    y -= 12.5;

    const detailLines = wrapLine(s.detail, 92);
    detailLines.forEach((dl) => {
      drawText(dl, marginX + 12, y, 8.6, 'F1', '0.32 0.29 0.25');
      y -= 11.5;
    });

    if (s.url) {
      drawClickableUrl(s.urlLabel || 'Link', s.url, marginX + 12, y);
      y -= 11.5;
    }

    if (s.secondaryUrl) {
      drawClickableUrl(s.secondaryLabel || 'Source', s.secondaryUrl, marginX + 12, y);
      y -= 11.5;
    }

    if (s.endpoint) {
      const epDisp = `${s.endpointLabel || 'Endpoint'}: ${s.endpoint}`;
      wrapLine(epDisp, 102).forEach((el) => {
        drawText(el, marginX + 12, y, 7.2, 'F3', '0.46 0.43 0.38');
        y -= 9.8;
      });
    }

    y -= 7;
  });

  // Footer note
  drawText(
    'Note: All links above are clickable in standard PDF viewers. The map on Page 1 is a flattened raster image.',
    marginX,
    36,
    8,
    'F1',
    '0.48 0.44 0.38'
  );

  const p2ContentStr = streamLines.join('\n');

  // Object numbering:
  // 1: Catalog
  // 2: Pages
  // 3: Page 1 (Map)
  // 4: Page 1 Content Stream
  // 5: Image XObject (JPEG)
  // 6: Page 2 (Sources)
  // 7: Page 2 Content Stream
  // 8: Font Helvetica
  // 9: Font Helvetica-Bold
  // 10: Font Courier
  // 11..: Link Annotations on Page 2
  const firstAnnotId = 11;
  const annotIds = linkAnnots.map((_, i) => firstAnnotId + i);

  addObj(1, '<< /Type /Catalog /Pages 2 0 R >>');

  if (!includeSourcesPage) {
    addObj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    addObj(
      3,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p1W} ${p1H}] /Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>`
    );
    const p1Content = `q ${p1W} 0 0 ${p1H} 0 0 cm /Im1 Do Q`;
    addObj(4, `<< /Length ${p1Content.length} >>\nstream\n${p1Content}\nendstream`);

    offsets[5] = pos;
    pushStr(
      `5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');
  } else {
    addObj(2, '<< /Type /Pages /Kids [3 0 R 6 0 R] /Count 2 >>');

    addObj(
      3,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p1W} ${p1H}] /Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>`
    );
    const p1Content = `q ${p1W} 0 0 ${p1H} 0 0 cm /Im1 Do Q`;
    addObj(4, `<< /Length ${p1Content.length} >>\nstream\n${p1Content}\nendstream`);

    offsets[5] = pos;
    pushStr(
      `5 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
    );
    pushBytes(jpegBytes);
    pushStr('\nendstream\nendobj\n');

    const annotsRef = annotIds.length ? `/Annots [${annotIds.map((id) => `${id} 0 R`).join(' ')}]` : '';
    addObj(
      6,
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p2W} ${p2H}] /Resources << /Font << /F1 8 0 R /F2 9 0 R /F3 10 0 R >> >> /Contents 7 0 R ${annotsRef} >>`
    );
    addObj(7, `<< /Length ${p2ContentStr.length} >>\nstream\n${p2ContentStr}\nendstream`);
    addObj(8, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
    addObj(9, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');
    addObj(10, '<< /Type /Font /Subtype /Type1 /BaseFont /Courier >>');

    linkAnnots.forEach((annot, i) => {
      const id = firstAnnotId + i;
      const [x1, y1, x2, y2] = annot.rect;
      addObj(
        id,
        `<< /Type /Annot /Subtype /Link /Rect [${x1} ${y1} ${x2} ${y2}] /Border [0 0 0] /A << /S /URI /URI (${pdfEscape(annot.url)}) >> >>`
      );
    });
  }

  const totalObjs = offsets.length;
  const xrefPos = pos;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < totalObjs; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

export async function exportMapToPDF({
  map,
  state,
  palette,
  scale = 2,
  showCreditLine = false,
  includeSourcesPage = true,
  filename = 'levant-map.pdf'
}) {
  const { canvas, width, height, attribution } = await renderMapToCanvas({
    map,
    state,
    palette,
    scale,
    showCreditLine
  });

  const jpegUrl = canvas.toDataURL('image/jpeg', 0.92);
  const jpegBytes = dataUrlToUint8Array(jpegUrl);
  const blob = buildSimplePdfBlob({ jpegBytes, imgW: width, imgH: height, attribution, includeSourcesPage });

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return { width, height, bytes: blob.size, attribution };
}

