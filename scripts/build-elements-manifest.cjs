const fs = require('fs');
const path = require('path');

const projectRoot = path.resolve(__dirname, '..');
const elementsDir = path.join(projectRoot, 'sinapsis-modules', 'elements');
const outputFile = path.join(projectRoot, 'sinapsis-modules', 'data', 'elements-manifest.js');

const categoryDefaults = {
  base: ['estructura', 'referencia', 'arquitectura'],
  vesicle: ['vesicula', 'trafico', 'neurotransmision'],
  presynaptic: ['presinapsis', 'zona activa', 'liberacion'],
  receptors: ['receptor', 'postsinapsis', 'canal ionico'],
  scaffolds: ['andamiaje', 'densidad postsinaptica', 'ensamblaje'],
  adhesion: ['adhesion', 'hendidura sinaptica', 'transinaptico'],
  cell: ['neurona', 'citoplasma', 'plasticidad'],
  other: ['auxiliar']
};

const overrides = {
  ampar: {
    category: 'receptors',
    clinicalName: 'Receptor AMPA (GluA)',
    tags: ['ampar', 'glua', 'glutamato', 'ionotropico', 'excitatorio']
  },
  background: {
    category: 'base',
    clinicalName: 'Atmosfera de escena',
    searchable: false,
    tags: ['fondo', 'iluminacion', 'entorno']
  },
  bassoon: {
    category: 'presynaptic',
    clinicalName: 'Bassoon (zona activa)',
    tags: ['bassoon', 'zona activa', 'anclaje vesicular']
  },
  cav: {
    category: 'presynaptic',
    clinicalName: 'Canal de calcio CaV2',
    tags: ['cav', 'calcio', 'canal voltaje', 'entrada de calcio']
  },
  elks: {
    category: 'presynaptic',
    clinicalName: 'ELKS / ERC (matriz activa)',
    tags: ['elks', 'erc', 'citomatriz', 'zona activa']
  },
  'fusion-machinery': {
    key: 'fusionMachinery',
    layerKeys: ['fusionMachinery'],
    category: 'presynaptic',
    clinicalName: 'Maquinaria de fusion SNARE',
    tags: ['snare', 'fusion', 'syntaxin', 'snap25', 'exocitosis']
  },
  gkap: {
    category: 'scaffolds',
    clinicalName: 'GKAP / DLGAP',
    tags: ['gkap', 'dlgap', 'psd', 'andamiaje']
  },
  guides: {
    category: 'base',
    clinicalName: 'Guias anatomicas',
    searchable: false,
    tags: ['guias', 'referencia', 'compartimentos']
  },
  lar: {
    category: 'presynaptic',
    clinicalName: 'LAR-RPTP (fosfatasa de adhesion)',
    tags: ['lar', 'rptp', 'adhesion', 'organizacion sinaptica']
  },
  'liprin-alpha': {
    key: 'liprinAlpha',
    layerKeys: ['liprinAlpha'],
    category: 'presynaptic',
    clinicalName: 'Liprin-alpha',
    tags: ['liprin', 'zona activa', 'ensamblaje']
  },
  lrrtm2: {
    category: 'adhesion',
    clinicalName: 'LRRTM2 (adhesion excitatoria)',
    tags: ['lrrtm2', 'adhesion', 'sinaptogenesis', 'glutamatergico']
  },
  membrane: {
    key: 'membranes',
    layerKeys: ['membranes', 'membrane'],
    category: 'base',
    clinicalName: 'Bicapas pre y postsinapticas',
    tags: ['membrana', 'bicapa', 'lipidos', 'plasma']
  },
  munc13: {
    category: 'presynaptic',
    clinicalName: 'Munc13 (priming vesicular)',
    tags: ['munc13', 'priming', 'vesicula', 'liberacion']
  },
  neurexin: {
    category: 'adhesion',
    clinicalName: 'Neurexina',
    tags: ['neurexina', 'adhesion', 'transinaptico', 'presinaptico']
  },
  neuroligin: {
    category: 'adhesion',
    clinicalName: 'Neuroligina',
    tags: ['neuroligina', 'adhesion', 'transinaptico', 'postsinaptico']
  },
  neurotransmitters: {
    key: 'vesicleCore',
    layerKeys: ['vesicleCore', 'neurotransmitters'],
    category: 'vesicle',
    clinicalName: 'Contenido vesicular (glutamato/ATP)',
    tags: ['vesicula', 'glutamato', 'atp', 'lumen vesicular']
  },
  nmdar: {
    category: 'receptors',
    clinicalName: 'Receptor NMDA (GluN)',
    tags: ['nmdar', 'glun', 'glutamato', 'calcio', 'ionotropico']
  },
  piccolo: {
    category: 'presynaptic',
    clinicalName: 'Piccolo (zona activa)',
    tags: ['piccolo', 'zona activa', 'exocitosis']
  },
  psd95: {
    category: 'scaffolds',
    clinicalName: 'PSD-95 (DLG4)',
    tags: ['psd95', 'dlg4', 'andamiaje', 'postsinaptico']
  },
  regions: {
    category: 'base',
    clinicalName: 'Regiones de referencia',
    searchable: false,
    tags: ['regiones', 'zonas', 'anatomia']
  },
  rim: {
    category: 'presynaptic',
    clinicalName: 'RIM (Rab3-interacting molecule)',
    tags: ['rim', 'rab3', 'zona activa', 'vesiculas']
  },
  'rim-bp': {
    key: 'rimbp',
    layerKeys: ['rimbp', 'rimBp'],
    category: 'presynaptic',
    clinicalName: 'RIM-BP (andamiaje CaV-RIM)',
    tags: ['rimbp', 'rim-bp', 'calcio', 'zona activa']
  },
  shank: {
    category: 'scaffolds',
    clinicalName: 'SHANK',
    tags: ['shank', 'andamiaje', 'postsinaptico', 'psd']
  },
  vesicle: {
    category: 'vesicle',
    clinicalName: 'Vesicula sinaptica',
    tags: ['vesicula', 'sinaptica', 'exocitosis', 'endocitosis']
  }
};

