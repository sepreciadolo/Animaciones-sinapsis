import type {
  AssetDeserializeResult,
  AssetDocument,
  AssetGeometrySource,
  AssetLibraryIndex,
  AssetMeta,
  AssetThumbnail,
  AssetTransform,
  AssetVec3
} from './types';
import { validateAsset } from './assetValidation';

export const ASSET_SCHEMA_VERSION = 1;

function nowIso(): string {
  return new Date().toISOString();
}

function randomSuffix(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function createAssetId(prefix = 'asset'): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return `${prefix}-${cryptoApi.randomUUID()}`;
  }
  return `${prefix}-${randomSuffix()}`;
}

function normalizeNumber(value: unknown, fallback = 0): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function normalizeVec3(value: unknown, fallback: AssetVec3): AssetVec3 {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return {
    x: normalizeNumber(source.x, fallback.x),
    y: normalizeNumber(source.y, fallback.y),
    z: normalizeNumber(source.z, fallback.z)
  };
}

function normalizeTransform(value: unknown): AssetTransform {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  return {
    position: normalizeVec3(source.position, { x: 0, y: 0, z: 0 }),
    rotation: normalizeVec3(source.rotation, { x: 0, y: 0, z: 0 }),
    scale: normalizeVec3(source.scale, { x: 1, y: 1, z: 1 })
  };
}

function normalizeMeta(value: unknown, fallbackName = 'Asset'): AssetMeta {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const createdAt = typeof source.createdAt === 'string' && source.createdAt.trim() ? source.createdAt : nowIso();
  const updatedAt = typeof source.updatedAt === 'string' && source.updatedAt.trim() ? source.updatedAt : createdAt;
  return {
    displayName: typeof source.displayName === 'string' && source.displayName.trim() ? source.displayName : fallbackName,
    clinicalName: typeof source.clinicalName === 'string' && source.clinicalName.trim() ? source.clinicalName : fallbackName,
    category: typeof source.category === 'string' && source.category.trim() ? source.category : 'other',
    tags: Array.isArray(source.tags)
      ? source.tags.map((tag) => String(tag || '').trim()).filter(Boolean)
      : [],
    createdAt,
    updatedAt
  };
}

function normalizeSource(value: unknown): AssetGeometrySource {
  const source = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const sourceType = source.type === 'phase-object' || source.type === 'layer' || source.type === 'legacy-reference'
    ? source.type
    : 'manual';
  return {
    type: sourceType,
    phaseKey: typeof source.phaseKey === 'string' && source.phaseKey.trim() ? source.phaseKey : null,
    objectId: typeof source.objectId === 'string' && source.objectId.trim() ? source.objectId : null,
    layerKey: typeof source.layerKey === 'string' && source.layerKey.trim() ? source.layerKey : null,
    elementId: typeof source.elementId === 'string' && source.elementId.trim() ? source.elementId : null,
    elementFile: typeof source.elementFile === 'string' && source.elementFile.trim() ? source.elementFile : null
  };
}

function normalizeThumbnail(value: unknown): AssetThumbnail | null {
  if (!value || typeof value !== 'object') return null;
  const source = value as Record<string, unknown>;
  return {
    thumbnailPath: typeof source.thumbnailPath === 'string' && source.thumbnailPath.trim() ? source.thumbnailPath : null,
    width: normalizeNumber(source.width, 0),
    height: normalizeNumber(source.height, 0),
    updatedAt: typeof source.updatedAt === 'string' && source.updatedAt.trim() ? source.updatedAt : nowIso()
  };
}

export function createAssetDocument(options: Partial<AssetDocument> = {}): AssetDocument {
  const baseName = (options.meta && typeof options.meta.displayName === 'string' && options.meta.displayName.trim())
    ? options.meta.displayName.trim()
    : 'Asset';
  const createdAt = nowIso();
  const fallbackMeta: AssetMeta = {
    displayName: baseName,
    clinicalName: baseName,
    category: 'other',
    tags: [],
    createdAt,
    updatedAt: createdAt
  };

  return {
    schemaVersion: ASSET_SCHEMA_VERSION,
    assetId: typeof options.assetId === 'string' && options.assetId.trim() ? options.assetId : createAssetId(),
    meta: normalizeMeta(options.meta || fallbackMeta, baseName),
    source: normalizeSource(options.source),
    defaultTransform: normalizeTransform(options.defaultTransform),
    pivot: normalizeVec3(options.pivot, { x: 0, y: 0, z: 0 }),
    thumbnail: normalizeThumbnail(options.thumbnail)
  };
}

export function migrateAsset(input: unknown): AssetDeserializeResult {
  if (!input || typeof input !== 'object') {
    return {
      ok: false,
      asset: null,
      issues: ['Asset invalido: no es objeto JSON.']
    };
  }

  const source = input as Record<string, unknown>;
  const issues: string[] = [];

  if (Number(source.schemaVersion) !== ASSET_SCHEMA_VERSION) {
    issues.push(`schemaVersion de asset no soportado. Se normalizo a ${ASSET_SCHEMA_VERSION}.`);
  }

  const draft = createAssetDocument({
    schemaVersion: ASSET_SCHEMA_VERSION,
    assetId: typeof source.assetId === 'string' ? source.assetId : undefined,
    meta: source.meta as AssetMeta,
    source: source.source as AssetGeometrySource,
    defaultTransform: source.defaultTransform as AssetTransform,
    pivot: source.pivot as AssetVec3,
    thumbnail: source.thumbnail as AssetThumbnail
  });

  const validation = validateAsset(draft);
  return {
    ok: validation.ok,
    asset: validation.ok ? draft : null,
    issues: [...issues, ...validation.issues]
  };
}

export function serializeAsset(asset: AssetDocument): string {
  const migrated = migrateAsset(asset);
  if (!migrated.ok || !migrated.asset) {
    throw new Error(`Asset invalido para serializar: ${migrated.issues.join(' | ')}`);
  }
  return `${JSON.stringify(migrated.asset, null, 2)}\n`;
}

export function deserializeAsset(input: string | unknown): AssetDeserializeResult {
  try {
    const parsed = typeof input === 'string' ? JSON.parse(input) : input;
    return migrateAsset(parsed);
  } catch (error) {
    return {
      ok: false,
      asset: null,
      issues: [error instanceof Error ? error.message : 'No se pudo deserializar asset.']
    };
  }
}

export function createEmptyAssetLibraryIndex(): AssetLibraryIndex {
  return {
    schemaVersion: ASSET_SCHEMA_VERSION,
    updatedAt: nowIso(),
    items: []
  };
}
