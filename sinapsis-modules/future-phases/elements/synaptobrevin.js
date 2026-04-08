import { FUTURE_PHASE_COLORS, FUTURE_PHASE_SCALES } from '../data/future-tokens.js';

export function createSynaptobrevin({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.synaptobrevin, 0.32, 0.02);

  const helix = renderKit.createTube(FUTURE_PHASE_COLORS.synaptobrevin, [
    new THREE.Vector3(0.04, -0.74, 0.02),
    new THREE.Vector3(-0.14, -0.1, 0.08),
    new THREE.Vector3(0.06, 0.52, -0.06),
    new THREE.Vector3(0, FUTURE_PHASE_SCALES.snareLength * 0.44, 0)
  ], 0.06, 22);
  group.add(helix);

  const partner = renderKit.createTube(FUTURE_PHASE_COLORS.synaptobrevin, [
    new THREE.Vector3(-0.02, -0.62, -0.02),
    new THREE.Vector3(0.08, -0.08, -0.06),
    new THREE.Vector3(-0.02, 0.44, 0.04),
    new THREE.Vector3(0.04, FUTURE_PHASE_SCALES.snareLength * 0.34, 0.02)
  ], 0.026, 18);
  group.add(partner);

  const anchor = new THREE.Mesh(geometries.cylinder10, material);
  anchor.scale.set(0.07, 0.26, 0.07);
  anchor.position.y = -0.94;
  group.add(anchor);

  const juxta = new THREE.Mesh(geometries.sphereSmall, material);
  juxta.scale.set(0.08, 0.08, 0.08);
  juxta.position.set(0.0, -0.68, 0.02);
  group.add(juxta);

  const hook = renderKit.createTube(FUTURE_PHASE_COLORS.synaptobrevin, [
    new THREE.Vector3(-0.02, -0.44, -0.02),
    new THREE.Vector3(-0.1, -0.16, -0.08),
    new THREE.Vector3(-0.04, 0.08, -0.04)
  ], 0.022, 10);
  group.add(hook);

  return group;
}
