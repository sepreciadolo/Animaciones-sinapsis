import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createGluD1({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.glud1, 0.32, 0.02);
  [-0.18, 0.18].forEach((offset) => {
    const ecto = new THREE.Mesh(geometries.cylinder10, material);
    ecto.scale.set(0.18, 0.44, 0.16);
    ecto.position.set(offset, 0.32, 0);
    group.add(ecto);
  });

  const crown = new THREE.Mesh(geometries.sphereSmall, material);
  crown.scale.set(0.42, 0.32, 0.28);
  crown.position.y = 0.82;
  group.add(crown);

  [-0.22, 0.22].forEach((x, index) => {
    const lobe = new THREE.Mesh(geometries.sphereSmall, material);
    lobe.scale.set(0.14, 0.18, 0.12);
    lobe.position.set(x, 0.58, index === 0 ? -0.08 : 0.08);
    group.add(lobe);
  });

  const stem = new THREE.Mesh(geometries.cylinder10, material);
  stem.scale.set(0.11, 0.32, 0.11);
  stem.position.y = -0.22;
  group.add(stem);

  const foot = new THREE.Mesh(geometries.sphereSmall, material);
  foot.scale.set(0.12, 0.08, 0.1);
  foot.position.y = -0.5;
  group.add(foot);

  return group;
}
