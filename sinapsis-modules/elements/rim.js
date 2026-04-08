import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createRimArc({ THREE, renderKit, mode, spec }) {
  const group = new THREE.Group();
  const points = spec.points.map((point) => new THREE.Vector3(point[0], point[1], compressDepth(mode, point[2], 0.22)));
  const arc = renderKit.createTube(SCENE_COLORS.rim, points, spec.radius, 26);
  group.add(arc);

  const companion = renderKit.createTube(SCENE_COLORS.rim, points.map((point, index) => point.clone().add(new THREE.Vector3(
    0,
    0.04 - index * 0.02,
    compressDepth(mode, index === 1 ? 0.04 : -0.03, 0.16)
  ))), Math.max(0.024, spec.radius * 0.54), 20);
  group.add(companion);

  const bridge = renderKit.createTube(SCENE_COLORS.rim, [
    points[0].clone().lerp(points[1], 0.48).add(new THREE.Vector3(0, 0.08, 0)),
    points[1].clone().add(new THREE.Vector3(0, 0.12, compressDepth(mode, 0.02, 0.12))),
    points[2].clone().lerp(points[1], 0.48).add(new THREE.Vector3(0, 0.06, 0))
  ], Math.max(0.018, spec.radius * 0.3), 16);
  group.add(bridge);

  [points[0], points[points.length - 1]].forEach((point) => {
    const node = renderKit.createEllipsoid(SCENE_COLORS.rim, {
      x: 0.12,
      y: 0.14,
      z: mode === 'cut' ? 0.07 : 0.1
    }, 0.22, 0.02);
    node.position.copy(point);
    group.add(node);
  });

  const centerNode = renderKit.createEllipsoid(SCENE_COLORS.rim, {
    x: 0.14,
    y: 0.1,
    z: mode === 'cut' ? 0.06 : 0.1
  }, 0.22, 0.02);
  centerNode.position.copy(points[1]);
  centerNode.position.y += 0.08;
  group.add(centerNode);

  group.castShadow = true;
  return group;
}
