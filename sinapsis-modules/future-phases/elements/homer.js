import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createHomer({ THREE, geometries, renderKit, width = 2.8 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.homer, 0.24, 0.02);
  const anchors = [-width * 0.5, -width * 0.18, width * 0.18, width * 0.5];

  anchors.forEach((x, index) => {
    const bead = new THREE.Mesh(geometries.sphereSmall, material);
    bead.scale.set(0.2, 0.2, 0.2);
    bead.position.set(x, 0, (index % 2 === 0 ? -1 : 1) * 0.14);
    group.add(bead);
  });

  const coiledCore = renderKit.createTube(FUTURE_PHASE_COLORS.homer, [
    new THREE.Vector3(-width * 0.44, 0.08, 0),
    new THREE.Vector3(-width * 0.14, -0.08, 0.06),
    new THREE.Vector3(width * 0.14, -0.12, -0.06),
    new THREE.Vector3(width * 0.44, 0.08, 0)
  ], 0.03, 18);
  group.add(coiledCore);

  for (let i = 0; i < anchors.length - 1; i += 1) {
    const arc = renderKit.createTube(FUTURE_PHASE_COLORS.homer, [
      new THREE.Vector3(anchors[i], 0, (i % 2 === 0 ? -1 : 1) * 0.14),
      new THREE.Vector3((anchors[i] + anchors[i + 1]) * 0.5, -0.28 - i * 0.08, 0),
      new THREE.Vector3(anchors[i + 1], 0, (i % 2 === 0 ? 1 : -1) * 0.14)
    ], 0.045, 18);
    group.add(arc);
  }

  [-width * 0.28, 0, width * 0.28].forEach((x, index) => {
    const stem = renderKit.createTube(FUTURE_PHASE_COLORS.homer, [
      new THREE.Vector3(x, -0.08, 0),
      new THREE.Vector3(x * 0.7, -0.34, index === 1 ? 0 : (index === 0 ? -0.05 : 0.05)),
      new THREE.Vector3(x * 0.5, -0.64, index === 1 ? 0 : (index === 0 ? -0.06 : 0.06))
    ], 0.034, 16);
    group.add(stem);
  });

  return group;
}
