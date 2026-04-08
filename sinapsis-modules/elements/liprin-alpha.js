import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createLiprinAlpha({ THREE, renderKit, mode }) {
  const group = new THREE.Group();
  const branches = [
    [[-0.94, 0.22, 0.0], [-0.46, 0.52, 0.1], [0.04, 0.64, 0.06], [0.54, 0.78, -0.06]],
    [[-0.6, -0.12, -0.12], [-0.2, 0.12, -0.02], [0.2, 0.26, 0.08], [0.72, 0.42, 0.16]],
    [[-0.22, -0.18, 0.14], [0.08, 0.02, 0.04], [0.4, 0.18, -0.04], [0.82, 0.36, -0.12]]
  ];

  branches.forEach((points) => {
    const vectors = points.map((point) => new THREE.Vector3(point[0], point[1], compressDepth(mode, point[2], 0.22)));
    group.add(renderKit.createTube(SCENE_COLORS.liprinAlpha, vectors, 0.055, 22));
  });

  const mainStem = renderKit.createTube(SCENE_COLORS.liprinAlpha, [
    new THREE.Vector3(-0.94, 0.02, compressDepth(mode, -0.04, 0.22)),
    new THREE.Vector3(-0.18, 0.18, compressDepth(mode, 0.04, 0.22)),
    new THREE.Vector3(0.46, 0.24, compressDepth(mode, -0.02, 0.22)),
    new THREE.Vector3(0.96, 0.34, compressDepth(mode, 0.02, 0.22))
  ], 0.045, 18);
  group.add(mainStem);

  [-0.7, -0.08, 0.56].forEach((x, index) => {
    const head = renderKit.createEllipsoid(SCENE_COLORS.liprinAlpha, {
      x: 0.14,
      y: 0.18,
      z: mode === 'cut' ? 0.08 : 0.12
    }, 0.24, 0.02);
    head.position.set(x, 0.22 + index * 0.12, compressDepth(mode, index % 2 === 0 ? 0.08 : -0.08, 0.2));
    group.add(head);
  });

  const centralClamp = renderKit.createEllipsoid(SCENE_COLORS.liprinAlpha, {
    x: 0.16,
    y: 0.1,
    z: mode === 'cut' ? 0.06 : 0.1
  }, 0.24, 0.02);
  centralClamp.position.set(0.06, 0.3, 0);
  group.add(centralClamp);

  [0.7, 0.9].forEach((x, index) => {
    const terminal = renderKit.createEllipsoid(SCENE_COLORS.liprinAlpha, {
      x: 0.1 + index * 0.02,
      y: 0.12 + index * 0.02,
      z: mode === 'cut' ? 0.06 : 0.08
    }, 0.24, 0.02);
    terminal.position.set(x, 0.42 + index * 0.08, compressDepth(mode, index === 0 ? 0.1 : -0.08, 0.18));
    group.add(terminal);
  });

  return group;
}
