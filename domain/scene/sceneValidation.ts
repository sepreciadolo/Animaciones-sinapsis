import { migrateSceneDocument } from './sceneSchema';
import type { SceneDocument } from './types';

export interface SceneValidationResult {
  ok: boolean;
  scene: SceneDocument | null;
  issues: string[];
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function validateScene(input: unknown): SceneValidationResult {
  if (!isPlainObject(input)) {
    return {
      ok: false,
      scene: null,
      issues: ['SceneDocument invalido: no es un objeto.']
    };
  }

  const migrated = migrateSceneDocument(input);
  return {
    ok: migrated.issues.length === 0,
    scene: migrated.scene,
    issues: migrated.issues
  };
}
