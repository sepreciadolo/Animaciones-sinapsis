const fs = require('fs');
const path = require('path');
const { dialog } = require('electron');

const EXPORT_PRESETS = {
  'clase-limpia': {
    id: 'clase-limpia',
    name: 'Clase limpia',
    description: 'Vista limpia para diapositivas o clase.',
    width: 1920,
    height: 1080,
    transparent: false,
    preserveViewAppearance: true,
    useCurrentCamera: true,
    pixelRatio: 1,
    captureScale: 1,
    hideUi: true,
    padding: 0
  },
  'detalle-coronal': {
    id: 'detalle-coronal',
    name: 'Detalle coronal',
    description: 'Corte coronal en alta resolucion para detalle.',
    width: 2048,
    height: 1152,
    transparent: false,
    preserveViewAppearance: true,
    useCurrentCamera: true,
    pixelRatio: 1,
    captureScale: 1,
    hideUi: true,
    padding: 0.04
  },
  'elemento-seleccionado': {
    id: 'elemento-seleccionado',
    name: 'Elemento seleccionado',
    description: 'Salida cuadrada con transparencia para recortes.',
    width: 1400,
    height: 1400,
    transparent: true,
    preserveViewAppearance: true,
    useCurrentCamera: true,
    pixelRatio: 1,
    captureScale: 1,
    hideUi: true,
    padding: 0.1
  }
};

function sanitizeFileName(name) {
  return String(name || '')
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\s+/g, ' ')
    .trim();
}

function ensurePngExtension(filePath) {
  if (String(filePath).toLowerCase().endsWith('.png')) {
    return filePath;
  }
  return `${filePath}.png`;
}

function parsePngDataUrl(pngDataUrl) {
  if (typeof pngDataUrl !== 'string' || !pngDataUrl.startsWith('data:image/png;base64,')) {
    throw new Error('PNG invalido: se esperaba data URL base64.');
  }
  const base64 = pngDataUrl.slice('data:image/png;base64,'.length);
  return Buffer.from(base64, 'base64');
}

function getExportPreset(presetId) {
  if (typeof presetId === 'string' && EXPORT_PRESETS[presetId]) {
    return EXPORT_PRESETS[presetId];
  }
  return EXPORT_PRESETS['clase-limpia'];
}

function listExportPresets() {
  return Object.values(EXPORT_PRESETS);
}

async function resolveExportPath(options = {}) {
  const requestedPath = typeof options.filePath === 'string' && options.filePath.trim()
    ? path.resolve(options.filePath)
    : '';

  if (requestedPath) {
    return ensurePngExtension(requestedPath);
  }

  const suggestedName = sanitizeFileName(options.defaultName || 'sinapsis-export');
  const dialogResult = await dialog.showSaveDialog({
    title: options.title || 'Exportar PNG',
    defaultPath: `${suggestedName || 'sinapsis-export'}.png`,
    filters: [{ name: 'PNG', extensions: ['png'] }]
  });

  if (!dialogResult.filePath) {
    return '';
  }
  return ensurePngExtension(dialogResult.filePath);
}

async function exportCurrentViewToPng(options = {}) {
  const targetPath = await resolveExportPath(options);
  if (!targetPath) {
    return { canceled: true };
  }

  const pngBuffer = parsePngDataUrl(options.pngDataUrl);
  await fs.promises.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.promises.writeFile(targetPath, pngBuffer);

  return {
    canceled: false,
    filePath: targetPath,
    bytesWritten: pngBuffer.length,
    width: Number(options.width || 0),
    height: Number(options.height || 0),
    transparent: options.transparent === true
  };
}

async function exportTransparentViewToPng(options = {}) {
  return exportCurrentViewToPng({
    ...options,
    transparent: true,
    title: options.title || 'Exportar PNG transparente'
  });
}

module.exports = {
  exportCurrentViewToPng,
  exportTransparentViewToPng,
  getExportPreset,
  listExportPresets,
  parsePngDataUrl
};
