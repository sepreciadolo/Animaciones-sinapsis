const fs = require('fs');
const path = require('path');
const {
  deleteAsset,
  getAssetFilePath,
  listAssetIds,
  loadAsset,
  normalizeAssetDocument,
  saveAsset,
  updateAsset,
  validateAssetDocument
} = require('./assetStorage.cjs');
const {
  captureAssetThumbnail,
  deleteAssetThumbnail,
  getAssetThumbnail
} = require('../export/thumbnailService.cjs');

const LIBRARY_SCHEMA_VERSION = 1;
const ASSET_EXPORT_FORMAT = 'sinapsis-asset-export';

function nowIso() {
  return new Date().toISOString();
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function normalizeAssetId(value) {
  return String(value || '').trim().toLowerCase();
}

function extractVariantParentId(asset) {
  const tags = Array.isArray(asset?.meta?.tags) ? asset.meta.tags : [];
  const variantTag = tags.find((tag) => String(tag || '').startsWith('variant-of:'));
  if (!variantTag) return '';
  return String(variantTag).slice('variant-of:'.length).trim();
}

function evaluateAssetHealth(asset, options = {}) {
  const issues = [];
  if (!asset || typeof asset !== 'object') {
    return { status: 'degraded', issues: ['Documento de asset invalido.'], variantOf: '' };
  }

  const sourceType = String(asset?.source?.type || 'manual');
  const sourceObjectId = String(asset?.source?.objectId || '').trim();
  const sourcePhaseKey = String(asset?.source?.phaseKey || '').trim();

  if (sourceType === 'phase-object' && !sourceObjectId) {
    issues.push('Sin source.objectId para reconstruccion en viewport.');
  }
  if (sourceType === 'phase-object' && !sourcePhaseKey) {
    issues.push('Sin source.phaseKey para fase de origen.');
  }
  ['x', 'y', 'z'].forEach((axis) => {
    const scaleValue = Number(asset?.defaultTransform?.scale?.[axis] ?? 1);
    if (!Number.isFinite(scaleValue) || scaleValue <= 0) {
      issues.push(`Escala por defecto invalida en eje ${axis.toUpperCase()}.`);
    }
  });

  if (options.thumbnailMissing) {
    issues.push('Miniatura faltante o no accesible.');
  }

  return {
    status: issues.length ? 'degraded' : 'ok',
    issues,
    variantOf: extractVariantParentId(asset)
  };
}

async function enrichAssetForUi(asset, options = {}) {
  const userDataPath = options.userDataPath;
  const includeThumbnailDataUrl = Boolean(options.includeThumbnailDataUrl);

  const thumbnail = await getAssetThumbnail(asset.assetId, {
    userDataPath,
    includeDataUrl: includeThumbnailDataUrl
  }).catch(() => null);

  const thumbnailMissing = Boolean(
    asset?.thumbnail?.thumbnailPath
    && (!thumbnail || !thumbnail.thumbnailPath)
  );

  const health = evaluateAssetHealth(asset, { thumbnailMissing });
  const enriched = {
    ...asset,
    thumbnail: asset.thumbnail
      ? {
        ...asset.thumbnail,
        thumbnailPath: thumbnail?.thumbnailPath || asset.thumbnail.thumbnailPath || null
      }
      : (thumbnail ? {
        thumbnailPath: thumbnail.thumbnailPath,
        width: 0,
        height: 0,
        updatedAt: nowIso()
      } : null),
    thumbnailDataUrl: thumbnail?.thumbnailDataUrl || null,
    assetHealth: health
  };
  return enriched;
}

async function applyThumbnailCaptureBestEffort(asset, options = {}) {
  const userDataPath = options.userDataPath;
  const warnings = [];
  let nextAsset = asset;
  const dataUrl = typeof options.thumbnailDataUrl === 'string' ? options.thumbnailDataUrl.trim() : '';
  if (!dataUrl) {
    return { asset: nextAsset, warnings };
  }

  try {
    const thumbnail = await captureAssetThumbnail(nextAsset.assetId, {
      userDataPath,
      pngDataUrl: dataUrl
    });
    const updated = await updateAsset(nextAsset.assetId, {
      thumbnail: {
        thumbnailPath: thumbnail.thumbnailPath,
        width: Number(options.thumbnailWidth || 0),
        height: Number(options.thumbnailHeight || 0),
        updatedAt: nowIso()
      }
    }, { userDataPath });
    nextAsset = updated.asset;
  } catch (error) {
    warnings.push(`No se pudo capturar miniatura de ${nextAsset.assetId}.`);
  }

  return {
    asset: nextAsset,
    warnings
  };
}

async function ensureUniqueImportedAssetId(asset, options = {}) {
  const userDataPath = options.userDataPath;
  const baseId = normalizeAssetId(asset?.assetId || '') || `asset-importado-${Date.now().toString(36)}`;
  let candidate = baseId;
  let suffix = 1;
  while (fs.existsSync(getAssetFilePath(userDataPath, candidate))) {
    candidate = `${baseId}-${suffix}`;
    suffix += 1;
  }
  if (candidate === asset.assetId) return asset;
  return {
    ...asset,
    assetId: candidate,
    meta: {
      ...asset.meta,
      updatedAt: nowIso()
    }
  };
}

function toPortableExportPayload(asset, thumbnailDataUrl = null) {
  return {
    format: ASSET_EXPORT_FORMAT,
    schemaVersion: LIBRARY_SCHEMA_VERSION,
    exportedAt: nowIso(),
    asset,
    thumbnailDataUrl: thumbnailDataUrl || null
  };
}

function parseImportedAssetPayload(input) {
  if (!input || typeof input !== 'object') {
    throw new Error('Archivo de asset invalido: no es JSON objeto.');
  }
  if (input.format === ASSET_EXPORT_FORMAT && input.asset && typeof input.asset === 'object') {
    return {
      asset: input.asset,
      thumbnailDataUrl: typeof input.thumbnailDataUrl === 'string' ? input.thumbnailDataUrl : ''
    };
  }
  return {
    asset: input,
    thumbnailDataUrl: ''
  };
}

function getLibraryIndexPath(userDataPath) {
  if (typeof userDataPath !== 'string' || !userDataPath.trim()) {
    throw new Error('userDataPath invalido para indice de assets.');
  }
  return path.join(userDataPath, 'assets', 'library-index.json');
}

async function readLibraryIndex(userDataPath) {
  const indexPath = getLibraryIndexPath(userDataPath);
  if (!fs.existsSync(indexPath)) {
    return {
      schemaVersion: LIBRARY_SCHEMA_VERSION,
      updatedAt: nowIso(),
      items: []
    };
  }

  try {
    const raw = await fs.promises.readFile(indexPath, 'utf8');
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.items)) {
      return {
        schemaVersion: LIBRARY_SCHEMA_VERSION,
        updatedAt: nowIso(),
        items: []
      };
    }
    return {
      schemaVersion: LIBRARY_SCHEMA_VERSION,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : nowIso(),
      items: parsed.items.filter((item) => item && typeof item === 'object')
    };
  } catch (error) {
    return {
      schemaVersion: LIBRARY_SCHEMA_VERSION,
      updatedAt: nowIso(),
      items: []
    };
  }
}

