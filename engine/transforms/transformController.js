function toFiniteNumber(value, fallback = 0) {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
}

export function createDefaultTransform() {
  return {
    position: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0 },
    scale: { x: 1, y: 1, z: 1 }
  };
}

export function normalizeTransform(input = {}) {
  const defaults = createDefaultTransform();
  return {
    position: {
      x: toFiniteNumber(input?.position?.x, defaults.position.x),
      y: toFiniteNumber(input?.position?.y, defaults.position.y),
      z: toFiniteNumber(input?.position?.z, defaults.position.z)
    },
    rotation: {
      x: toFiniteNumber(input?.rotation?.x, defaults.rotation.x),
      y: toFiniteNumber(input?.rotation?.y, defaults.rotation.y),
      z: toFiniteNumber(input?.rotation?.z, defaults.rotation.z)
    },
    scale: {
      x: toFiniteNumber(input?.scale?.x, defaults.scale.x),
      y: toFiniteNumber(input?.scale?.y, defaults.scale.y),
      z: toFiniteNumber(input?.scale?.z, defaults.scale.z)
    }
  };
}

export function buildDuplicateInstanceId(sourceId) {
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${String(sourceId || 'obj')}-dup-${Date.now().toString(36)}-${suffix}`;
}

export function buildDuplicateOffset(offset = { x: 0, y: 0, z: 0 }, delta = { x: 0.35, y: 0.2, z: 0.25 }) {
  return {
    x: toFiniteNumber(offset.x, 0) + toFiniteNumber(delta.x, 0.35),
    y: toFiniteNumber(offset.y, 0) + toFiniteNumber(delta.y, 0.2),
    z: toFiniteNumber(offset.z, 0) + toFiniteNumber(delta.z, 0.25)
  };
}
