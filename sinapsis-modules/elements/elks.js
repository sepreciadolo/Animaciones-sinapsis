import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createELKS({ THREE, geometries, renderKit, mode }) {
  const group = new THREE.Group();
  const nodeMaterial = renderKit.standardMaterial(SCENE_COLORS.elks, 0.26, 0.02);

  [
    [[-0.84, 0.04, -0.12], [-0.32, 0.42, -0.04], [0.16, 0.88, 0.04], [0.58, 1.16, 0.12]],
    [[-0.58, -0.08, 0.14], [-0.12, 0.2, 0.08], [0.42, 0.52, 0.0], [0.92, 0.96, -0.08]],
    [[-0.14, -0.12, -0.18], [0.16, 0.18, -0.06], [0.42, 0.56, 0.06], [0.72, 1.02, 0.14]]
  ].forEach((points) => {
    const vectors = points.map((point) => new THREE.Vector3(point[0], point[1], compressDepth(mode, point[2], 0.24)));
    group.add(renderKit.createTube(SCENE_COLORS.elks, vectors, 0.052, 24));
  });

  [
    [-0.84, 0.04, -0.12],
    [-0.32, 0.42, -0.04],
    [0.16, 0.88, 0.04],
    [0.58, 1.16, 0.12]
  ].forEach((point) => {
    const node = new THREE.Mesh(geometries.sphereSmall, nodeMaterial);
    node.scale.set(0.12, 0.12, mode === 'cut' ? 0.07 : 0.12);
    node.position.set(point[0], point[1], compressDepth(mode, point[2], 0.24));
    group.add(node);
  });

  const sideRail = renderKit.createTube(SCENE_COLORS.elks, [
    new THREE.Vector3(-0.76, -0.08, compressDepth(mode, 0.16, 0.24)),
    new THREE.Vector3(-0.18, 0.18, compressDepth(mode, 0.08, 0.24)),
    new THREE.Vector3(0.36, 0.66, compressDepth(mode, -0.04, 0.24)),
    new THREE.Vector3(0.86, 1.08, compressDepth(mode, -0.12, 0.24))
  ], 0.04, 20);
  group.add(sideRail);

  [-0.48, 0.02, 0.48].forEach((x, index) => {
    const branch = renderKit.createTube(SCENE_COLORS.elks, [
      new THREE.Vector3(x, 0.24 + index * 0.18, 0),
      new THREE.Vector3(x + 0.14, 0.44 + index * 0.18, compressDepth(mode, index % 2 === 0 ? 0.08 : -0.08, 0.2)),
      new THREE.Vector3(x + 0.24, 0.62 + index * 0.2, compressDepth(mode, index % 2 === 0 ? 0.12 : -0.12, 0.2))
    ], 0.032, 16);
    group.add(branch);
  });

  return group;
}
