import type { SceneInstance, SceneTransform } from '../scene/types';

function toFiniteNumber(value: unknown, fallback = 0): number {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function toBooleanFlag(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'si') return true;
    if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  }
  return fallback;
}

export interface PrecisionAxisLocks {
  x: boolean;
  y: boolean;
  z: boolean;
}

export interface PrecisionSettings {
  snapEnabled: boolean;
  rotationSnapEnabled: boolean;
  positionStep: number;
  rotationStepDeg: number;
  axisLocks: PrecisionAxisLocks;
}

export function createDefaultPrecisionSettings(): PrecisionSettings {
  return {
    snapEnabled: false,
    rotationSnapEnabled: false,
    positionStep: 0.25,
    rotationStepDeg: 15,
    axisLocks: { x: false, y: false, z: false }
  };
}

export function normalizePrecisionSettings(input: Partial<PrecisionSettings> | null | undefined): PrecisionSettings {
  const defaults = createDefaultPrecisionSettings();
  const positionStep = toFiniteNumber(input?.positionStep, defaults.positionStep);
  const rotationStepDeg = toFiniteNumber(input?.rotationStepDeg, defaults.rotationStepDeg);
  return {
    snapEnabled: toBooleanFlag(input?.snapEnabled, false),
    rotationSnapEnabled: toBooleanFlag(input?.rotationSnapEnabled, false),
    positionStep: positionStep > 0 ? positionStep : defaults.positionStep,
    rotationStepDeg: rotationStepDeg > 0 ? rotationStepDeg : defaults.rotationStepDeg,
    axisLocks: {
      x: toBooleanFlag(input?.axisLocks?.x, false),
      y: toBooleanFlag(input?.axisLocks?.y, false),
      z: toBooleanFlag(input?.axisLocks?.z, false)
    }
  };
}

export function buildDuplicateInstance(
  source: SceneInstance,
  options: { offset?: { x?: number; y?: number; z?: number } } = {}
): SceneInstance {
  const offset = {
    x: toFiniteNumber(options.offset?.x, 0.35),
    y: toFiniteNumber(options.offset?.y, 0.2),
    z: toFiniteNumber(options.offset?.z, 0.25)
  };
  const instanceId = `${source.instanceId}-dup-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

  return {
    instanceId,
    assetId: source.assetId,
    layerId: source.layerId || null,
    visible: source.visible !== false,
    locked: Boolean(source.locked),
    transform: {
      position: {
        x: toFiniteNumber(source.transform?.position?.x, 0) + offset.x,
        y: toFiniteNumber(source.transform?.position?.y, 0) + offset.y,
        z: toFiniteNumber(source.transform?.position?.z, 0) + offset.z
      },
      rotation: {
        x: toFiniteNumber(source.transform?.rotation?.x, 0),
        y: toFiniteNumber(source.transform?.rotation?.y, 0),
        z: toFiniteNumber(source.transform?.rotation?.z, 0)
      },
      scale: {
        x: toFiniteNumber(source.transform?.scale?.x, 1),
        y: toFiniteNumber(source.transform?.scale?.y, 1),
        z: toFiniteNumber(source.transform?.scale?.z, 1)
      }
    }
  };
}

export function buildResetTransform(defaultTransform?: SceneTransform | null): SceneTransform {
  return {
    position: {
      x: toFiniteNumber(defaultTransform?.position?.x, 0),
      y: toFiniteNumber(defaultTransform?.position?.y, 0),
      z: toFiniteNumber(defaultTransform?.position?.z, 0)
    },
    rotation: {
      x: toFiniteNumber(defaultTransform?.rotation?.x, 0),
      y: toFiniteNumber(defaultTransform?.rotation?.y, 0),
      z: toFiniteNumber(defaultTransform?.rotation?.z, 0)
    },
    scale: {
      x: toFiniteNumber(defaultTransform?.scale?.x, 1),
      y: toFiniteNumber(defaultTransform?.scale?.y, 1),
      z: toFiniteNumber(defaultTransform?.scale?.z, 1)
    }
  };
}
