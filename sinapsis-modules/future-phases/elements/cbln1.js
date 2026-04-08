import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createCbln1({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.cbln1, 0.26, 0.02);
  const hub = new THREE.Mesh(geometries.sphereSmall, material);
  hub.scale.set(0.16, 0.14, 0.16);
  hub.position.y = -0.4;
  group.add(hub);
  [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].forEach((angle) => {
    const arm = renderKit.createTube(FUTURE_PHASE_COLORS.cbln1, [
      new THREE.Vector3(0, -0.42, 0),
      new THREE.Vector3(Math.cos(angle) * 0.12, -0.08, Math.sin(angle) * 0.12),
      new THREE.Vector3(Math.cos(angle) * 0.24, 0.28, Math.sin(angle) * 0.24),
      new THREE.Vector3(Math.cos(angle) * 0.34, 0.64, Math.sin(angle) * 0.34)
    ], 0.05, 18);
    group.add(arm);

    const lobe = new THREE.Mesh(geometries.sphereSmall, material);
    lobe.scale.set(0.16, 0.22, 0.16);
    lobe.position.set(Math.cos(angle) * 0.34, 0.72, Math.sin(angle) * 0.34);
    group.add(lobe);
  });
  return group;
}
