export const COMPOSITIONS_STORAGE_KEY = 'sinapsis-sandbox-compositions-v2';
export const LEGACY_COMPOSITIONS_STORAGE_KEY = 'sinapsis-sandbox-compositions-v1';
export const COMPOSITION_SCHEMA_ID = 'sinapsis-composition-v2';
export const COMPOSITION_SCHEMA_VERSION = 2;

const VALID_VIEW_MODES = new Set(['full', 'cut', 'both']);
const VALID_VESICLE_MODELS = new Set(['schematic', 'molecular']);
const MAX_OFFSET_ABS = 28;
const MAX_ROTATION_ABS = Math.PI * 4;

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toFiniteNumber(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function normalizeVec3(value, clampAbs = null) {
  const x = toFiniteNumber(value?.x, 0);
  const y = toFiniteNumber(value?.y, 0);
  const z = toFiniteNumber(value?.z, 0);
  if (clampAbs === null) {
    return { x, y, z };
  }
  return {
    x: clamp(x, -clampAbs, clampAbs),
    y: clamp(y, -clampAbs, clampAbs),
    z: clamp(z, -clampAbs, clampAbs)
  };
}

function normalizeBooleanMap(value) {
  if (!isPlainObject(value)) return {};
  const normalized = {};
  Object.entries(value).forEach(([key, visible]) => {
    if (!String(key || '').trim()) return;
    normalized[String(key)] = Boolean(visible);
  });
  return normalized;
}

function normalizeVec3Map(value, clampAbs = null) {
  if (!isPlainObject(value)) return {};
  const normalized = {};
  Object.entries(value).forEach(([key, rawVec]) => {
    if (!String(key || '').trim() || !isPlainObject(rawVec)) return;
    normalized[String(key)] = normalizeVec3(rawVec, clampAbs);
  });
  return normalized;
}

function nowIso() {
  return new Date().toISOString();
}

function defaultPhaseKey(snapshot) {
  return snapshot?.phaseKey || 'nanocolumn';
}

function normalizeMetadata(rawMetadata = {}, sourceVersion = null) {
  const metadata = isPlainObject(rawMetadata) ? { ...rawMetadata } : {};
  const now = nowIso();
  const normalized = {
    source: typeof metadata.source === 'string' && metadata.source.trim() ? metadata.source : 'sandbox-v2',
    createdAt: typeof metadata.createdAt === 'string' && metadata.createdAt.trim() ? metadata.createdAt : now,
    updatedAt: now
  };
  if (sourceVersion !== null && sourceVersion !== COMPOSITION_SCHEMA_VERSION) {
    normalized.migratedFromVersion = sourceVersion;
  }
  return normalized;
}

export function buildCompositionFromSnapshot(snapshot) {
  const layerVisibility = {};
  const layerOffsets = {};
  const objectOffsets = {};
  const objectRotations = {};

  (snapshot?.layers || []).forEach((layer) => {
    layerVisibility[layer.key] = Boolean(layer.visible);
    layerOffsets[layer.key] = normalizeVec3(layer?.offset || {}, MAX_OFFSET_ABS);
  });

  if (isPlainObject(snapshot?.objectOffsets)) {
    Object.entries(snapshot.objectOffsets).forEach(([id, offset]) => {
      if (!String(id || '').trim()) return;
      objectOffsets[id] = normalizeVec3(offset || {}, MAX_OFFSET_ABS);
    });
  }

  if (isPlainObject(snapshot?.objectRotations)) {
    Object.entries(snapshot.objectRotations).forEach(([id, rotation]) => {
      if (!String(id || '').trim()) return;
      objectRotations[id] = normalizeVec3(rotation || {}, MAX_ROTATION_ABS);
    });
  }

  return {
    schema: COMPOSITION_SCHEMA_ID,
    version: COMPOSITION_SCHEMA_VERSION,
    phaseKey: defaultPhaseKey(snapshot),
    viewMode: VALID_VIEW_MODES.has(snapshot?.viewMode) ? snapshot.viewMode : 'full',
    vesicleModel: VALID_VESICLE_MODELS.has(snapshot?.vesicleModel) ? snapshot.vesicleModel : 'schematic',
    layerVisibility,
    layerOffsets,
    objectOffsets,
    objectRotations,
    metadata: normalizeMetadata({ source: 'sandbox-v2' }, COMPOSITION_SCHEMA_VERSION)
  };
}

export function migrateCompositionToV2(input, options = {}) {
  if (!isPlainObject(input)) {
    throw new Error('La composicion debe ser un objeto JSON.');
  }

  const snapshot = options.snapshot || null;
  const sourceVersion = Number.isFinite(Number(input.version)) ? Number(input.version) : 1;
  const migrated = {
    schema: COMPOSITION_SCHEMA_ID,
    version: COMPOSITION_SCHEMA_VERSION,
    phaseKey: typeof input.phaseKey === 'string' && input.phaseKey.trim()
      ? input.phaseKey
      : defaultPhaseKey(snapshot),
    viewMode: VALID_VIEW_MODES.has(input.viewMode) ? input.viewMode : 'full',
    vesicleModel: VALID_VESICLE_MODELS.has(input.vesicleModel) ? input.vesicleModel : 'schematic',
    layerVisibility: normalizeBooleanMap(input.layerVisibility),
    layerOffsets: normalizeVec3Map(input.layerOffsets, MAX_OFFSET_ABS),
    objectOffsets: normalizeVec3Map(input.objectOffsets, MAX_OFFSET_ABS),
    objectRotations: normalizeVec3Map(input.objectRotations, MAX_ROTATION_ABS),
    metadata: normalizeMetadata(input.metadata, sourceVersion)
  };

  return migrated;
}

export function validateAndNormalizeCompositionV2(input, options = {}) {
  const issues = [];
  let migrated;

  try {
    migrated = migrateCompositionToV2(input, options);
  } catch (error) {
    return {
      ok: false,
      composition: null,
      issues: [error.message || 'Composicion invalida.']
    };
  }

  if (migrated.schema !== COMPOSITION_SCHEMA_ID) {
    issues.push('Schema invalido. Se aplico schema v2.');
    migrated.schema = COMPOSITION_SCHEMA_ID;
  }

  if (migrated.version !== COMPOSITION_SCHEMA_VERSION) {
    issues.push('Version invalida. Se aplico version 2.');
    migrated.version = COMPOSITION_SCHEMA_VERSION;
  }

  if (!VALID_VIEW_MODES.has(migrated.viewMode)) {
    issues.push('viewMode invalido. Se uso "full".');
    migrated.viewMode = 'full';
  }

  if (!VALID_VESICLE_MODELS.has(migrated.vesicleModel)) {
    issues.push('vesicleModel invalido. Se uso "schematic".');
    migrated.vesicleModel = 'schematic';
  }

  if (typeof migrated.phaseKey !== 'string' || !migrated.phaseKey.trim()) {
    issues.push('phaseKey invalido. Se uso "nanocolumn".');
    migrated.phaseKey = 'nanocolumn';
  }

  const snapshot = options.snapshot || null;
  const knownPhaseKeys = new Set((snapshot?.phases || []).map((phase) => phase.key));
  if (knownPhaseKeys.size > 0 && !knownPhaseKeys.has(migrated.phaseKey)) {
    issues.push(`phaseKey "${migrated.phaseKey}" no existe en esta sesion. Se mantendra pero podria ignorarse.`);
  }

  migrated.layerVisibility = normalizeBooleanMap(migrated.layerVisibility);
  migrated.layerOffsets = normalizeVec3Map(migrated.layerOffsets, MAX_OFFSET_ABS);
  migrated.objectOffsets = normalizeVec3Map(migrated.objectOffsets, MAX_OFFSET_ABS);
  migrated.objectRotations = normalizeVec3Map(migrated.objectRotations, MAX_ROTATION_ABS);

  return {
    ok: true,
    composition: migrated,
    issues
  };
}
