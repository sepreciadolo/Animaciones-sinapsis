const fs = require('fs');
const path = require('path');

const ASSET_SCHEMA_VERSION = 1;
const ASSET_SOURCE_TYPES = new Set(['phase-object', 'layer', 'legacy-reference', 'manual']);

function nowIso() {
  return new Date().toISOString();
}

function normalizeText(value, fallback = '') {
  const text = String(value || '').trim();
  return text || fallback;
}

function normalizeNumber(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function normalizeVec3(value, fallback = { x: 0, y: 0, z: 0 }) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    x: normalizeNumber(source.x, fallback.x),
    y: normalizeNumber(source.y, fallback.y),
    z: normalizeNumber(source.z, fallback.z)
  };
}

function normalizeTransform(value) {
  const source = value && typeof value === 'object' ? value : {};
  return {
    position: normalizeVec3(source.position, { x: 0, y: 0, z: 0 }),
    rotation: normalizeVec3(source.rotation, { x: 0, y: 0, z: 0 }),
    scale: normalizeVec3(source.scale, { x: 1, y: 1, z: 1 })
  };
}

function makeAssetId() {
  return `asset-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function normalizeAssetId(assetId) {
  return normalizeText(assetId, '').replace(/\s+/g, '-').toLowerCase();
}

function getAssetsRoot(userDataPath) {
  if (typeof userDataPath !== 'string' || !userDataPath.trim()) {
    throw new Error('userDataPath invalido para assets.');
  }
  return path.join(userDataPath, 'assets', 'items');
}

function getAssetFilePath(userDataPath, assetId) {
  const normalizedId = normalizeAssetId(assetId);
  if (!normalizedId) {
    throw new Error('assetId invalido.');
  }
  return path.join(getAssetsRoot(userDataPath), `${normalizedId}.json`);
}

function normalizeAssetDocument(assetInput = {}, options = {}) {
  const source = assetInput && typeof assetInput === 'object' ? assetInput : {};
  const now = nowIso();
  const metaSource = source.meta && typeof source.meta === 'object' ? source.meta : {};
  const createdAt = normalizeText(metaSource.createdAt, now);
  const updatedAt = now;
  const displayName = normalizeText(metaSource.displayName, normalizeText(source.displayName, 'Asset'));
  const clinicalName = normalizeText(metaSource.clinicalName, normalizeText(source.clinicalName, displayName));
  const category = normalizeText(metaSource.category, normalizeText(source.category, 'other'));
  const tagsSource = Array.isArray(metaSource.tags) ? metaSource.tags : (Array.isArray(source.tags) ? source.tags : []);
  const tags = tagsSource.map((tag) => normalizeText(tag)).filter(Boolean);

  const sourceInput = source.source && typeof source.source === 'object' ? source.source : {};
  const sourceType = ['phase-object', 'layer', 'legacy-reference', 'manual'].includes(sourceInput.type)
    ? sourceInput.type
    : 'manual';

  const thumbnailInput = source.thumbnail && typeof source.thumbnail === 'object' ? source.thumbnail : null;

  return {
    schemaVersion: ASSET_SCHEMA_VERSION,
    assetId: normalizeAssetId(source.assetId) || makeAssetId(),
    meta: {
      displayName,
      clinicalName,
      category,
      tags,
      createdAt,
      updatedAt
    },
    source: {
      type: sourceType,
      phaseKey: normalizeText(sourceInput.phaseKey, '') || null,
      objectId: normalizeText(sourceInput.objectId, '') || null,
      layerKey: normalizeText(sourceInput.layerKey, '') || null,
      elementId: normalizeText(sourceInput.elementId, '') || null,
      elementFile: normalizeText(sourceInput.elementFile, '') || null
    },
    defaultTransform: normalizeTransform(source.defaultTransform),
    pivot: normalizeVec3(source.pivot, { x: 0, y: 0, z: 0 }),
    thumbnail: thumbnailInput ? {
      thumbnailPath: normalizeText(thumbnailInput.thumbnailPath, '') || null,
      width: normalizeNumber(thumbnailInput.width, 0),
      height: normalizeNumber(thumbnailInput.height, 0),
      updatedAt: normalizeText(thumbnailInput.updatedAt, now)
    } : null
  };
}

function isFiniteNumber(value) {
  return Number.isFinite(Number(value));
}

function validateVec3(value, label, issues) {
  if (!value || typeof value !== 'object') {
    issues.push(`${label} debe ser vector XYZ.`);
    return;
  }
  ['x', 'y', 'z'].forEach((axis) => {
    if (!isFiniteNumber(value[axis])) {
      issues.push(`${label}.${axis} debe ser numero.`);
    }
  });
}

function validateAssetDocument(assetDocument, options = {}) {
  const strictSource = options.strictSource !== false;
  const issues = [];
  if (!assetDocument || typeof assetDocument !== 'object') {
    return ['Asset invalido: documento vacio.'];
  }

  if (Number(assetDocument.schemaVersion) !== ASSET_SCHEMA_VERSION) {
    issues.push(`schemaVersion invalido (esperado ${ASSET_SCHEMA_VERSION}).`);
  }

  if (!normalizeAssetId(assetDocument.assetId)) {
    issues.push('assetId es requerido.');
  }

  const meta = assetDocument.meta && typeof assetDocument.meta === 'object' ? assetDocument.meta : null;
  if (!meta) {
    issues.push('meta es requerido.');
  } else {
    if (!normalizeText(meta.displayName)) issues.push('meta.displayName es requerido.');
    if (!normalizeText(meta.clinicalName)) issues.push('meta.clinicalName es requerido.');
    if (!normalizeText(meta.category)) issues.push('meta.category es requerido.');
    if (!Array.isArray(meta.tags)) {
      issues.push('meta.tags debe ser arreglo.');
    } else if (meta.tags.some((tag) => !normalizeText(tag))) {
      issues.push('meta.tags contiene valores vacios.');
    }
  }

  const source = assetDocument.source && typeof assetDocument.source === 'object' ? assetDocument.source : null;
  if (!source) {
    issues.push('source es requerido.');
  } else {
    if (!ASSET_SOURCE_TYPES.has(source.type)) {
      issues.push('source.type no soportado.');
    }
    if (strictSource && source.type === 'phase-object' && !normalizeText(source.objectId)) {
      issues.push('source.objectId es requerido para phase-object.');
    }
  }

  const transform = assetDocument.defaultTransform && typeof assetDocument.defaultTransform === 'object'
    ? assetDocument.defaultTransform
    : null;
  if (!transform) {
    issues.push('defaultTransform es requerido.');
  } else {
    validateVec3(transform.position, 'defaultTransform.position', issues);
    validateVec3(transform.rotation, 'defaultTransform.rotation', issues);
    validateVec3(transform.scale, 'defaultTransform.scale', issues);
    if (isFiniteNumber(transform.scale?.x) && Number(transform.scale.x) <= 0) {
      issues.push('defaultTransform.scale.x debe ser mayor que 0.');
    }
    if (isFiniteNumber(transform.scale?.y) && Number(transform.scale.y) <= 0) {
      issues.push('defaultTransform.scale.y debe ser mayor que 0.');
    }
    if (isFiniteNumber(transform.scale?.z) && Number(transform.scale.z) <= 0) {
      issues.push('defaultTransform.scale.z debe ser mayor que 0.');
    }
  }

  validateVec3(assetDocument.pivot, 'pivot', issues);

  if (assetDocument.thumbnail !== null && assetDocument.thumbnail !== undefined) {
    const thumbnail = assetDocument.thumbnail;
    if (!thumbnail || typeof thumbnail !== 'object') {
      issues.push('thumbnail invalido.');
    } else {
      if (thumbnail.thumbnailPath !== null && typeof thumbnail.thumbnailPath !== 'string') {
        issues.push('thumbnail.thumbnailPath debe ser string o null.');
      }
      if (!isFiniteNumber(thumbnail.width) || Number(thumbnail.width) < 0) {
        issues.push('thumbnail.width invalido.');
      }
      if (!isFiniteNumber(thumbnail.height) || Number(thumbnail.height) < 0) {
        issues.push('thumbnail.height invalido.');
      }
    }
  }

  return issues;
}

async function saveAsset(assetDocument, options = {}) {
  const userDataPath = options.userDataPath;
  const normalized = normalizeAssetDocument(assetDocument, options);
  const validationIssues = validateAssetDocument(normalized, {
    strictSource: options.strictSource === true
  });
  if (validationIssues.length) {
    throw new Error(`Asset invalido: ${validationIssues.join(' | ')}`);
  }
  const targetPath = getAssetFilePath(userDataPath, normalized.assetId);
  await fs.promises.mkdir(path.dirname(targetPath), { recursive: true });
  await fs.promises.writeFile(targetPath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
  return {
    asset: normalized,
    filePath: targetPath
  };
}

async function loadAsset(assetId, options = {}) {
  const userDataPath = options.userDataPath;
  const targetPath = getAssetFilePath(userDataPath, assetId);
  const raw = await fs.promises.readFile(targetPath, 'utf8');
  const parsed = JSON.parse(raw);
  const normalized = normalizeAssetDocument(parsed);
  const validationIssues = validateAssetDocument(normalized, { strictSource: false });
  if (validationIssues.length) {
    throw new Error(`Asset corrupto (${assetId}): ${validationIssues.join(' | ')}`);
  }
  return normalized;
}

async function updateAsset(assetId, patch = {}, options = {}) {
  const current = await loadAsset(assetId, options);
  const next = {
    ...current,
    ...patch,
    meta: {
      ...current.meta,
      ...(patch.meta && typeof patch.meta === 'object' ? patch.meta : {}),
      updatedAt: nowIso()
    },
    source: {
      ...current.source,
      ...(patch.source && typeof patch.source === 'object' ? patch.source : {})
    },
    defaultTransform: patch.defaultTransform || current.defaultTransform,
    pivot: patch.pivot || current.pivot,
    thumbnail: patch.thumbnail === undefined ? current.thumbnail : patch.thumbnail
  };
  return saveAsset(next, options);
}

async function deleteAsset(assetId, options = {}) {
  const userDataPath = options.userDataPath;
  const targetPath = getAssetFilePath(userDataPath, assetId);
  if (!fs.existsSync(targetPath)) {
    return { removed: false };
  }
  await fs.promises.unlink(targetPath);
  return { removed: true };
}

async function listAssetIds(options = {}) {
  const userDataPath = options.userDataPath;
  const root = getAssetsRoot(userDataPath);
  if (!fs.existsSync(root)) return [];
  const entries = await fs.promises.readdir(root, { withFileTypes: true });
  return entries
    .filter((entry) => entry.isFile() && entry.name.toLowerCase().endsWith('.json'))
    .map((entry) => entry.name.replace(/\.json$/i, ''));
}

module.exports = {
  saveAsset,
  loadAsset,
  updateAsset,
  deleteAsset,
  listAssetIds,
  normalizeAssetDocument,
  validateAssetDocument,
  getAssetsRoot,
  getAssetFilePath
};