function toCamelCase(input) {
  return String(input || '')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part, index) => (index === 0 ? part.toLowerCase() : `${part.charAt(0).toUpperCase()}${part.slice(1).toLowerCase()}`))
    .join('');
}

function toDisplayName(input) {
  return String(input || '')
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) => `${part.charAt(0).toUpperCase()}${part.slice(1).toLowerCase()}`)
    .join(' ');
}

function dedupe(values) {
  const seen = new Set();
  const result = [];
  values.forEach((value) => {
    const raw = String(value || '').trim();
    if (!raw) return;
    const key = raw.toLowerCase();
    if (seen.has(key)) return;
    seen.add(key);
    result.push(raw);
  });
  return result;
}

function inferCategory(baseName) {
  if (baseName.includes('vesicle') || baseName.includes('neurotransmitter')) return 'vesicle';
  if (baseName.includes('membrane') || baseName.includes('guide') || baseName.includes('region') || baseName.includes('background')) return 'base';
  if (baseName.includes('neurexin') || baseName.includes('neuroligin') || baseName.includes('lrrtm')) return 'adhesion';
  if (baseName.includes('ampar') || baseName.includes('nmdar') || baseName.includes('receptor')) return 'receptors';
  if (baseName.includes('psd') || baseName.includes('gkap') || baseName.includes('shank')) return 'scaffolds';
  if (baseName.includes('munc') || baseName.includes('rim') || baseName.includes('bassoon') || baseName.includes('piccolo') || baseName.includes('elks') || baseName.includes('cav') || baseName.includes('liprin') || baseName.includes('fusion') || baseName.includes('lar')) return 'presynaptic';
  return 'other';
}

function buildManifestEntry(fileName) {
  const baseName = fileName.replace(/\.js$/i, '');
  const override = overrides[baseName] || {};
  const category = override.category || inferCategory(baseName);
  const key = override.key || toCamelCase(baseName);
  const layerKeys = dedupe([key, ...(override.layerKeys || []), baseName]);
  const tags = dedupe([
    ...(override.tags || []),
    ...(categoryDefaults[category] || []),
    baseName,
    baseName.replace(/[-_]+/g, ' ')
  ]);

  return {
    id: baseName,
    key,
    file: fileName,
    layerKeys,
    category,
    clinicalName: override.clinicalName || toDisplayName(baseName),
    tags,
    searchable: override.searchable !== false
  };
}

function buildOutput(entries) {
  const body = JSON.stringify(entries, null, 2);
  return `export const ELEMENTS_MANIFEST = ${body};

const ELEMENTS_MANIFEST_INDEX = Object.create(null);

for (const entry of ELEMENTS_MANIFEST) {
  const aliases = new Set([
    entry.id,
    entry.key,
    entry.file.replace(/\\.js$/i, ''),
    ...(entry.layerKeys || [])
  ]);

  for (const rawAlias of aliases) {
    const alias = String(rawAlias || '').trim().toLowerCase();
    if (!alias) continue;
    ELEMENTS_MANIFEST_INDEX[alias] = entry;
    ELEMENTS_MANIFEST_INDEX[alias.replace(/[-_\\s]+/g, '')] = entry;
  }
}

export function getElementManifestEntry(key) {
  const alias = String(key || '').trim().toLowerCase();
  if (!alias) return null;
  return (
    ELEMENTS_MANIFEST_INDEX[alias]
    || ELEMENTS_MANIFEST_INDEX[alias.replace(/[-_\\s]+/g, '')]
    || null
  );
}

export const ELEMENTS_MANIFEST_BY_KEY = ELEMENTS_MANIFEST_INDEX;
`;
}

function main() {
  const files = fs.readdirSync(elementsDir)
    .filter((name) => name.endsWith('.js'))
    .filter((name) => name !== 'index.js')
    .sort((left, right) => left.localeCompare(right, 'es'));

  const entries = files.map((fileName) => buildManifestEntry(fileName));
  const content = buildOutput(entries);
  fs.writeFileSync(outputFile, content, 'utf8');

  console.log(`Manifiesto generado con ${entries.length} elementos en ${outputFile}`);
}

main();
