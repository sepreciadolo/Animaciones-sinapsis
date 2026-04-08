import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createTARP({ THREE, renderKit }) {
  const group = new THREE.Group();
  const spine = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.09, 0.42, 10),
    renderKit.standardMaterial(FUTURE_PHASE_COLORS.tarp, 0.22, 0.02)
  );
  spine.rotation.z = 0.22;
  group.add(spine);

  const finA = renderKit.createTube(FUTURE_PHASE_COLORS.tarp, [
    new THREE.Vector3(-0.08, 0.02, 0),
    new THREE.Vector3(-0.18, 0.22, 0.06),
    new THREE.Vector3(-0.12, 0.46, 0.04)
  ], 0.04, 14);
  const finB = renderKit.createTube(FUTURE_PHASE_COLORS.tarp, [
    new THREE.Vector3(0.02, -0.04, 0),
    new THREE.Vector3(0.14, 0.18, -0.06),
    new THREE.Vector3(0.08, 0.42, -0.04)
  ], 0.04, 14);
  const finC = renderKit.createTube(FUTURE_PHASE_COLORS.tarp, [
    new THREE.Vector3(0.0, -0.1, 0.02),
    new THREE.Vector3(0.06, 0.12, 0.1),
    new THREE.Vector3(0.0, 0.34, 0.08)
  ], 0.03, 12);
  const head = renderKit.createEllipsoid(FUTURE_PHASE_COLORS.tarp, { x: 0.14, y: 0.18, z: 0.12 }, 0.22, 0.02);
  head.position.set(0.02, 0.52, 0);
  const base = renderKit.createEllipsoid(FUTURE_PHASE_COLORS.tarp, { x: 0.12, y: 0.08, z: 0.1 }, 0.22, 0.02);
  base.position.set(-0.02, -0.18, 0);
  group.add(finA, finB, finC, head, base);
  return group;
}
