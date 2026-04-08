import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createAMPAR({ THREE, geometries, renderKit, mode }) {
  const group = new THREE.Group();
  const ectoMaterial = renderKit.standardMaterial(SCENE_COLORS.ampar, 0.22, 0.03);
  const stemMaterial = renderKit.standardMaterial(0x48bfd0, 0.24, 0.02);
  const tailMaterial = renderKit.standardMaterial(0x9a87d8, 0.24, 0.02);
  const crownDepth = mode === 'cut' ? 0.09 : 0.18;

  [
    { x: -0.24, z: -0.11 },
    { x: 0.24, z: -0.11 },
    { x: -0.12, z: 0.12 },
    { x: 0.12, z: 0.12 }
  ].forEach((item, index) => {
    const ecto = new THREE.Mesh(geometries.cylinder10, ectoMaterial);
    ecto.scale.set(0.14, 0.38, mode === 'cut' ? 0.08 : 0.16);
    ecto.position.set(item.x, 0.46, compressDepth(mode, item.z, 0.24));
    ecto.rotation.z = index % 2 === 0 ? 0.08 : -0.08;
    group.add(ecto);

    const crown = new THREE.Mesh(geometries.sphereSmall, ectoMaterial);
    crown.scale.set(0.22, 0.24, crownDepth);
    crown.position.set(item.x * 1.02, 0.9, compressDepth(mode, item.z, 0.24));
    group.add(crown);
  });

  const cap = new THREE.Mesh(geometries.sphereSmall, ectoMaterial);
  cap.scale.set(0.42, 0.16, mode === 'cut' ? 0.11 : 0.24);
  cap.position.set(0, 1.08, 0);
  group.add(cap);

  const poreRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.034, 10, 22), stemMaterial);
  poreRing.rotation.x = Math.PI * 0.5;
  poreRing.position.set(0, 0.18, 0);
  poreRing.scale.z = mode === 'cut' ? 0.58 : 1.0;
  group.add(poreRing);

  [
    { x: -0.18, z: -0.08 },
    { x: 0.18, z: -0.08 },
    { x: -0.08, z: 0.1 },
    { x: 0.08, z: 0.1 }
  ].forEach((item, index) => {
    for (let beadIndex = 0; beadIndex < 4; beadIndex += 1) {
      const bead = new THREE.Mesh(geometries.sphereSmall, stemMaterial);
      bead.scale.set(0.08, 0.09, mode === 'cut' ? 0.04 : 0.07);
      bead.position.set(
        item.x,
        0.02 - beadIndex * 0.24,
        compressDepth(mode, item.z + Math.sin(beadIndex + index) * 0.01, 0.24)
      );
      group.add(bead);
    }
  });

  const bridge = new THREE.Mesh(geometries.box, stemMaterial);
  bridge.scale.set(0.54, 0.1, mode === 'cut' ? 0.1 : 0.18);
  bridge.position.set(0, 0.02, 0);
  group.add(bridge);

  [-0.34, 0.34].forEach((x, index) => {
    const fin = renderKit.createTube(stemMaterial.color.getHex(), [
      new THREE.Vector3(x * 0.56, 0.16, index === 0 ? -0.06 : 0.06),
      new THREE.Vector3(x * 0.8, 0.44, 0),
      new THREE.Vector3(x * 0.68, 0.78, index === 0 ? -0.04 : 0.04)
    ], mode === 'cut' ? 0.024 : 0.034, 14);
    group.add(fin);
  });

  [-0.14, 0.14].forEach((x, index) => {
    const tail = renderKit.createTube(tailMaterial.color.getHex(), [
      new THREE.Vector3(x, -0.74, 0),
      new THREE.Vector3(x * 1.1, -1.0, index === 0 ? -0.04 : 0.04),
      new THREE.Vector3(x * 1.26, -1.28, index === 0 ? -0.06 : 0.06)
    ], mode === 'cut' ? 0.03 : 0.04, 16);
    group.add(tail);
  });

  return group;
}
