import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createDystrophin({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.dystrophin, 0.26, 0.02);

  const rod = new THREE.Mesh(geometries.cylinder10, material);
  rod.scale.set(0.08, 1.12, 0.08);
  group.add(rod);

  const head = new THREE.Mesh(geometries.sphereSmall, material);
  head.scale.set(0.2, 0.16, 0.18);
  head.position.y = 1.1;
  group.add(head);

  [-0.14, 0.14].forEach((x, index) => {
    const repeat = new THREE.Mesh(geometries.sphereSmall, material);
    repeat.scale.set(0.12, 0.1, 0.1);
    repeat.position.set(x, index === 0 ? 0.28 : -0.28, 0);
    group.add(repeat);
  });

  const foot = new THREE.Mesh(geometries.sphereSmall, material);
  foot.scale.set(0.16, 0.12, 0.14);
  foot.position.y = -1.1;
  group.add(foot);

  return group;
}
