import type {
  LegacyCompositionDocument,
  SceneDocument,
  SceneInstance,
  SceneLayer,
  SceneMaterialOverride,
  SceneSelection,
  SceneTransform,
  SceneVec3,
  SceneViewMode,
  VesicleModel
} from './types';

export const SCENE_SCHEMA_VERSION = 1;

const VALID_VIEW_MODES = new Set<SceneViewMode>(['full', 'cut', 'both']);
const VALID_VESICLE_MODELS = new Set<VesicleModel>(['schematic', 'molecular']);

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function normalizeVec3(input: unknown, fallback: SceneVec3 = { x: 0, y: 0, z: 0 }): SceneVec3 {
  const source = isPlainObject(input) ? input : {};
  return {
    x: toFiniteNumber(source.x, fallback.x),
    y: toFiniteNumber(source.y, fallback.y),
    z: toFiniteNumber(source.z, fallback.z)
  };
}

function createDefaultTransform(): SceneTransform {
  return {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 }
  };
}

function normalizeTransform(input: unknown): SceneTransform {
  const source = isPlainObject(input) ? input : {};
  const defaults = createDefaultTransform();
  return {
    position: normalizeVec3(source.position, defaults.position),
    rotation: normalizeVec3(source.rotation, defaults.rotation),
    scale: normalizeVec3(source.scale, defaults.scale)
  };
}

function normalizeLayer(input: unknown): SceneLayer | null {
  if (!isPlainObject(input)) return null;
  const layerId = String(input.layerId || '').trim();
  if (!layerId) return null;
  return {
    layerId,
    visible: input.visible !== false,
    locked: Boolean(input.locked),
    transform: normalizeTransform(input.transform)
  };
}

function normalizeInstance(input: unknown): SceneInstance | null {
  if (!isPlainObject(input)) return null;
  const instanceId = String(input.instanceId || '').trim();
  if (!instanceId) return null;
  const rawAssetId = String(input.assetId || '').trim();
  const layerId = String(input.layerId || '').trim();
  return {
    instanceId,
    assetId: rawAssetId || `legacy:${instanceId}`,
    layerId: layerId || null,
    visible: input.visible !== false,
    locked: Boolean(input.locked),
    transform: normalizeTransform(input.transform)
  };
}

function normalizeSelection(input: unknown): SceneSelection {
  const source = isPlainObject(input) ? input : {};
  const selectedLayerId = String(source.selectedLayerId || '').trim();
  const selectedInstanceId = String(source.selectedInstanceId || '').trim();
  return {
    selectedLayerId: selectedLayerId || null,
    selectedInstanceId: selectedInstanceId || null
  };
}

function normalizeMaterialOverride(input: unknown): SceneMaterialOverride | null {
  if (!isPlainObject(input)) return null;
  const targetId = String(input.targetId || '').trim();
  if (!targetId) return null;

  const targetType = input.targetType === 'layer' ? 'layer' : (input.targetType === 'instance' ? 'instance' : null);
  if (!targetType) return null;

  const color = typeof input.color === 'string' && input.color.trim() ? input.color : null;
  const opacity = Number.isFinite(Number(input.opacity)) ? Number(input.opacity) : null;
  const wireframe = typeof input.wireframe === 'boolean' ? input.wireframe : null;

  return {
    targetId,
    targetType,
    color,
    opacity,
    wireframe
  };
}

function normalizeView(input: unknown): SceneViewMode {
  return VALID_VIEW_MODES.has(input as SceneViewMode) ? (input as SceneViewMode) : 'full';
}

function normalizeVesicleModel(input: unknown): VesicleModel {
  return VALID_VESICLE_MODELS.has(input as VesicleModel) ? (input as VesicleModel) : 'schematic';
}

export function createEmptyScene(options: Partial<SceneDocument> = {}): SceneDocument {
  return {
    sceneVersion: SCENE_SCHEMA_VERSION,
    phase: typeof options.phase === 'string' && options.phase.trim() ? options.phase : 'nanocolumn',
    view: normalizeView(options.view),
    vesicleModel: normalizeVesicleModel(options.vesicleModel),
    layers: Array.isArray(options.layers) ? options.layers.map((layer) => normalizeLayer(layer)).filter(Boolean) as SceneLayer[] : [],
    instances: Array.isArray(options.instances) ? options.instances.map((instance) => normalizeInstance(instance)).filter(Boolean) as SceneInstance[] : [],
    selection: normalizeSelection(options.selection),
    materialOverrides: Array.isArray(options.materialOverrides)
      ? options.materialOverrides.map((item) => normalizeMaterialOverride(item)).filter(Boolean) as SceneMaterialOverride[]
      : []
  };
}

export const createEmptySceneDocument = createEmptyScene;

