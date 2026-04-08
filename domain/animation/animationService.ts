import {
  createAnimationClipDefinition,
  createCameraKeyframe,
  createDidacticStep
} from './animationSchema';
import type {
  AnimationClipDefinition,
  AnimationPlaybackState,
  DidacticStep
} from './types';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function createPlaybackState(): AnimationPlaybackState {
  return {
    status: 'idle',
    clipId: null,
    currentTimeMs: 0,
    currentStepIndex: 0
  };
}

export function playClip(
  clip: AnimationClipDefinition,
  previousState: AnimationPlaybackState = createPlaybackState()
): AnimationPlaybackState {
  const stepIndex = clamp(previousState.currentStepIndex || 0, 0, Math.max(clip.steps.length - 1, 0));
  return {
    status: 'playing',
    clipId: clip.clipId,
    currentTimeMs: clamp(previousState.currentTimeMs || 0, 0, Math.max(clip.durationMs, 0)),
    currentStepIndex: stepIndex
  };
}

export function pauseClip(state: AnimationPlaybackState): AnimationPlaybackState {
  if (state.status !== 'playing') return state;
  return {
    ...state,
    status: 'paused'
  };
}

export function stopClip(): AnimationPlaybackState {
  return createPlaybackState();
}

export function getStepStartTimeMs(clip: AnimationClipDefinition, stepIndex: number): number {
  if (!clip.steps.length || stepIndex <= 0) return 0;
  return clip.steps.slice(0, stepIndex).reduce((acc, step) => acc + Math.max(200, step.durationMs), 0);
}

export function getStepIndexByTimeMs(clip: AnimationClipDefinition, timeMs: number): number {
  const bounded = clamp(timeMs, 0, Math.max(clip.durationMs, 0));
  let cursor = 0;
  for (let index = 0; index < clip.steps.length; index += 1) {
    cursor += Math.max(200, clip.steps[index].durationMs);
    if (bounded <= cursor) return index;
  }
  return Math.max(clip.steps.length - 1, 0);
}

export function goToStep(
  clip: AnimationClipDefinition,
  stepIndex: number,
  previousState: AnimationPlaybackState = createPlaybackState()
): AnimationPlaybackState {
  const boundedStepIndex = clamp(stepIndex, 0, Math.max(clip.steps.length - 1, 0));
  const start = getStepStartTimeMs(clip, boundedStepIndex);
  return {
    ...previousState,
    clipId: clip.clipId,
    currentTimeMs: start,
    currentStepIndex: boundedStepIndex
  };
}

export function scrubTimeline(
  clip: AnimationClipDefinition,
  timeMs: number,
  previousState: AnimationPlaybackState = createPlaybackState()
): AnimationPlaybackState {
  const bounded = clamp(timeMs, 0, Math.max(clip.durationMs, 0));
  return {
    ...previousState,
    clipId: clip.clipId,
    currentTimeMs: bounded,
    currentStepIndex: getStepIndexByTimeMs(clip, bounded)
  };
}

export function tickPlayback(
  clip: AnimationClipDefinition,
  previousState: AnimationPlaybackState,
  deltaMs: number
): AnimationPlaybackState {
  if (previousState.status !== 'playing') return previousState;
  const nextTime = clamp(previousState.currentTimeMs + Math.max(0, deltaMs), 0, Math.max(clip.durationMs, 0));
  const nextStepIndex = getStepIndexByTimeMs(clip, nextTime);
  if (nextTime >= clip.durationMs && !clip.loop) {
    return {
      status: 'paused',
      clipId: clip.clipId,
      currentTimeMs: nextTime,
      currentStepIndex: nextStepIndex
    };
  }
  if (nextTime >= clip.durationMs && clip.loop) {
    return {
      status: 'playing',
      clipId: clip.clipId,
      currentTimeMs: 0,
      currentStepIndex: 0
    };
  }
  return {
    ...previousState,
    clipId: clip.clipId,
    currentTimeMs: nextTime,
    currentStepIndex: nextStepIndex
  };
}

export function findClipById(clips: AnimationClipDefinition[], clipId: string): AnimationClipDefinition | null {
  return clips.find((clip) => clip.clipId === clipId) || null;
}

