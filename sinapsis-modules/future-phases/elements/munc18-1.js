import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createMunc18_1({ THREE, renderKit }) {
  const group = new THREE.Group();

  const left = renderKit.createEllipsoid(FUTURE_PHASE_COLORS.munc18_1, { x: 0.48, y: 0.9, z: 0.36 }, 0.22, 0.02);
  left.position.set(-0.22, 0, 0);
  left.rotation.z = 0.22;
  group.add(left);

  const right = renderKit.createEllipsoid(FUTURE_PHASE_COLORS.munc18_1, { x: 0.42, y: 0.84, z: 0.32 }, 0.22, 0.02);
  right.position.set(0.2, -0.06, 0);
  right.rotation.z = -0.3;
  group.add(right);

  const bridge = renderKit.createEllipsoid(FUTURE_PHASE_COLORS.munc18_1, { x: 0.3, y: 0.3, z: 0.24 }, 0.22, 0.02);
  bridge.position.set(0.02, -0.24, 0);
  group.add(bridge);

  const notch = renderKit.createEllipsoid(FUTURE_PHASE_COLORS.munc18_1, { x: 0.22, y: 0.18, z: 0.18 }, 0.18, 0.02);
  notch.position.set(0.02, 0.42, 0);
  group.add(notch);

  const clasp = renderKit.createTube(FUTURE_PHASE_COLORS.munc18_1, [
    new THREE.Vector3(-0.04, 0.56, 0.02),
    new THREE.Vector3(0.18, 0.28, 0.08),
    new THREE.Vector3(0.06, -0.02, 0.04)
  ], 0.04, 14);
  group.add(clasp);

  const lowerLobe = renderKit.createEllipsoid(FUTURE_PHASE_COLORS.munc18_1, { x: 0.2, y: 0.26, z: 0.16 }, 0.22, 0.02);
  lowerLobe.position.set(-0.08, -0.42, -0.02);
  lowerLobe.rotation.z = 0.3;
  group.add(lowerLobe);

  return group;
}
