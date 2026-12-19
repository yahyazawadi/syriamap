// Levant Map Studio — Flat Papery Survey & Vintage Atlas Cartography
// Data sources (free, zero API keys):
// - Vector tiles: OpenFreeMap (OpenStreetMap / Natural Earth)
// - Satellite greenery underlay: Esri World Imagery (free, no key)
// - Optional subtle elevation shading: AWS Open Data Terrarium DEM

export const REGION_PRESETS = [
  {
    id: 'golan-south',
    name: 'Golan & Southern Syria',
    arName: 'الجولان وجنوب سورية',
    center: [35.95, 33.14],
    zoom: 8.42,
    bearing: 0,
    pitch: 0
  },
  {
    id: 'syria-full',
    name: 'Syria (Full)',
    arName: 'سورية (كاملة)',
    center: [38.95, 35.02],
    zoom: 6.3,
    bearing: 0,
    pitch: 0
  },
  {
    id: 'levant',
    name: 'The Levant',
    arName: 'بلاد الشام',
    center: [36.2, 33.55],
    zoom: 6.55,
    bearing: 0,
    pitch: 0
  },
  {
    id: 'levant-wider',
    name: 'Levant, Turkey & Egypt',
    arName: 'الشام وتركيا ومصر',
    center: [36.1, 34.0],
    zoom: 5.15,
    bearing: 0,
    pitch: 0
  },
  {
    id: 'middle-east-gulf',
    name: 'Middle East, Gulf & Iran',
    arName: 'الشرق الأوسط والخليج وإيران',
    center: [45.0, 28.5],
    zoom: 4.15,
    bearing: 0,
    pitch: 0
  },
  {
    id: 'arab-world',
    name: 'Arab World & Iran',
    arName: 'العالم العربي وإيران',
    center: [26.5, 25.5],
    zoom: 3.1,
    bearing: 0,
    pitch: 0
  },
  {
    id: 'damascus',
    name: 'Damascus & Anti-Lebanon',
    arName: 'دمشق وجبال لبنان الشرقية',
    center: [36.24, 33.51],
    zoom: 9.2,
    bearing: 0,
    pitch: 0
  },
  {
    id: 'northern-syria',
    name: 'Northern Syria',
    arName: 'شمال سورية',
    center: [37.08, 36.15],
    zoom: 7.45,
    bearing: 0,
    pitch: 0
  },
  {
    id: 'northeast',
    name: 'Northeast / Euphrates',
    arName: 'الجزيرة والفرات',
    center: [40.25, 35.85],
    zoom: 6.85,
    bearing: 0,
    pitch: 0
  }
];

export const MAP_FONTS = [
  { id: 'Readex Pro', label: 'Readex Pro Regular', weight: 400, weights: [400, 500, 600, 700] },
  { id: 'Majalla', label: 'Sakkal Majalla (Local)', weight: 400, weights: [400] },
  { id: 'Amiri', label: 'Amiri (Editorial Serif)', weight: 700, weights: [400, 700] },
  { id: 'Noto Naskh Arabic', label: 'Noto Naskh Arabic (Think-Tank)', weight: 700, weights: [400, 500, 600, 700] },
  { id: 'Cairo', label: 'Cairo (Modern Sans)', weight: 600, weights: [400, 500, 600, 700, 800] }
];

export const LABEL_WEIGHT_OPTIONS = [
  { value: 'default', label: 'Default' },
  { value: '400', label: '400 · Regular' },
  { value: '500', label: '500 · Medium' },
  { value: '600', label: '600 · SemiBold' },
  { value: '700', label: '700 · Bold' },
  { value: '800', label: '800 · ExtraBold' }
];

export const LABEL_CATEGORIES = [
  { id: 'country', label: 'Countries' },
  { id: 'city', label: 'Cities' },
  { id: 'village', label: 'Villages' },
  { id: 'region', label: 'Regions & Peaks' },
  { id: 'water', label: 'Rivers & Water' },
  { id: 'custom', label: 'Custom Labels' }
];

export const DEFAULT_LABEL_STYLES = {
  country: { visible: true, color: null, fontFamily: null, weight: 'default', scale: 1.0, italic: false, draggable: true, showDot: false },
  city: { visible: true, color: null, fontFamily: null, weight: 'default', scale: 1.0, italic: false, draggable: false, showDot: true },
  village: { visible: true, color: null, fontFamily: null, weight: 'default', scale: 1.0, italic: false, draggable: false, showDot: true },
  region: { visible: true, color: null, fontFamily: null, weight: 'default', scale: 1.0, italic: false, draggable: false, showDot: false },
  water: { visible: true, color: null, fontFamily: null, weight: 'default', scale: 1.0, italic: true, draggable: false, showDot: false },
  custom: { visible: true, color: null, fontFamily: null, weight: 'default', scale: 1.0, italic: false, draggable: false, showDot: false }
};

export function getLabelCategory(type) {
  if (type === 'peak') return 'region';
  if (type === 'country' || type === 'city' || type === 'village' || type === 'region' || type === 'water') {
    return type;
  }
  return 'custom';
}

export const GRID_COLORS = {
  'survey-blue': { label: 'Survey Blue', hex: '#5494B2', stroke: 'rgba(84, 148, 178, 0.38)', text: 'rgba(54, 102, 126, 0.85)' },
  'sepia': { label: 'Warm Sepia', hex: '#826848', stroke: 'rgba(130, 104, 72, 0.30)', text: 'rgba(92, 72, 48, 0.82)' },
  'charcoal': { label: 'Faint Charcoal', hex: '#2A241D', stroke: 'rgba(42, 36, 29, 0.22)', text: 'rgba(42, 36, 29, 0.72)' }
};

export const DISPUTED_BORDER_STYLES = {
  dotted: { label: 'Dotted (default)', dash: [0.8, 2.2], color: null, widthMul: 1.15 },
  dashed: { label: 'Dashed', dash: [4.5, 3.0], color: null, widthMul: 1.0 },
  solid: { label: 'Solid', dash: [1, 0], color: null, widthMul: 1.0 },
  amber: { label: 'Amber Highlight', dash: [2.5, 2.0], color: '#B56E2D', widthMul: 1.45 },
  crimson: { label: 'Crimson Dashed', dash: [4, 2.5], color: '#A63628', widthMul: 1.25 },
  hidden: { label: 'Hidden', dash: null, color: null, widthMul: 0 }
};

export const STYLE_PALETTES = {
  'os-survey': {
    id: 'os-survey',
    name: 'OS Topographic Paper',
    subtitle: 'Flat cream sheet, sage woods, pale blue sea, survey grid',
    useSatelliteUnderlay: false,
    defaultFont: 'Readex Pro',
    paperTint: '#F4EFE1',
    paperOpacity: 0.20,
    vignetteStrength: 0.08,
    background: '#F5F0E3',
    land: '#F5F0E3',
    wood: '#C8D8B0',
    grass: '#DFE8CA',
    sand: '#F2E7CC',
    wetland: '#C2D8C7',
    physicalOpacity: 0.45,
    physicalSaturation: -0.08,
    physicalBrightnessMin: 0.24,
    physicalContrast: -0.15,
    water: '#C2DEE8',
    waterLine: '#84B4C7',
    waterOutline: '#6A9DB2',
    urban: '#EAE2CE',
    boundaryAdmin2: '#2D2720',
    boundaryAdmin2Casing: '#E2D2AE',
    boundaryAdmin4: '#7E7262',
    roadMajor: '#C98F82',
    roadMinor: '#BFB399',
    hillshadeShadow: '#8B7960',
    hillshadeHighlight: '#FFFDF5',
    hillshadeAccent: '#BFA988',
    hillshadeExaggeration: 0.14,
    defaultTerrainOn: false,
    defaultGridOn: true,
    defaultGridColor: 'survey-blue',
    labelColors: {
      country: '#28221A',
      region: '#6C563C',
      water: '#28221A',
      city: '#28221A',
      peak: '#6B4F32',
      custom: '#28221A'
    },
    haloColor: 'rgba(245, 240, 227, 0.90)',
    frameColor: '#3A3228',
    insetOcean: '#C2DEE8',
    insetLand: '#F2EBD9',
    insetHighlight: '#B84A32'
  },
  'vintage-flat': {
    id: 'vintage-flat',
    name: 'Vintage Flat Atlas',
    subtitle: 'Muted warm ochre, sage & dusty rose editorial paper',
    useSatelliteUnderlay: false,
    defaultFont: 'Amiri',
    paperTint: '#EFE4C9',
    paperOpacity: 0.24,
    vignetteStrength: 0.14,
    background: '#EADDBB',
    land: '#EADDBB',
    wood: '#BCC592',
    grass: '#D4D9A6',
    sand: '#EFE5CA',
    wetland: '#B9CAB0',
    physicalOpacity: 0.50,
    physicalSaturation: -0.04,
    physicalBrightnessMin: 0.20,
    physicalContrast: -0.15,
    water: '#B4CFD8',
    waterLine: '#86ACC0',
    waterOutline: '#6E95A8',
    urban: '#DFCFA9',
    boundaryAdmin2: '#33291F',
    boundaryAdmin2Casing: '#D5B67D',
    boundaryAdmin4: '#786752',
    roadMajor: '#C49A74',
    roadMinor: '#CBB894',
    hillshadeShadow: '#7D6344',
    hillshadeHighlight: '#FFF9E8',
    hillshadeAccent: '#A68860',
    hillshadeExaggeration: 0.16,
    defaultTerrainOn: false,
    defaultGridOn: true,
    defaultGridColor: 'sepia',
    labelColors: {
      country: '#2A2117',
      region: '#5D4830',
      water: '#2A2117',
      city: '#2A2117',
      peak: '#573F26',
      custom: '#2A2117'
    },
    haloColor: 'rgba(234, 221, 187, 0.90)',
    frameColor: '#3A3025',
    insetOcean: '#B4CFD8',
    insetLand: '#E6D6B0',
    insetHighlight: '#B84A32'
  },
  'parchment-relief': {
    id: 'parchment-relief',
    name: 'Soft Parchment Relief',
    subtitle: 'Warm atlas sheet with subtle shaded elevation',
    useSatelliteUnderlay: false,
    defaultFont: 'Noto Naskh Arabic',
    paperTint: '#F0E4C8',
    paperOpacity: 0.24,
    vignetteStrength: 0.20,
    background: '#E8DAB8',
    land: '#E6D6B0',
    wood: '#B4BD8A',
    grass: '#C9CCA0',
    sand: '#EAE0C4',
    wetland: '#B0C6AC',
    physicalOpacity: 0.54,
    physicalSaturation: 0.04,
    physicalBrightnessMin: 0.16,
    physicalContrast: -0.15,
    water: '#9CC0D0',
    waterLine: '#729CB0',
    waterOutline: '#5C8294',
    urban: '#D7C49F',
    boundaryAdmin2: '#2D241B',
    boundaryAdmin2Casing: '#C99848',
    boundaryAdmin4: '#6E5E4B',
    roadMajor: '#B9A079',
    roadMinor: '#CCB996',
    hillshadeShadow: '#644C30',
    hillshadeHighlight: '#FFF6DE',
    hillshadeAccent: '#9A7D56',
    hillshadeExaggeration: 0.42,
    defaultTerrainOn: true,
    defaultGridOn: true,
    defaultGridColor: 'sepia',
    labelColors: {
      country: '#2A2117',
      region: '#4E3D28',
      water: '#2A2117',
      city: '#2A2117',
      peak: '#4D3822',
      custom: '#2A2117'
    },
    haloColor: 'rgba(240, 228, 200, 0.88)',
    frameColor: '#3A3025',
    insetOcean: '#A8C4D2',
    insetLand: '#E6D6B0',
    insetHighlight: '#C05136'
  },
  'natural-satellite': {
    id: 'natural-satellite',
    name: 'Natural Satellite Atlas',
    subtitle: 'Rich real imagery, muted sea, warm crisp borders',
    useSatelliteUnderlay: true,
    defaultFont: 'Readex Pro',
    paperTint: '#F4ECDA',
    paperOpacity: 0.08,
    vignetteStrength: 0.10,
    background: '#E6DCC6',
    land: '#C9B996',
    wood: '#6E8558',
    grass: '#95A270',
    sand: '#D9C8A2',
    wetland: '#7D987D',
    physicalOpacity: 0.86,
    physicalOpacityZoom11: 0.62,
    physicalSaturation: 0.18,
    physicalContrast: 0.10,
    physicalBrightnessMin: 0.04,
    physicalBrightnessMax: 0.97,
    water: '#7BAAC0',
    waterOpacity: 0.92,
    waterLine: '#5D8FA8',
    waterOutline: '#4A778E',
    urban: '#D4C6AA',
    boundaryAdmin2: '#231D16',
    boundaryAdmin2Casing: 'rgba(244, 236, 218, 0.72)',
    boundaryAdmin4: '#5B4E3F',
    roadMajor: '#C7966C',
    roadMinor: '#BFB195',
    hillshadeShadow: '#4E3F2B',
    hillshadeHighlight: '#FFF8E6',
    hillshadeAccent: '#8C7452',
    hillshadeExaggeration: 0.24,
    defaultTerrainOn: true,
    defaultGridOn: true,
    defaultGridColor: 'charcoal',
    labelColors: {
      country: '#1F1912',
      region: '#463724',
      water: '#1F1912',
      city: '#1F1912',
      peak: '#4A3420',
      custom: '#1F1912'
    },
    haloColor: 'rgba(244, 236, 218, 0.88)',
    frameColor: '#2E261E',
    insetOcean: '#7BAAC0',
    insetLand: '#D8CBB0',
    insetHighlight: '#B84A32'
  }
};

export function buildMapLibreStyle(paletteId, options = {}) {
  const p = STYLE_PALETTES[paletteId] || STYLE_PALETTES['os-survey'];
  const showTerrain = Boolean(options.showTerrain);
  const showRivers = options.showRivers !== false;
  const showRoads = options.showRoads !== false;
  const showAdmin4 = options.showAdmin4 !== false;
  const showUrban = options.showUrban !== false;
  const hillshadeBoost = typeof options.terrainStrength === 'number' ? options.terrainStrength : 1.0;
  const disputedMode = options.disputedBorderStyle || 'dotted';
  const disputedCfg = DISPUTED_BORDER_STYLES[disputedMode] || DISPUTED_BORDER_STYLES.dotted;

  const disputedVisible = disputedMode !== 'hidden' ? 'visible' : 'none';
  const disputedPaint = {
    'line-color': options.disputedBorderColor || disputedCfg.color || p.boundaryAdmin2,
    'line-width': [
      'interpolate', ['linear'], ['zoom'],
      5, 1.15 * disputedCfg.widthMul,
      8, 1.75 * disputedCfg.widthMul,
      11, 2.2 * disputedCfg.widthMul
    ],
    'line-opacity': 0.92
  };
  if (disputedCfg.dash && disputedMode !== 'solid') {
    disputedPaint['line-dasharray'] = disputedCfg.dash;
  }

  const sources = {
    openmaptiles: {
      type: 'vector',
      url: 'https://tiles.openfreemap.org/planet'
    },
    terrain: {
      type: 'raster-dem',
      tiles: [
        'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'
      ],
      encoding: 'terrarium',
      tileSize: 256,
      maxzoom: 14,
      attribution: 'Terrain: AWS Open Data / Mapzen'
    }
  };

  if (p.useSatelliteUnderlay) {
    sources.physical = {
      type: 'raster',
      tiles: [
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      ],
      tileSize: 256,
      maxzoom: 16,
      attribution: 'Imagery: Esri, Maxar, Earthstar Geographics'
    };
  }

  const layers = [
    {
      id: 'background',
      type: 'background',
      paint: { 'background-color': p.background }
    }
  ];

  if (p.useSatelliteUnderlay) {
    layers.push({
      id: 'physical-underlay',
      type: 'raster',
      source: 'physical',
      paint: {
        'raster-opacity': [
          'interpolate', ['linear'], ['zoom'],
          4, p.physicalOpacity,
          8, p.physicalOpacity,
          11, p.physicalOpacityZoom11 ?? 0.62
        ],
        'raster-saturation': p.physicalSaturation,
        'raster-contrast': p.physicalContrast,
        'raster-brightness-min': p.physicalBrightnessMin,
        'raster-brightness-max': p.physicalBrightnessMax ?? 1,
        'raster-fade-duration': 200
      }
    });
  }

  const lcMul = p.useSatelliteUnderlay ? 0.1 : 1;

  layers.push(
      {
        id: 'landcover-wood',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['in', 'class', 'wood', 'forest'],
        paint: {
          'fill-color': p.wood,
          'fill-opacity': 0.78 * lcMul
        }
      },
      {
        id: 'landcover-grass',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['in', 'class', 'grass', 'farmland'],
        paint: {
          'fill-color': p.grass,
          'fill-opacity': 0.62 * lcMul
        }
      },
      {
        id: 'landcover-sand',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['==', 'class', 'sand'],
        paint: {
          'fill-color': p.sand,
          'fill-opacity': 0.60 * lcMul
        }
      },
      {
        id: 'landcover-wetland',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        filter: ['==', 'class', 'wetland'],
        paint: {
          'fill-color': p.wetland,
          'fill-opacity': 0.70 * lcMul
        }
      },
      {
        id: 'landuse-residential',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landuse',
        filter: ['in', 'class', 'residential', 'commercial', 'industrial', 'suburb'],
        layout: {
          visibility: showUrban ? 'visible' : 'none'
        },
        paint: {
          'fill-color': options.urbanColor || p.urban,
          'fill-opacity': p.useSatelliteUnderlay ? 0.25 : 0.68
        }
      },
      {
        id: 'hillshade-base',
        type: 'hillshade',
        source: 'terrain',
        layout: {
          visibility: showTerrain ? 'visible' : 'none'
        },
        paint: {
          'hillshade-exaggeration': Math.min(0.85, p.hillshadeExaggeration * hillshadeBoost),
          'hillshade-shadow-color': p.hillshadeShadow,
          'hillshade-highlight-color': p.hillshadeHighlight,
          'hillshade-accent-color': p.hillshadeAccent,
          'hillshade-illumination-direction': 315,
          'hillshade-illumination-anchor': 'map'
        }
      },
      {
        id: 'waterway-rivers',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'waterway',
        filter: ['in', 'class', 'river', 'canal'],
        layout: {
          visibility: showRivers ? 'visible' : 'none'
        },
        paint: {
          'line-color': options.riversColor || p.waterLine,
          'line-width': [
            'interpolate', ['linear'], ['zoom'],
            5, 0.85,
            9, 2.0,
            12, 3.2
          ],
          'line-opacity': 0.90
        }
      },
      {
        id: 'water-bodies',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: {
          'fill-color': p.water,
          'fill-opacity': p.waterOpacity ?? 1
        }
      },
      {
        id: 'water-outline',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'water',
        paint: {
          'line-color': p.waterOutline,
          'line-width': [
            'interpolate', ['linear'], ['zoom'],
            5, 0.65,
            9, 1.05,
            12, 1.5
          ],
          'line-opacity': 0.78
        }
      },
      {
        id: 'roads-minor',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 8,
        filter: ['in', 'class', 'secondary', 'tertiary'],
        layout: {
          visibility: showRoads ? 'visible' : 'none',
          'line-cap': 'round',
          'line-join': 'round'
        },
        paint: {
          'line-color': options.roadsColor || p.roadMinor,
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 0.55, 12, 1.2],
          'line-opacity': 0.68
        }
      },
      {
        id: 'roads-major',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', 'class', 'motorway', 'trunk', 'primary'],
        layout: {
          visibility: showRoads ? 'visible' : 'none',
          'line-cap': 'round',
          'line-join': 'round'
        },
        paint: {
          'line-color': options.roadsColor || p.roadMajor,
          'line-width': ['interpolate', ['linear'], ['zoom'], 4, 0.35, 6, 0.65, 9, 1.25, 12, 2.1],
          'line-opacity': ['interpolate', ['linear'], ['zoom'], 4, 0.45, 6, 0.72, 10, 0.78]
        }
      },
      {
        id: 'boundary-admin4',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['all', ['==', 'admin_level', 4], ['!=', 'maritime', 1], ['!=', 'disputed', 1]],
        layout: {
          visibility: showAdmin4 ? 'visible' : 'none',
          'line-join': 'round'
        },
        paint: {
          'line-color': options.admin4Color || p.boundaryAdmin4,
          'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.5, 9, 0.85],
          'line-dasharray': [3, 2],
          'line-opacity': 0.55
        }
      },
      {
        id: 'boundary-admin2-casing',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['all', ['==', 'admin_level', 2], ['!=', 'maritime', 1], ['!=', 'disputed', 1]],
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': p.boundaryAdmin2Casing,
          'line-width': ['interpolate', ['linear'], ['zoom'], 5, 2.4, 8, 3.8, 11, 4.8],
          'line-opacity': p.useSatelliteUnderlay ? 1 : 0.52
        }
      },
      // Solid international borders (non-disputed)
      {
        id: 'boundary-admin2-solid',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['all', ['==', 'admin_level', 2], ['!=', 'maritime', 1], ['!=', 'disputed', 1]],
        layout: {
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: {
          'line-color': p.boundaryAdmin2,
          'line-width': ['interpolate', ['linear'], ['zoom'], 5, 1.05, 8, 1.55, 11, 2.0],
          'line-opacity': 0.92
        }
      },
      // Disputed / Golan territory lines (easily changeable: dotted / dashed / solid / amber / crimson / hidden)
      {
        id: 'boundary-disputed',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['all', ['in', 'admin_level', 2, 4], ['!=', 'maritime', 1], ['==', 'disputed', 1]],
        layout: {
          visibility: disputedVisible,
          'line-join': 'round',
          'line-cap': 'round'
        },
        paint: disputedPaint
      }
  );

  return {
    version: 8,
    name: p.name,
    sources,
    layers
  };
}