async function writeLibraryIndex(userDataPath, indexData) {
  const indexPath = getLibraryIndexPath(userDataPath);
  await fs.promises.mkdir(path.dirname(indexPath), { recursive: true });
  const normalized = {
    schemaVersion: LIBRARY_SCHEMA_VERSION,
    updatedAt: nowIso(),
    items: Array.isArray(indexData.items) ? indexData.items : []
  };
  await fs.promises.writeFile(indexPath, `${JSON.stringify(normalized, null, 2)}\n`, 'utf8');
  return normalized;
}

function toLibraryItem(asset) {
  return {
    assetId: asset.assetId,
    displayName: asset.meta.displayName,
    clinicalName: asset.meta.clinicalName,
    category: asset.meta.category,
    tags: Array.isArray(asset.meta.tags) ? asset.meta.tags : [],
    updatedAt: asset.meta.updatedAt,
    thumbnailPath: asset.thumbnail?.thumbnailPath || null
  };
}

async function upsertIndexItem(userDataPath, asset) {
  const current = await readLibraryIndex(userDataPath);
  const nextItem = toLibraryItem(asset);
  const remaining = current.items.filter((item) => item.assetId !== nextItem.assetId);
  const nextIndex = {
    ...current,
    items: [nextItem, ...remaining]
  };
  return writeLibraryIndex(userDataPath, nextIndex);
}