export function migrateSceneDocument(input: unknown): { scene: SceneDocument; issues: string[] } {
  const issues: string[] = [];
  if (!isPlainObject(input)) {
    issues.push('Scene invalida. Se uso escena vacia.');
    return { scene: createEmptyScene(), issues };
  }

  if (!Number.isFinite(Number(input.sceneVersion))) {
    issues.push('sceneVersion ausente o invalido. Se normalizo a 1.');
  } else if (Number(input.sceneVersion) !== SCENE_SCHEMA_VERSION) {
    issues.push(`sceneVersion ${Number(input.sceneVersion)} no soportado. Se migro a 1.`);
  }

  const migrated = createEmptyScene({
    sceneVersion: SCENE_SCHEMA_VERSION,
    phase: typeof input.phase === 'string' ? input.phase : 'nanocolumn',
    view: normalizeView(input.view),
    vesicleModel: normalizeVesicleModel(input.vesicleModel),
    layers: Array.isArray(input.layers) ? input.layers : [],
    instances: Array.isArray(input.instances) ? input.instances : [],
    selection: input.selection,
    materialOverrides: Array.isArray(input.materialOverrides) ? input.materialOverrides : []
  });

  return { scene: migrated, issues };
}

export function serializeSceneDocument(scene: SceneDocument): string {
  const migrated = migrateSceneDocument(scene).scene;
  return `${JSON.stringify(migrated, null, 2)}\n`;
}

export function deserializeSceneDocument(input: string | unknown): { ok: boolean; scene: SceneDocument | null; issues: string[] } {
  try {
    const parsed = typeof input === 'string' ? JSON.parse(input) : input;
    const migrated = migrateSceneDocument(parsed);
    return { ok: true, scene: migrated.scene, issues: migrated.issues };
  } catch (error) {
    return {
      ok: false,
      scene: null,
      issues: [error instanceof Error ? error.message : 'No se pudo deserializar SceneDocument.']
    };
  }
}

export function legacyCompositionToSceneDocument(input: LegacyCompositionDocument): SceneDocument {
  const layerVisibility = isPlainObject(input.layerVisibility) ? input.layerVisibility : {};
  const layerOffsets = isPlainObject(input.layerOffsets) ? input.layerOffsets : {};
  const objectOffsets = isPlainObject(input.objectOffsets) ? input.objectOffsets : {};
  const objectRotations = isPlainObject(input.objectRotations) ? input.objectRotations : {};

  const layerIds = new Set<string>([
    ...Object.keys(layerVisibility),
    ...Object.keys(layerOffsets)
  ]);

  const layers: SceneLayer[] = Array.from(layerIds).map((layerId) => ({
    layerId,
    visible: layerVisibility[layerId] !== false,
    locked: false,
    transform: {
      position: normalizeVec3(layerOffsets[layerId]),
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 }
    }
  }));

  const instanceIds = new Set<string>([
    ...Object.keys(objectOffsets),
    ...Object.keys(objectRotations)
  ]);

  const instances: SceneInstance[] = Array.from(instanceIds).map((instanceId) => ({
    instanceId,
    assetId: `legacy:${instanceId}`,
    layerId: null,
    visible: true,
    locked: false,
    transform: {
      position: normalizeVec3(objectOffsets[instanceId]),
      rotation: normalizeVec3(objectRotations[instanceId]),
      scale: { x: 1, y: 1, z: 1 }
    }
  }));

  return createEmptySceneDocument({
    phase: typeof input.phaseKey === 'string' && input.phaseKey.trim() ? input.phaseKey : 'nanocolumn',
    view: normalizeView(input.viewMode),
    vesicleModel: normalizeVesicleModel(input.vesicleModel),
    layers,
    instances,
    selection: {
      selectedLayerId: null,
      selectedInstanceId: null
    },
    materialOverrides: []
  });
}

export function sceneDocumentToLegacyComposition(sceneInput: SceneDocument): LegacyCompositionDocument {
  const scene = migrateSceneDocument(sceneInput).scene;
  const layerVisibility: Record<string, boolean> = {};
  const layerOffsets: Record<string, SceneVec3> = {};
  const objectOffsets: Record<string, SceneVec3> = {};
  const objectRotations: Record<string, SceneVec3> = {};

  scene.layers.forEach((layer) => {
    layerVisibility[layer.layerId] = layer.visible;
    layerOffsets[layer.layerId] = normalizeVec3(layer.transform.position);
  });

  scene.instances.forEach((instance) => {
    objectOffsets[instance.instanceId] = normalizeVec3(instance.transform.position);
    objectRotations[instance.instanceId] = normalizeVec3(instance.transform.rotation);
  });

  return {
    phaseKey: scene.phase,
    viewMode: scene.view,
    vesicleModel: scene.vesicleModel,
    layerVisibility,
    layerOffsets,
    objectOffsets,
    objectRotations
  };
}
