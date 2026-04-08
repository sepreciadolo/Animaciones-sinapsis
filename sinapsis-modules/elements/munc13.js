import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createMunc13Rod({ renderKit, mode, spec }) {
  const group = new THREE.Group();
  const rod = renderKit.createCapsuleLike(SCENE_COLORS.munc13, 0.11, spec.len, mode === 'cut' ? 0.55 : 1, 0.34, 0.02);
  group.add(rod);

  const head = renderKit.createEllipsoid(SCENE_COLORS.munc13, {
    x: 0.22,
    y: 0.18,
    z: mode === 'cut' ? 0.1 : 0.16
  }, 0.28, 0.02);
  head.position.y = spec.len * 0.34;
  group.add(head);

  const tail = renderKit.createEllipsoid(SCENE_COLORS.munc13, {
    x: 0.18,
    y: 0.14,
    z: mode === 'cut' ? 0.08 : 0.12
  }, 0.3, 0.02);
  tail.position.y = -spec.len * 0.32;
  group.add(tail);

  const midClamp = renderKit.createEllipsoid(SCENE_COLORS.munc13, {
    x: 0.16,
    y: 0.1,
    z: mode === 'cut' ? 0.08 : 0.12
  }, 0.3, 0.02);
  midClamp.position.y = spec.len * 0.02;
  group.add(midClamp);

  [-1, 1].forEach((direction) => {
    const wing = renderKit.createEllipsoid(SCENE_COLORS.munc13, {
      x: 0.1,
      y: 0.14,
      z: mode === 'cut' ? 0.06 : 0.1
    }, 0.3, 0.02);
    wing.position.set(direction * 0.14, spec.len * 0.18, 0);
    wing.rotation.z = direction * 0.34;
    group.add(wing);
  });

  const tailTip = renderKit.createEllipsoid(SCENE_COLORS.munc13, {
    x: 0.12,
    y: 0.09,
    z: mode === 'cut' ? 0.06 : 0.08
  }, 0.3, 0.02);
  tailTip.position.y = -spec.len * 0.46;
  group.add(tailTip);

  group.position.set(spec.x, spec.y, compressDepth(mode, spec.z, 0.24));
  group.rotation.z = spec.rz;
  group.rotation.x = spec.rx;
  group.castShadow = true;
  return group;
}
