function toFiniteNumber(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

function toBooleanFlag(value, fallback = false) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') return value !== 0;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'si') return true;
    if (normalized === 'false' || normalized === '0' || normalized === 'no') return false;
  }
  return fallback;
}

function normalizeStep(value, fallback = 0.25) {
  const numeric = toFiniteNumber(value, fallback);
  if (numeric <= 0) return fallback;
  return numeric;
}

export function roundToStep(value, step) {
  const safeStep = normalizeStep(step, 0.25);
  const numeric = toFiniteNumber(value, 0);
  return Math.round(numeric / safeStep) * safeStep;
}

export function clampWithLimits(value, min, max) {
  return Math.min(max, Math.max(min, toFiniteNumber(value, 0)));
}

export function applyAxisLocks(current, next, axisLocks = {}) {
  const currentSafe = current || { x: 0, y: 0, z: 0 };
  const nextSafe = next || currentSafe;
  return {
    x: axisLocks.x ? toFiniteNumber(currentSafe.x, 0) : toFiniteNumber(nextSafe.x, toFiniteNumber(currentSafe.x, 0)),
    y: axisLocks.y ? toFiniteNumber(currentSafe.y, 0) : toFiniteNumber(nextSafe.y, toFiniteNumber(currentSafe.y, 0)),
    z: axisLocks.z ? toFiniteNumber(currentSafe.z, 0) : toFiniteNumber(nextSafe.z, toFiniteNumber(currentSafe.z, 0))
  };
}

export function applyPositionPrecision(current, next, options = {}) {
  const axisLocked = applyAxisLocks(current, next, options.axisLocks);
  if (!options.enabled) {
    return axisLocked;
  }

  const step = normalizeStep(options.step, 0.25);
  return {
    x: roundToStep(axisLocked.x, step),
    y: roundToStep(axisLocked.y, step),
    z: roundToStep(axisLocked.z, step)
  };
}

export function applyRotationPrecision(current, next, options = {}) {
  const axisLocked = applyAxisLocks(current, next, options.axisLocks);
  if (!options.enabled) {
    return axisLocked;
  }

  const step = normalizeStep(options.step, Math.PI / 12);
  return {
    x: roundToStep(axisLocked.x, step),
    y: roundToStep(axisLocked.y, step),
    z: roundToStep(axisLocked.z, step)
  };
}

export function normalizePrecisionState(input = {}) {
  const positionStep = normalizeStep(input.positionStep, 0.25);
  const rotationStepDeg = normalizeStep(input.rotationStepDeg, 15);
  return {
    snapEnabled: toBooleanFlag(input.snapEnabled, false),
    rotationSnapEnabled: toBooleanFlag(input.rotationSnapEnabled, false),
    positionStep,
    rotationStepDeg,
    axisLocks: {
      x: toBooleanFlag(input?.axisLocks?.x, false),
      y: toBooleanFlag(input?.axisLocks?.y, false),
      z: toBooleanFlag(input?.axisLocks?.z, false)
    }
  };
}
