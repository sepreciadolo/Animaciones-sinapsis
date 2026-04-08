import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createSSCAM({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.sscam, 0.24, 0.02);

  for (let index = 0; index < 5; index += 1) {
    const bead = new THREE.Mesh(geometries.sphereSmall, material);
    bead.scale.set(0.12, 0.12, 0.12);
    bead.position.set(index * 0.24, Math.sin(index * 0.6) * 0.05, 0);
    group.add(bead);
  }

  const arm = renderKit.createTube(FUTURE_PHASE_COLORS.sscam, [
    new THREE.Vector3(0.12, 0.04, 0),
    new THREE.Vector3(0.44, -0.16, 0.06),
    new THREE.Vector3(0.82, -0.34, 0)
  ], 0.032, 12);
  group.add(arm);

  return group;
}