// Data Provenance:
// - Base map vector geometry (coastlines, borders, rivers, lakes, roads, landcover, urban footprints):
//   OpenFreeMap (https://tiles.openfreemap.org/planet), built from OpenStreetMap + Natural Earth vector data.
// - Bundled Golan / 1923 line / UNDOF / inset locator geometries:
//   Natural Earth (golan-natural-earth.js, inset-natural-earth.js).
// - INITIAL_LABELS Arabic overlay labels (Syria, Levant, wider Arab world, Iran, Cyprus, South Lebanon,
//   Golan Heights, Southern Syria): curated standard geographic [lng, lat] coordinates and Arabic place names
//   matching Natural Earth / OpenStreetMap place locations (not live-fetched from OpenFreeMap).
// Editable, draggable Arabic labels pinned to real [lng, lat] coordinates
export const INITIAL_LABELS = [
  // Countries
  { id: 'c-syria', text: 'سورية', lng: 36.45, lat: 33.12, type: 'country', size: 22, visible: false },
  { id: 'c-syria-full', text: 'سورية', lng: 38.55, lat: 35.05, type: 'country', size: 24, visible: true },
  { id: 'c-lebanon', text: 'لبنان', lng: 35.86, lat: 33.93, type: 'country', size: 16, visible: true },
  { id: 'c-jordan', text: 'الأردن', lng: 36.75, lat: 31.25, type: 'country', size: 18, visible: true },
  { id: 'c-palestine', text: 'فلسطين', lng: 35.22, lat: 32.02, type: 'country', size: 16, visible: true },
  { id: 'c-iraq', text: 'العراق', lng: 43.40, lat: 33.25, type: 'country', size: 21, visible: true },
  { id: 'c-turkey', text: 'تركيا', lng: 35.45, lat: 38.65, type: 'country', size: 23, visible: true },
  { id: 'c-egypt', text: 'مصر', lng: 30.80, lat: 29.35, type: 'country', size: 22, visible: true },
  { id: 'c-cyprus', text: 'قبرص', lng: 33.30, lat: 35.10, type: 'country', size: 14, visible: true },
  { id: 'c-saudi', text: 'السعودية', lng: 45.08, lat: 24.15, type: 'country', size: 22, visible: true },
  { id: 'c-kuwait', text: 'الكويت', lng: 47.55, lat: 29.32, type: 'country', size: 14, visible: true },
  { id: 'c-iran', text: 'إيران', lng: 53.69, lat: 32.43, type: 'country', size: 23, visible: true },
  { id: 'c-uae', text: 'الإمارات', lng: 54.35, lat: 24.05, type: 'country', size: 15, visible: true },
  { id: 'c-qatar', text: 'قطر', lng: 51.18, lat: 25.35, type: 'country', size: 13, visible: true },
  { id: 'c-bahrain', text: 'البحرين', lng: 50.55, lat: 26.07, type: 'country', size: 12, visible: true },
  { id: 'c-oman', text: 'عُمان', lng: 56.55, lat: 21.47, type: 'country', size: 18, visible: true },
  { id: 'c-yemen', text: 'اليمن', lng: 47.50, lat: 15.55, type: 'country', size: 19, visible: true },
  { id: 'c-sudan', text: 'السودان', lng: 30.22, lat: 15.70, type: 'country', size: 22, visible: true },
  { id: 'c-libya', text: 'ليبيا', lng: 17.23, lat: 27.00, type: 'country', size: 22, visible: true },
  { id: 'c-tunisia', text: 'تونس', lng: 9.54, lat: 33.89, type: 'country', size: 17, visible: true },
  { id: 'c-algeria', text: 'الجزائر', lng: 2.63, lat: 28.03, type: 'country', size: 23, visible: true },
  { id: 'c-morocco', text: 'المغرب', lng: -7.09, lat: 31.79, type: 'country', size: 20, visible: true },
  { id: 'c-mauritania', text: 'موريتانيا', lng: -10.94, lat: 20.25, type: 'country', size: 19, visible: true },
  { id: 'c-somalia', text: 'الصومال', lng: 46.20, lat: 5.15, type: 'country', size: 18, visible: true },
  { id: 'c-djibouti', text: 'جيبوتي', lng: 42.59, lat: 11.83, type: 'country', size: 12, visible: true },
  { id: 'c-comoros', text: 'جزر القمر', lng: 43.87, lat: -11.88, type: 'country', size: 12, visible: true },

  // Water Bodies
  { id: 'w-med', text: 'البحر\nالمتوسط', lng: 33.65, lat: 33.75, type: 'water', size: 16, visible: true },
  { id: 'w-redsea', text: 'البحر الأحمر', lng: 34.65, lat: 27.30, type: 'water', size: 14, visible: true },
  { id: 'w-blacksea', text: 'البحر الأسود', lng: 35.00, lat: 42.30, type: 'water', size: 15, visible: true },
  { id: 'w-deadsea', text: 'البحر الميت', lng: 35.50, lat: 31.55, type: 'water', size: 11, visible: true },
  { id: 'w-tiberias', text: 'بحيرة\nطبريا', lng: 35.58, lat: 32.81, type: 'water', size: 11, visible: true },
  { id: 'w-assad', text: 'بحيرة الأسد', lng: 38.18, lat: 35.92, type: 'water', size: 11, visible: true },
  { id: 'w-aqaba', text: 'خليج العقبة', lng: 34.80, lat: 29.00, type: 'water', size: 10, visible: true },
  { id: 'w-suez', text: 'خليج السويس', lng: 33.10, lat: 28.95, type: 'water', size: 10, visible: true },
  { id: 'w-euphrates', text: 'نهر الفرات', lng: 39.62, lat: 35.72, type: 'water', size: 11, visible: true },
  { id: 'w-tigris', text: 'نهر دجلة', lng: 43.55, lat: 34.85, type: 'water', size: 11, visible: true },
  { id: 'w-nile', text: 'نهر النيل', lng: 31.22, lat: 29.15, type: 'water', size: 11, visible: true },
  { id: 'w-jordan', text: 'نهر الأردن', lng: 35.56, lat: 32.28, type: 'water', size: 10, visible: true },
  { id: 'w-persian-gulf', text: 'الخليج العربي', lng: 51.30, lat: 26.95, type: 'water', size: 14, visible: true },
  { id: 'w-gulf-oman', text: 'خليج عُمان', lng: 58.40, lat: 24.45, type: 'water', size: 13, visible: true },
  { id: 'w-arabian-sea', text: 'بحر العرب', lng: 61.00, lat: 16.50, type: 'water', size: 15, visible: true },
  { id: 'w-gulf-aden', text: 'خليج عدن', lng: 48.00, lat: 12.60, type: 'water', size: 13, visible: true },
  { id: 'w-caspian', text: 'بحر قزوين', lng: 50.70, lat: 41.20, type: 'water', size: 15, visible: true },
  { id: 'w-atlantic', text: 'المحيط الأطلسي', lng: -14.50, lat: 28.00, type: 'water', size: 16, visible: true },
  { id: 'w-indian-ocean', text: 'المحيط الهندي', lng: 56.50, lat: 5.00, type: 'water', size: 16, visible: true },
  { id: 'w-hormuz', text: 'مضيق هرمز', lng: 56.45, lat: 26.58, type: 'water', size: 10, visible: true },
  { id: 'w-bab-mandeb', text: 'باب المندب', lng: 43.33, lat: 12.60, type: 'water', size: 10, visible: true },
  { id: 'w-gibraltar', text: 'مضيق جبل طارق', lng: -5.58, lat: 35.97, type: 'water', size: 10, visible: true },
  { id: 'w-suez-canal', text: 'قناة السويس', lng: 32.35, lat: 30.50, type: 'water', size: 10, visible: true },
  { id: 'w-nasser', text: 'بحيرة ناصر', lng: 32.65, lat: 22.80, type: 'water', size: 11, visible: true },
  { id: 'w-white-nile', text: 'النيل الأبيض', lng: 32.30, lat: 13.80, type: 'water', size: 10, visible: true },
  { id: 'w-blue-nile', text: 'النيل الأزرق', lng: 33.90, lat: 13.60, type: 'water', size: 10, visible: true },
  { id: 'w-shatt-alarab', text: 'شط العرب', lng: 48.10, lat: 30.30, type: 'water', size: 10, visible: true },
  { id: 'w-tharthar', text: 'بحيرة الثرثار', lng: 43.25, lat: 33.95, type: 'water', size: 10, visible: true },
  { id: 'w-sidra', text: 'خليج سرت', lng: 17.80, lat: 31.90, type: 'water', size: 11, visible: true },
  { id: 'w-gabes', text: 'خليج قابس', lng: 10.65, lat: 34.10, type: 'water', size: 10, visible: true },
  { id: 'w-chott-djerid', text: 'شط الجريد', lng: 8.45, lat: 33.70, type: 'water', size: 10, visible: true },
  { id: 'w-senegal-river', text: 'نهر السنغال', lng: -14.20, lat: 16.55, type: 'water', size: 10, visible: true },
  { id: 'w-shebelle', text: 'نهر شبيلي', lng: 44.60, lat: 3.10, type: 'water', size: 10, visible: true },
  { id: 'w-jubba', text: 'نهر جوبا', lng: 42.60, lat: 1.50, type: 'water', size: 10, visible: true },

  // Regions & Mountains
  { id: 'r-hermon', text: 'جبل الشيخ\n2,814 م', lng: 35.855, lat: 33.416, type: 'peak', size: 11, visible: true },
  { id: 'r-golan', text: 'مرتفعات\nالجولان', lng: 35.74, lat: 33.01, type: 'region', size: 12, visible: true },
  { id: 'r-hawran', text: 'جبل حوران', lng: 36.74, lat: 32.72, type: 'region', size: 12, visible: true },
  { id: 'r-beqaa', text: 'سهل البقاع', lng: 35.95, lat: 33.86, type: 'region', size: 11, visible: true },
  { id: 'r-badia', text: 'البادية السورية', lng: 39.15, lat: 34.10, type: 'region', size: 13, visible: true },
  { id: 'r-sinai', text: 'صحراء سيناء', lng: 33.78, lat: 29.45, type: 'region', size: 13, visible: true },
  { id: 'r-sham-desert', text: 'بادية الشام', lng: 38.75, lat: 32.20, type: 'region', size: 13, visible: true },
  { id: 'r-taurus', text: 'جبال طوروس', lng: 34.15, lat: 37.35, type: 'region', size: 13, visible: true },
  { id: 'r-syrian-coast', text: 'الساحل السوري', lng: 35.95, lat: 35.22, type: 'region', size: 11, visible: true },
  { id: 'r-rub-alkhali', text: 'الربع الخالي', lng: 51.00, lat: 20.00, type: 'region', size: 15, visible: true },
  { id: 'r-nafud', text: 'صحراء النفود', lng: 41.00, lat: 28.50, type: 'region', size: 13, visible: true },
  { id: 'r-dahna', text: 'صحراء الدهناء', lng: 46.50, lat: 26.80, type: 'region', size: 11, visible: true },
  { id: 'r-najd', text: 'نجد', lng: 45.20, lat: 24.80, type: 'region', size: 13, visible: true },
  { id: 'r-hijaz', text: 'الحجاز', lng: 39.20, lat: 23.60, type: 'region', size: 13, visible: true },
  { id: 'r-asir', text: 'جبال عسير', lng: 42.40, lat: 18.80, type: 'region', size: 11, visible: true },
  { id: 'r-hadhramaut', text: 'حضرموت', lng: 49.00, lat: 15.80, type: 'region', size: 12, visible: true },
  { id: 'r-hajar', text: 'جبال الحجر', lng: 57.30, lat: 23.25, type: 'region', size: 11, visible: true },
  { id: 'r-sahara', text: 'الصحراء الكبرى', lng: 11.00, lat: 23.50, type: 'region', size: 17, visible: true },
  { id: 'r-western-desert', text: 'الصحراء الغربية', lng: 27.60, lat: 26.20, type: 'region', size: 13, visible: true },
  { id: 'r-eastern-desert', text: 'الصحراء الشرقية', lng: 33.00, lat: 26.40, type: 'region', size: 11, visible: true },
  { id: 'r-nubian', text: 'صحراء النوبة', lng: 33.20, lat: 20.50, type: 'region', size: 12, visible: true },
  { id: 'r-darfur', text: 'دارفور', lng: 24.80, lat: 13.80, type: 'region', size: 12, visible: true },
  { id: 'r-atlas', text: 'جبال الأطلس', lng: -4.20, lat: 32.50, type: 'region', size: 14, visible: true },
  { id: 'r-hoggar', text: 'جبال الهقار', lng: 6.20, lat: 23.30, type: 'region', size: 12, visible: true },
  { id: 'r-jabal-akhdar', text: 'الجبل الأخضر', lng: 21.70, lat: 32.70, type: 'region', size: 11, visible: true },
  { id: 'r-socotra', text: 'جزيرة سقطرى', lng: 53.90, lat: 12.50, type: 'region', size: 11, visible: true },
  { id: 'r-zagros', text: 'جبال زاغروس', lng: 48.20, lat: 33.50, type: 'region', size: 13, visible: true },

  // Syria Cities & Towns
  { id: 't-damascus', text: 'دمشق', lng: 36.292, lat: 33.513, type: 'city', size: 14, visible: true },
  { id: 't-aleppo', text: 'حلب', lng: 37.161, lat: 36.202, type: 'city', size: 13, visible: true },
  { id: 't-homs', text: 'حمص', lng: 36.716, lat: 34.732, type: 'city', size: 12, visible: true },
  { id: 't-hama', text: 'حماة', lng: 36.755, lat: 35.131, type: 'city', size: 12, visible: true },
  { id: 't-latakia', text: 'اللاذقية', lng: 35.792, lat: 35.531, type: 'city', size: 12, visible: true },
  { id: 't-tartus', text: 'طرطوس', lng: 35.887, lat: 34.889, type: 'city', size: 11, visible: true },
  { id: 't-idlib', text: 'إدلب', lng: 36.634, lat: 35.931, type: 'city', size: 11, visible: true },
  { id: 't-daraa', text: 'درعا', lng: 36.102, lat: 32.618, type: 'city', size: 12, visible: true },
  { id: 't-suwayda', text: 'السويداء', lng: 36.566, lat: 32.709, type: 'city', size: 11, visible: true },
  { id: 't-quneitra', text: 'القنيطرة', lng: 35.825, lat: 33.125, type: 'city', size: 12, visible: true },
  { id: 't-kiswah', text: 'الكسوة', lng: 36.245, lat: 33.356, type: 'village', size: 10, visible: true },
  { id: 't-douma', text: 'دوما', lng: 36.403, lat: 33.572, type: 'village', size: 10, visible: true },
  { id: 't-yabroud', text: 'يبرود', lng: 36.657, lat: 33.967, type: 'village', size: 10, visible: true },
  { id: 't-nabk', text: 'النبك', lng: 36.727, lat: 34.025, type: 'village', size: 10, visible: true },
  { id: 't-qatana', text: 'قطنا', lng: 36.077, lat: 33.436, type: 'village', size: 10, visible: true },
  { id: 't-izraa', text: 'إزرع', lng: 36.254, lat: 32.869, type: 'village', size: 10, visible: true },
  { id: 't-nawa', text: 'نوى', lng: 36.040, lat: 32.890, type: 'village', size: 10, visible: true },
  { id: 't-busra', text: 'بصرى', lng: 36.482, lat: 32.518, type: 'village', size: 10, visible: true },
  { id: 't-palmyra', text: 'تدمر', lng: 38.284, lat: 34.558, type: 'city', size: 12, visible: true },
  { id: 't-raqqa', text: 'الرقة', lng: 39.007, lat: 35.952, type: 'city', size: 12, visible: true },
  { id: 't-tabqa', text: 'الطبقة', lng: 38.545, lat: 35.833, type: 'village', size: 10, visible: true },
  { id: 't-manbij', text: 'منبج', lng: 37.955, lat: 36.528, type: 'city', size: 11, visible: true },
  { id: 't-albab', text: 'الباب', lng: 37.516, lat: 36.370, type: 'village', size: 10, visible: true },
  { id: 't-azaz', text: 'أعزاز', lng: 37.046, lat: 36.587, type: 'village', size: 10, visible: true },
  { id: 't-jarablus', text: 'جرابلس', lng: 38.011, lat: 36.818, type: 'village', size: 10, visible: true },
  { id: 't-ain-alarab', text: 'عين العرب', lng: 38.353, lat: 36.890, type: 'village', size: 10, visible: true },
  { id: 't-deir', text: 'دير الزور', lng: 40.141, lat: 35.335, type: 'city', size: 12, visible: true },
  { id: 't-mayadin', text: 'الميادين', lng: 40.451, lat: 35.019, type: 'village', size: 10, visible: true },
  { id: 't-albukamal', text: 'البوكمال', lng: 40.919, lat: 34.452, type: 'village', size: 10, visible: true },
  { id: 't-hasakah', text: 'الحسكة', lng: 40.742, lat: 36.502, type: 'city', size: 12, visible: true },
  { id: 't-qamishli', text: 'القامشلي', lng: 41.224, lat: 37.052, type: 'city', size: 11, visible: true },
  { id: 't-ras-alain', text: 'رأس العين', lng: 40.070, lat: 36.851, type: 'village', size: 10, visible: true },
  { id: 't-jableh', text: 'جبلة', lng: 35.925, lat: 35.362, type: 'village', size: 10, visible: true },
  { id: 't-baniyas', text: 'بانياس', lng: 35.948, lat: 35.182, type: 'village', size: 10, visible: true },
  { id: 't-maarrat', text: 'معرة النعمان', lng: 36.675, lat: 35.647, type: 'village', size: 10, visible: true },
  { id: 't-jisr', text: 'جسر الشغور', lng: 36.319, lat: 35.814, type: 'village', size: 10, visible: true },
  { id: 't-salamiyah', text: 'سلمية', lng: 37.053, lat: 35.011, type: 'village', size: 10, visible: true },
  { id: 't-qusayr', text: 'القصير', lng: 36.578, lat: 34.509, type: 'village', size: 10, visible: true },

  // Jordan
  { id: 't-amman', text: 'عمّان', lng: 35.928, lat: 31.953, type: 'city', size: 13, visible: true },
  { id: 't-irbid', text: 'إربد', lng: 35.850, lat: 32.556, type: 'city', size: 11, visible: true },
  { id: 't-ramtha', text: 'الرمثا', lng: 36.008, lat: 32.559, type: 'village', size: 10, visible: true },
  { id: 't-mafraq', text: 'المفرق', lng: 36.208, lat: 32.342, type: 'city', size: 11, visible: true },
  { id: 't-jerash', text: 'جرش', lng: 35.899, lat: 32.275, type: 'city', size: 10, visible: true },
  { id: 't-ajloun', text: 'عجلون', lng: 35.752, lat: 32.333, type: 'city', size: 10, visible: true },
  { id: 't-salt', text: 'السلط', lng: 35.727, lat: 32.039, type: 'city', size: 10, visible: true },
  { id: 't-zarqa', text: 'الزرقاء', lng: 36.094, lat: 32.061, type: 'city', size: 11, visible: true },
  { id: 't-madaba', text: 'مادبا', lng: 35.794, lat: 31.716, type: 'city', size: 10, visible: true },
  { id: 't-karak', text: 'الكرك', lng: 35.705, lat: 31.185, type: 'city', size: 11, visible: true },
  { id: 't-tafilah', text: 'الطفيلة', lng: 35.604, lat: 30.838, type: 'city', size: 10, visible: true },
  { id: 't-maan', text: 'معان', lng: 35.734, lat: 30.193, type: 'city', size: 11, visible: true },
  { id: 't-aqaba', text: 'العقبة', lng: 35.006, lat: 29.532, type: 'city', size: 11, visible: true },
  { id: 't-azraq', text: 'الأزرق', lng: 36.830, lat: 31.832, type: 'village', size: 10, visible: true },
  { id: 't-ruwayshid', text: 'الرويشد', lng: 38.204, lat: 32.501, type: 'village', size: 10, visible: true },
  { id: 't-umm-qais', text: 'أم قيس', lng: 35.678, lat: 32.654, type: 'village', size: 10, visible: true },
  { id: 't-shuna', text: 'الشونة الشمالية', lng: 35.607, lat: 32.612, type: 'village', size: 10, visible: true },

  // Lebanon
  { id: 't-beirut', text: 'بيروت', lng: 35.501, lat: 33.893, type: 'city', size: 13, visible: true },
  { id: 't-tripoli-lb', text: 'طرابلس', lng: 35.834, lat: 34.436, type: 'city', size: 11, visible: true },
  { id: 't-sidon', text: 'صيدا', lng: 35.371, lat: 33.563, type: 'city', size: 11, visible: true },
  { id: 't-tyre', text: 'صور', lng: 35.196, lat: 33.271, type: 'city', size: 10, visible: true },
  { id: 't-zahle', text: 'زحلة', lng: 35.902, lat: 33.846, type: 'city', size: 10, visible: true },
  { id: 't-baalbek', text: 'بعلبك', lng: 36.208, lat: 34.006, type: 'city', size: 11, visible: true },
  { id: 't-byblos', text: 'جبيل', lng: 35.648, lat: 34.121, type: 'village', size: 10, visible: true },
  { id: 't-nabatieh', text: 'النبطية', lng: 35.484, lat: 33.378, type: 'city', size: 10, visible: true },
  { id: 't-marjayoun', text: 'مرجعيون', lng: 35.591, lat: 33.361, type: 'village', size: 10, visible: true },
  { id: 't-rashaya', text: 'راشيا', lng: 35.845, lat: 33.501, type: 'village', size: 10, visible: true },

  // Palestine
  { id: 't-jerusalem', text: 'القدس', lng: 35.214, lat: 31.768, type: 'city', size: 13, visible: true },
  { id: 't-haifa', text: 'حيفا', lng: 34.989, lat: 32.794, type: 'city', size: 11, visible: true },
  { id: 't-jaffa', text: 'يافا', lng: 34.752, lat: 32.052, type: 'city', size: 11, visible: true },
  { id: 't-nazareth', text: 'الناصرة', lng: 35.303, lat: 32.700, type: 'village', size: 10, visible: true },
  { id: 't-safed', text: 'صفد', lng: 35.496, lat: 32.964, type: 'village', size: 10, visible: true },
  { id: 't-tiberias', text: 'طبرية', lng: 35.531, lat: 32.792, type: 'village', size: 10, visible: true },
  { id: 't-acre', text: 'عكا', lng: 35.076, lat: 32.927, type: 'village', size: 10, visible: true },
  { id: 't-baysan', text: 'بيسان', lng: 35.498, lat: 32.502, type: 'village', size: 10, visible: true },
  { id: 't-hebron', text: 'الخليل', lng: 35.099, lat: 31.532, type: 'city', size: 11, visible: true },
  { id: 't-nablus', text: 'نابلس', lng: 35.254, lat: 32.221, type: 'city', size: 11, visible: true },
  { id: 't-jenin', text: 'جنين', lng: 35.299, lat: 32.460, type: 'village', size: 10, visible: true },
  { id: 't-gaza', text: 'غزة', lng: 34.467, lat: 31.501, type: 'city', size: 12, visible: true },
  { id: 't-jericho', text: 'أريحا', lng: 35.450, lat: 31.866, type: 'village', size: 10, visible: true },
  { id: 't-beersheba', text: 'بئر السبع', lng: 34.791, lat: 31.253, type: 'city', size: 11, visible: true },

  // Southern & Central Turkey
  { id: 't-ankara', text: 'أنقرة', lng: 32.859, lat: 39.933, type: 'city', size: 13, visible: true },
  { id: 't-gaziantep', text: 'غازي عنتاب', lng: 37.383, lat: 37.066, type: 'city', size: 12, visible: true },
  { id: 't-adana', text: 'أضنة', lng: 35.321, lat: 37.000, type: 'city', size: 12, visible: true },
  { id: 't-antakya', text: 'أنطاكية', lng: 36.162, lat: 36.202, type: 'city', size: 11, visible: true },
  { id: 't-iskenderun', text: 'إسكندرون', lng: 36.173, lat: 36.587, type: 'village', size: 10, visible: true },
  { id: 't-mersin', text: 'مرسين', lng: 34.641, lat: 36.812, type: 'city', size: 11, visible: true },
  { id: 't-urfa', text: 'أورفا', lng: 38.795, lat: 37.167, type: 'city', size: 11, visible: true },
  { id: 't-diyarbakir', text: 'ديار بكر', lng: 40.230, lat: 37.914, type: 'city', size: 11, visible: true },
  { id: 't-mardin', text: 'ماردين', lng: 40.735, lat: 37.313, type: 'city', size: 11, visible: true },
  { id: 't-nusaybin', text: 'نصيبين', lng: 41.219, lat: 37.074, type: 'village', size: 10, visible: true },
  { id: 't-kilis', text: 'كلس', lng: 37.115, lat: 36.716, type: 'village', size: 10, visible: true },
  { id: 't-konya', text: 'قونية', lng: 32.493, lat: 37.871, type: 'city', size: 12, visible: true },
  { id: 't-kayseri', text: 'قيصري', lng: 35.485, lat: 38.731, type: 'city', size: 11, visible: true },
  { id: 't-malatya', text: 'ملاطية', lng: 38.316, lat: 38.355, type: 'city', size: 11, visible: true },
  { id: 't-antalya', text: 'أنطاليا', lng: 30.713, lat: 36.897, type: 'city', size: 12, visible: true },

  // Iraq
  { id: 't-baghdad', text: 'بغداد', lng: 44.366, lat: 33.315, type: 'city', size: 13, visible: true },
  { id: 't-mosul', text: 'الموصل', lng: 43.130, lat: 36.340, type: 'city', size: 12, visible: true },
  { id: 't-erbil', text: 'أربيل', lng: 44.009, lat: 36.191, type: 'city', size: 11, visible: true },
  { id: 't-kirkuk', text: 'كركوك', lng: 44.392, lat: 35.468, type: 'city', size: 11, visible: true },
  { id: 't-duhok', text: 'دهوك', lng: 42.999, lat: 36.867, type: 'city', size: 10, visible: true },
  { id: 't-ramadi', text: 'الرمادي', lng: 43.307, lat: 33.421, type: 'city', size: 11, visible: true },
  { id: 't-fallujah', text: 'الفلوجة', lng: 43.786, lat: 33.350, type: 'village', size: 10, visible: true },
  { id: 't-alqaim', text: 'القائم', lng: 41.069, lat: 34.391, type: 'village', size: 10, visible: true },
  { id: 't-rutbah', text: 'الرطبة', lng: 40.285, lat: 33.038, type: 'village', size: 10, visible: true },
  { id: 't-najaf', text: 'النجف', lng: 44.336, lat: 32.000, type: 'city', size: 11, visible: true },
  { id: 't-karbala', text: 'كربلاء', lng: 44.025, lat: 32.616, type: 'city', size: 11, visible: true },
  { id: 't-basra', text: 'البصرة', lng: 47.783, lat: 30.508, type: 'city', size: 12, visible: true },
  { id: 't-tikrit', text: 'تكريت', lng: 43.679, lat: 34.606, type: 'village', size: 10, visible: true },
  { id: 't-samarra', text: 'سامراء', lng: 43.875, lat: 34.196, type: 'village', size: 10, visible: true },
  { id: 't-sulaymaniyah', text: 'السليمانية', lng: 45.435, lat: 35.565, type: 'city', size: 11, visible: true },
  { id: 't-nasiriyah', text: 'الناصرية', lng: 46.257, lat: 31.044, type: 'city', size: 10, visible: true },
  { id: 't-amarah', text: 'العمارة', lng: 47.145, lat: 31.836, type: 'village', size: 10, visible: true },
  { id: 't-hillah', text: 'الحلة', lng: 44.420, lat: 32.472, type: 'city', size: 10, visible: true },
  { id: 't-diwaniyah', text: 'الديوانية', lng: 44.925, lat: 31.993, type: 'village', size: 10, visible: true },
  { id: 't-baqubah', text: 'بعقوبة', lng: 44.642, lat: 33.746, type: 'village', size: 10, visible: true },

  // Egypt (Nile Delta & Sinai)
  { id: 't-cairo', text: 'القاهرة', lng: 31.236, lat: 30.044, type: 'city', size: 13, visible: true },
  { id: 't-alexandria', text: 'الإسكندرية', lng: 29.919, lat: 31.200, type: 'city', size: 12, visible: true },
  { id: 't-portsaid', text: 'بورسعيد', lng: 32.302, lat: 31.265, type: 'city', size: 11, visible: true },
  { id: 't-ismailia', text: 'الإسماعيلية', lng: 32.271, lat: 30.597, type: 'village', size: 10, visible: true },
  { id: 't-suez', text: 'السويس', lng: 32.550, lat: 29.967, type: 'city', size: 11, visible: true },
  { id: 't-arish', text: 'العريش', lng: 33.798, lat: 31.132, type: 'city', size: 11, visible: true },
  { id: 't-rafah', text: 'رفح', lng: 34.243, lat: 31.296, type: 'village', size: 10, visible: true },
  { id: 't-taba', text: 'طابا', lng: 34.896, lat: 29.492, type: 'village', size: 10, visible: true },
  { id: 't-sharm', text: 'شرم الشيخ', lng: 34.330, lat: 27.916, type: 'city', size: 11, visible: true },
  { id: 't-eltor', text: 'الطور', lng: 33.622, lat: 28.242, type: 'village', size: 10, visible: true },
  { id: 't-damietta', text: 'دمياط', lng: 31.814, lat: 31.417, type: 'village', size: 10, visible: true },
  { id: 't-mansoura', text: 'المنصورة', lng: 31.380, lat: 31.041, type: 'village', size: 10, visible: true },

  // Northern Saudi Arabia
  { id: 't-tabuk', text: 'تبوك', lng: 36.566, lat: 28.384, type: 'city', size: 12, visible: true },
  { id: 't-qurayyat', text: 'القريات', lng: 37.343, lat: 31.331, type: 'village', size: 10, visible: true },
  { id: 't-turaif', text: 'طريف', lng: 38.663, lat: 31.678, type: 'village', size: 10, visible: true },
  { id: 't-arar', text: 'عرعر', lng: 41.038, lat: 30.975, type: 'city', size: 11, visible: true },
  { id: 't-sakaka', text: 'سكاكا', lng: 40.206, lat: 29.969, type: 'city', size: 11, visible: true },
  { id: 't-haql', text: 'حقل', lng: 34.941, lat: 29.288, type: 'village', size: 10, visible: true },

  // Cyprus
  { id: 't-nicosia', text: 'نيقوسيا', lng: 33.382, lat: 35.185, type: 'city', size: 11, visible: true },
  { id: 't-limassol', text: 'ليماسول', lng: 33.041, lat: 34.679, type: 'village', size: 10, visible: true },
  { id: 't-larnaca', text: 'لارنكا', lng: 33.629, lat: 34.922, type: 'village', size: 10, visible: true },
  { id: 't-famagusta', text: 'فاماغوستا', lng: 33.941, lat: 35.117, type: 'village', size: 10, visible: true },
  { id: 't-paphos', text: 'بافوس', lng: 32.425, lat: 34.772, type: 'village', size: 10, visible: true },

  // Iran
  { id: 't-tehran', text: 'طهران', lng: 51.389, lat: 35.689, type: 'city', size: 13, visible: true },
  { id: 't-isfahan', text: 'أصفهان', lng: 51.668, lat: 32.655, type: 'city', size: 12, visible: true },
  { id: 't-shiraz', text: 'شيراز', lng: 52.531, lat: 29.592, type: 'city', size: 12, visible: true },
  { id: 't-tabriz', text: 'تبريز', lng: 46.292, lat: 38.096, type: 'city', size: 12, visible: true },
  { id: 't-mashhad', text: 'مشهد', lng: 59.616, lat: 36.261, type: 'city', size: 12, visible: true },
  { id: 't-ahvaz', text: 'الأهواز', lng: 48.671, lat: 31.318, type: 'city', size: 11, visible: true },
  { id: 't-bandar-abbas', text: 'بندر عباس', lng: 56.278, lat: 27.186, type: 'city', size: 11, visible: true },
  { id: 't-abadan', text: 'عبادان', lng: 48.304, lat: 30.339, type: 'village', size: 10, visible: true },
  { id: 't-bushehr', text: 'بوشهر', lng: 50.820, lat: 28.923, type: 'village', size: 10, visible: true },
  { id: 't-kermanshah', text: 'كرمانشاه', lng: 47.065, lat: 34.314, type: 'city', size: 11, visible: true },
  { id: 't-qom', text: 'قم', lng: 50.876, lat: 34.640, type: 'city', size: 11, visible: true },

  // Gulf & Saudi Arabia
  { id: 't-riyadh', text: 'الرياض', lng: 46.675, lat: 24.714, type: 'city', size: 13, visible: true },
  { id: 't-jeddah', text: 'جدة', lng: 39.198, lat: 21.486, type: 'city', size: 12, visible: true },
  { id: 't-mecca', text: 'مكة المكرمة', lng: 39.858, lat: 21.389, type: 'city', size: 12, visible: true },
  { id: 't-medina', text: 'المدينة المنورة', lng: 39.569, lat: 24.525, type: 'city', size: 12, visible: true },
  { id: 't-dammam', text: 'الدمام', lng: 50.104, lat: 26.421, type: 'city', size: 11, visible: true },
  { id: 't-khobar', text: 'الخبر', lng: 50.208, lat: 26.217, type: 'village', size: 10, visible: true },
  { id: 't-abha', text: 'أبها', lng: 42.505, lat: 18.216, type: 'city', size: 10, visible: true },
  { id: 't-buraidah', text: 'بريدة', lng: 43.975, lat: 26.326, type: 'city', size: 10, visible: true },
  { id: 't-hail', text: 'حائل', lng: 41.720, lat: 27.511, type: 'city', size: 10, visible: true },
  { id: 't-yanbu', text: 'ينبع', lng: 38.062, lat: 24.089, type: 'village', size: 10, visible: true },
  { id: 't-jazan', text: 'جازان', lng: 42.551, lat: 16.889, type: 'city', size: 10, visible: true },
  { id: 't-taif', text: 'الطائف', lng: 40.416, lat: 21.270, type: 'city', size: 10, visible: true },
  { id: 't-jubail', text: 'الجبيل', lng: 49.654, lat: 27.011, type: 'village', size: 10, visible: true },
  { id: 't-hofuf', text: 'الهفوف', lng: 49.586, lat: 25.383, type: 'village', size: 10, visible: true },
  { id: 't-najran', text: 'نجران', lng: 44.132, lat: 17.493, type: 'city', size: 10, visible: true },
  { id: 't-alula', text: 'العلا', lng: 37.923, lat: 26.617, type: 'village', size: 10, visible: true },
  { id: 't-kuwait-city', text: 'مدينة الكويت', lng: 47.977, lat: 29.376, type: 'city', size: 12, visible: true },
  { id: 't-ahmadi', text: 'الأحمدي', lng: 48.084, lat: 29.077, type: 'village', size: 10, visible: true },
  { id: 't-jahra', text: 'الجهراء', lng: 47.658, lat: 29.338, type: 'village', size: 10, visible: true },
  { id: 't-manama', text: 'المنامة', lng: 50.586, lat: 26.228, type: 'city', size: 11, visible: true },
  { id: 't-muharraq', text: 'المحرق', lng: 50.612, lat: 26.257, type: 'village', size: 10, visible: true },
  { id: 't-doha', text: 'الدوحة', lng: 51.531, lat: 25.285, type: 'city', size: 12, visible: true },
  { id: 't-al-khor', text: 'الخور', lng: 51.497, lat: 25.680, type: 'village', size: 10, visible: true },
  { id: 't-al-wakrah', text: 'الوكرة', lng: 51.603, lat: 25.171, type: 'village', size: 10, visible: true },
  { id: 't-abu-dhabi', text: 'أبو ظبي', lng: 54.377, lat: 24.454, type: 'city', size: 12, visible: true },
  { id: 't-dubai', text: 'دبي', lng: 55.271, lat: 25.205, type: 'city', size: 12, visible: true },
  { id: 't-sharjah', text: 'الشارقة', lng: 55.421, lat: 25.346, type: 'city', size: 10, visible: true },
  { id: 't-al-ain', text: 'العين', lng: 55.760, lat: 24.208, type: 'village', size: 10, visible: true },
  { id: 't-rak', text: 'رأس الخيمة', lng: 55.943, lat: 25.789, type: 'village', size: 10, visible: true },
  { id: 't-fujairah', text: 'الفجيرة', lng: 56.326, lat: 25.129, type: 'village', size: 10, visible: true },
  { id: 't-ajman', text: 'عجمان', lng: 55.436, lat: 25.405, type: 'village', size: 10, visible: true },
  { id: 't-muscat', text: 'مسقط', lng: 58.406, lat: 23.588, type: 'city', size: 12, visible: true },
  { id: 't-salalah', text: 'صلالة', lng: 54.092, lat: 17.015, type: 'city', size: 11, visible: true },
  { id: 't-sohar', text: 'صحار', lng: 56.707, lat: 24.364, type: 'village', size: 10, visible: true },
  { id: 't-nizwa', text: 'نزوى', lng: 57.530, lat: 22.933, type: 'village', size: 10, visible: true },
  { id: 't-sur-om', text: 'صور', lng: 59.529, lat: 22.567, type: 'village', size: 10, visible: true },
  { id: 't-ibri', text: 'عبري', lng: 56.516, lat: 23.226, type: 'village', size: 10, visible: true },
  { id: 't-khasab', text: 'خصب', lng: 56.248, lat: 26.180, type: 'village', size: 10, visible: true },
  { id: 't-sanaa', text: 'صنعاء', lng: 44.191, lat: 15.369, type: 'city', size: 13, visible: true },
  { id: 't-aden', text: 'عدن', lng: 45.019, lat: 12.785, type: 'city', size: 12, visible: true },
  { id: 't-hudaydah', text: 'الحديدة', lng: 42.955, lat: 14.798, type: 'city', size: 10, visible: true },
  { id: 't-taiz', text: 'تعز', lng: 44.018, lat: 13.578, type: 'city', size: 10, visible: true },
  { id: 't-mukalla', text: 'المكلا', lng: 49.124, lat: 14.542, type: 'village', size: 10, visible: true },
  { id: 't-marib', text: 'مأرب', lng: 45.325, lat: 15.462, type: 'village', size: 10, visible: true },
  { id: 't-ibb', text: 'إب', lng: 44.170, lat: 13.967, type: 'village', size: 10, visible: true },
  { id: 't-seiyun', text: 'سيئون', lng: 48.787, lat: 15.943, type: 'village', size: 10, visible: true },

  // Rest of Arab World (Capitals & Major Cities)
  // Egypt (Upper Egypt & Red Sea)
  { id: 't-aswan', text: 'أسوان', lng: 32.899, lat: 24.089, type: 'city', size: 11, visible: true },
  { id: 't-luxor', text: 'الأقصر', lng: 32.640, lat: 25.687, type: 'city', size: 11, visible: true },
  { id: 't-asyut', text: 'أسيوط', lng: 31.184, lat: 27.181, type: 'village', size: 10, visible: true },
  { id: 't-minya', text: 'المنيا', lng: 30.750, lat: 28.087, type: 'village', size: 10, visible: true },
  { id: 't-hurghada', text: 'الغردقة', lng: 33.812, lat: 27.258, type: 'village', size: 10, visible: true },
  { id: 't-matrouh', text: 'مرسى مطروح', lng: 27.237, lat: 31.354, type: 'village', size: 10, visible: true },
  { id: 't-tanta', text: 'طنطا', lng: 31.000, lat: 30.787, type: 'village', size: 10, visible: true },
  { id: 't-sohag', text: 'سوهاج', lng: 31.695, lat: 26.557, type: 'village', size: 10, visible: true },
  { id: 't-qena', text: 'قنا', lng: 32.716, lat: 26.155, type: 'village', size: 10, visible: true },
  { id: 't-fayoum', text: 'الفيوم', lng: 30.843, lat: 29.308, type: 'village', size: 10, visible: true },
  { id: 't-siwa', text: 'سيوة', lng: 25.519, lat: 29.203, type: 'village', size: 10, visible: true },
  { id: 't-marsa-alam', text: 'مرسى علم', lng: 34.894, lat: 25.068, type: 'village', size: 10, visible: true },

  // Sudan
  { id: 't-khartoum', text: 'الخرطوم', lng: 32.560, lat: 15.501, type: 'city', size: 13, visible: true },
  { id: 't-omdurman', text: 'أم درمان', lng: 32.478, lat: 15.645, type: 'city', size: 10, visible: true },
  { id: 't-portsudan', text: 'بورتسودان', lng: 37.216, lat: 19.617, type: 'city', size: 10, visible: true },
  { id: 't-wad-madani', text: 'ود مدني', lng: 33.519, lat: 14.401, type: 'village', size: 10, visible: true },
  { id: 't-kassala', text: 'كسلا', lng: 36.400, lat: 15.451, type: 'village', size: 10, visible: true },
  { id: 't-el-obeid', text: 'الأبيض', lng: 30.217, lat: 13.184, type: 'village', size: 10, visible: true },
  { id: 't-nyala', text: 'نيالا', lng: 24.881, lat: 12.049, type: 'village', size: 10, visible: true },
  { id: 't-el-fasher', text: 'الفاشر', lng: 25.349, lat: 13.628, type: 'village', size: 10, visible: true },
  { id: 't-atbara', text: 'عطبرة', lng: 33.979, lat: 17.702, type: 'village', size: 10, visible: true },
  { id: 't-dongola', text: 'دنقلا', lng: 30.475, lat: 19.169, type: 'village', size: 10, visible: true },
  { id: 't-gedaref', text: 'القضارف', lng: 35.383, lat: 14.035, type: 'village', size: 10, visible: true },
  { id: 't-geneina', text: 'الجنينة', lng: 22.446, lat: 13.452, type: 'village', size: 10, visible: true },

  // Libya
  { id: 't-tripoli-ly', text: 'طرابلس', lng: 13.191, lat: 32.887, type: 'city', size: 13, visible: true },
  { id: 't-benghazi', text: 'بنغازي', lng: 20.068, lat: 32.119, type: 'city', size: 11, visible: true },
  { id: 't-misrata', text: 'مصراتة', lng: 15.093, lat: 32.375, type: 'city', size: 10, visible: true },
  { id: 't-sirte', text: 'سرت', lng: 16.589, lat: 31.209, type: 'village', size: 10, visible: true },
  { id: 't-derna', text: 'درنة', lng: 22.637, lat: 32.765, type: 'village', size: 10, visible: true },
  { id: 't-tobruk', text: 'طبرق', lng: 23.976, lat: 32.084, type: 'village', size: 10, visible: true },
  { id: 't-sabha', text: 'سبها', lng: 14.428, lat: 27.038, type: 'village', size: 10, visible: true },
  { id: 't-kufra', text: 'الكفرة', lng: 23.310, lat: 24.197, type: 'village', size: 10, visible: true },
  { id: 't-zawiya', text: 'الزاوية', lng: 12.728, lat: 32.752, type: 'village', size: 10, visible: true },
  { id: 't-ajdabiya', text: 'أجدابيا', lng: 20.226, lat: 30.755, type: 'village', size: 10, visible: true },
  { id: 't-ghat', text: 'غات', lng: 10.180, lat: 24.963, type: 'village', size: 10, visible: true },

  // Tunisia
  { id: 't-tunis', text: 'تونس', lng: 10.182, lat: 36.807, type: 'city', size: 13, visible: true },
  { id: 't-sfax', text: 'صفاقس', lng: 10.760, lat: 34.741, type: 'city', size: 10, visible: true },
  { id: 't-sousse', text: 'سوسة', lng: 10.637, lat: 35.826, type: 'village', size: 10, visible: true },
  { id: 't-bizerte', text: 'بنزرت', lng: 9.874, lat: 37.274, type: 'village', size: 10, visible: true },
  { id: 't-gabes', text: 'قابس', lng: 10.098, lat: 33.881, type: 'village', size: 10, visible: true },
  { id: 't-kairouan', text: 'القيروان', lng: 10.096, lat: 35.678, type: 'village', size: 10, visible: true },
  { id: 't-monastir', text: 'المنستير', lng: 10.826, lat: 35.764, type: 'village', size: 10, visible: true },
  { id: 't-tozeur', text: 'توزر', lng: 8.134, lat: 33.920, type: 'village', size: 10, visible: true },
  { id: 't-gafsa', text: 'قفصة', lng: 8.784, lat: 34.425, type: 'village', size: 10, visible: true },

  // Algeria
  { id: 't-algiers', text: 'الجزائر', lng: 3.059, lat: 36.754, type: 'city', size: 13, visible: true },
  { id: 't-oran', text: 'وهران', lng: -0.634, lat: 35.697, type: 'city', size: 11, visible: true },
  { id: 't-constantine', text: 'قسنطينة', lng: 6.615, lat: 36.365, type: 'city', size: 11, visible: true },
  { id: 't-annaba', text: 'عنابة', lng: 7.756, lat: 36.900, type: 'village', size: 10, visible: true },
  { id: 't-setif', text: 'سطيف', lng: 5.414, lat: 36.191, type: 'village', size: 10, visible: true },
  { id: 't-batna', text: 'باتنة', lng: 6.174, lat: 35.556, type: 'village', size: 10, visible: true },
  { id: 't-ouargla', text: 'ورقلة', lng: 5.325, lat: 31.949, type: 'village', size: 10, visible: true },
  { id: 't-bechar', text: 'بشار', lng: -2.217, lat: 31.617, type: 'village', size: 10, visible: true },
  { id: 't-tamanrasset', text: 'تمنراست', lng: 5.523, lat: 22.785, type: 'village', size: 10, visible: true },
  { id: 't-ghardaia', text: 'غرداية', lng: 3.673, lat: 32.491, type: 'village', size: 10, visible: true },
  { id: 't-tlemcen', text: 'تلمسان', lng: -1.315, lat: 34.878, type: 'village', size: 10, visible: true },
  { id: 't-bejaia', text: 'بجاية', lng: 5.084, lat: 36.752, type: 'village', size: 10, visible: true },
  { id: 't-biskra', text: 'بسكرة', lng: 5.728, lat: 34.850, type: 'village', size: 10, visible: true },
  { id: 't-tindouf', text: 'تندوف', lng: -8.147, lat: 27.674, type: 'village', size: 10, visible: true },

  // Morocco
  { id: 't-rabat', text: 'الرباط', lng: -6.849, lat: 34.021, type: 'city', size: 13, visible: true },
  { id: 't-casablanca', text: 'الدار البيضاء', lng: -7.589, lat: 33.573, type: 'city', size: 11, visible: true },
  { id: 't-marrakesh', text: 'مراكش', lng: -7.981, lat: 31.629, type: 'city', size: 11, visible: true },
  { id: 't-fes', text: 'فاس', lng: -5.000, lat: 34.018, type: 'city', size: 10, visible: true },
  { id: 't-tangier', text: 'طنجة', lng: -5.834, lat: 35.759, type: 'city', size: 10, visible: true },
  { id: 't-agadir', text: 'أكادير', lng: -9.598, lat: 30.428, type: 'village', size: 10, visible: true },
  { id: 't-oujda', text: 'وجدة', lng: -1.909, lat: 34.681, type: 'village', size: 10, visible: true },
  { id: 't-meknes', text: 'مكناس', lng: -5.541, lat: 33.894, type: 'village', size: 10, visible: true },
  { id: 't-laayoune', text: 'العيون', lng: -13.199, lat: 27.125, type: 'village', size: 10, visible: true },
  { id: 't-tetouan', text: 'تطوان', lng: -5.368, lat: 35.578, type: 'village', size: 10, visible: true },
  { id: 't-ouarzazate', text: 'ورزازات', lng: -6.893, lat: 30.919, type: 'village', size: 10, visible: true },
  { id: 't-essaouira', text: 'الصويرة', lng: -9.760, lat: 31.513, type: 'village', size: 10, visible: true },
  { id: 't-dakhla', text: 'الداخلة', lng: -15.932, lat: 23.685, type: 'village', size: 10, visible: true },

  // Mauritania
  { id: 't-nouakchott', text: 'نواكشوط', lng: -15.958, lat: 18.074, type: 'city', size: 12, visible: true },
  { id: 't-nouadhibou', text: 'نواذيبو', lng: -17.035, lat: 20.931, type: 'village', size: 10, visible: true },
  { id: 't-atar', text: 'أطار', lng: -13.049, lat: 20.517, type: 'village', size: 10, visible: true },
  { id: 't-zouerat', text: 'ازويرات', lng: -12.472, lat: 22.735, type: 'village', size: 10, visible: true },
  { id: 't-kiffa', text: 'كيفة', lng: -11.404, lat: 16.617, type: 'village', size: 10, visible: true },
  { id: 't-rosso', text: 'روصو', lng: -15.805, lat: 16.513, type: 'village', size: 10, visible: true },

  // Somalia, Djibouti & Comoros
  { id: 't-mogadishu', text: 'مقديشو', lng: 45.318, lat: 2.047, type: 'city', size: 12, visible: true },
  { id: 't-hargeisa', text: 'هرجيسا', lng: 44.065, lat: 9.560, type: 'village', size: 10, visible: true },
  { id: 't-bosaso', text: 'بوصاصو', lng: 49.182, lat: 11.284, type: 'village', size: 10, visible: true },
  { id: 't-kismayo', text: 'كيسمايو', lng: 42.545, lat: -0.358, type: 'village', size: 10, visible: true },
  { id: 't-berbera', text: 'بربرة', lng: 45.014, lat: 10.440, type: 'village', size: 10, visible: true },
  { id: 't-garowe', text: 'غروي', lng: 48.485, lat: 8.402, type: 'village', size: 10, visible: true },
  { id: 't-djibouti-city', text: 'جيبوتي', lng: 43.146, lat: 11.572, type: 'city', size: 11, visible: true },
  { id: 't-tadjoura', text: 'تاجورة', lng: 42.885, lat: 11.785, type: 'village', size: 10, visible: true },
  { id: 't-moroni', text: 'موروني', lng: 43.255, lat: -11.717, type: 'city', size: 10, visible: true },
  { id: 't-mutsamudu', text: 'موتسامودو', lng: 44.399, lat: -12.167, type: 'village', size: 10, visible: true },

  // Expanded Saudi Arabia (Southern Border, Asir, Jazan, Najran, Hijaz, Red Sea, Central, North, Eastern Province)
  { id: 't-sabya', text: 'صبيا', lng: 42.625, lat: 17.150, type: 'village', size: 10, visible: true },
  { id: 't-abu-arish', text: 'أبو عريش', lng: 42.833, lat: 16.968, type: 'village', size: 10, visible: true },
  { id: 't-samtah', text: 'صامطة', lng: 42.944, lat: 16.597, type: 'village', size: 10, visible: true },
  { id: 't-bish', text: 'بيش', lng: 42.536, lat: 17.381, type: 'village', size: 10, visible: true },
  { id: 't-al-darb', text: 'الدرب', lng: 42.253, lat: 17.723, type: 'village', size: 10, visible: true },
  { id: 't-farasan', text: 'فرسان', lng: 42.118, lat: 16.702, type: 'village', size: 10, visible: true },
  { id: 't-khamis-mushait', text: 'خميس مشيط', lng: 42.731, lat: 18.309, type: 'village', size: 10, visible: true },
  { id: 't-bisha', text: 'بيشة', lng: 42.605, lat: 20.001, type: 'village', size: 10, visible: true },
  { id: 't-muhayil', text: 'محايل عسير', lng: 42.049, lat: 18.549, type: 'village', size: 10, visible: true },
  { id: 't-namas', text: 'النماص', lng: 42.138, lat: 19.120, type: 'village', size: 10, visible: true },
  { id: 't-sharurah', text: 'شرورة', lng: 47.117, lat: 17.483, type: 'village', size: 10, visible: true },
  { id: 't-tathlith', text: 'تثليث', lng: 43.517, lat: 19.533, type: 'village', size: 10, visible: true },
  { id: 't-dhahran-aljanoub', text: 'ظهران الجنوب', lng: 43.517, lat: 17.667, type: 'village', size: 10, visible: true },
  { id: 't-sarat-abidah', text: 'سراة عبيدة', lng: 43.100, lat: 18.083, type: 'village', size: 10, visible: true },
  { id: 't-rabigh', text: 'رابغ', lng: 39.035, lat: 22.799, type: 'village', size: 10, visible: true },
  { id: 't-umluj', text: 'أملج', lng: 37.269, lat: 25.022, type: 'village', size: 10, visible: true },
  { id: 't-al-wajh', text: 'الوجه', lng: 36.453, lat: 26.246, type: 'village', size: 10, visible: true },
  { id: 't-duba', text: 'ضباء', lng: 35.691, lat: 27.351, type: 'village', size: 10, visible: true },
  { id: 't-qunfudhah', text: 'القنفذة', lng: 41.079, lat: 19.126, type: 'village', size: 10, visible: true },
  { id: 't-al-lith', text: 'الليث', lng: 40.272, lat: 20.146, type: 'village', size: 10, visible: true },
  { id: 't-al-baha', text: 'الباحة', lng: 41.468, lat: 20.013, type: 'city', size: 10, visible: true },
  { id: 't-baljurashi', text: 'بلجرشي', lng: 41.557, lat: 19.859, type: 'village', size: 10, visible: true },
  { id: 't-badr', text: 'بدر', lng: 38.791, lat: 23.783, type: 'village', size: 10, visible: true },
  { id: 't-khaybar', text: 'خيبر', lng: 39.293, lat: 25.698, type: 'village', size: 10, visible: true },
  { id: 't-al-kharj', text: 'الخرج', lng: 47.334, lat: 24.155, type: 'village', size: 10, visible: true },
  { id: 't-majmaah', text: 'المجمعة', lng: 45.344, lat: 25.904, type: 'village', size: 10, visible: true },
  { id: 't-zulfi', text: 'الزلفي', lng: 44.815, lat: 26.299, type: 'village', size: 10, visible: true },
  { id: 't-unaizah', text: 'عنيزة', lng: 43.992, lat: 26.084, type: 'village', size: 10, visible: true },
  { id: 't-ar-rass', text: 'الرس', lng: 43.497, lat: 25.869, type: 'village', size: 10, visible: true },
  { id: 't-dawadmi', text: 'الدوادمي', lng: 44.392, lat: 24.507, type: 'village', size: 10, visible: true },
  { id: 't-wadi-addawasir', text: 'وادي الدواسر', lng: 44.794, lat: 20.464, type: 'village', size: 10, visible: true },
  { id: 't-layla', text: 'الأفلاج', lng: 46.733, lat: 22.292, type: 'village', size: 10, visible: true },
  { id: 't-hafar-albatin', text: 'حفر الباطن', lng: 45.971, lat: 28.433, type: 'village', size: 10, visible: true },
  { id: 't-rafha', text: 'رفحاء', lng: 43.491, lat: 29.626, type: 'village', size: 10, visible: true },
  { id: 't-tayma', text: 'تيماء', lng: 38.544, lat: 27.624, type: 'village', size: 10, visible: true },
  { id: 't-dumat-aljandal', text: 'دومة الجندل', lng: 39.869, lat: 29.811, type: 'village', size: 10, visible: true },
  { id: 't-qatif', text: 'القطيف', lng: 50.009, lat: 26.520, type: 'village', size: 10, visible: true },
  { id: 't-dhahran', text: 'الظهران', lng: 50.088, lat: 26.236, type: 'village', size: 10, visible: true },
  { id: 't-saihat', text: 'سيهات', lng: 50.041, lat: 26.485, type: 'village', size: 10, visible: true },
  { id: 't-abqaiq', text: 'بقيق', lng: 49.669, lat: 25.936, type: 'village', size: 10, visible: true },
  { id: 't-khafji', text: 'الخفجي', lng: 48.491, lat: 28.439, type: 'village', size: 10, visible: true },
  { id: 't-nairiyah', text: 'النعيرية', lng: 48.484, lat: 27.470, type: 'village', size: 10, visible: true },
  { id: 't-ras-tanura', text: 'رأس تنورة', lng: 50.156, lat: 26.649, type: 'village', size: 10, visible: true },
  { id: 't-haradh-sa', text: 'حرض', lng: 49.067, lat: 24.133, type: 'village', size: 10, visible: true },

  // Expanded Yemen (North, Highlands, Tihama/Red Sea, South, East/Hadhramaut/Socotra)
  { id: 't-sadah', text: 'صعدة', lng: 43.764, lat: 16.940, type: 'village', size: 10, visible: true },
  { id: 't-hajjah', text: 'حجة', lng: 43.606, lat: 15.694, type: 'village', size: 10, visible: true },
  { id: 't-amran', text: 'عمران', lng: 43.944, lat: 15.659, type: 'village', size: 10, visible: true },
  { id: 't-dhamar', text: 'ذمار', lng: 44.405, lat: 14.543, type: 'village', size: 10, visible: true },
  { id: 't-al-bayda', text: 'البيضاء', lng: 45.573, lat: 13.985, type: 'village', size: 10, visible: true },
  { id: 't-al-hazm', text: 'الحزم', lng: 44.783, lat: 16.167, type: 'village', size: 10, visible: true },
  { id: 't-mahwit', text: 'المحويت', lng: 43.545, lat: 15.470, type: 'village', size: 10, visible: true },
  { id: 't-raymah', text: 'ريمة', lng: 43.711, lat: 14.633, type: 'village', size: 10, visible: true },
  { id: 't-radaa', text: 'رداع', lng: 44.838, lat: 14.414, type: 'village', size: 10, visible: true },
  { id: 't-yarim', text: 'يريم', lng: 44.378, lat: 14.298, type: 'village', size: 10, visible: true },
  { id: 't-jibla', text: 'جبلة', lng: 44.148, lat: 13.924, type: 'village', size: 10, visible: true },
  { id: 't-turba', text: 'التربة', lng: 44.129, lat: 13.218, type: 'village', size: 10, visible: true },
  { id: 't-bajil', text: 'باجل', lng: 43.285, lat: 15.058, type: 'village', size: 10, visible: true },
  { id: 't-zabid', text: 'زبيد', lng: 43.315, lat: 14.195, type: 'village', size: 10, visible: true },
  { id: 't-khokha', text: 'الخوخة', lng: 43.249, lat: 13.809, type: 'village', size: 10, visible: true },
  { id: 't-mocha', text: 'المخا', lng: 43.250, lat: 13.317, type: 'village', size: 10, visible: true },
  { id: 't-bayt-alfaqih', text: 'بيت الفقيه', lng: 43.324, lat: 14.516, type: 'village', size: 10, visible: true },
  { id: 't-abs', text: 'عبس', lng: 43.203, lat: 16.008, type: 'village', size: 10, visible: true },
  { id: 't-haradh-ye', text: 'حرض', lng: 43.077, lat: 16.404, type: 'village', size: 10, visible: true },
  { id: 't-dhubab', text: 'ذباب', lng: 43.410, lat: 12.942, type: 'village', size: 10, visible: true },
  { id: 't-midi', text: 'ميدي', lng: 42.811, lat: 16.322, type: 'village', size: 10, visible: true },
  { id: 't-dhale', text: 'الضالع', lng: 44.731, lat: 13.696, type: 'village', size: 10, visible: true },
  { id: 't-lahij', text: 'الحوطة', lng: 44.881, lat: 13.058, type: 'village', size: 10, visible: true },
  { id: 't-zinjibar', text: 'زنجبار', lng: 45.381, lat: 13.129, type: 'village', size: 10, visible: true },
  { id: 't-shuqrah', text: 'شقرة', lng: 45.697, lat: 13.356, type: 'village', size: 10, visible: true },
  { id: 't-ataq', text: 'عتق', lng: 46.831, lat: 14.538, type: 'village', size: 10, visible: true },
  { id: 't-bayhan', text: 'بيحان', lng: 45.736, lat: 14.803, type: 'village', size: 10, visible: true },
  { id: 't-azzan', text: 'عزان', lng: 47.375, lat: 14.273, type: 'village', size: 10, visible: true },
  { id: 't-shihr', text: 'الشحر', lng: 49.607, lat: 14.761, type: 'village', size: 10, visible: true },
  { id: 't-tarim', text: 'تريم', lng: 49.000, lat: 16.058, type: 'village', size: 10, visible: true },
  { id: 't-shibam', text: 'شبام', lng: 48.626, lat: 15.927, type: 'village', size: 10, visible: true },
  { id: 't-al-qatn', text: 'القطن', lng: 48.460, lat: 15.833, type: 'village', size: 10, visible: true },
  { id: 't-ghaydah', text: 'الغيضة', lng: 52.176, lat: 16.208, type: 'village', size: 10, visible: true },
  { id: 't-qishn', text: 'قشن', lng: 51.682, lat: 15.425, type: 'village', size: 10, visible: true },
  { id: 't-hadibu', text: 'حديبو', lng: 54.020, lat: 12.649, type: 'village', size: 10, visible: true },

  // Expanded Iraq
  { id: 't-hit', text: 'هيت', lng: 42.827, lat: 33.637, type: 'village', size: 10, visible: true },
  { id: 't-haditha', text: 'حديثة', lng: 42.378, lat: 34.139, type: 'village', size: 10, visible: true },
  { id: 't-kut', text: 'الكوت', lng: 45.818, lat: 32.513, type: 'village', size: 10, visible: true },
  { id: 't-samawah', text: 'السماوة', lng: 45.294, lat: 31.332, type: 'village', size: 10, visible: true },
  { id: 't-shatra', text: 'الشطرة', lng: 46.173, lat: 31.409, type: 'village', size: 10, visible: true },
  { id: 't-zakho', text: 'زاخو', lng: 42.682, lat: 37.149, type: 'village', size: 10, visible: true },
  { id: 't-sinjar', text: 'سنجار', lng: 41.876, lat: 36.321, type: 'village', size: 10, visible: true },
  { id: 't-tal-afar', text: 'تلعفر', lng: 42.450, lat: 36.374, type: 'village', size: 10, visible: true },
  { id: 't-khanaqin', text: 'خانقين', lng: 45.390, lat: 34.348, type: 'village', size: 10, visible: true },
  { id: 't-tuz-khurmatu', text: 'طوز خورماتو', lng: 44.633, lat: 34.888, type: 'village', size: 10, visible: true },
  { id: 't-hawija', text: 'الحويجة', lng: 43.774, lat: 35.324, type: 'village', size: 10, visible: true },
  { id: 't-balad', text: 'بلد', lng: 44.145, lat: 34.015, type: 'village', size: 10, visible: true },
  { id: 't-zubayr', text: 'الزبير', lng: 47.702, lat: 30.392, type: 'village', size: 10, visible: true },
  { id: 't-al-faw', text: 'الفاو', lng: 48.473, lat: 29.974, type: 'village', size: 10, visible: true },
  { id: 't-umm-qasr', text: 'أم قصر', lng: 47.926, lat: 30.036, type: 'village', size: 10, visible: true },

  // Expanded Egypt
  { id: 't-sallum', text: 'السلوم', lng: 25.157, lat: 31.554, type: 'village', size: 10, visible: true },
  { id: 't-nuweiba', text: 'نويبع', lng: 34.663, lat: 29.047, type: 'village', size: 10, visible: true },
  { id: 't-dahab', text: 'دهب', lng: 34.513, lat: 28.509, type: 'village', size: 10, visible: true },
  { id: 't-ras-gharib', text: 'رأس غارب', lng: 33.078, lat: 28.359, type: 'village', size: 10, visible: true },
  { id: 't-safaga', text: 'سفاجا', lng: 33.939, lat: 26.731, type: 'village', size: 10, visible: true },
  { id: 't-quseir', text: 'القصير', lng: 34.280, lat: 26.104, type: 'village', size: 10, visible: true },
  { id: 't-kom-ombo', text: 'كوم أمبو', lng: 32.946, lat: 24.476, type: 'village', size: 10, visible: true },
  { id: 't-edfu', text: 'إدفو', lng: 32.874, lat: 24.979, type: 'village', size: 10, visible: true },
  { id: 't-beni-suef', text: 'بني سويف', lng: 31.099, lat: 29.066, type: 'village', size: 10, visible: true },
  { id: 't-zagazig', text: 'الزقازيق', lng: 31.502, lat: 30.588, type: 'village', size: 10, visible: true },
  { id: 't-damanhour', text: 'دمنهور', lng: 30.468, lat: 31.036, type: 'village', size: 10, visible: true },
  { id: 't-kafr-elsheikh', text: 'كفر الشيخ', lng: 30.942, lat: 31.111, type: 'village', size: 10, visible: true },
  { id: 't-kharga', text: 'الخارجة', lng: 30.541, lat: 25.439, type: 'village', size: 10, visible: true },
  { id: 't-dakhla-eg', text: 'الداخلة', lng: 29.000, lat: 25.495, type: 'village', size: 10, visible: true },

  // Expanded Gulf (UAE, Oman, Kuwait, Qatar, Bahrain)
  { id: 't-khor-fakkan', text: 'خورفكان', lng: 56.342, lat: 25.331, type: 'village', size: 10, visible: true },
  { id: 't-kalba', text: 'كلباء', lng: 56.355, lat: 25.075, type: 'village', size: 10, visible: true },
  { id: 't-ruwais', text: 'الرويس', lng: 52.730, lat: 24.110, type: 'village', size: 10, visible: true },
  { id: 't-madinat-zayed', text: 'مدينة زايد', lng: 53.705, lat: 23.652, type: 'village', size: 10, visible: true },
  { id: 't-buraimi', text: 'البريمي', lng: 55.793, lat: 24.251, type: 'village', size: 10, visible: true },
  { id: 't-haima', text: 'هيما', lng: 56.276, lat: 19.959, type: 'village', size: 10, visible: true },
  { id: 't-duqm', text: 'الدقم', lng: 57.705, lat: 19.665, type: 'village', size: 10, visible: true },
  { id: 't-seeb', text: 'السيب', lng: 58.189, lat: 23.670, type: 'village', size: 10, visible: true },
  { id: 't-barka', text: 'بركاء', lng: 57.886, lat: 23.679, type: 'village', size: 10, visible: true },
  { id: 't-masirah', text: 'مصيرة', lng: 58.875, lat: 20.665, type: 'village', size: 10, visible: true },
  { id: 't-fahaheel', text: 'الفحيحيل', lng: 48.130, lat: 29.082, type: 'village', size: 10, visible: true },
  { id: 't-wafra', text: 'الوفرة', lng: 48.074, lat: 28.567, type: 'village', size: 10, visible: true },
  { id: 't-dukhan', text: 'دخان', lng: 50.782, lat: 25.428, type: 'village', size: 10, visible: true },
  { id: 't-mesaieed', text: 'مسيعيد', lng: 51.551, lat: 24.992, type: 'village', size: 10, visible: true },
  { id: 't-riffa', text: 'الرفاع', lng: 50.555, lat: 26.130, type: 'village', size: 10, visible: true },
  { id: 't-sitra', text: 'سترة', lng: 50.619, lat: 26.153, type: 'village', size: 10, visible: true },

  // Expanded Sudan
  { id: 't-shendi', text: 'شندي', lng: 33.434, lat: 16.692, type: 'village', size: 10, visible: true },
  { id: 't-suakin', text: 'سواكن', lng: 37.332, lat: 19.106, type: 'village', size: 10, visible: true },
  { id: 't-sennar', text: 'سنار', lng: 33.567, lat: 13.569, type: 'village', size: 10, visible: true },
  { id: 't-kosti', text: 'كوستي', lng: 32.663, lat: 13.163, type: 'village', size: 10, visible: true },
  { id: 't-damazin', text: 'الدمازين', lng: 34.359, lat: 11.789, type: 'village', size: 10, visible: true },
  { id: 't-kadugli', text: 'كادوقلي', lng: 29.718, lat: 11.011, type: 'village', size: 10, visible: true },
  { id: 't-wadi-halfa', text: 'وادي حلفا', lng: 31.349, lat: 21.797, type: 'village', size: 10, visible: true },
  { id: 't-tokar', text: 'طوكر', lng: 37.729, lat: 18.425, type: 'village', size: 10, visible: true },
  { id: 't-karima', text: 'كريمة', lng: 31.843, lat: 18.550, type: 'village', size: 10, visible: true },
  { id: 't-nahud', text: 'النهود', lng: 28.433, lat: 12.700, type: 'village', size: 10, visible: true },

  // Expanded Libya
  { id: 't-bayda-ly', text: 'البيضاء', lng: 21.755, lat: 32.763, type: 'village', size: 10, visible: true },
  { id: 't-murzuq', text: 'مرزق', lng: 13.918, lat: 25.916, type: 'village', size: 10, visible: true },
  { id: 't-ghadames', text: 'غدامس', lng: 9.500, lat: 30.134, type: 'village', size: 10, visible: true },
  { id: 't-khoms', text: 'الخمس', lng: 14.262, lat: 32.649, type: 'village', size: 10, visible: true },
  { id: 't-zliten', text: 'زليتن', lng: 14.569, lat: 32.467, type: 'village', size: 10, visible: true },
  { id: 't-bani-walid', text: 'بني وليد', lng: 13.994, lat: 31.761, type: 'village', size: 10, visible: true },
  { id: 't-ras-lanuf', text: 'رأس لانوف', lng: 18.567, lat: 30.483, type: 'village', size: 10, visible: true },
  { id: 't-brega', text: 'البريقة', lng: 19.574, lat: 30.406, type: 'village', size: 10, visible: true },

  // Expanded Tunisia
  { id: 't-tataouine', text: 'تطاوين', lng: 10.451, lat: 32.929, type: 'village', size: 10, visible: true },
  { id: 't-medenine', text: 'مدنين', lng: 10.505, lat: 33.355, type: 'village', size: 10, visible: true },
  { id: 't-nabeul', text: 'نابل', lng: 10.738, lat: 36.456, type: 'village', size: 10, visible: true },
  { id: 't-kasserine', text: 'القصرين', lng: 8.837, lat: 35.168, type: 'village', size: 10, visible: true },
  { id: 't-jendouba', text: 'جندوبة', lng: 8.780, lat: 36.501, type: 'village', size: 10, visible: true },
  { id: 't-mahdia', text: 'المهدية', lng: 11.062, lat: 35.505, type: 'village', size: 10, visible: true },

  // Expanded Algeria
  { id: 't-skikda', text: 'سكيكدة', lng: 6.909, lat: 36.879, type: 'village', size: 10, visible: true },
  { id: 't-jijel', text: 'جيجل', lng: 5.767, lat: 36.821, type: 'village', size: 10, visible: true },
  { id: 't-mostaganem', text: 'مستغانم', lng: 0.089, lat: 35.931, type: 'village', size: 10, visible: true },
  { id: 't-blida', text: 'البليدة', lng: 2.828, lat: 36.470, type: 'village', size: 10, visible: true },
  { id: 't-chlef', text: 'الشلف', lng: 1.335, lat: 36.165, type: 'village', size: 10, visible: true },
  { id: 't-djelfa', text: 'الجلفة', lng: 3.250, lat: 34.673, type: 'village', size: 10, visible: true },
  { id: 't-laghouat', text: 'الأغواط', lng: 2.865, lat: 33.800, type: 'village', size: 10, visible: true },
  { id: 't-adrar', text: 'أدرار', lng: -0.294, lat: 27.874, type: 'village', size: 10, visible: true },
  { id: 't-in-salah', text: 'عين صالح', lng: 2.461, lat: 27.194, type: 'village', size: 10, visible: true },
  { id: 't-illizi', text: 'إليزي', lng: 8.467, lat: 26.483, type: 'village', size: 10, visible: true },

  // Expanded Morocco
  { id: 't-nador', text: 'الناظور', lng: -2.933, lat: 35.168, type: 'village', size: 10, visible: true },
  { id: 't-hoceima', text: 'الحسيمة', lng: -3.937, lat: 35.252, type: 'village', size: 10, visible: true },
  { id: 't-kenitra', text: 'القنيطرة', lng: -6.580, lat: 34.261, type: 'village', size: 10, visible: true },
  { id: 't-el-jadida', text: 'الجديدة', lng: -8.508, lat: 33.232, type: 'village', size: 10, visible: true },
  { id: 't-safi', text: 'آسفي', lng: -9.237, lat: 32.299, type: 'village', size: 10, visible: true },
  { id: 't-beni-mellal', text: 'بني ملال', lng: -6.350, lat: 32.337, type: 'village', size: 10, visible: true },
  { id: 't-errachidia', text: 'الرشيدية', lng: -4.424, lat: 31.931, type: 'village', size: 10, visible: true },
  { id: 't-taza', text: 'تازة', lng: -4.010, lat: 34.213, type: 'village', size: 10, visible: true },
  { id: 't-guelmim', text: 'كلميم', lng: -10.057, lat: 28.987, type: 'village', size: 10, visible: true },
  { id: 't-smara', text: 'السمارة', lng: -11.672, lat: 26.738, type: 'village', size: 10, visible: true },

  // Expanded Mauritania
  { id: 't-nema', text: 'النعمة', lng: -7.256, lat: 16.617, type: 'village', size: 10, visible: true },
  { id: 't-kaedi', text: 'كيهيدي', lng: -13.505, lat: 16.147, type: 'village', size: 10, visible: true },
  { id: 't-tidjikja', text: 'تجكجة', lng: -11.433, lat: 18.556, type: 'village', size: 10, visible: true },
  { id: 't-aioun', text: 'العيون', lng: -9.615, lat: 16.661, type: 'village', size: 10, visible: true },

  // Expanded Somalia & Djibouti
  { id: 't-baidoa', text: 'بيدوا', lng: 43.650, lat: 3.114, type: 'village', size: 10, visible: true },
  { id: 't-galkayo', text: 'جالكعيو', lng: 47.431, lat: 6.770, type: 'village', size: 10, visible: true },
  { id: 't-beledweyne', text: 'بلد وين', lng: 45.204, lat: 4.736, type: 'village', size: 10, visible: true },
  { id: 't-borama', text: 'بوراما', lng: 43.184, lat: 9.934, type: 'village', size: 10, visible: true },
  { id: 't-ali-sabieh', text: 'علي صبيح', lng: 42.713, lat: 11.156, type: 'village', size: 10, visible: true },
  { id: 't-obock', text: 'أوبوك', lng: 43.291, lat: 11.963, type: 'village', size: 10, visible: true },

  // Expanded Iran (Regions & Cities)
  { id: 'r-alborz', text: 'جبال البرز', lng: 51.90, lat: 36.15, type: 'region', size: 12, visible: true },
  { id: 'r-dasht-lut', text: 'صحراء لوط', lng: 58.80, lat: 30.80, type: 'region', size: 13, visible: true },
  { id: 'r-dasht-kavir', text: 'صحراء كوير', lng: 54.80, lat: 34.40, type: 'region', size: 13, visible: true },
  { id: 't-karaj', text: 'كرج', lng: 50.992, lat: 35.833, type: 'village', size: 10, visible: true },
  { id: 't-urmia', text: 'أرومية', lng: 45.076, lat: 37.553, type: 'village', size: 10, visible: true },
  { id: 't-rasht', text: 'رشت', lng: 49.589, lat: 37.281, type: 'village', size: 10, visible: true },
  { id: 't-zahedan', text: 'زاهدان', lng: 60.863, lat: 29.496, type: 'city', size: 11, visible: true },
  { id: 't-hamedan', text: 'همدان', lng: 48.515, lat: 34.799, type: 'village', size: 10, visible: true },
  { id: 't-kerman', text: 'كرمان', lng: 57.079, lat: 30.283, type: 'city', size: 11, visible: true },
  { id: 't-yazd', text: 'يزد', lng: 54.368, lat: 31.897, type: 'city', size: 11, visible: true },
  { id: 't-ardabil', text: 'أردبيل', lng: 48.293, lat: 38.249, type: 'village', size: 10, visible: true },
  { id: 't-qazvin', text: 'قزوين', lng: 50.004, lat: 36.269, type: 'village', size: 10, visible: true },
  { id: 't-arak', text: 'أراك', lng: 49.689, lat: 34.095, type: 'village', size: 10, visible: true },
  { id: 't-zanjan', text: 'زنجان', lng: 48.479, lat: 36.674, type: 'village', size: 10, visible: true },
  { id: 't-sanandaj', text: 'سنندج', lng: 46.999, lat: 35.311, type: 'village', size: 10, visible: true },
  { id: 't-khorramabad', text: 'خرم آباد', lng: 48.356, lat: 33.488, type: 'village', size: 10, visible: true },
  { id: 't-dezful', text: 'دزفول', lng: 48.405, lat: 32.381, type: 'village', size: 10, visible: true },
  { id: 't-khorramshahr', text: 'خرمشهر', lng: 48.184, lat: 30.440, type: 'village', size: 10, visible: true },
  { id: 't-ilam', text: 'إيلام', lng: 46.423, lat: 33.637, type: 'village', size: 10, visible: true },
  { id: 't-kashan', text: 'كاشان', lng: 51.436, lat: 33.985, type: 'village', size: 10, visible: true },
  { id: 't-gorgan', text: 'غرغان', lng: 54.435, lat: 36.842, type: 'village', size: 10, visible: true },
  { id: 't-sari', text: 'ساري', lng: 53.060, lat: 36.563, type: 'village', size: 10, visible: true },
  { id: 't-chabahar', text: 'تشابهار', lng: 60.643, lat: 25.292, type: 'village', size: 10, visible: true },
  { id: 't-bandar-lengeh', text: 'بندر لنجة', lng: 54.881, lat: 26.558, type: 'village', size: 10, visible: true },
  { id: 't-qeshm', text: 'جزيرة قشم', lng: 56.271, lat: 26.958, type: 'village', size: 10, visible: true },
  { id: 't-kish', text: 'جزيرة كيش', lng: 53.980, lat: 26.532, type: 'village', size: 10, visible: true },
  { id: 't-kharg', text: 'جزيرة خرج', lng: 50.312, lat: 29.245, type: 'village', size: 10, visible: true },
  { id: 't-natanz', text: 'نطنز', lng: 51.918, lat: 33.512, type: 'village', size: 10, visible: true },
  { id: 't-bojnurd', text: 'بجنورد', lng: 57.330, lat: 37.475, type: 'village', size: 10, visible: true },
  { id: 't-birjand', text: 'بيرجند', lng: 59.221, lat: 32.865, type: 'village', size: 10, visible: true },
  { id: 't-semnan', text: 'سمنان', lng: 53.397, lat: 35.573, type: 'village', size: 10, visible: true },
  { id: 't-yasuj', text: 'ياسوج', lng: 51.588, lat: 30.668, type: 'village', size: 10, visible: true },
  { id: 't-shahrekord', text: 'شهركرد', lng: 50.858, lat: 32.326, type: 'village', size: 10, visible: true },

  // Expanded Cyprus
  { id: 'r-troodos', text: 'جبال ترودوس', lng: 32.88, lat: 34.93, type: 'region', size: 11, visible: true },
  { id: 't-kyrenia', text: 'كيرينيا', lng: 33.318, lat: 35.341, type: 'village', size: 10, visible: true },
  { id: 't-morphou', text: 'مورفو', lng: 32.993, lat: 35.199, type: 'village', size: 10, visible: true },
  { id: 't-ayia-napa', text: 'أيا نابا', lng: 34.002, lat: 34.982, type: 'village', size: 10, visible: true },
  { id: 't-protaras', text: 'بروتاراس', lng: 34.058, lat: 35.012, type: 'village', size: 10, visible: true },
  { id: 't-paralimni', text: 'باراليمني', lng: 33.982, lat: 35.039, type: 'village', size: 10, visible: true },
  { id: 't-polis', text: 'بوليس', lng: 32.426, lat: 35.036, type: 'village', size: 10, visible: true },
  { id: 't-lefka', text: 'ليفكا', lng: 32.850, lat: 35.112, type: 'village', size: 10, visible: true },

  // Expanded Southern Lebanon (Towns & Frontline Villages)
  { id: 't-bint-jbeil', text: 'بنت جبيل', lng: 35.433, lat: 33.120, type: 'village', size: 10, visible: true },
  { id: 't-hasbaya', text: 'حاصبيا', lng: 35.685, lat: 33.397, type: 'village', size: 10, visible: true },
  { id: 't-jezzine', text: 'جزين', lng: 35.585, lat: 33.541, type: 'village', size: 10, visible: true },
  { id: 't-naqoura', text: 'الناقورة', lng: 35.140, lat: 33.118, type: 'village', size: 10, visible: true },
  { id: 't-alma-alshaab', text: 'علما الشعب', lng: 35.184, lat: 33.105, type: 'village', size: 10, visible: true },
  { id: 't-tayr-harfa', text: 'طير حرفا', lng: 35.236, lat: 33.119, type: 'village', size: 10, visible: true },
  { id: 't-dhayra', text: 'الضهيرة', lng: 35.220, lat: 33.105, type: 'village', size: 10, visible: true },
  { id: 't-yarin', text: 'يارين', lng: 35.265, lat: 33.106, type: 'village', size: 10, visible: true },
  { id: 't-marwahin', text: 'مروحين', lng: 35.280, lat: 33.108, type: 'village', size: 10, visible: true },
  { id: 't-ramiyah', text: 'رامية', lng: 35.308, lat: 33.116, type: 'village', size: 10, visible: true },
  { id: 't-ayta-alshaab', text: 'عيتا الشعب', lng: 35.335, lat: 33.099, type: 'village', size: 10, visible: true },
  { id: 't-rmeish', text: 'رميش', lng: 35.367, lat: 33.077, type: 'village', size: 10, visible: true },
  { id: 't-debel', text: 'دبل', lng: 35.371, lat: 33.103, type: 'village', size: 10, visible: true },
  { id: 't-ain-ebel', text: 'عين إبل', lng: 35.402, lat: 33.108, type: 'village', size: 10, visible: true },
  { id: 't-maroun-alras', text: 'مارون الراس', lng: 35.451, lat: 33.098, type: 'village', size: 10, visible: true },
  { id: 't-yaroun', text: 'يارون', lng: 35.420, lat: 33.077, type: 'village', size: 10, visible: true },
  { id: 't-hanine', text: 'حانين', lng: 35.368, lat: 33.133, type: 'village', size: 10, visible: true },
  { id: 't-al-taybeh', text: 'الطيبة', lng: 35.524, lat: 33.279, type: 'village', size: 10, visible: true },
  { id: 't-odaisseh', text: 'عديسة', lng: 35.552, lat: 33.255, type: 'village', size: 10, visible: true },
  { id: 't-kfarkela', text: 'كفركلا', lng: 35.553, lat: 33.285, type: 'village', size: 10, visible: true },
  { id: 't-khiyam', text: 'الخيام', lng: 35.613, lat: 33.326, type: 'village', size: 10, visible: true },
  { id: 't-deir-mimas', text: 'دير ميماس', lng: 35.552, lat: 33.320, type: 'village', size: 10, visible: true },
  { id: 't-qlaiaa', text: 'القليعة', lng: 35.573, lat: 33.337, type: 'village', size: 10, visible: true },
  { id: 't-meiss-eljabal', text: 'ميس الجبل', lng: 35.519, lat: 33.175, type: 'village', size: 10, visible: true },
  { id: 't-houla', text: 'حولا', lng: 35.521, lat: 33.214, type: 'village', size: 10, visible: true },
  { id: 't-markaba', text: 'مركبا', lng: 35.520, lat: 33.241, type: 'village', size: 10, visible: true },
  { id: 't-blida-lb', text: 'بليدا', lng: 35.514, lat: 33.139, type: 'village', size: 10, visible: true },
  { id: 't-aitaroun', text: 'عيترون', lng: 35.475, lat: 33.116, type: 'village', size: 10, visible: true },
  { id: 't-shakra', text: 'شقرا', lng: 35.469, lat: 33.192, type: 'village', size: 10, visible: true },
  { id: 't-tebnine', text: 'تبنين', lng: 35.412, lat: 33.194, type: 'village', size: 10, visible: true },
  { id: 't-qana', text: 'قانا', lng: 35.299, lat: 33.208, type: 'village', size: 10, visible: true },
  { id: 't-jouwayya', text: 'جويا', lng: 35.339, lat: 33.243, type: 'village', size: 10, visible: true },
  { id: 't-shebaa', text: 'شبعا', lng: 35.702, lat: 33.343, type: 'village', size: 10, visible: true },
  { id: 't-kfarshouba', text: 'كفرشوبا', lng: 35.687, lat: 33.309, type: 'village', size: 10, visible: true },

  // Expanded Golan Heights, Quneitra & Hermon Foothills
  { id: 't-majdal-shams', text: 'مجدل شمس', lng: 35.773, lat: 33.268, type: 'village', size: 10, visible: true },
  { id: 't-buqata', text: 'بقعاثا', lng: 35.779, lat: 33.203, type: 'village', size: 10, visible: true },
  { id: 't-masadah', text: 'مسعدة', lng: 35.760, lat: 33.230, type: 'village', size: 10, visible: true },
  { id: 't-ein-qiniyye', text: 'عين قنية', lng: 35.731, lat: 33.237, type: 'village', size: 10, visible: true },
  { id: 't-ghajar', text: 'الغجر', lng: 35.624, lat: 33.273, type: 'village', size: 10, visible: true },
  { id: 't-khan-arnabah', text: 'خان أرنبة', lng: 35.892, lat: 33.184, type: 'village', size: 10, visible: true },
  { id: 't-madinat-alsalam', text: 'مدينة السلام', lng: 35.873, lat: 33.172, type: 'village', size: 10, visible: true },
  { id: 't-jubata-alkhashab', text: 'جباثا الخشب', lng: 35.832, lat: 33.226, type: 'village', size: 10, visible: true },
  { id: 't-hader', text: 'حضر', lng: 35.833, lat: 33.285, type: 'village', size: 10, visible: true },
  { id: 't-beit-jinn', text: 'بيت جن', lng: 35.885, lat: 33.314, type: 'village', size: 10, visible: true },
  { id: 't-al-rafid', text: 'الرفيد', lng: 35.901, lat: 32.955, type: 'village', size: 10, visible: true },
  { id: 't-al-hamidiyah', text: 'الحميدية', lng: 35.848, lat: 33.156, type: 'village', size: 10, visible: true },
  { id: 't-bir-ajam', text: 'بئر عجم', lng: 35.867, lat: 33.053, type: 'village', size: 10, visible: true },
  { id: 't-bariqa', text: 'بريقة', lng: 35.871, lat: 33.043, type: 'village', size: 10, visible: true },
  { id: 't-fiq', text: 'فيق', lng: 35.702, lat: 32.779, type: 'village', size: 10, visible: true },
  { id: 't-saham-aljawlan', text: 'سحم الجولان', lng: 35.935, lat: 32.781, type: 'village', size: 10, visible: true },
  { id: 't-al-himmah', text: 'الحمة', lng: 35.669, lat: 32.685, type: 'village', size: 10, visible: true },
  { id: 't-banias-golan', text: 'بانياس', lng: 35.694, lat: 33.249, type: 'village', size: 10, visible: true },

  // Expanded Southern Syria — Daraa, Houran & Yarmouk Basin
  { id: 't-jasim', text: 'جاسم', lng: 36.060, lat: 32.992, type: 'village', size: 10, visible: true },
  { id: 't-inkhil', text: 'إنخل', lng: 36.129, lat: 33.021, type: 'village', size: 10, visible: true },
  { id: 't-sanamayn', text: 'الصنمين', lng: 36.184, lat: 33.071, type: 'village', size: 10, visible: true },
  { id: 't-shaykh-miskin', text: 'الشيخ مسكين', lng: 36.159, lat: 32.828, type: 'village', size: 10, visible: true },
  { id: 't-dael', text: 'داعل', lng: 36.130, lat: 32.754, type: 'village', size: 10, visible: true },
  { id: 't-tafas', text: 'طفس', lng: 36.069, lat: 32.738, type: 'village', size: 10, visible: true },
  { id: 't-muzayrib', text: 'مزيريب', lng: 36.027, lat: 32.711, type: 'village', size: 10, visible: true },
  { id: 't-nassib', text: 'نصيب', lng: 36.190, lat: 32.550, type: 'village', size: 10, visible: true },
  { id: 't-khirbet-ghazaleh', text: 'خربة غزالة', lng: 36.203, lat: 32.735, type: 'village', size: 10, visible: true },
  { id: 't-busra-alharir', text: 'بصر الحرير', lng: 36.340, lat: 32.843, type: 'village', size: 10, visible: true },
  { id: 't-al-hirak', text: 'الحراك', lng: 36.305, lat: 32.751, type: 'village', size: 10, visible: true },
  { id: 't-jalin', text: 'جلين', lng: 35.990, lat: 32.754, type: 'village', size: 10, visible: true },
  { id: 't-al-shajara', text: 'الشجرة', lng: 35.883, lat: 32.772, type: 'village', size: 10, visible: true },
  { id: 't-tasil', text: 'تسيل', lng: 35.971, lat: 32.835, type: 'village', size: 10, visible: true },
  { id: 't-kafr-shams', text: 'كفر شمس', lng: 36.104, lat: 33.118, type: 'village', size: 10, visible: true },
  { id: 't-al-harra', text: 'الحارة', lng: 36.006, lat: 33.057, type: 'village', size: 10, visible: true },
  { id: 't-al-karak-alsharqi', text: 'الكرك الشرقي', lng: 36.335, lat: 32.618, type: 'village', size: 10, visible: true },
  { id: 't-ghabaghib', text: 'غباغب', lng: 36.226, lat: 33.184, type: 'village', size: 10, visible: true },

  // Expanded Southern Syria — Suwayda & Jabal al-Arab
  { id: 't-shahba', text: 'شهبا', lng: 36.629, lat: 32.854, type: 'village', size: 10, visible: true },
  { id: 't-salkhad', text: 'صلخد', lng: 36.711, lat: 32.492, type: 'village', size: 10, visible: true },
  { id: 't-qanawat', text: 'قنوات', lng: 36.617, lat: 32.756, type: 'village', size: 10, visible: true },
  { id: 't-al-qurayya', text: 'القريا', lng: 36.597, lat: 32.543, type: 'village', size: 10, visible: true },
  { id: 't-al-kafr', text: 'الكفر', lng: 36.642, lat: 32.633, type: 'village', size: 10, visible: true },
  { id: 't-al-mazraa', text: 'المزرعة', lng: 36.483, lat: 32.783, type: 'village', size: 10, visible: true },
  { id: 't-malah', text: 'ملح', lng: 36.852, lat: 32.507, type: 'village', size: 10, visible: true },
  { id: 't-shaqqa', text: 'شقا', lng: 36.693, lat: 32.895, type: 'village', size: 10, visible: true },
  { id: 't-ariqa', text: 'عريقة', lng: 36.483, lat: 32.889, type: 'village', size: 10, visible: true }
];

