import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

function addColumn({ THREE, geometries, group, material, x, z, height = 1.9 }) {
  for (let index = 0; index < 7; index += 1) {
    const bead = new THREE.Mesh(geometries.sphereSmall, material);
    bead.scale.set(0.105, 0.122, 0.105);
    bead.position.set(
      x + Math.sin(index * 0.62) * 0.018,
      0.14 - index * (height / 6.4),
      z + Math.cos(index * 0.74) * 0.014
    );
    group.add(bead);
  }

  const stem = new THREE.Mesh(geometries.cylinder10, material);
  stem.scale.set(0.042, height * 0.42, 0.042);
  stem.position.set(x, -0.68, z);
  group.add(stem);
}

export function createDetailedNMDAR({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const ectoMaterial = renderKit.standardMaterial(FUTURE_PHASE_COLORS.postsNmdar, 0.24, 0.02);
  const stemMaterial = renderKit.standardMaterial(0x49aac8, 0.26, 0.02);
  const tailMaterial = renderKit.standardMaterial(FUTURE_PHASE_COLORS.postsNmdarDeep, 0.24, 0.02);

  [-0.22, 0.22].forEach((x, index) => {
    const upper = new THREE.Mesh(geometries.sphereMedium, ectoMaterial);
    upper.scale.set(0.34, 0.48, 0.28);
    upper.position.set(x, 1.08, index === 0 ? -0.12 : 0.12);
    group.add(upper);

    const mid = new THREE.Mesh(geometries.sphereSmall, ectoMaterial);
    mid.scale.set(0.24, 0.28, 0.2);
    mid.position.set(x * 0.82, 0.76, index === 0 ? -0.06 : 0.06);
    group.add(mid);
  });

  const headCap = new THREE.Mesh(geometries.sphereMedium, ectoMaterial);
  headCap.scale.set(0.72, 0.2, 0.5);
  headCap.position.set(0, 1.34, 0);
  group.add(headCap);

  const topCollar = new THREE.Mesh(geometries.sphereSmall, ectoMaterial);
  topCollar.scale.set(0.34, 0.1, 0.26);
  topCollar.position.set(0, 1.08, 0);
  group.add(topCollar);

  const neck = new THREE.Mesh(geometries.box, ectoMaterial);
  neck.scale.set(0.54, 0.12, 0.22);
  neck.position.set(0, 0.42, 0);
  group.add(neck);

  [-0.42, 0.42].forEach((x, index) => {
    const sideLobe = new THREE.Mesh(geometries.sphereSmall, ectoMaterial);
    sideLobe.scale.set(0.14, 0.18, 0.12);
    sideLobe.position.set(x, 0.94, index === 0 ? -0.14 : 0.14);
    group.add(sideLobe);
  });

  [
    [-0.18, -0.08],
    [0.18, -0.08],
    [-0.08, 0.08],
    [0.08, 0.08]
  ].forEach(([x, z]) => addColumn({
    THREE,
    geometries,
    group,
    material: stemMaterial,
    x,
    z
  }));

  const lowerBridge = new THREE.Mesh(geometries.box, tailMaterial);
  lowerBridge.scale.set(0.42, 0.08, 0.14);
  lowerBridge.position.set(0, -1.14, 0);
  group.add(lowerBridge);

  const tailLeft = renderKit.createTube(FUTURE_PHASE_COLORS.postsNmdarDeep, [
    new THREE.Vector3(-0.12, -0.92, -0.02),
    new THREE.Vector3(-0.22, -1.34, 0.02),
    new THREE.Vector3(-0.34, -1.82, 0.08),
    new THREE.Vector3(-0.42, -2.18, 0.12)
  ], 0.048, 20);
  const tailRight = renderKit.createTube(FUTURE_PHASE_COLORS.postsNmdarDeep, [
    new THREE.Vector3(0.12, -0.92, 0.02),
    new THREE.Vector3(0.22, -1.34, -0.02),
    new THREE.Vector3(0.34, -1.82, -0.08),
    new THREE.Vector3(0.42, -2.18, -0.12)
  ], 0.048, 20);
  group.add(tailLeft, tailRight);

  const tailBridge = new THREE.Mesh(geometries.box, tailMaterial);
  tailBridge.scale.set(0.18, 0.05, 0.1);
  tailBridge.position.set(0, -1.56, 0);
  group.add(tailBridge);

  [-0.24, 0.24].forEach((x, index) => {
    const sideHook = renderKit.createTube(FUTURE_PHASE_COLORS.postsNmdarDeep, [
      new THREE.Vector3(x * 0.34, -0.7, 0),
      new THREE.Vector3(x * 0.72, -0.98, index === 0 ? -0.08 : 0.08),
      new THREE.Vector3(x * 0.58, -1.32, index === 0 ? -0.16 : 0.16)
    ], 0.034, 16);
    group.add(sideHook);
  });

  [-1, 1].forEach((direction) => {
    const spur = renderKit.createTube(FUTURE_PHASE_COLORS.postsNmdarDeep, [
      new THREE.Vector3(0.28 * direction, -1.42, 0.04 * direction),
      new THREE.Vector3(0.48 * direction, -1.72, 0),
      new THREE.Vector3(0.58 * direction, -1.96, -0.08 * direction)
    ], 0.03, 14);
    group.add(spur);
  });

  return group;
}
