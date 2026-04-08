import type {
  AnimationClipDefinition,
  CameraKeyframe,
  DidacticStep,
  EmphasisKeyframe,
  TimelineTrack,
  VisibilityKeyframe
} from './types';

export const ANIMATION_SCHEMA_VERSION = 1;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function toFiniteNumber(value: unknown, fallback = 0): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function normalizeVec3(input: unknown) {
  const source = isPlainObject(input) ? input : {};
  return {
    x: toFiniteNumber(source.x, 0),
    y: toFiniteNumber(source.y, 0),
    z: toFiniteNumber(source.z, 0)
  };
}

export function createCameraKeyframe(input: Partial<CameraKeyframe> = {}): CameraKeyframe {
  return {
    timeMs: Math.max(0, Math.round(toFiniteNumber(input.timeMs, 0))),
    target: normalizeVec3(input.target),
    radius: Math.max(1, toFiniteNumber(input.radius, 18)),
    theta: toFiniteNumber(input.theta, 0),
    phi: toFiniteNumber(input.phi, 0.24),
    transitionMs: Math.max(0, Math.round(toFiniteNumber(input.transitionMs, 850)))
  };
}

export function createVisibilityKeyframe(input: Partial<VisibilityKeyframe> = {}): VisibilityKeyframe {
  return {
    timeMs: Math.max(0, Math.round(toFiniteNumber(input.timeMs, 0))),
    targetType: input.targetType === 'object' ? 'object' : 'layer',
    targetId: String(input.targetId || '').trim(),
    visible: input.visible !== false
  };
}

export function createEmphasisKeyframe(input: Partial<EmphasisKeyframe> = {}): EmphasisKeyframe {
  return {
    timeMs: Math.max(0, Math.round(toFiniteNumber(input.timeMs, 0))),
    targetId: String(input.targetId || '').trim(),
    color: typeof input.color === 'string' && input.color.trim() ? input.color : '#ffd166',
    intensity: Math.max(0.1, Math.min(2, toFiniteNumber(input.intensity, 1)))
  };
}

export function createTimelineTrack(input: Partial<TimelineTrack> = {}): TimelineTrack {
  const type = input.type === 'camera' || input.type === 'visibility' || input.type === 'emphasis'
    ? input.type
    : 'camera';
  return {
    trackId: String(input.trackId || '').trim() || `track-${Date.now().toString(36)}`,
    type,
    cameraKeyframes: Array.isArray(input.cameraKeyframes) ? input.cameraKeyframes.map((item) => createCameraKeyframe(item)) : [],
    visibilityKeyframes: Array.isArray(input.visibilityKeyframes) ? input.visibilityKeyframes.map((item) => createVisibilityKeyframe(item)) : [],
    emphasisKeyframes: Array.isArray(input.emphasisKeyframes) ? input.emphasisKeyframes.map((item) => createEmphasisKeyframe(item)) : []
  };
}

export function createDidacticStep(input: Partial<DidacticStep> = {}): DidacticStep {
  return {
    stepId: String(input.stepId || '').trim() || `step-${Date.now().toString(36)}`,
    title: typeof input.title === 'string' && input.title.trim() ? input.title : 'Paso didactico',
    note: typeof input.note === 'string' ? input.note : '',
    durationMs: Math.max(200, Math.round(toFiniteNumber(input.durationMs, 1600))),
    camera: input.camera ? createCameraKeyframe(input.camera) : null,
    visibility: Array.isArray(input.visibility) ? input.visibility.map((item) => createVisibilityKeyframe(item)) : [],
    emphasis: input.emphasis ? createEmphasisKeyframe(input.emphasis) : null
  };
}

export function createAnimationClipDefinition(input: Partial<AnimationClipDefinition> = {}): AnimationClipDefinition {
  const steps = Array.isArray(input.steps) ? input.steps.map((step) => createDidacticStep(step)) : [];
  const tracks = Array.isArray(input.tracks) ? input.tracks.map((track) => createTimelineTrack(track)) : [];
  const explicitDuration = Math.round(toFiniteNumber(input.durationMs, 0));
  const computedDuration = steps.reduce((acc, step) => acc + Math.max(200, step.durationMs), 0);
  return {
    schemaVersion: ANIMATION_SCHEMA_VERSION,
    clipId: String(input.clipId || '').trim() || `clip-${Date.now().toString(36)}`,
    name: typeof input.name === 'string' && input.name.trim() ? input.name : 'Secuencia didactica',
    description: typeof input.description === 'string' ? input.description : '',
    loop: input.loop === true,
    durationMs: Math.max(0, explicitDuration || computedDuration),
    steps,
    tracks
  };
}

export function migrateAnimationCollection(input: unknown): { clips: AnimationClipDefinition[]; issues: string[] } {
  const issues: string[] = [];
  if (!Array.isArray(input)) {
    if (input !== undefined && input !== null) {
      issues.push('animations invalido. Se normalizo a arreglo vacio.');
    }
    return { clips: [], issues };
  }

  const clips = input
    .filter((item) => isPlainObject(item))
    .map((item) => createAnimationClipDefinition(item));

  return { clips, issues };
}

export function serializeAnimationCollection(clips: AnimationClipDefinition[]): string {
  const migrated = migrateAnimationCollection(clips);
  return `${JSON.stringify(migrated.clips, null, 2)}\n`;
}

export function deserializeAnimationCollection(input: string | unknown): { ok: boolean; clips: AnimationClipDefinition[]; issues: string[] } {
  try {
    const parsed = typeof input === 'string' ? JSON.parse(input) : input;
    const migrated = migrateAnimationCollection(parsed);
    return { ok: true, clips: migrated.clips, issues: migrated.issues };
  } catch (error) {
    return {
      ok: false,
      clips: [],
      issues: [error instanceof Error ? error.message : 'No se pudo deserializar animaciones.']
    };
  }
}
