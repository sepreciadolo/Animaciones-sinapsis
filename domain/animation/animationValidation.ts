import {
  createAnimationClipDefinition,
  migrateAnimationCollection
} from './animationSchema';
import type { AnimationClipDefinition } from './types';

function isValidHexColor(value: string): boolean {
  const normalized = String(value || '').trim();
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(normalized);
}

export function validateAnimationClip(input: unknown): { ok: boolean; clip: AnimationClipDefinition | null; issues: string[] } {
  const issues: string[] = [];
  const clip = createAnimationClipDefinition((input || {}) as AnimationClipDefinition);

  if (!clip.clipId.trim()) {
    issues.push('clipId es requerido.');
  }
  if (!clip.name.trim()) {
    issues.push('name es requerido.');
  }
  if (!Array.isArray(clip.steps) || clip.steps.length === 0) {
    issues.push('steps debe contener al menos un paso.');
  }

  clip.steps.forEach((step, index) => {
    if (!step.stepId.trim()) {
      issues.push(`steps[${index}].stepId es requerido.`);
    }
    if (!step.title.trim()) {
      issues.push(`steps[${index}].title es requerido.`);
    }
    if (step.durationMs < 200) {
      issues.push(`steps[${index}].durationMs debe ser >= 200.`);
    }
    if (step.camera && step.camera.radius < 1) {
      issues.push(`steps[${index}].camera.radius debe ser >= 1.`);
    }
    step.visibility.forEach((item, visIndex) => {
      if (!item.targetId.trim()) {
        issues.push(`steps[${index}].visibility[${visIndex}].targetId es requerido.`);
      }
    });
    if (step.emphasis) {
      if (!step.emphasis.targetId.trim()) {
        issues.push(`steps[${index}].emphasis.targetId es requerido.`);
      }
      if (!isValidHexColor(step.emphasis.color)) {
        issues.push(`steps[${index}].emphasis.color debe ser hex (#RGB o #RRGGBB).`);
      }
    }
  });

  return {
    ok: issues.length === 0,
    clip: issues.length ? null : clip,
    issues
  };
}

export function validateAnimationCollection(input: unknown): { ok: boolean; clips: AnimationClipDefinition[]; issues: string[] } {
  const migrated = migrateAnimationCollection(input);
  const issues = [...migrated.issues];
  const validClips: AnimationClipDefinition[] = [];

  migrated.clips.forEach((clip) => {
    const validation = validateAnimationClip(clip);
    if (validation.ok && validation.clip) {
      validClips.push(validation.clip);
    } else {
      issues.push(...validation.issues.map((item) => `${clip.clipId || 'clip'}: ${item}`));
    }
  });

  return {
    ok: issues.length === 0,
    clips: validClips,
    issues
  };
}
