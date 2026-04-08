import { FUTURE_PHASE_COLORS, FUTURE_PHASE_SCALES } from '../data/future-tokens.js';

export function createSNAP25({ THREE, renderKit }) {
  const group = new THREE.Group();
  const halfLength = FUTURE_PHASE_SCALES.snareLength * 0.48;
  [-0.16, 0.16].forEach((offset, index) => {
    const strand = renderKit.createTube(FUTURE_PHASE_COLORS.snap25, [
      new THREE.Vector3(offset * 0.2, -0.84, offset),
      new THREE.Vector3(offset, -0.12, offset * 0.7),
      new THREE.Vector3(offset * 0.4, 0.48, -offset * 0.4),
      new THREE.Vector3(offset * 0.2, halfLength, offset * 0.2)
    ], 0.055, 20 + index * 2);
    group.add(strand);
  });

  const base = renderKit.createEllipsoid(FUTURE_PHASE_COLORS.snap25, { x: 0.18, y: 0.1, z: 0.14 }, 0.22, 0.02);
  base.position.set(0, -0.92, 0);
  group.add(base);

  const bridge = renderKit.createTube(FUTURE_PHASE_COLORS.snap25, [
    new THREE.Vector3(-0.06, -0.18, -0.02),
    new THREE.Vector3(0.0, 0.08, 0.04),
    new THREE.Vector3(0.06, -0.04, 0.02)
  ], 0.026, 10);
  group.add(bridge);

  const linker = renderKit.createEllipsoid(FUTURE_PHASE_COLORS.snap25, { x: 0.1, y: 0.08, z: 0.1 }, 0.2, 0.02);
  linker.position.set(0.0, -0.46, 0);
  group.add(linker);
  return group;
}