export function buildDefaultDidacticClip(snapshot: Record<string, unknown> | null): AnimationClipDefinition {
  const phaseKey = typeof snapshot?.phaseKey === 'string' ? snapshot.phaseKey : 'nanocolumn';
  const selectedObjectId = typeof snapshot?.selectedObject === 'object' && snapshot?.selectedObject
    ? String((snapshot.selectedObject as Record<string, unknown>).id || '')
    : '';
  const layers = Array.isArray(snapshot?.layers) ? snapshot.layers as Record<string, unknown>[] : [];
  const firstLayer = layers[0];
  const secondLayer = layers.length > 1 ? layers[1] : null;

  const steps: DidacticStep[] = [
    createDidacticStep({
      stepId: 'step-1-overview',
      title: 'Vista general',
      note: 'Introduccion del escenario.',
      durationMs: 1800,
      camera: createCameraKeyframe({
        timeMs: 0,
        target: { x: 0, y: 0.6, z: 0 },
        radius: 26,
        theta: 0,
        phi: 0.18,
        transitionMs: 850
      })
    }),
    createDidacticStep({
      stepId: 'step-2-structure',
      title: 'Estructura clave',
      note: 'Se resaltan elementos de interes.',
      durationMs: 1800,
      visibility: [
        firstLayer?.key ? { timeMs: 0, targetType: 'layer', targetId: String(firstLayer.key), visible: true } : undefined,
        secondLayer?.key ? { timeMs: 0, targetType: 'layer', targetId: String(secondLayer.key), visible: true } : undefined
      ].filter(Boolean) as never[],
      emphasis: selectedObjectId
        ? {
          timeMs: 0,
          targetId: selectedObjectId,
          color: '#ffd166',
          intensity: 1
        }
        : null
    }),
    createDidacticStep({
      stepId: 'step-3-close',
      title: 'Cierre',
      note: 'Resumen visual final.',
      durationMs: 1600,
      camera: createCameraKeyframe({
        timeMs: 0,
        target: { x: 0, y: 0.2, z: 0 },
        radius: 18,
        theta: 0.2,
        phi: 0.22,
        transitionMs: 700
      })
    })
  ];

  return createAnimationClipDefinition({
    clipId: `didactic-${phaseKey}`,
    name: `Secuencia didactica (${phaseKey})`,
    description: 'Clip base generado automaticamente para explicacion guiada.',
    loop: false,
    steps,
    tracks: []
  });
}

export function buildDefaultDidacticClips(snapshot: Record<string, unknown> | null): AnimationClipDefinition[] {
  return [buildDefaultDidacticClip(snapshot)];
}

export function buildDidacticDemoClip(snapshot: Record<string, unknown> | null): AnimationClipDefinition {
  const phaseKey = typeof snapshot?.phaseKey === 'string' ? snapshot.phaseKey : 'nanocolumn';
  const layers = Array.isArray(snapshot?.layers) ? snapshot.layers as Record<string, unknown>[] : [];
  const primaryLayerKey = layers[0]?.key ? String(layers[0].key) : '';
  const secondaryLayerKey = layers[1]?.key ? String(layers[1].key) : '';

  return createAnimationClipDefinition({
    clipId: `demo-${phaseKey}`,
    name: 'Demo guiada (primer uso)',
    description: 'Recorrido corto para enseñar selección, edición, biblioteca e imagen final.',
    loop: false,
    steps: [
      createDidacticStep({
        stepId: 'demo-step-1',
        title: '1. Vista general',
        note: 'Escena de ejemplo segura. Puedes explorarla sin afectar proyectos guardados.',
        durationMs: 2200,
        camera: createCameraKeyframe({
          timeMs: 0,
          target: { x: 0, y: 0.65, z: 0 },
          radius: 25,
          theta: 0.02,
          phi: 0.2,
          transitionMs: 900
        })
      }),
      createDidacticStep({
        stepId: 'demo-step-2',
        title: '2. Selección y mover',
        note: 'Haz clic en una molécula y usa Mover (W) para desplazarla.',
        durationMs: 2200,
        camera: createCameraKeyframe({
          timeMs: 0,
          target: { x: 0, y: 0.55, z: 0 },
          radius: 19.5,
          theta: 0.12,
          phi: 0.23,
          transitionMs: 750
        }),
        visibility: primaryLayerKey
          ? [{ timeMs: 0, targetType: 'layer', targetId: primaryLayerKey, visible: true }]
          : []
      }),
      createDidacticStep({
        stepId: 'demo-step-3',
        title: '3. Rotar y Propiedades',
        note: 'Usa Rotar (E) y ajusta posición/rotación/escala desde Propiedades.',
        durationMs: 2200,
        camera: createCameraKeyframe({
          timeMs: 0,
          target: { x: 0, y: 0.4, z: 0 },
          radius: 17.5,
          theta: -0.2,
          phi: 0.28,
          transitionMs: 700
        }),
        visibility: secondaryLayerKey
          ? [{ timeMs: 0, targetType: 'layer', targetId: secondaryLayerKey, visible: true }]
          : []
      }),
      createDidacticStep({
        stepId: 'demo-step-4',
        title: '4. Biblioteca de moléculas',
        note: 'Abre Biblioteca, inserta una molécula y prueba "Insertar y enfocar".',
        durationMs: 2200,
        camera: createCameraKeyframe({
          timeMs: 0,
          target: { x: 0, y: 0.3, z: 0 },
          radius: 18.2,
          theta: 0.3,
          phi: 0.24,
          transitionMs: 700
        })
      }),
      createDidacticStep({
        stepId: 'demo-step-5',
        title: '5. Exportar PNG',
        note: 'Cuando la vista quede lista, exporta PNG o PNG transparente.',
        durationMs: 2000,
        camera: createCameraKeyframe({
          timeMs: 0,
          target: { x: 0, y: 0.45, z: 0 },
          radius: 20.5,
          theta: 0.15,
          phi: 0.2,
          transitionMs: 650
        })
      })
    ],
    tracks: []
  });
}
