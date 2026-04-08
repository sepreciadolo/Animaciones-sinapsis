import type { SceneVec3 } from '../scene/types';

export type AnimationTrackType = 'camera' | 'visibility' | 'emphasis';

export interface CameraKeyframe {
  timeMs: number;
  target: SceneVec3;
  radius: number;
  theta: number;
  phi: number;
  transitionMs: number;
}

export interface VisibilityKeyframe {
  timeMs: number;
  targetType: 'layer' | 'object';
  targetId: string;
  visible: boolean;
}

export interface EmphasisKeyframe {
  timeMs: number;
  targetId: string;
  color: string;
  intensity: number;
}

export interface TimelineTrack {
  trackId: string;
  type: AnimationTrackType;
  cameraKeyframes?: CameraKeyframe[];
  visibilityKeyframes?: VisibilityKeyframe[];
  emphasisKeyframes?: EmphasisKeyframe[];
}

export interface DidacticStep {
  stepId: string;
  title: string;
  note: string;
  durationMs: number;
  camera?: CameraKeyframe | null;
  visibility: VisibilityKeyframe[];
  emphasis?: EmphasisKeyframe | null;
}

export interface AnimationClipDefinition {
  schemaVersion: number;
  clipId: string;
  name: string;
  description: string;
  loop: boolean;
  durationMs: number;
  steps: DidacticStep[];
  tracks: TimelineTrack[];
}

export interface AnimationPlaybackState {
  status: 'idle' | 'playing' | 'paused';
  clipId: string | null;
  currentTimeMs: number;
  currentStepIndex: number;
}
