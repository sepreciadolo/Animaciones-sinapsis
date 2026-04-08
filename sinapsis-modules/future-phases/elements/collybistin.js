import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createCollybistin({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.collybistin, 0.24, 0.02);

  const spine = new THREE.Mesh(geometries.cylinder10, material);
  spine.scale.set(0.07, 0.42, 0.07);
  group.add(spine);

  [-0.26, 0.26].forEach((x) => {
    const arm = new THREE.Mesh(geometries.box, material);
    arm.scale.set(0.28, 0.08, 0.12);
    arm.position.set(x, 0.18, 0);
    arm.rotation.z = x < 0 ? 0.26 : -0.26;
    group.add(arm);
  });

  const head = new THREE.Mesh(geometries.sphereSmall, material);
  head.scale.set(0.18, 0.14, 0.16);
  head.position.set(0, 0.44, 0);
  group.add(head);

  const ph = new THREE.Mesh(geometries.sphereSmall, material);
  ph.scale.set(0.14, 0.12, 0.14);
  ph.position.set(0, -0.32, 0);
  group.add(ph);

  const sideLoop = renderKit.createTube(FUTURE_PHASE_COLORS.collybistin, [
    new THREE.Vector3(-0.06, 0.02, 0),
    new THREE.Vector3(-0.18, -0.18, -0.06),
    new THREE.Vector3(-0.08, -0.38, -0.02)
  ], 0.024, 10);
  group.add(sideLoop);

  const sh3 = new THREE.Mesh(geometries.sphereSmall, material);
  sh3.scale.set(0.1, 0.08, 0.1);
  sh3.position.set(0.16, 0.02, 0.06);
  group.add(sh3);

  return group;
}
