import type { SceneDocument, SceneTransform, SceneVec3 } from '../scene/types';
import type { AnimationClipDefinition } from '../animation/types';

export interface ProjectMeta {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSceneRef {
  sceneId: string;
  sceneVersion: number;
}

export interface SavedCamera {
  id: string;
  name: string;
  transform: SceneTransform;
  target: SceneVec3;
}

export interface ProjectCheckpoint {
  id: string;
  name: string;
  createdAt: string;
  scene: SceneDocument;
}

export interface ProjectPreset {
  id: string;
  name: string;
  description: string;
  payload: Record<string, unknown>;
}

export interface AssetReference {
  assetId: string;
  displayName: string;
}

export interface ProjectFile {
  schemaVersion: number;
  appVersion: string;
  project: ProjectMeta;
  scene: SceneDocument;
  assets: AssetReference[];
  savedCameras: SavedCamera[];
  presets: ProjectPreset[];
  animations: AnimationClipDefinition[];
  history: {
    checkpoints: ProjectCheckpoint[];
  };
}

export interface ProjectDeserializeResult {
  ok: boolean;
  project: ProjectFile | null;
  issues: string[];
  source: 'project' | 'legacy-composition' | 'unknown';
}
