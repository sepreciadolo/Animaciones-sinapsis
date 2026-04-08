export const SCENE_COLORS = {
  membraneHead: 0xe4e6ea,
  membraneTail: 0x505966,
  vesicle: 0xe9edf4,
  vesicleEdge: 0x434a52,
  glutamate: 0x6addff,
  munc13: 0xe76bb9,
  bassoon: 0x2f91f4,
  rim: 0xf1d117,
  cav: 0x7a42ee,
  ampar: 0x49c96d,
  nmdar: 0x8d5ae8,
  psd95: 0x32b7ff,
  gkap: 0xbf9468,
  shank: 0xef98cb,
  lrrtm2: 0xef8620,
  neurexin: 0x23282f,
  neurexinHead: 0xa6adb7,
  neuroligin: 0xf0d51d,
  piccolo: 0xca3e3e,
  elks: 0x8ac76d,
  liprinAlpha: 0xe57c3c,
  rimbp: 0xc54888,
  lar: 0x76c77a,
  syntaxin1: 0xb3b7bf,
  fusionMachinery: 0x8e949c,
  cytTop: 0xd6e1f4,
  cytBottom: 0xb8c7e8,
  sceneBg: 0xd4deee,
  haze: 0xd5deef,
  labelCut: 0x61758f,
  labelFull: 0x50657f,
  guide: 0x9ca9bc
};

export const PROPORTIONS = {
  unit: 2.0,
  cleft: 1.0,
  vesicle: 2.2,
  bassoon: 4.0,
  munc13: 1.0,
  rim: 0.9,
  cav: 0.5,
  ampar: 0.75,
  nmdar: 0.5,
  psd95: 1.35,
  shank: 2.75,
  bridge: 1.0
};

export const PHASE_ITEMS = [
  {
    key: 'nanocolumn',
    label: 'Nanocolumna',
    group: 'Base sinaptica',
    description: 'Comparacion entre corte coronal y moleculas completas.',
    usesVesicleModel: true
  },
  {
    key: 'vesicle-detail',
    label: 'Vesicula HD',
    group: 'Base sinaptica',
    description: 'Superficie molecular de la vesicula con inspeccion detallada.',
    usesVesicleModel: true
  },
  {
    key: 'endocytosis',
    label: 'Reabsorcion',
    group: 'Reciclaje presinaptico',
    description: 'Recuperacion de membrana por clatrina, kiss-and-run, ultrarapida y bulk.',
    usesVesicleModel: true
  },
  {
    key: 'active-zone-cycle',
    label: 'Zona activa I',
    group: 'Reciclaje presinaptico',
    description: 'Secuencia primed, triggered y fusion en la zona activa.',
    usesVesicleModel: true
  },
  {
    key: 'active-zone-architecture',
    label: 'Zona activa II',
    group: 'Reciclaje presinaptico',
    description: 'Arquitectura molecular de lejos y acercamiento a la maquinaria activa.',
    usesVesicleModel: true
  },
  {
    key: 'llps-cluster',
    label: 'LLPS',
    group: 'Reciclaje presinaptico',
    description: 'Condensados presinapticos y segregacion del cluster vesicular.',
    usesVesicleModel: true
  },
  {
    key: 'cleft-variants',
    label: 'Hendidura',
    group: 'Postsinapsis',
    description: 'Organizacion transinaptica y variantes de adhesion en la hendidura.',
    usesVesicleModel: false
  },
  {
    key: 'postsynaptic-mechanisms',
    label: 'Mec. post',
    group: 'Postsinapsis',
    description: 'Interaccion entre receptores, andamios y capa palial.',
    usesVesicleModel: false
  },
  {
    key: 'postsynaptic-density',
    label: 'ePSD/iPSD',
    group: 'Postsinapsis',
    description: 'Comparacion lado a lado entre densidad excitatoria e inhibitoria.',
    usesVesicleModel: false
  }
];

export const UI_LAYER_ITEMS = [
  { key: 'membranes', label: 'Membranas', color: '#d8b0d6' },
  { key: 'vesicle', label: 'Vesicula', color: '#e9edf4' },
  { key: 'vesicleCore', label: 'Interior V', color: '#6addff' },
  { key: 'bassoon', label: 'Bassoon', color: '#2f91f4' },
  { key: 'piccolo', label: 'Piccolo', color: '#ca3e3e' },
  { key: 'elks', label: 'ELKS', color: '#8ac76d' },
  { key: 'liprinAlpha', label: 'Liprina-a', color: '#e57c3c' },
  { key: 'rim', label: 'RIM', color: '#f1d117' },
  { key: 'rimbp', label: 'RIM-BP', color: '#c54888' },
  { key: 'munc13', label: 'Munc13', color: '#e76bb9' },
  { key: 'cav', label: 'CaV', color: '#7a42ee' },
  { key: 'fusionMachinery', label: 'Fusion', color: '#8e949c' },
  { key: 'lar', label: 'LAR', color: '#76c77a' },
  { key: 'ampar', label: 'AMPAR', color: '#49c96d' },
  { key: 'nmdar', label: 'NMDAR', color: '#8d5ae8' },
  { key: 'psd95', label: 'PSD95', color: '#32b7ff' },
  { key: 'gkap', label: 'GKAP', color: '#bf9468' },
  { key: 'shank', label: 'SHANK', color: '#ef98cb' },
  { key: 'neurexin', label: 'Neurexin', color: '#23282f' },
  { key: 'neuroligin', label: 'Neuroligin', color: '#f0d51d' },
  { key: 'lrrtm2', label: 'LRRTM2', color: '#ef8620' }
];

export const MODULE_LAYOUT = {
  cut: { x: -12.6, label: 'Corte coronal', framed: false, phaseShift: 0 },
  full: { x: 12.6, label: 'Moleculas completas', framed: false, phaseShift: 0.05 }
};

export const VIEW_COPY = {
  both: {
    title: 'Ambas vistas',
    text: 'Comparacion lado a lado'
  },
  cut: {
    title: 'Corte coronal',
    text: 'Interior de la nanocolumna'
  },
  full: {
    title: 'Vista completa',
    text: 'Moleculas completas'
  }
};

export const CAMERA_PRESETS = {
  overview: { y: -0.5, radiusBoth: 42, radiusSolo: 32 },
  nanocolumn: { y: 1.2, radiusBoth: 26, radiusSolo: 16 },
  presynaptic: { y: 3.8, radiusBoth: 26, radiusSolo: 16 },
  postsynaptic: { y: -3.2, radiusBoth: 28, radiusSolo: 18 },
  panel: { y: 0.2, radiusBoth: 28, radiusSolo: 24 }
};

export const UI_DEFAULTS = {
  exposure: 0.46,
  ambient: 0.55,
  pixelRatioCap: 1.55
};