export const REGION_LABEL_SETS = {
  'golan-south': [
    'c-syria', 'c-lebanon', 'c-jordan', 'c-palestine',
    'w-med', 'w-tiberias', 'w-jordan',
    'r-hermon', 'r-golan', 'r-hawran', 'r-beqaa',
    't-damascus', 't-quneitra', 't-kiswah', 't-douma', 't-qatana', 't-daraa', 't-suwayda', 't-izraa', 't-nawa', 't-busra',
    't-irbid', 't-ramtha', 't-mafraq', 't-ajloun', 't-umm-qais', 't-shuna',
    't-beirut', 't-sidon', 't-tyre', 't-zahle', 't-nabatieh', 't-marjayoun', 't-rashaya',
    't-safed', 't-tiberias', 't-haifa', 't-acre', 't-nazareth', 't-baysan', 't-jenin',
    't-majdal-shams', 't-buqata', 't-masadah', 't-ein-qiniyye', 't-ghajar',
    't-khan-arnabah', 't-madinat-alsalam', 't-jubata-alkhashab', 't-hader', 't-beit-jinn',
    't-al-rafid', 't-al-hamidiyah', 't-bir-ajam', 't-bariqa', 't-fiq', 't-saham-aljawlan', 't-al-himmah', 't-banias-golan',
    't-jasim', 't-inkhil', 't-sanamayn', 't-shaykh-miskin', 't-dael', 't-tafas', 't-muzayrib', 't-nassib', 't-khirbet-ghazaleh',
    't-busra-alharir', 't-al-hirak', 't-jalin', 't-al-shajara', 't-tasil', 't-kafr-shams', 't-al-harra', 't-al-karak-alsharqi', 't-ghabaghib',
    't-shahba', 't-salkhad', 't-qanawat', 't-al-qurayya', 't-al-kafr', 't-al-mazraa', 't-malah', 't-shaqqa', 't-ariqa'
  ],
  'syria-full': [
    'c-syria-full', 'c-lebanon', 'c-jordan', 'c-palestine', 'c-iraq', 'c-turkey', 'c-cyprus', 'c-saudi',
    'w-med', 'w-assad', 'w-euphrates', 'w-tigris', 'w-deadsea', 'w-tiberias',
    'r-badia', 'r-sham-desert', 'r-syrian-coast', 'r-taurus', 'r-hawran',
    't-damascus', 't-aleppo', 't-homs', 't-hama', 't-latakia', 't-tartus', 't-idlib', 't-daraa', 't-suwayda', 't-quneitra',
    't-palmyra', 't-raqqa', 't-tabqa', 't-manbij', 't-albab', 't-azaz', 't-jarablus', 't-ain-alarab',
    't-deir', 't-mayadin', 't-albukamal', 't-hasakah', 't-qamishli', 't-ras-alain',
    't-jableh', 't-baniyas', 't-maarrat', 't-jisr', 't-salamiyah', 't-qusayr',
    't-beirut', 't-tripoli-lb', 't-amman', 't-irbid', 't-gaziantep', 't-adana', 't-antakya', 't-urfa', 't-mardin', 't-mosul', 't-alqaim', 't-rutbah',
    't-majdal-shams', 't-buqata', 't-masadah', 't-ein-qiniyye', 't-ghajar',
    't-khan-arnabah', 't-madinat-alsalam', 't-jubata-alkhashab', 't-hader', 't-beit-jinn',
    't-al-rafid', 't-al-hamidiyah', 't-bir-ajam', 't-bariqa', 't-fiq', 't-saham-aljawlan', 't-al-himmah', 't-banias-golan',
    't-jasim', 't-inkhil', 't-sanamayn', 't-shaykh-miskin', 't-dael', 't-tafas', 't-muzayrib', 't-nassib', 't-khirbet-ghazaleh',
    't-busra-alharir', 't-al-hirak', 't-jalin', 't-al-shajara', 't-tasil', 't-kafr-shams', 't-al-harra', 't-al-karak-alsharqi', 't-ghabaghib',
    't-shahba', 't-salkhad', 't-qanawat', 't-al-qurayya', 't-al-kafr', 't-al-mazraa', 't-malah', 't-shaqqa', 't-ariqa'
  ],
  'levant': [
    'c-syria-full', 'c-lebanon', 'c-jordan', 'c-palestine', 'c-cyprus', 'c-iraq', 'c-turkey', 'c-egypt', 'c-saudi',
    'w-med', 'w-tiberias', 'w-deadsea', 'w-assad', 'w-euphrates', 'w-aqaba', 'w-jordan',
    'r-badia', 'r-sham-desert', 'r-sinai', 'r-golan', 'r-hawran', 'r-beqaa',
    't-damascus', 't-aleppo', 't-homs', 't-hama', 't-latakia', 't-tartus', 't-idlib', 't-daraa', 't-suwayda', 't-palmyra', 't-raqqa', 't-deir',
    't-beirut', 't-tripoli-lb', 't-sidon', 't-tyre', 't-baalbek',
    't-amman', 't-irbid', 't-zarqa', 't-karak', 't-maan', 't-aqaba', 't-ruwayshid',
    't-jerusalem', 't-haifa', 't-jaffa', 't-nazareth', 't-nablus', 't-hebron', 't-gaza', 't-beersheba',
    't-nicosia', 't-limassol', 't-larnaca', 't-famagusta', 't-paphos',
    'r-troodos', 't-kyrenia', 't-morphou', 't-ayia-napa', 't-protaras', 't-paralimni', 't-polis', 't-lefka',
    't-bint-jbeil', 't-hasbaya', 't-jezzine', 't-naqoura', 't-alma-alshaab', 't-tayr-harfa', 't-dhayra', 't-yarin', 't-marwahin',
    't-ramiyah', 't-ayta-alshaab', 't-rmeish', 't-debel', 't-ain-ebel', 't-maroun-alras', 't-yaroun', 't-hanine',
    't-al-taybeh', 't-odaisseh', 't-kfarkela', 't-khiyam', 't-deir-mimas', 't-qlaiaa', 't-meiss-eljabal', 't-houla', 't-markaba',
    't-blida-lb', 't-aitaroun', 't-shakra', 't-tebnine', 't-qana', 't-jouwayya', 't-shebaa', 't-kfarshouba',
    't-majdal-shams', 't-buqata', 't-masadah', 't-ein-qiniyye', 't-ghajar',
    't-khan-arnabah', 't-madinat-alsalam', 't-jubata-alkhashab', 't-hader', 't-beit-jinn',
    't-al-rafid', 't-al-hamidiyah', 't-bir-ajam', 't-bariqa', 't-fiq', 't-saham-aljawlan', 't-al-himmah', 't-banias-golan',
    't-jasim', 't-inkhil', 't-sanamayn', 't-shaykh-miskin', 't-dael', 't-tafas', 't-muzayrib', 't-nassib', 't-khirbet-ghazaleh',
    't-busra-alharir', 't-al-hirak', 't-jalin', 't-al-shajara', 't-tasil', 't-kafr-shams', 't-al-harra', 't-al-karak-alsharqi', 't-ghabaghib',
    't-shahba', 't-salkhad', 't-qanawat', 't-al-qurayya', 't-al-kafr', 't-al-mazraa', 't-malah', 't-shaqqa', 't-ariqa',
    't-arish', 't-rafah', 't-taba', 't-antakya', 't-gaziantep', 't-adana', 't-mersin', 't-tabuk', 't-qurayyat', 't-turaif'
  ],
  'levant-wider': [
    'c-syria-full', 'c-lebanon', 'c-jordan', 'c-palestine', 'c-iraq', 'c-turkey', 'c-egypt', 'c-cyprus', 'c-saudi', 'c-kuwait',
    'w-med', 'w-redsea', 'w-blacksea', 'w-deadsea', 'w-tiberias', 'w-assad', 'w-aqaba', 'w-suez', 'w-euphrates', 'w-tigris', 'w-nile',
    'r-badia', 'r-sham-desert', 'r-sinai', 'r-taurus',
    't-damascus', 't-aleppo', 't-homs', 't-latakia', 't-palmyra', 't-raqqa', 't-deir', 't-hasakah', 't-qamishli',
    't-beirut', 't-tripoli-lb', 't-amman', 't-aqaba', 't-jerusalem', 't-haifa', 't-gaza',
    't-ankara', 't-konya', 't-kayseri', 't-antalya', 't-adana', 't-mersin', 't-gaziantep', 't-urfa', 't-diyarbakir', 't-malatya',
    't-baghdad', 't-mosul', 't-erbil', 't-kirkuk', 't-najaf', 't-karbala', 't-basra', 't-ramadi',
    't-cairo', 't-alexandria', 't-portsaid', 't-ismailia', 't-suez', 't-arish', 't-sharm', 't-eltor', 't-damietta', 't-mansoura',
    't-tabuk', 't-arar', 't-sakaka', 't-nicosia', 't-limassol',
    'r-troodos', 't-kyrenia', 't-morphou', 't-ayia-napa', 't-protaras', 't-paralimni', 't-polis', 't-lefka',
    't-bint-jbeil', 't-hasbaya', 't-jezzine', 't-naqoura', 't-alma-alshaab', 't-tayr-harfa', 't-dhayra', 't-yarin', 't-marwahin',
    't-ramiyah', 't-ayta-alshaab', 't-rmeish', 't-debel', 't-ain-ebel', 't-maroun-alras', 't-yaroun', 't-hanine',
    't-al-taybeh', 't-odaisseh', 't-kfarkela', 't-khiyam', 't-deir-mimas', 't-qlaiaa', 't-meiss-eljabal', 't-houla', 't-markaba',
    't-blida-lb', 't-aitaroun', 't-shakra', 't-tebnine', 't-qana', 't-jouwayya', 't-shebaa', 't-kfarshouba',
    't-majdal-shams', 't-buqata', 't-masadah', 't-ein-qiniyye', 't-ghajar',
    't-khan-arnabah', 't-madinat-alsalam', 't-jubata-alkhashab', 't-hader', 't-beit-jinn',
    't-al-rafid', 't-al-hamidiyah', 't-bir-ajam', 't-bariqa', 't-fiq', 't-saham-aljawlan', 't-al-himmah', 't-banias-golan',
    't-jasim', 't-inkhil', 't-sanamayn', 't-shaykh-miskin', 't-dael', 't-tafas', 't-muzayrib', 't-nassib', 't-khirbet-ghazaleh',
    't-busra-alharir', 't-al-hirak', 't-jalin', 't-al-shajara', 't-tasil', 't-kafr-shams', 't-al-harra', 't-al-karak-alsharqi', 't-ghabaghib',
    't-shahba', 't-salkhad', 't-qanawat', 't-al-qurayya', 't-al-kafr', 't-al-mazraa', 't-malah', 't-shaqqa', 't-ariqa'
  ],
  'damascus': [
    'c-syria', 'c-lebanon',
    'r-hermon', 'r-golan', 'r-beqaa',
    't-damascus', 't-kiswah', 't-douma', 't-qatana', 't-yabroud', 't-nabk', 't-quneitra',
    't-beirut', 't-zahle', 't-baalbek', 't-sidon', 't-rashaya', 't-marjayoun'
  ],
  'northern-syria': [
    'c-syria-full', 'c-turkey', 'c-cyprus',
    'w-med', 'w-assad', 'w-euphrates',
    'r-syrian-coast', 'r-taurus',
    't-aleppo', 't-idlib', 't-latakia', 't-tartus', 't-hama', 't-homs', 't-jableh', 't-baniyas', 't-maarrat', 't-jisr', 't-salamiyah',
    't-raqqa', 't-tabqa', 't-manbij', 't-albab', 't-azaz', 't-jarablus', 't-ain-alarab',
    't-antakya', 't-iskenderun', 't-gaziantep', 't-kilis', 't-urfa', 't-adana', 't-mersin'
  ],
  'northeast': [
    'c-syria-full', 'c-iraq', 'c-turkey',
    'w-assad', 'w-euphrates', 'w-tigris',
    'r-badia',
    't-raqqa', 't-tabqa', 't-manbij', 't-jarablus', 't-ain-alarab',
    't-deir', 't-mayadin', 't-albukamal', 't-hasakah', 't-qamishli', 't-ras-alain', 't-palmyra',
    't-urfa', 't-diyarbakir', 't-mardin', 't-nusaybin',
    't-mosul', 't-duhok', 't-erbil', 't-kirkuk', 't-alqaim', 't-tikrit'
  ],
  'middle-east-gulf': [
    'c-syria-full', 'c-lebanon', 'c-jordan', 'c-palestine', 'c-iraq', 'c-turkey', 'c-egypt', 'c-cyprus',
    'c-saudi', 'c-kuwait', 'c-iran', 'c-uae', 'c-qatar', 'c-bahrain', 'c-oman', 'c-yemen', 'c-sudan',
    'w-med', 'w-redsea', 'w-blacksea', 'w-persian-gulf', 'w-gulf-oman', 'w-arabian-sea', 'w-gulf-aden', 'w-caspian',
    'w-euphrates', 'w-tigris', 'w-nile', 'w-hormuz', 'w-bab-mandeb', 'w-suez-canal', 'w-nasser', 'w-shatt-alarab', 'w-tharthar',
    'r-rub-alkhali', 'r-nafud', 'r-dahna', 'r-najd', 'r-hijaz', 'r-asir', 'r-hadhramaut', 'r-hajar', 'r-zagros', 'r-socotra',
    'r-sinai', 'r-western-desert', 'r-eastern-desert', 'r-nubian',
    't-damascus', 't-aleppo', 't-beirut', 't-amman', 't-jerusalem', 't-baghdad', 't-basra', 't-mosul', 't-erbil', 't-kirkuk', 't-sulaymaniyah', 't-najaf', 't-karbala', 't-nasiriyah', 't-amarah', 't-hillah', 't-diwaniyah', 't-baqubah',
    't-ankara', 't-cairo', 't-alexandria', 't-aswan', 't-luxor', 't-hurghada', 't-sohag', 't-qena', 't-fayoum', 't-marsa-alam',
    't-tehran', 't-isfahan', 't-shiraz', 't-tabriz', 't-mashhad', 't-ahvaz', 't-bandar-abbas',
    'r-alborz', 'r-dasht-lut', 'r-dasht-kavir',
    't-karaj', 't-urmia', 't-rasht', 't-zahedan', 't-hamedan', 't-kerman', 't-yazd', 't-ardabil', 't-qazvin', 't-arak',
    't-zanjan', 't-sanandaj', 't-khorramabad', 't-dezful', 't-khorramshahr', 't-ilam', 't-kashan', 't-gorgan', 't-sari',
    't-chabahar', 't-bandar-lengeh', 't-qeshm', 't-kish', 't-kharg', 't-natanz', 't-bojnurd', 't-birjand', 't-semnan', 't-yasuj', 't-shahrekord',
    't-riyadh', 't-jeddah', 't-mecca', 't-medina', 't-dammam', 't-khobar', 't-taif', 't-abha', 't-buraidah', 't-hail', 't-yanbu', 't-jazan', 't-jubail', 't-hofuf', 't-najran', 't-alula',
    't-kuwait-city', 't-ahmadi', 't-jahra', 't-manama', 't-muharraq', 't-doha', 't-al-khor', 't-al-wakrah',
    't-abu-dhabi', 't-dubai', 't-sharjah', 't-al-ain', 't-rak', 't-fujairah', 't-ajman',
    't-muscat', 't-salalah', 't-sohar', 't-nizwa', 't-sur-om', 't-ibri', 't-khasab',
    't-sanaa', 't-aden', 't-hudaydah', 't-taiz', 't-mukalla', 't-marib', 't-ibb', 't-seiyun',
    't-khartoum', 't-portsudan', 't-suakin', 't-tokar',
    't-sabya', 't-abu-arish', 't-samtah', 't-bish', 't-al-darb', 't-farasan', 't-khamis-mushait', 't-bisha',
    't-muhayil', 't-namas', 't-sharurah', 't-tathlith', 't-dhahran-aljanoub', 't-sarat-abidah',
    't-rabigh', 't-umluj', 't-al-wajh', 't-duba', 't-qunfudhah', 't-al-lith', 't-al-baha', 't-baljurashi', 't-badr', 't-khaybar',
    't-al-kharj', 't-majmaah', 't-zulfi', 't-unaizah', 't-ar-rass', 't-dawadmi', 't-wadi-addawasir', 't-layla',
    't-hafar-albatin', 't-rafha', 't-tayma', 't-dumat-aljandal',
    't-qatif', 't-dhahran', 't-saihat', 't-abqaiq', 't-khafji', 't-nairiyah', 't-ras-tanura', 't-haradh-sa',
    't-sadah', 't-hajjah', 't-amran', 't-dhamar', 't-al-bayda', 't-al-hazm', 't-mahwit', 't-raymah', 't-radaa', 't-yarim', 't-jibla', 't-turba',
    't-bajil', 't-zabid', 't-khokha', 't-mocha', 't-bayt-alfaqih', 't-abs', 't-haradh-ye', 't-dhubab', 't-midi',
    't-dhale', 't-lahij', 't-zinjibar', 't-shuqrah', 't-ataq', 't-bayhan', 't-azzan',
    't-shihr', 't-tarim', 't-shibam', 't-al-qatn', 't-ghaydah', 't-qishn', 't-hadibu',
    't-hit', 't-haditha', 't-kut', 't-samawah', 't-shatra', 't-zakho', 't-sinjar', 't-tal-afar', 't-khanaqin', 't-tuz-khurmatu', 't-hawija', 't-balad', 't-zubayr', 't-al-faw', 't-umm-qasr',
    't-nuweiba', 't-dahab', 't-ras-gharib', 't-safaga', 't-quseir', 't-kom-ombo', 't-edfu', 't-beni-suef', 't-zagazig', 't-damanhour', 't-kafr-elsheikh', 't-kharga', 't-dakhla-eg',
    't-khor-fakkan', 't-kalba', 't-ruwais', 't-madinat-zayed', 't-buraimi', 't-haima', 't-duqm', 't-seeb', 't-barka', 't-masirah',
    't-fahaheel', 't-wafra', 't-dukhan', 't-mesaieed', 't-riffa', 't-sitra'
  ],
  'arab-world': [
    'c-syria-full', 'c-lebanon', 'c-jordan', 'c-palestine', 'c-iraq', 'c-turkey', 'c-egypt', 'c-cyprus',
    'c-saudi', 'c-kuwait', 'c-iran', 'c-uae', 'c-qatar', 'c-bahrain', 'c-oman', 'c-yemen',
    'c-sudan', 'c-libya', 'c-tunisia', 'c-algeria', 'c-morocco', 'c-mauritania', 'c-somalia', 'c-djibouti', 'c-comoros',
    'w-med', 'w-redsea', 'w-persian-gulf', 'w-gulf-oman', 'w-arabian-sea', 'w-gulf-aden', 'w-caspian',
    'w-atlantic', 'w-indian-ocean', 'w-hormuz', 'w-bab-mandeb', 'w-gibraltar', 'w-suez-canal', 'w-nasser',
    'w-euphrates', 'w-tigris', 'w-nile', 'w-white-nile', 'w-blue-nile', 'w-shatt-alarab',
    'w-sidra', 'w-gabes', 'w-chott-djerid', 'w-senegal-river', 'w-shebelle', 'w-jubba',
    'r-rub-alkhali', 'r-nafud', 'r-najd', 'r-hijaz', 'r-hadhramaut', 'r-hajar', 'r-socotra',
    'r-sahara', 'r-western-desert', 'r-eastern-desert', 'r-nubian', 'r-darfur',
    'r-atlas', 'r-hoggar', 'r-jabal-akhdar', 'r-zagros',
    't-damascus', 't-aleppo', 't-beirut', 't-amman', 't-jerusalem', 't-baghdad', 't-basra', 't-mosul', 't-erbil', 't-sulaymaniyah', 't-najaf', 't-karbala', 't-nasiriyah', 't-amarah', 't-hillah',
    't-cairo', 't-alexandria', 't-aswan', 't-luxor', 't-asyut', 't-minya', 't-hurghada', 't-matrouh', 't-tanta', 't-sohag', 't-qena', 't-fayoum', 't-siwa', 't-marsa-alam',
    't-tehran', 't-riyadh', 't-jeddah', 't-mecca', 't-medina', 't-dammam', 't-taif', 't-abha', 't-buraidah', 't-hail', 't-yanbu', 't-jazan', 't-hofuf', 't-najran', 't-alula',
    't-kuwait-city', 't-ahmadi', 't-jahra', 't-manama', 't-muharraq', 't-doha', 't-al-khor', 't-al-wakrah',
    't-abu-dhabi', 't-dubai', 't-sharjah', 't-al-ain', 't-rak', 't-fujairah', 't-ajman',
    't-muscat', 't-salalah', 't-sohar', 't-nizwa', 't-sur-om', 't-ibri', 't-khasab',
    't-sanaa', 't-aden', 't-hudaydah', 't-taiz', 't-mukalla', 't-marib', 't-ibb', 't-seiyun',
    't-khartoum', 't-omdurman', 't-portsudan', 't-wad-madani', 't-kassala', 't-el-obeid', 't-nyala', 't-el-fasher', 't-atbara', 't-dongola', 't-gedaref', 't-geneina',
    't-tripoli-ly', 't-benghazi', 't-misrata', 't-sirte', 't-derna', 't-tobruk', 't-sabha', 't-kufra', 't-zawiya', 't-ajdabiya', 't-ghat',
    't-tunis', 't-sfax', 't-sousse', 't-bizerte', 't-gabes', 't-kairouan', 't-monastir', 't-tozeur', 't-gafsa',
    't-algiers', 't-oran', 't-constantine', 't-annaba', 't-setif', 't-batna', 't-ouargla', 't-bechar', 't-tamanrasset', 't-ghardaia', 't-tlemcen', 't-bejaia', 't-biskra', 't-tindouf',
    't-rabat', 't-casablanca', 't-marrakesh', 't-fes', 't-tangier', 't-agadir', 't-oujda', 't-meknes', 't-laayoune', 't-tetouan', 't-ouarzazate', 't-essaouira', 't-dakhla',
    't-nouakchott', 't-nouadhibou', 't-atar', 't-zouerat', 't-kiffa', 't-rosso',
    't-mogadishu', 't-hargeisa', 't-bosaso', 't-kismayo', 't-berbera', 't-garowe',
    't-djibouti-city', 't-tadjoura', 't-moroni', 't-mutsamudu',
    't-sabya', 't-abu-arish', 't-samtah', 't-bish', 't-al-darb', 't-farasan', 't-khamis-mushait', 't-bisha',
    't-muhayil', 't-namas', 't-sharurah', 't-tathlith', 't-dhahran-aljanoub', 't-sarat-abidah',
    't-rabigh', 't-umluj', 't-al-wajh', 't-duba', 't-qunfudhah', 't-al-lith', 't-al-baha', 't-baljurashi', 't-badr', 't-khaybar',
    't-al-kharj', 't-majmaah', 't-zulfi', 't-unaizah', 't-ar-rass', 't-dawadmi', 't-wadi-addawasir', 't-layla',
    't-hafar-albatin', 't-rafha', 't-tayma', 't-dumat-aljandal',
    't-qatif', 't-dhahran', 't-saihat', 't-abqaiq', 't-khafji', 't-nairiyah', 't-ras-tanura', 't-haradh-sa',
    't-sadah', 't-hajjah', 't-amran', 't-dhamar', 't-al-bayda', 't-al-hazm', 't-mahwit', 't-raymah', 't-radaa', 't-yarim', 't-jibla', 't-turba',
    't-bajil', 't-zabid', 't-khokha', 't-mocha', 't-bayt-alfaqih', 't-abs', 't-haradh-ye', 't-dhubab', 't-midi',
    't-dhale', 't-lahij', 't-zinjibar', 't-shuqrah', 't-ataq', 't-bayhan', 't-azzan',
    't-shihr', 't-tarim', 't-shibam', 't-al-qatn', 't-ghaydah', 't-qishn', 't-hadibu',
    't-hit', 't-haditha', 't-kut', 't-samawah', 't-shatra', 't-zakho', 't-sinjar', 't-tal-afar', 't-khanaqin', 't-tuz-khurmatu', 't-hawija', 't-balad', 't-zubayr', 't-al-faw', 't-umm-qasr',
    't-sallum', 't-nuweiba', 't-dahab', 't-ras-gharib', 't-safaga', 't-quseir', 't-kom-ombo', 't-edfu', 't-beni-suef', 't-zagazig', 't-damanhour', 't-kafr-elsheikh', 't-kharga', 't-dakhla-eg',
    't-khor-fakkan', 't-kalba', 't-ruwais', 't-madinat-zayed', 't-buraimi', 't-haima', 't-duqm', 't-seeb', 't-barka', 't-masirah',
    't-fahaheel', 't-wafra', 't-dukhan', 't-mesaieed', 't-riffa', 't-sitra',
    't-shendi', 't-suakin', 't-sennar', 't-kosti', 't-damazin', 't-kadugli', 't-wadi-halfa', 't-tokar', 't-karima', 't-nahud',
    't-bayda-ly', 't-murzuq', 't-ghadames', 't-khoms', 't-zliten', 't-bani-walid', 't-ras-lanuf', 't-brega',
    't-tataouine', 't-medenine', 't-nabeul', 't-kasserine', 't-jendouba', 't-mahdia',
    't-skikda', 't-jijel', 't-mostaganem', 't-blida', 't-chlef', 't-djelfa', 't-laghouat', 't-adrar', 't-in-salah', 't-illizi',
    't-nador', 't-hoceima', 't-kenitra', 't-el-jadida', 't-safi', 't-beni-mellal', 't-errachidia', 't-taza', 't-guelmim', 't-smara',
    't-nema', 't-kaedi', 't-tidjikja', 't-aioun',
    't-baidoa', 't-galkayo', 't-beledweyne', 't-borama',
    't-ali-sabieh', 't-obock'
  ]
};

