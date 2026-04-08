import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createSynaptotagmin1({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.synaptotagmin1, 0.24, 0.02);

  const linker = renderKit.createTube(FUTURE_PHASE_COLORS.synaptotagmin1, [
    new THREE.Vector3(0, -0.82, 0),
    new THREE.Vector3(0.22, -0.3, 0.08),
    new THREE.Vector3(0.58, 0.18, -0.08),
    new THREE.Vector3(0.92, 0.56, 0.04)
  ], 0.06, 22);
  group.add(linker);

  const c2a = new THREE.Mesh(geometries.sphereSmall, material);
  c2a.scale.set(0.28, 0.24, 0.24);
  c2a.position.set(1.06, 0.62, 0.02);
  group.add(c2a);

  const c2b = new THREE.Mesh(geometries.sphereSmall, material);
  c2b.scale.set(0.24, 0.22, 0.22);
  c2b.position.set(1.38, 0.44, -0.02);
  group.add(c2b);

  const linker2 = renderKit.createTube(FUTURE_PHASE_COLORS.synaptotagmin1, [
    new THREE.Vector3(0.42, -0.04, -0.06),
    new THREE.Vector3(0.78, 0.22, 0.02),
    new THREE.Vector3(1.18, 0.28, -0.08)
  ], 0.032, 14);
  group.add(linker2);

  const anchor = new THREE.Mesh(geometries.cylinder10, material);
  anchor.scale.set(0.06, 0.22, 0.06);
  anchor.position.y = -0.92;
  group.add(anchor);

  return group;
}