async function removeIndexItem(userDataPath, assetId) {
  const current = await readLibraryIndex(userDataPath);
  const nextIndex = {
    ...current,
    items: current.items.filter((item) => item.assetId !== assetId)
  };
  return writeLibraryIndex(userDataPath, nextIndex);
}

async function saveAssetEntry(assetDocument, options = {}) {
  const userDataPath = options.userDataPath;
  const warnings = [];
  const normalizedDraft = normalizeAssetDocument(assetDocument || {});
  const issues = validateAssetDocument(normalizedDraft, { strictSource: true });
  if (issues.length) {
    throw new Error(`Asset invalido: ${issues.join(' | ')}`);
  }

  const saveResult = await saveAsset(normalizedDraft, {
    userDataPath,
    strictSource: true
  });
  const thumbResult = await applyThumbnailCaptureBestEffort(saveResult.asset, {
    userDataPath,
    thumbnailDataUrl: options.thumbnailDataUrl,
    thumbnailWidth: options.thumbnailWidth,
    thumbnailHeight: options.thumbnailHeight
  });
  warnings.push(...thumbResult.warnings);

  await upsertIndexItem(userDataPath, thumbResult.asset);
  const enriched = await enrichAssetForUi(thumbResult.asset, {
    userDataPath,
    includeThumbnailDataUrl: Boolean(options.includeThumbnailDataUrl)
  });
  return {
    asset: enriched,
    warnings
  };
}

async function loadAssetEntry(assetId, options = {}) {
  const userDataPath = options.userDataPath;
  const asset = await loadAsset(assetId, { userDataPath });
  return enrichAssetForUi(asset, {
    userDataPath,
    includeThumbnailDataUrl: Boolean(options.includeThumbnailDataUrl)
  });
}

async function listAssets(options = {}) {
  const userDataPath = options.userDataPath;
  const ids = await listAssetIds({ userDataPath });
  const items = [];
  const warnings = [];

  for (const assetId of ids) {
    try {
      const asset = await loadAsset(assetId, { userDataPath });
      const enriched = await enrichAssetForUi(asset, {
        userDataPath,
        includeThumbnailDataUrl: Boolean(options.includeThumbnailDataUrl)
      });
      if (enriched.assetHealth?.status === 'degraded') {
        const firstIssue = Array.isArray(enriched.assetHealth.issues) ? enriched.assetHealth.issues[0] : '';
        if (firstIssue) {
          warnings.push(`Asset degradado ${assetId}: ${firstIssue}`);
        }
      }
      items.push(enriched);
    } catch (error) {
      warnings.push(`Asset corrupto ignorado: ${assetId}`);
    }
  }

  const sorted = items.sort((left, right) => (right.meta.updatedAt || '').localeCompare(left.meta.updatedAt || ''));
  await writeLibraryIndex(userDataPath, {
    schemaVersion: LIBRARY_SCHEMA_VERSION,
    updatedAt: nowIso(),
    items: sorted.map(toLibraryItem)
  });
  return {
    items: sorted,
    warnings
  };
}

async function updateAssetEntry(assetId, patch, options = {}) {
  const userDataPath = options.userDataPath;
  const warnings = [];
  const updated = await updateAsset(assetId, patch || {}, { userDataPath });
  const thumbResult = await applyThumbnailCaptureBestEffort(updated.asset, {
    userDataPath,
    thumbnailDataUrl: options.thumbnailDataUrl,
    thumbnailWidth: options.thumbnailWidth,
    thumbnailHeight: options.thumbnailHeight
  });
  warnings.push(...thumbResult.warnings);

  await upsertIndexItem(userDataPath, thumbResult.asset);
  const enriched = await enrichAssetForUi(thumbResult.asset, {
    userDataPath,
    includeThumbnailDataUrl: Boolean(options.includeThumbnailDataUrl)
  });
  return {
    asset: enriched,
    warnings
  };
}

async function deleteAssetEntry(assetId, options = {}) {
  const userDataPath = options.userDataPath;
  const targetPath = getAssetFilePath(userDataPath, assetId);
  const exists = fs.existsSync(targetPath);
  await deleteAsset(assetId, { userDataPath });
  await deleteAssetThumbnail(assetId, { userDataPath }).catch(() => {});
  await removeIndexItem(userDataPath, assetId);
  return {
    removed: exists
  };
}