export const ASPECT_PRESETS = [
  { id: 'free', label: 'Free', ratio: null },
  { id: '16:9', label: '16:9', ratio: 16 / 9 },
  { id: '4:3', label: '4:3', ratio: 4 / 3 },
  { id: '1:1', label: '1:1', ratio: 1 },
  { id: '4:5', label: '4:5', ratio: 4 / 5 }
];

export const LINE_STYLES = {
  amber: { label: 'Amber Highlight', color: '#C98A32', casing: '#2D241B', width: 3.4, dash: null },
  dotted: { label: 'Dotted Border', color: '#2D2720', casing: '#F4EFE1', width: 2.4, dash: [2, 3] },
  crimson: { label: 'Crimson Dashed', color: '#A8382B', casing: '#F4EFE4', width: 2.6, dash: [6, 4] },
  ink: { label: 'Espresso Solid', color: '#2A2117', casing: null, width: 2.4, dash: null },
  slate: { label: 'Slate Blue', color: '#456D85', casing: '#F4EFE4', width: 2.6, dash: [5, 3] }
};

export const ZONE_STYLES = {
  'buffer-slate': { label: 'Buffer Slate Wash', fill: '#5F849E', opacity: 0.34, stroke: '#3B5C73', dash: [4, 3] },
  'amber-tint': { label: 'Amber Focus Zone', fill: '#CFA049', opacity: 0.28, stroke: '#8F6319', dash: [4, 3] },
  'olive-tint': { label: 'Olive Region', fill: '#7B8F63', opacity: 0.26, stroke: '#4A5B37', dash: null },
  'crimson-tint': { label: 'Alert Zone', fill: '#B55143', opacity: 0.22, stroke: '#8C2D20', dash: [5, 3] }
};

