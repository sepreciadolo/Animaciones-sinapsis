import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createNeurexin({ THREE, geometries, renderKit, mode }) {
  const group = new THREE.Group();

  const ecto = renderKit.createTube(SCENE_COLORS.neurexin, [
    new THREE.Vector3(0.0, 2.02, 0),
    new THREE.Vector3(0.1, 1.54, compressDepth(mode, 0.12, 0.22)),
    new THREE.Vector3(-0.04, 1.1, compressDepth(mode, -0.08, 0.22)),
    new THREE.Vector3(0.06, 0.58, compressDepth(mode, 0.04, 0.22)),
    new THREE.Vector3(0.0, 0.04, 0)
  ], 0.05, 32);
  group.add(ecto);

  const head = renderKit.createEllipsoid(SCENE_COLORS.neurexinHead, {
    x: 0.2,
    y: 0.28,
    z: mode === 'cut' ? 0.08 : 0.18
  }, 0.3, 0.02);
  head.position.set(0.0, 2.04, 0);
  group.add(head);

  [1.54, 1.18, 0.82].forEach((y, index) => {
    const midBead = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(SCENE_COLORS.neurexinHead, 0.32, 0.02));
    midBead.scale.set(0.12 + index * 0.02, 0.14 + index * 0.02, mode === 'cut' ? 0.07 : 0.12);
    midBead.position.set(index % 2 === 0 ? 0.06 : -0.04, y, compressDepth(mode, index % 2 === 0 ? 0.06 : -0.06, 0.2));
    group.add(midBead);
  });

  const transmembrane = new THREE.Mesh(geometries.cylinder10, renderKit.standardMaterial(SCENE_COLORS.neurexin, 0.36, 0.02));
  transmembrane.scale.set(0.04, 0.28, mode === 'cut' ? 0.03 : 0.05);
  transmembrane.position.y = -0.02;
  group.add(transmembrane);

  const cytotail = renderKit.createTube(SCENE_COLORS.neurexin, [
    new THREE.Vector3(0, -0.16, 0),
    new THREE.Vector3(0.04, -0.38, compressDepth(mode, 0.06, 0.18)),
    new THREE.Vector3(-0.02, -0.64, compressDepth(mode, -0.05, 0.18)),
    new THREE.Vector3(0.02, -0.9, compressDepth(mode, 0.03, 0.18))
  ], 0.028, 18);
  group.add(cytotail);

  return group;
}
