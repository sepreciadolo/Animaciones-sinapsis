import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createNLGN2({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.nlgn2, 0.26, 0.02);

  [-0.12, 0.12].forEach((x, index) => {
    const ecto = new THREE.Mesh(geometries.cylinder10, material);
    ecto.scale.set(0.12, 0.54, 0.12);
    ecto.position.set(x, 0.42, index === 0 ? -0.06 : 0.06);
    group.add(ecto);
  });

  const crown = new THREE.Mesh(geometries.sphereSmall, material);
  crown.scale.set(0.28, 0.24, 0.22);
  crown.position.y = 1.02;
  group.add(crown);

  [-0.24, 0.24].forEach((x, index) => {
    const shoulder = new THREE.Mesh(geometries.sphereSmall, material);
    shoulder.scale.set(0.1, 0.12, 0.1);
    shoulder.position.set(x, 0.76, index === 0 ? -0.06 : 0.06);
    group.add(shoulder);
  });

  const lower = new THREE.Mesh(geometries.sphereSmall, material);
  lower.scale.set(0.18, 0.14, 0.16);
  lower.position.y = 0.58;
  group.add(lower);

  const stem = new THREE.Mesh(geometries.cylinder10, material);
  stem.scale.set(0.05, 0.34, 0.05);
  stem.position.y = -0.12;
  group.add(stem);

  const tip = new THREE.Mesh(geometries.sphereSmall, material);
  tip.scale.set(0.1, 0.08, 0.08);
  tip.position.y = -0.48;
  group.add(tip);

  return group;
}
