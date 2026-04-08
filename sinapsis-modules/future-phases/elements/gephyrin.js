import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createGephyrin({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.gephyrin, 0.28, 0.02);

  const hub = new THREE.Mesh(geometries.sphereSmall, material);
  hub.scale.set(0.16, 0.12, 0.16);
  hub.position.y = -0.06;
  group.add(hub);

  const spine = new THREE.Mesh(geometries.cylinder10, material);
  spine.scale.set(0.08, 0.72, 0.08);
  group.add(spine);

  [-0.52, 0.52].forEach((x) => {
    const arm = new THREE.Mesh(geometries.cylinder10, material);
    arm.scale.set(0.06, 0.42, 0.06);
    arm.position.set(x * 0.5, -0.34, 0);
    arm.rotation.z = x < 0 ? 1.0 : -1.0;
    group.add(arm);

    const end = new THREE.Mesh(geometries.sphereSmall, material);
    end.scale.set(0.16, 0.14, 0.14);
    end.position.set(x * 0.78, -0.58, 0);
    group.add(end);
  });

  const thirdArm = renderKit.createTube(FUTURE_PHASE_COLORS.gephyrin, [
    new THREE.Vector3(0, -0.12, 0),
    new THREE.Vector3(0.06, -0.44, 0.12),
    new THREE.Vector3(0.0, -0.76, 0.22)
  ], 0.05, 14);
  group.add(thirdArm);

  return group;
}
