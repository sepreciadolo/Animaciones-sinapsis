import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createNMDAR({ THREE, geometries, renderKit, mode }) {
  const group = new THREE.Group();
  const ectoMaterial = renderKit.standardMaterial(SCENE_COLORS.nmdar, 0.22, 0.03);
  const stemMaterial = renderKit.standardMaterial(0x4ab1ca, 0.24, 0.02);

  [
    { x: -0.22, z: -0.1 },
    { x: 0.22, z: -0.1 },
    { x: -0.1, z: 0.11 },
    { x: 0.1, z: 0.11 }
  ].forEach((item, index) => {
    const ecto = new THREE.Mesh(geometries.cylinder10, ectoMaterial);
    ecto.scale.set(0.12, 0.3, mode === 'cut' ? 0.06 : 0.12);
    ecto.position.set(item.x, 0.46, compressDepth(mode, item.z, 0.24));
    ecto.rotation.z = index % 2 === 0 ? 0.08 : -0.08;
    group.add(ecto);

    const crown = new THREE.Mesh(geometries.sphereSmall, ectoMaterial);
    crown.scale.set(0.18, 0.2, mode === 'cut' ? 0.08 : 0.14);
    crown.position.set(item.x * 1.02, 0.82, compressDepth(mode, item.z, 0.24));
    group.add(crown);
  });

  const cap = new THREE.Mesh(geometries.sphereSmall, ectoMaterial);
  cap.scale.set(0.36, 0.14, mode === 'cut' ? 0.1 : 0.2);
  cap.position.set(0, 1.0, 0);
  group.add(cap);

  const upperBridge = new THREE.Mesh(geometries.box, ectoMaterial);
  upperBridge.scale.set(0.42, 0.08, mode === 'cut' ? 0.08 : 0.14);
  upperBridge.position.set(0, 0.66, 0);
  group.add(upperBridge);

  [
    { x: -0.18, z: -0.08 },
    { x: 0.18, z: -0.08 },
    { x: -0.08, z: 0.08 },
    { x: 0.08, z: 0.08 }
  ].forEach((item, index) => {
    for (let beadIndex = 0; beadIndex < 4; beadIndex += 1) {
      const bead = new THREE.Mesh(geometries.sphereSmall, stemMaterial);
      bead.scale.set(0.075, 0.086, mode === 'cut' ? 0.04 : 0.06);
      bead.position.set(
        item.x,
        0.0 - beadIndex * 0.24,
        compressDepth(mode, item.z + Math.sin(index + beadIndex) * 0.01, 0.24)
      );
      group.add(bead);
    }
  });

  const bridge = new THREE.Mesh(geometries.box, ectoMaterial);
  bridge.scale.set(0.52, 0.12, mode === 'cut' ? 0.1 : 0.18);
  bridge.position.set(0, 0.02, 0);
  group.add(bridge);

  const poreRing = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.032, 10, 22), stemMaterial);
  poreRing.rotation.x = Math.PI * 0.5;
  poreRing.position.set(0, 0.12, 0);
  poreRing.scale.z = mode === 'cut' ? 0.58 : 1.0;
  group.add(poreRing);

  [-0.14, 0.14].forEach((x, index) => {
    const tail = renderKit.createTube(SCENE_COLORS.nmdarDeep || SCENE_COLORS.nmdar, [
      new THREE.Vector3(x, -0.74, 0),
      new THREE.Vector3(x * 1.12, -1.06, index === 0 ? -0.04 : 0.04),
      new THREE.Vector3(x * 1.34, -1.5, index === 0 ? -0.08 : 0.08)
    ], mode === 'cut' ? 0.03 : 0.04, 16);
    group.add(tail);
  });

  return group;
}
