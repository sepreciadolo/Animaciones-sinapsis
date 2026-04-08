import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createNeuroligin({ THREE, geometries, renderKit, mode }) {
  const group = new THREE.Group();

  const leftArm = renderKit.createTube(SCENE_COLORS.neuroligin, [
    new THREE.Vector3(-0.34, 0.62, 0),
    new THREE.Vector3(-0.16, 0.36, compressDepth(mode, -0.08, 0.18)),
    new THREE.Vector3(0, 0.12, 0)
  ], 0.08, 18);
  const rightArm = renderKit.createTube(SCENE_COLORS.neuroligin, [
    new THREE.Vector3(0.34, 0.62, 0),
    new THREE.Vector3(0.16, 0.36, compressDepth(mode, 0.08, 0.18)),
    new THREE.Vector3(0, 0.12, 0)
  ], 0.08, 18);
  group.add(leftArm, rightArm);

  const crown = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(SCENE_COLORS.neuroligin, 0.28, 0.02));
  crown.scale.set(0.18, 0.19, mode === 'cut' ? 0.08 : 0.14);
  crown.position.set(0, 0.78, 0);
  group.add(crown);

  [-0.18, 0.18].forEach((x, index) => {
    const lobe = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(SCENE_COLORS.neuroligin, 0.28, 0.02));
    lobe.scale.set(0.14, 0.16, mode === 'cut' ? 0.08 : 0.12);
    lobe.position.set(x, 0.46, compressDepth(mode, index === 0 ? -0.06 : 0.06, 0.18));
    group.add(lobe);
  });

  const transmembrane = new THREE.Mesh(geometries.cylinder10, renderKit.standardMaterial(SCENE_COLORS.neurexin, 0.42, 0.02));
  transmembrane.scale.set(0.04, 0.22, mode === 'cut' ? 0.03 : 0.05);
  transmembrane.position.y = -0.08;
  group.add(transmembrane);

  const tail = renderKit.createTube(SCENE_COLORS.neurexin, [
    new THREE.Vector3(0.0, -0.22, 0),
    new THREE.Vector3(0.04, -0.44, compressDepth(mode, 0.04, 0.16)),
    new THREE.Vector3(-0.04, -0.72, compressDepth(mode, -0.04, 0.16))
  ], mode === 'cut' ? 0.024 : 0.034, 14);
  group.add(tail);

  return group;
}
