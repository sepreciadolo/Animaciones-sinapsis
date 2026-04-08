import { SCENE_COLORS } from '../core/constants.js';

export function createSHANK({ THREE, geometries, renderKit, mode }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(SCENE_COLORS.shank, 0.24, 0.02);

  const anchor = new THREE.Mesh(geometries.cylinder8, material);
  anchor.scale.set(0.05, 0.18, mode === 'cut' ? 0.04 : 0.06);
  anchor.position.set(0.0, 0.12, 0);
  group.add(anchor);

  const ankyrin = new THREE.Mesh(geometries.sphereSmall, material);
  ankyrin.scale.set(0.14, 0.12, mode === 'cut' ? 0.08 : 0.12);
  ankyrin.position.set(0.02, 0.28, 0);
  group.add(ankyrin);

  [0.18, 0.54, 0.92].forEach((x, index) => {
    const bead = new THREE.Mesh(geometries.sphereSmall, material);
    bead.scale.set(0.1, 0.1, mode === 'cut' ? 0.06 : 0.1);
    bead.position.set(x, -index * 0.18, 0);
    group.add(bead);
  });

  for (let index = 0; index < 2; index += 1) {
    const branch = renderKit.createTube(SCENE_COLORS.shank, [
      new THREE.Vector3(0.1 + index * 0.38, 0.06 - index * 0.16, 0),
      new THREE.Vector3(0.42 + index * 0.34, -0.18 - index * 0.18, index === 0 ? -0.04 : 0.04),
      new THREE.Vector3(0.98 + index * 0.12, -0.08 - index * 0.22, index === 0 ? -0.06 : 0.06)
    ], mode === 'cut' ? 0.026 : 0.036, 16);
    group.add(branch);
  }

  const sam = renderKit.createTube(SCENE_COLORS.shank, [
    new THREE.Vector3(0.94, -0.36, 0),
    new THREE.Vector3(1.12, -0.52, 0.08),
    new THREE.Vector3(1.24, -0.74, -0.06),
    new THREE.Vector3(1.36, -0.94, 0.02)
  ], mode === 'cut' ? 0.024 : 0.034, 16);
  group.add(sam);

  return group;
}
