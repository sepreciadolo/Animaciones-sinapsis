import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createSynGAP({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.syngap, 0.24, 0.02);

  for (let index = 0; index < 4; index += 1) {
    const bead = new THREE.Mesh(geometries.sphereSmall, material);
    bead.scale.set(0.15, 0.15, 0.15);
    bead.position.set(index * 0.28, -index * 0.18, 0);
    group.add(bead);
  }

  const catalytic = new THREE.Mesh(geometries.sphereSmall, material);
  catalytic.scale.set(0.22, 0.16, 0.18);
  catalytic.position.set(0.2, -0.18, 0);
  group.add(catalytic);

  const brace = renderKit.createTube(FUTURE_PHASE_COLORS.syngap, [
    new THREE.Vector3(0.04, -0.04, -0.04),
    new THREE.Vector3(0.28, -0.2, -0.08),
    new THREE.Vector3(0.5, -0.34, -0.02)
  ], 0.026, 10);
  group.add(brace);

  const tail = renderKit.createTube(FUTURE_PHASE_COLORS.syngap, [
    new THREE.Vector3(0.74, -0.46, 0),
    new THREE.Vector3(1.02, -0.7, 0.06),
    new THREE.Vector3(1.24, -0.96, -0.04)
  ], 0.03, 12);
  group.add(tail);

  const distal = new THREE.Mesh(geometries.sphereSmall, material);
  distal.scale.set(0.1, 0.08, 0.08);
  distal.position.set(1.28, -1.0, -0.04);
  group.add(distal);

  return group;
}
