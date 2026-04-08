import { createEmptyScene } from '../scene/sceneSchema';
import type { SceneDocument } from '../scene/types';
import type { ProjectFile } from './types';

export const PROJECT_SCHEMA_VERSION = 1;
export const DEFAULT_APP_VERSION = '1.1.0';

function nowIso(): string {
  return new Date().toISOString();
}

function randomSuffix(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function createProjectId(): string {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }
  return `project-${randomSuffix()}`;
}

export function createProjectDefaults(options: {
  appVersion?: string;
  id?: string;
  name?: string;
  description?: string;
  createdAt?: string;
  updatedAt?: string;
  scene?: SceneDocument;
} = {}): ProjectFile {
  const createdAt = options.createdAt || nowIso();
  const updatedAt = options.updatedAt || createdAt;

  return {
    schemaVersion: PROJECT_SCHEMA_VERSION,
    appVersion: options.appVersion || DEFAULT_APP_VERSION,
    project: {
      id: options.id || createProjectId(),
      name: options.name || 'sinapsis-basica-v1',
      description: options.description || '',
      createdAt,
      updatedAt
    },
    scene: options.scene ? createEmptyScene(options.scene) : createEmptyScene(),
    assets: [],
    savedCameras: [],
    presets: [],
    animations: [],
    history: {
      checkpoints: []
    }
  };
}

export function touchProjectUpdatedAt(project: ProjectFile): ProjectFile {
  return {
    ...project,
    project: {
      ...project.project,
      updatedAt: nowIso()
    }
  };
}
