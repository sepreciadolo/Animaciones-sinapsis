export const ENDOCYTOSIS_LAYOUT = [
  {
    id: 'clathrin-mediated',
    x: -16,
    title: 'Clatrina (CME)',
    caption: 'segundos',
    budRadius: 2.1,
    neckRadius: 0.34,
    neckLength: 0.9,
    depthScale: 0.98,
    hasCoat: true,
    detachedOffset: 0
  },
  {
    id: 'kiss-and-run',
    x: -5.2,
    title: 'Kiss-and-run',
    caption: 'aprox. 1 segundo',
    budRadius: 1.22,
    neckRadius: 0.16,
    neckLength: 0.42,
    depthScale: 0.96,
    hasCoat: false,
    detachedOffset: -2.2
  },
  {
    id: 'ultrafast',
    x: 5.2,
    title: 'Ultrarrapida',
    caption: '50-100 ms',
    budRadius: 1.7,
    neckRadius: 0.28,
    neckLength: 0.72,
    depthScale: 1.0,
    hasCoat: false,
    detachedOffset: 0
  },
  {
    id: 'bulk',
    x: 16,
    title: 'Bulk',
    caption: 'alta estimulacion',
    budRadius: 2.75,
    neckRadius: 0.54,
    neckLength: 1.1,
    depthScale: 1.08,
    hasCoat: false,
    detachedOffset: 0
  }
];

export const ACTIVE_ZONE_CYCLE_LAYOUT = [
  { id: 'primed', x: -10.5, title: 'Primed', calciumCount: 0, poreOpen: 0, releaseCount: 0, assemblyTightness: 0.32 },
  { id: 'triggered', x: 0, title: 'Triggered', calciumCount: 18, poreOpen: 0.18, releaseCount: 0, assemblyTightness: 0.68 },
  { id: 'fusion', x: 10.5, title: 'Fusion', calciumCount: 8, poreOpen: 0.92, releaseCount: 16, assemblyTightness: 1.0 }
];

export const LLPS_CLUSTER_LAYOUT = {
  vesiclePositions: [
    [-2.2, 1.2, -1.0], [-1.1, 1.35, -0.45], [0.2, 1.42, -0.15], [1.4, 1.32, 0.25], [2.4, 1.08, 0.75],
    [-2.35, 0.15, -0.85], [-1.25, 0.25, -0.35], [0.0, 0.32, 0.0], [1.12, 0.18, 0.42], [2.15, 0.08, 0.88],
    [-1.9, -0.9, -0.72], [-0.78, -0.74, -0.28], [0.46, -0.68, 0.06], [1.6, -0.82, 0.48]
  ],
  accessoryDroplets: [
    { x: 3.3, y: -0.45, z: 1.2, radius: 1.0 },
    { x: 2.7, y: 1.55, z: -1.25, radius: 0.82 }
  ]
};

export const CLEFT_VARIANT_LAYOUT = [
  { id: 'nlgn1-nrxn-plus', x: -11.5, title: 'NLGN1 + NRXN(+S4)', bridge: 'neuroligin' },
  { id: 'lrrtm2-nrxn-minus', x: 0, title: 'LRRTM2 + NRXN(-S4)', bridge: 'lrrtm2' },
  { id: 'cbln1-glud1', x: 11.5, title: 'Cbln1 + GluD1', bridge: 'cbln1-glud1' }
];

export const POSTSYNAPTIC_EXTENDED_LAYOUT = {
  excitatoryX: -7.2,
  inhibitoryX: 8.2,
  amparX: [-1.6, 1.6],
  nmdarX: [0],
  gabaarX: [-1.2, 1.2],
  homerNodes: [-2.4, -0.8, 0.8, 2.4],
  camkiiNodes: [-2.1, 0.0, 2.1]
};
