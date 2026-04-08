import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createArc({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.arc, 0.22, 0.02);

  const core = new THREE.Mesh(geometries.sphereSmall, material);
  core.scale.set(0.2, 0.26, 0.18);
  group.add(core);

  [-0.22, 0.22].forEach((x) => {
    const wing = new THREE.Mesh(geometries.sphereSmall, material);
    wing.scale.set(0.16, 0.2, 0.14);
    wing.position.set(x, -0.08, 0);
    group.add(wing);
  });

  const tail = new THREE.Mesh(geometries.cylinder10, material);
  tail.scale.set(0.05, 0.22, 0.05);
  tail.position.y = -0.24;
  group.add(tail);

  const bridge = new THREE.Mesh(geometries.box, material);
  bridge.scale.set(0.34, 0.06, 0.12);
  bridge.position.set(0, -0.1, 0);
  group.add(bridge);

  const cap = new THREE.Mesh(geometries.sphereSmall, material);
  cap.scale.set(0.16, 0.12, 0.12);
  cap.position.set(0, 0.22, 0);
  group.add(cap);

  return group;
}
