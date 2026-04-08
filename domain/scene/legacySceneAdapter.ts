import { legacyCompositionToSceneDocument } from './sceneSchema';
import type { LegacyCompositionDocument, SceneDocument } from './types';

export function importLegacyCompositionToScene(input: LegacyCompositionDocument): SceneDocument {
  return legacyCompositionToSceneDocument(input);
}
