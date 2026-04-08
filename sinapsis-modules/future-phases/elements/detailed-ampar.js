import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

function addBeadedStem({ THREE, geometries, group, material, x, z, height = 1.84, beadScale = 0.11 }) {
  for (let index = 0; index < 8; index += 1) {
    const bead = new THREE.Mesh(geometries.sphereSmall, material);
    bead.scale.set(beadScale, beadScale * 1.18, beadScale);
    bead.position.set(
      x + Math.sin(index * 0.74) * 0.02,
      0.2 - index * (height / 7.2),
      z + Math.cos(index * 0.64) * 0.018
    );
    group.add(bead);
  }

  const axis = new THREE.Mesh(geometries.cylinder10, material);
  axis.scale.set(beadScale * 0.42, height * 0.44, beadScale * 0.42);
  axis.position.set(x, -0.62, z);
  group.add(axis);
}

export function createDetailedAMPAR({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const ectoMaterial = renderKit.standardMaterial(FUTURE_PHASE_COLORS.postsAmpar, 0.22, 0.02);
  const stemMaterial = renderKit.standardMaterial(0x43b7cc, 0.24, 0.02);
  const tailMaterial = renderKit.standardMaterial(0x9d88d8, 0.26, 0.02);
  const tarpMaterial = renderKit.standardMaterial(FUTURE_PHASE_COLORS.tarp, 0.18, 0.02);

  [
    [-0.28, 1.1, -0.12],
    [0.28, 1.1, -0.12],
    [-0.18, 0.86, 0.16],
    [0.18, 0.86, 0.16]
  ].forEach(([x, y, z], index) => {
    const lobe = new THREE.Mesh(geometries.sphereMedium, ectoMaterial);
    lobe.scale.set(0.34, 0.44, 0.26);
    lobe.position.set(x, y, z);
    lobe.rotation.z = index % 2 === 0 ? 0.18 : -0.18;
    group.add(lobe);
  });

  const crown = new THREE.Mesh(geometries.sphereMedium, ectoMaterial);
  crown.scale.set(0.82, 0.22, 0.56);
  crown.position.set(0, 1.32, 0.02);
  group.add(crown);

  const lowerCrown = new THREE.Mesh(geometries.sphereMedium, ectoMaterial);
  lowerCrown.scale.set(0.54, 0.18, 0.42);
  lowerCrown.position.set(0, 0.54, 0.02);
  group.add(lowerCrown);

  const vestibule = new THREE.Mesh(geometries.sphereSmall, ectoMaterial);
  vestibule.scale.set(0.28, 0.12, 0.28);
  vestibule.position.set(0, 0.88, 0.02);
  group.add(vestibule);

  [
    [-0.44, 0.92, 0.02],
    [0.44, 0.92, 0.02],
    [-0.3, 0.66, -0.18],
    [0.3, 0.66, 0.18]
  ].forEach(([x, y, z]) => {
    const hinge = new THREE.Mesh(geometries.sphereSmall, ectoMaterial);
    hinge.scale.set(0.11, 0.15, 0.11);
    hinge.position.set(x, y, z);
    group.add(hinge);
  });

  [
    [-0.22, -0.04],
    [0.22, -0.04],
    [-0.08, 0.1],
    [0.08, 0.1]
  ].forEach(([x, z]) => addBeadedStem({
    THREE,
    geometries,
    group,
    material: stemMaterial,
    x,
    z
  }));

  const lowerBridge = new THREE.Mesh(geometries.box, tailMaterial);
  lowerBridge.scale.set(0.56, 0.08, 0.16);
  lowerBridge.position.set(0, -1.18, 0);
  group.add(lowerBridge);

  [-0.22, 0.22].forEach((x, index) => {
    const sideArm = renderKit.createTube(0x9d88d8, [
      new THREE.Vector3(x * 0.42, -0.76, 0),
      new THREE.Vector3(x * 0.68, -1.0, index === 0 ? -0.1 : 0.1),
      new THREE.Vector3(x * 0.92, -1.28, index === 0 ? -0.12 : 0.12)
    ], 0.04, 16);
    group.add(sideArm);
  });

  [-0.42, 0.42].forEach((x, index) => {
    const tarpHead = new THREE.Mesh(geometries.sphereSmall, tarpMaterial);
    tarpHead.scale.set(0.16, 0.26, 0.12);
    tarpHead.position.set(x * 0.7, 0.82, index === 0 ? 0.16 : -0.16);
    group.add(tarpHead);

    const tarpLoop = renderKit.createTube(FUTURE_PHASE_COLORS.tarp, [
      new THREE.Vector3(x * 0.48, 0.34, index === 0 ? 0.08 : -0.08),
      new THREE.Vector3(x * 0.76, 0.62, 0),
      new THREE.Vector3(x * 0.62, 1.04, index === 0 ? 0.05 : -0.05)
    ], 0.042, 18);
    group.add(tarpLoop);
  });

  [-0.18, 0.18].forEach((x, index) => {
    const linker = renderKit.createTube(0x58bfd1, [
      new THREE.Vector3(x, 0.32, index === 0 ? -0.06 : 0.06),
      new THREE.Vector3(x * 1.2, 0.08, 0),
      new THREE.Vector3(x * 0.86, -0.24, index === 0 ? 0.04 : -0.04)
    ], 0.034, 16);
    group.add(linker);
  });

  const tailFan = new THREE.Group();
  [-0.22, 0.0, 0.22].forEach((offset, index) => {
    const strand = renderKit.createTube(0x8768c1, [
      new THREE.Vector3(offset * 0.3, -1.18, 0),
      new THREE.Vector3(offset * 0.72, -1.48, index % 2 === 0 ? -0.08 : 0.08),
      new THREE.Vector3(offset, -1.78, index === 1 ? 0 : (index === 0 ? -0.14 : 0.14))
    ], 0.042, 18);
    tailFan.add(strand);
  });
  group.add(tailFan);

  const tailClamp = new THREE.Mesh(geometries.box, tailMaterial);
  tailClamp.scale.set(0.22, 0.05, 0.12);
  tailClamp.position.set(0, -1.44, 0);
  group.add(tailClamp);

  return group;
}