// Lightweight Eastern Mediterranean inset locator map bounds & country outlines
export const INSET_BOUNDS = { minLng: 28.5, maxLng: 46.5, minLat: 28.5, maxLat: 39.8 };

export const INSET_COUNTRIES = [
  {
    name: 'سورية',
    labelPos: [38.9, 35.1],
    coords: [[35.7,35.9],[36.7,36.8],[38.0,36.8],[40.0,36.9],[42.3,37.1],[41.2,35.3],[40.9,34.4],[38.8,33.4],[37.1,32.5],[36.0,32.7],[35.6,33.2],[36.2,34.0],[36.5,34.6],[35.9,34.7],[35.7,35.9]]
  },
  {
    name: 'العراق',
    labelPos: [43.2, 33.4],
    coords: [[42.3,37.1],[44.8,37.2],[46.3,35.2],[46.5,30.5],[44.2,29.1],[40.0,31.9],[38.8,33.4],[40.9,34.4],[41.2,35.3],[42.3,37.1]]
  },
  {
    name: 'الأردن',
    labelPos: [36.8, 31.1],
    coords: [[35.6,33.2],[36.0,32.7],[37.1,32.5],[38.8,33.4],[39.2,32.2],[37.0,30.5],[36.0,29.5],[35.0,29.6],[35.4,31.0],[35.5,32.6],[35.6,33.2]]
  },
  {
    name: 'تركيا',
    labelPos: [36.2, 38.4],
    coords: [[28.5,36.8],[32.0,36.2],[34.5,36.4],[35.9,36.6],[36.2,36.1],[35.7,35.9],[36.7,36.8],[38.0,36.8],[40.0,36.9],[42.3,37.1],[44.8,37.2],[46.5,39.8],[28.5,39.8],[28.5,36.8]]
  },
  {
    name: 'مصر',
    labelPos: [31.6, 30.1],
    coords: [[28.5,28.5],[34.9,28.5],[34.9,29.6],[34.3,31.2],[32.5,31.4],[30.0,31.2],[28.5,31.1],[28.5,28.5]]
  },
  {
    name: 'لبنان',
    labelPos: null,
    coords: [[35.9,34.7],[36.5,34.6],[36.2,34.0],[35.6,33.2],[35.1,33.1],[35.5,33.9],[35.9,34.7]]
  },
  {
    name: 'فلسطين',
    labelPos: null,
    coords: [[35.1,33.1],[35.6,33.2],[35.5,32.6],[35.4,31.0],[35.0,29.6],[34.3,31.2],[34.6,31.8],[34.9,32.8],[35.1,33.1]]
  }
];
