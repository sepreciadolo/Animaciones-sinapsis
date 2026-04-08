import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createBassoonLeaf({ THREE, renderKit, mode, spec }) {
  const group = new THREE.Group();
  const blade = renderKit.createEllipsoid(SCENE_COLORS.bassoon, {
    x: spec.sx,
    y: spec.sy,
    z: compressDepth(mode, spec.sz, 0.4)
  }, 0.3, 0.02);
  group.add(blade);

  const spine = renderKit.createTube(SCENE_COLORS.bassoon, [
    new THREE.Vector3(-spec.sx * 0.36, -spec.sy * 0.12, compressDepth(mode, -spec.sz * 0.08, 0.3)),
    new THREE.Vector3(-spec.sx * 0.08, spec.sy * 0.08, compressDepth(mode, spec.sz * 0.04, 0.3)),
    new THREE.Vector3(spec.sx * 0.24, spec.sy * 0.28, compressDepth(mode, spec.sz * 0.08, 0.3))
  ], Math.max(0.04, spec.sy * 0.06), 18);
  group.add(spine);

  [-1, 1].forEach((direction, index) => {
    const bud = renderKit.createEllipsoid(SCENE_COLORS.bassoon, {
      x: spec.sx * 0.16,
      y: spec.sy * 0.18,
      z: compressDepth(mode, spec.sz * 0.12, 0.3)
    }, 0.22, 0.02);
    bud.position.set(direction * spec.sx * 0.26, spec.sy * (index === 0 ? 0.08 : -0.06), compressDepth(mode, direction * spec.sz * 0.06, 0.24));
    bud.rotation.z = direction * 0.28;
    group.add(bud);
  });

  const tip = renderKit.createEllipsoid(SCENE_COLORS.bassoon, {
    x: spec.sx * 0.14,
    y: spec.sy * 0.12,
    z: compressDepth(mode, spec.sz * 0.1, 0.3)
  }, 0.2, 0.02);
  tip.position.set(spec.sx * 0.44, spec.sy * 0.2, 0);
  group.add(tip);

  group.position.set(spec.x, spec.y, compressDepth(mode, spec.z, 0.2));
  group.rotation.z = spec.rz;
  group.rotation.x = spec.rx;
  group.traverse((child) => { child.castShadow = true; });
  return group;
}
