import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createLRRTM2({ THREE, geometries, renderKit, mode }) {
  const group = new THREE.Group();

  const ectodomain = renderKit.createTube(SCENE_COLORS.lrrtm2, [
    new THREE.Vector3(0.0, 1.68, compressDepth(mode, 0.08, 0.2)),
    new THREE.Vector3(0.26, 1.34, compressDepth(mode, 0.14, 0.2)),
    new THREE.Vector3(0.3, 0.92, compressDepth(mode, 0.08, 0.2)),
    new THREE.Vector3(0.16, 0.48, compressDepth(mode, -0.04, 0.2)),
    new THREE.Vector3(0.0, 0.02, 0)
  ], 0.08, 24);
  group.add(ectodomain);

  [0.26, 0.14, 0.04].forEach((x, index) => {
    const repeat = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(SCENE_COLORS.lrrtm2, 0.34, 0.03));
    repeat.scale.set(0.14 + index * 0.02, 0.22, mode === 'cut' ? 0.08 : 0.14);
    repeat.position.set(x, 0.98 - index * 0.24, compressDepth(mode, 0.08 - index * 0.04, 0.2));
    group.add(repeat);
  });

  const stem = new THREE.Mesh(geometries.cylinder10, renderKit.standardMaterial(SCENE_COLORS.lrrtm2, 0.34, 0.03));
  stem.scale.set(0.04, 0.26, mode === 'cut' ? 0.03 : 0.05);
  stem.position.y = -0.08;
  group.add(stem);

  const foot = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(SCENE_COLORS.lrrtm2, 0.34, 0.03));
  foot.scale.set(0.09, 0.08, mode === 'cut' ? 0.05 : 0.08);
  foot.position.set(0.0, -0.28, 0);
  group.add(foot);

  return group;
}
