import { SCENE_COLORS } from '../core/constants.js';

export function createGKAP({ THREE, geometries, renderKit, mode }) {
  if (!THREE || !geometries) {
    return renderKit.createEllipsoid(SCENE_COLORS.gkap, {
      x: 0.2,
      y: 0.28,
      z: mode === 'cut' ? 0.08 : 0.14
    }, 0.22, 0.02);
  }

  const group = new THREE.Group();
  const material = renderKit.standardMaterial(SCENE_COLORS.gkap, 0.22, 0.02);

  const node = new THREE.Mesh(geometries.sphereSmall, material);
  node.scale.set(0.18, 0.24, mode === 'cut' ? 0.08 : 0.14);
  group.add(node);

  [-0.1, 0.1].forEach((x, index) => {
    const arm = new THREE.Mesh(geometries.cylinder10, material);
    arm.scale.set(0.025, 0.12, mode === 'cut' ? 0.03 : 0.05);
    arm.position.set(x, -0.18, 0);
    group.add(arm);

    const foot = new THREE.Mesh(geometries.sphereSmall, material);
    foot.scale.set(0.07, 0.08, mode === 'cut' ? 0.05 : 0.07);
    foot.position.set(x * 1.2, -0.32, index === 0 ? -0.03 : 0.03);
    group.add(foot);
  });

  const head = new THREE.Mesh(geometries.sphereSmall, material);
  head.scale.set(0.12, 0.1, mode === 'cut' ? 0.06 : 0.1);
  head.position.set(0.0, 0.18, 0);
  group.add(head);

  const linker = renderKit.createTube(SCENE_COLORS.gkap, [
    new THREE.Vector3(-0.14, 0.02, 0),
    new THREE.Vector3(-0.04, -0.12, 0.03),
    new THREE.Vector3(0.14, -0.02, 0)
  ], mode === 'cut' ? 0.02 : 0.028, 12);
  group.add(linker);

  const crossLink = renderKit.createTube(SCENE_COLORS.gkap, [
    new THREE.Vector3(-0.1, -0.06, 0),
    new THREE.Vector3(0.0, 0.02, mode === 'cut' ? 0.03 : 0.05),
    new THREE.Vector3(0.1, -0.06, 0)
  ], mode === 'cut' ? 0.018 : 0.024, 10);
  group.add(crossLink);

  [-0.18, 0.18].forEach((x, index) => {
    const sideNode = new THREE.Mesh(geometries.sphereSmall, material);
    sideNode.scale.set(0.07, 0.08, mode === 'cut' ? 0.04 : 0.06);
    sideNode.position.set(x, 0.02, index === 0 ? -0.04 : 0.04);
    group.add(sideNode);
  });

  return group;
}
