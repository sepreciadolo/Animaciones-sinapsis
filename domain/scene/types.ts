export type SceneViewMode = 'full' | 'cut' | 'both';
export type VesicleModel = 'schematic' | 'molecular';

export interface SceneVec3 {
  x: number;
  y: number;
  z: number;
}

export interface SceneTransform {
  position: SceneVec3;
  rotation: SceneVec3;
  scale: SceneVec3;
}

export interface SceneLayer {
  layerId: string;
  visible: boolean;
  locked: boolean;
  transform: SceneTransform;
}

export interface SceneInstance {
  instanceId: string;
  assetId: string;
  layerId: string | null;
  visible: boolean;
  locked: boolean;
  transform: SceneTransform;
}

export interface SceneSelection {
  selectedLayerId: string | null;
  selectedInstanceId: string | null;
}

export interface SceneMaterialOverride {
  targetId: string;
  targetType: 'layer' | 'instance';
  color: string | null;
  opacity: number | null;
  wireframe: boolean | null;
}

export interface SceneDocument {
  sceneVersion: number;
  phase: string;
  view: SceneViewMode;
  vesicleModel: VesicleModel;
  layers: SceneLayer[];
  instances: SceneInstance[];
  selection: SceneSelection;
  materialOverrides: SceneMaterialOverride[];
}

export interface LegacyCompositionDocument {
  schema?: string;
  version?: number;
  phaseKey?: string;
  viewMode?: string;
  vesicleModel?: string;
  layerVisibility?: Record<string, boolean>;
  layerOffsets?: Record<string, Partial<SceneVec3>>;
  objectOffsets?: Record<string, Partial<SceneVec3>>;
  objectRotations?: Record<string, Partial<SceneVec3>>;
}