async function searchAssets(query = '', filters = {}, options = {}) {
  const listed = await listAssets({
    userDataPath: options.userDataPath,
    includeThumbnailDataUrl: Boolean(options.includeThumbnailDataUrl)
  });
  const normalizedQuery = normalizeText(query);
  const tagFilters = Array.isArray(filters.tags)
    ? filters.tags.map((tag) => normalizeText(tag)).filter(Boolean)
    : [];

  const filtered = listed.items.filter((asset) => {
    if (filters.category && filters.category !== 'all' && asset.meta.category !== filters.category) {
      return false;
    }

    if (tagFilters.length) {
      const assetTags = (Array.isArray(asset.meta.tags) ? asset.meta.tags : []).map((tag) => normalizeText(tag));
      const hasAllTags = tagFilters.every((tag) => assetTags.includes(tag));
      if (!hasAllTags) return false;
    }

    if (!normalizedQuery) return true;

    const haystack = normalizeText([
      asset.meta.displayName,
      asset.meta.clinicalName,
      asset.meta.category,
      ...(Array.isArray(asset.meta.tags) ? asset.meta.tags : [])
    ].join(' '));
    return haystack.includes(normalizedQuery);
  });

  return {
    items: filtered,
    warnings: listed.warnings
  };
}

async function exportAssetToFile(assetId, targetPath, options = {}) {
  const userDataPath = options.userDataPath;
  const resolvedAssetId = String(assetId || '').trim();
  const resolvedPath = typeof targetPath === 'string' ? path.resolve(targetPath) : '';
  if (!resolvedAssetId) {
    throw new Error('assetId invalido para exportar.');
  }
  if (!resolvedPath) {
    throw new Error('Ruta de exportacion invalida.');
  }

  const asset = await loadAsset(resolvedAssetId, { userDataPath });
  const thumbnail = await getAssetThumbnail(resolvedAssetId, {
    userDataPath,
    includeDataUrl: true
  }).catch(() => null);

  const payload = toPortableExportPayload(asset, thumbnail?.thumbnailDataUrl || null);
  await fs.promises.mkdir(path.dirname(resolvedPath), { recursive: true });
  await fs.promises.writeFile(resolvedPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');

  return {
    filePath: resolvedPath,
    assetId: resolvedAssetId,
    displayName: asset?.meta?.displayName || resolvedAssetId
  };
}

async function importAssetFromFile(sourcePath, options = {}) {
  const userDataPath = options.userDataPath;
  const resolvedPath = typeof sourcePath === 'string' ? path.resolve(sourcePath) : '';
  if (!resolvedPath) {
    throw new Error('Ruta de importacion invalida.');
  }

  const raw = await fs.promises.readFile(resolvedPath, 'utf8');
  const parsed = JSON.parse(raw);
  const portablePayload = parseImportedAssetPayload(parsed);
  const normalized = normalizeAssetDocument(portablePayload.asset || {});
  const validationIssues = validateAssetDocument(normalized, { strictSource: true });
  if (validationIssues.length) {
    throw new Error(`Asset importado invalido: ${validationIssues.join(' | ')}`);
  }

  const uniqueAsset = await ensureUniqueImportedAssetId(normalized, { userDataPath });
  const imported = await saveAssetEntry(uniqueAsset, {
    userDataPath,
    thumbnailDataUrl: portablePayload.thumbnailDataUrl,
    includeThumbnailDataUrl: false
  });

  const renamed = normalizeAssetId(uniqueAsset.assetId) !== normalizeAssetId(normalized.assetId);
  const warnings = [...(imported.warnings || [])];
  if (renamed) {
    warnings.push(`El asset se importo con nuevo ID (${uniqueAsset.assetId}) por conflicto de nombre.`);
  }

  return {
    asset: imported.asset,
    warnings
  };
}

module.exports = {
  saveAsset: saveAssetEntry,
  loadAsset: loadAssetEntry,
  listAssets,
  updateAsset: updateAssetEntry,
  deleteAsset: deleteAssetEntry,
  searchAssets,
  exportAssetToFile,
  importAssetFromFile
};
