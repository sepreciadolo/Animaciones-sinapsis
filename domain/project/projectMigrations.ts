import {
  migrateSceneDocument
} from '../scene/sceneSchema';
import { importLegacyCompositionToScene } from '../scene/legacySceneAdapter';
import { migrateAnimationCollection } from '../animation/animationSchema';
import { createProjectDefaults, PROJECT_SCHEMA_VERSION } from './projectDefaults';
import type { ProjectDeserializeResult, ProjectFile } from './types';

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function nowIso(): string {
  return new Date().toISOString();
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function normalizeVec3(input: unknown): { x: number; y: number; z: number } {
  const source = isPlainObject(input) ? input : {};
  return {
    x: toFiniteNumber(source.x, 0),
    y: toFiniteNumber(source.y, 0),
    z: toFiniteNumber(source.z, 0)
  };
}

function normalizeCameraTransform(input: unknown) {
  const source = isPlainObject(input) ? input : {};
  return {
    position: normalizeVec3(source.position),
    rotation: normalizeVec3(source.rotation),
    scale: {
      x: toFiniteNumber(isPlainObject(source.scale) ? source.scale.x : undefined, 1),
      y: toFiniteNumber(isPlainObject(source.scale) ? source.scale.y : undefined, 1),
      z: toFiniteNumber(isPlainObject(source.scale) ? source.scale.z : undefined, 1)
    }
  };
}

function isLikelyLegacyComposition(input: Record<string, unknown>): boolean {
  const hasLegacyKeys = (
    Object.prototype.hasOwnProperty.call(input, 'phaseKey')
    || Object.prototype.hasOwnProperty.call(input, 'layerVisibility')
    || Object.prototype.hasOwnProperty.call(input, 'layerOffsets')
    || Object.prototype.hasOwnProperty.call(input, 'objectOffsets')
    || Object.prototype.hasOwnProperty.call(input, 'objectRotations')
  );
  return hasLegacyKeys && !Object.prototype.hasOwnProperty.call(input, 'schemaVersion');
}

function isLikelyProjectDocument(input: Record<string, unknown>): boolean {
  return (
    Object.prototype.hasOwnProperty.call(input, 'schemaVersion')
    || Object.prototype.hasOwnProperty.call(input, 'appVersion')
    || Object.prototype.hasOwnProperty.call(input, 'project')
    || Object.prototype.hasOwnProperty.call(input, 'scene')
    || Object.prototype.hasOwnProperty.call(input, 'assets')
    || Object.prototype.hasOwnProperty.call(input, 'savedCameras')
    || Object.prototype.hasOwnProperty.call(input, 'presets')
    || Object.prototype.hasOwnProperty.call(input, 'animations')
    || Object.prototype.hasOwnProperty.call(input, 'history')
  );
}

function normalizeProjectDocument(input: Record<string, unknown>, fallbackAppVersion?: string): { project: ProjectFile; issues: string[] } {
  const issues: string[] = [];
  const rawMeta = isPlainObject(input.project) ? input.project : {};

  if (!Number.isFinite(Number(input.schemaVersion))) {
    issues.push('schemaVersion ausente o invalido. Se normalizo a 1.');
  } else if (Number(input.schemaVersion) !== PROJECT_SCHEMA_VERSION) {
    issues.push(`schemaVersion ${Number(input.schemaVersion)} no soportado. Se migro a 1.`);
  }

  const sceneResult = migrateSceneDocument(input.scene);
  if (sceneResult.issues.length) {
    issues.push(...sceneResult.issues);
  }

  const draft = createProjectDefaults({
    appVersion: typeof input.appVersion === 'string' && input.appVersion.trim()
      ? input.appVersion
      : (fallbackAppVersion || undefined),
    id: typeof rawMeta.id === 'string' && rawMeta.id.trim() ? rawMeta.id : undefined,
    name: typeof rawMeta.name === 'string' && rawMeta.name.trim() ? rawMeta.name : undefined,
    description: typeof rawMeta.description === 'string' ? rawMeta.description : undefined,
    createdAt: typeof rawMeta.createdAt === 'string' && rawMeta.createdAt.trim() ? rawMeta.createdAt : undefined,
    updatedAt: typeof rawMeta.updatedAt === 'string' && rawMeta.updatedAt.trim() ? rawMeta.updatedAt : undefined,
    scene: sceneResult.scene
  });

  draft.assets = Array.isArray(input.assets) ? input.assets.filter((item) => isPlainObject(item)).map((item) => ({
    assetId: String(item.assetId || '').trim(),
    displayName: String(item.displayName || '').trim()
  })).filter((item) => item.assetId) : [];

  draft.savedCameras = Array.isArray(input.savedCameras) ? input.savedCameras.filter((item) => isPlainObject(item)).map((item) => ({
    id: String(item.id || '').trim() || `camera-${Date.now()}`,
    name: String(item.name || '').trim() || 'Camara',
    transform: normalizeCameraTransform(item.transform),
    target: normalizeVec3(item.target)
  })) : [];

  draft.presets = Array.isArray(input.presets) ? input.presets.filter((item) => isPlainObject(item)).map((item, index) => ({
    id: String(item.id || '').trim() || `preset-${index + 1}`,
    name: String(item.name || '').trim() || `Preset ${index + 1}`,
    description: typeof item.description === 'string' ? item.description : '',
    payload: isPlainObject(item.payload) ? item.payload : {}
  })) : [];

  const animationMigration = migrateAnimationCollection(input.animations);
  if (animationMigration.issues.length) {
    issues.push(...animationMigration.issues);
  }
  draft.animations = animationMigration.clips;

  const rawHistory = isPlainObject(input.history) ? input.history : {};
  const rawCheckpoints = Array.isArray(rawHistory.checkpoints) ? rawHistory.checkpoints : [];
  draft.history = {
    checkpoints: rawCheckpoints.filter((item) => isPlainObject(item)).map((item, index) => ({
      id: String(item.id || '').trim() || `checkpoint-${index + 1}`,
      name: String(item.name || '').trim() || `Checkpoint ${index + 1}`,
      createdAt: typeof item.createdAt === 'string' && item.createdAt.trim() ? item.createdAt : nowIso(),
      scene: migrateSceneDocument(item.scene).scene
    }))
  };

  return { project: draft, issues };
}

function migrateFromLegacyComposition(input: Record<string, unknown>, fallbackAppVersion?: string): { project: ProjectFile; issues: string[] } {
  const migratedScene = importLegacyCompositionToScene(input);
  const project = createProjectDefaults({
    appVersion: fallbackAppVersion,
    name: 'proyecto-importado',
    description: 'Migrado desde composicion legacy.',
    scene: migratedScene
  });
  return {
    project,
    issues: ['Archivo legacy detectado. Se migro a ProjectFile schemaVersion=1.']
  };
}

export function migrateProjectInput(input: unknown, options: { appVersion?: string } = {}): ProjectDeserializeResult {
  if (!isPlainObject(input)) {
    return {
      ok: false,
      project: null,
      issues: ['El archivo no contiene un objeto JSON valido.'],
      source: 'unknown'
    };
  }

  if (isLikelyLegacyComposition(input)) {
    const migratedLegacy = migrateFromLegacyComposition(input, options.appVersion);
    return {
      ok: true,
      project: migratedLegacy.project,
      issues: migratedLegacy.issues,
      source: 'legacy-composition'
    };
  }

  if (!isLikelyProjectDocument(input)) {
    return {
      ok: false,
      project: null,
      issues: [
        'Formato no reconocido: no parece ProjectFile ni composicion legacy compatible.'
      ],
      source: 'unknown'
    };
  }

  const normalized = normalizeProjectDocument(input, options.appVersion);
  return {
    ok: true,
    project: normalized.project,
    issues: normalized.issues,
    source: 'project'
  };
}
