import { sceneDocumentToLegacyComposition } from '../scene/sceneSchema';
import { importLegacyCompositionToScene } from '../scene/legacySceneAdapter';
import type { LegacyCompositionDocument, SceneDocument } from '../scene/types';
import { createProjectDefaults, touchProjectUpdatedAt } from './projectDefaults';
import { migrateProjectInput } from './projectMigrations';
import { validateProject } from './projectValidation';
import type { ProjectDeserializeResult, ProjectFile } from './types';

export function createEmptyProject(options: {
  appVersion?: string;
  id?: string;
  name?: string;
  description?: string;
  scene?: SceneDocument;
} = {}): ProjectFile {
  return createProjectDefaults(options);
}

export function migrateProject(input: unknown, options: { appVersion?: string } = {}): ProjectDeserializeResult {
  const migrated = migrateProjectInput(input, options);
  if (!migrated.ok || !migrated.project) return migrated;

  const validation = validateProject(migrated.project);
  if (!validation.ok) {
    return {
      ok: false,
      project: null,
      source: migrated.source,
      issues: [...migrated.issues, ...validation.issues]
    };
  }

  return migrated;
}

export function serializeProject(project: ProjectFile): string {
  const migrated = migrateProject(project, { appVersion: project.appVersion });
  if (!migrated.ok || !migrated.project) {
    throw new Error(`No se pudo serializar ProjectFile: ${migrated.issues.join(' | ')}`);
  }

  const touched = touchProjectUpdatedAt(migrated.project);
  return `${JSON.stringify(touched, null, 2)}\n`;
}

export function deserializeProject(input: string | unknown, options: { appVersion?: string } = {}): ProjectDeserializeResult {
  try {
    const parsed = typeof input === 'string' ? JSON.parse(input) : input;
    return migrateProject(parsed, options);
  } catch (error) {
    return {
      ok: false,
      project: null,
      source: 'unknown',
      issues: [error instanceof Error ? error.message : 'No se pudo deserializar ProjectFile.']
    };
  }
}

export function createProjectFromLegacyComposition(
  composition: LegacyCompositionDocument,
  options: {
    appVersion?: string;
    id?: string;
    name?: string;
    description?: string;
  } = {}
): ProjectFile {
  const scene = importLegacyCompositionToScene(composition);
  return createEmptyProject({
    ...options,
    scene
  });
}

export function projectToLegacyComposition(project: ProjectFile): LegacyCompositionDocument {
  return sceneDocumentToLegacyComposition(project.scene);
}
