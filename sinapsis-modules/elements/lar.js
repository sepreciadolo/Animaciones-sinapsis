import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createLAR({ THREE, geometries, renderKit, mode }) {
  const group = new THREE.Group();
  const stem = renderKit.createTube(SCENE_COLORS.lar, [
    new THREE.Vector3(-0.12, 0.88, compressDepth(mode, -0.08, 0.2)),
    new THREE.Vector3(-0.04, 0.56, compressDepth(mode, -0.02, 0.2)),
    new THREE.Vector3(0.08, 0.24, compressDepth(mode, 0.04, 0.2)),
    new THREE.Vector3(0.0, -0.06, 0)
  ], 0.06, 20);
  group.add(stem);

  [-0.12, -0.02, 0.1].forEach((offset, index) => {
    const domain = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(SCENE_COLORS.lar, 0.26, 0.02));
    domain.scale.set(0.14 + index * 0.02, 0.18 + index * 0.02, mode === 'cut' ? 0.08 : 0.14);
    domain.position.set(offset, 0.94 - index * 0.24, compressDepth(mode, -0.08 + index * 0.06, 0.2));
    group.add(domain);
  });

  [-0.18, 0.18].forEach((x, index) => {
    const sideDomain = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(SCENE_COLORS.lar, 0.26, 0.02));
    sideDomain.scale.set(0.1, 0.12, mode === 'cut' ? 0.06 : 0.08);
    sideDomain.position.set(x, 0.54, compressDepth(mode, index === 0 ? -0.06 : 0.06, 0.18));
    group.add(sideDomain);
  });

  const tail = new THREE.Mesh(geometries.cylinder10, renderKit.standardMaterial(SCENE_COLORS.lar, 0.26, 0.02));
  tail.scale.set(0.04, 0.22, mode === 'cut' ? 0.03 : 0.05);
  tail.position.y = -0.24;
  group.add(tail);

  const tailTip = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(SCENE_COLORS.lar, 0.26, 0.02));
  tailTip.scale.set(0.08, 0.07, mode === 'cut' ? 0.05 : 0.07);
  tailTip.position.y = -0.46;
  group.add(tailTip);

  const cytoHook = renderKit.createTube(SCENE_COLORS.lar, [
    new THREE.Vector3(0.0, -0.2, 0),
    new THREE.Vector3(0.08, -0.34, compressDepth(mode, 0.04, 0.16)),
    new THREE.Vector3(0.16, -0.52, compressDepth(mode, 0.08, 0.16))
  ], mode === 'cut' ? 0.018 : 0.026, 12);
  group.add(cytoHook);

  return group;
}
