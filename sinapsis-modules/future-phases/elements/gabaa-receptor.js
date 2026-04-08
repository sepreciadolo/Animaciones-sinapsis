import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createGABAAReceptor({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.gabaar, 0.24, 0.02);

  [-0.24, 0.24].forEach((offset) => {
    const wing = new THREE.Mesh(geometries.cylinder10, material);
    wing.scale.set(0.16, 0.52, 0.12);
    wing.position.set(offset, 0.34, 0);
    wing.rotation.z = offset < 0 ? 0.1 : -0.1;
    group.add(wing);
  });

  [-0.12, 0.12, 0].forEach((offset, index) => {
    const stave = new THREE.Mesh(geometries.cylinder10, material);
    stave.scale.set(0.12, index === 2 ? 0.48 : 0.44, 0.1);
    stave.position.set(offset, 0.22, index === 2 ? 0.12 : -0.12);
    group.add(stave);
  });

  const crown = new THREE.Mesh(geometries.sphereSmall, material);
  crown.scale.set(0.4, 0.26, 0.24);
  crown.position.y = 0.84;
  group.add(crown);

  const poreRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 10, 20), material);
  poreRing.rotation.x = Math.PI * 0.5;
  poreRing.position.y = 0.18;
  group.add(poreRing);

  const tail = new THREE.Mesh(geometries.cylinder10, material);
  tail.scale.set(0.12, 0.28, 0.08);
  tail.position.y = -0.18;
  group.add(tail);

  return group;
}
