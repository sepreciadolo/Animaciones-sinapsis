import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createRIMBP({ THREE, renderKit, mode }) {
  const group = new THREE.Group();
  const armSets = [
    [[0, 0, 0], [-0.28, 0.26, -0.08], [-0.64, 0.4, -0.14]],
    [[0, 0, 0], [0.0, 0.3, 0.04], [0.0, 0.62, 0.1]],
    [[0, 0, 0], [0.28, 0.24, 0.08], [0.62, 0.38, 0.14]]
  ];

  armSets.forEach((points) => {
    const vectors = points.map((point) => new THREE.Vector3(point[0], point[1], compressDepth(mode, point[2], 0.22)));
    group.add(renderKit.createTube(SCENE_COLORS.rimbp, vectors, 0.05, 18));
  });

  const lowerBrace = renderKit.createTube(SCENE_COLORS.rimbp, [
    new THREE.Vector3(-0.38, 0.16, compressDepth(mode, -0.08, 0.18)),
    new THREE.Vector3(0.0, -0.02, 0),
    new THREE.Vector3(0.36, 0.14, compressDepth(mode, 0.08, 0.18))
  ], 0.03, 14);
  group.add(lowerBrace);

  const hub = renderKit.createEllipsoid(SCENE_COLORS.rimbp, {
    x: 0.18,
    y: 0.14,
    z: mode === 'cut' ? 0.08 : 0.12
  }, 0.22, 0.02);
  hub.position.set(0, 0.02, 0);
  group.add(hub);

  [-0.64, 0.0, 0.62].forEach((x, index) => {
    const node = renderKit.createEllipsoid(SCENE_COLORS.rimbp, {
      x: 0.12,
      y: 0.16,
      z: mode === 'cut' ? 0.07 : 0.1
    }, 0.2, 0.02);
    node.position.set(x, index === 1 ? 0.64 : 0.42, compressDepth(mode, index === 0 ? -0.12 : (index === 2 ? 0.12 : 0.06), 0.2));
    group.add(node);
  });

  [-0.26, 0.26].forEach((x, index) => {
    const leaf = renderKit.createEllipsoid(SCENE_COLORS.rimbp, {
      x: 0.08,
      y: 0.12,
      z: mode === 'cut' ? 0.05 : 0.08
    }, 0.2, 0.02);
    leaf.position.set(x, 0.22, compressDepth(mode, index === 0 ? -0.08 : 0.08, 0.18));
    leaf.rotation.z = index === 0 ? -0.34 : 0.34;
    group.add(leaf);
  });

  return group;
}
