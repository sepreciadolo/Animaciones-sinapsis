import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createPiccolo({ THREE, renderKit, mode }) {
  const group = new THREE.Group();
  const branches = [
    [[-1.2, 0.18, -0.14], [-0.56, 0.46, -0.06], [0.12, 0.52, 0.02], [0.96, 0.84, 0.14]],
    [[-0.92, 0.0, 0.18], [-0.32, 0.22, 0.12], [0.38, 0.36, 0.04], [1.18, 0.58, -0.06]],
    [[-0.44, -0.06, -0.2], [0.06, 0.12, -0.08], [0.56, 0.26, 0.02], [1.08, 0.48, 0.16]]
  ];

  branches.forEach((points) => {
    const vectors = points.map((point) => new THREE.Vector3(point[0], point[1], compressDepth(mode, point[2], 0.24)));
    group.add(renderKit.createTube(SCENE_COLORS.piccolo, vectors, 0.06, 26));
  });

  const backbone = renderKit.createTube(SCENE_COLORS.piccolo, [
    new THREE.Vector3(-1.26, 0.06, compressDepth(mode, -0.04, 0.22)),
    new THREE.Vector3(-0.54, 0.22, compressDepth(mode, 0.02, 0.22)),
    new THREE.Vector3(0.16, 0.32, 0),
    new THREE.Vector3(1.14, 0.54, compressDepth(mode, 0.04, 0.22))
  ], 0.05, 22);
  group.add(backbone);

  [-0.82, -0.18, 0.42, 0.98].forEach((x, index) => {
    const node = renderKit.createEllipsoid(SCENE_COLORS.piccolo, {
      x: 0.16,
      y: 0.18,
      z: mode === 'cut' ? 0.08 : 0.12
    }, 0.24, 0.02);
    node.position.set(x, 0.12 + index * 0.12, compressDepth(mode, index % 2 === 0 ? -0.06 : 0.06, 0.22));
    node.rotation.z = index % 2 === 0 ? 0.22 : -0.18;
    group.add(node);
  });

  return group;
}
