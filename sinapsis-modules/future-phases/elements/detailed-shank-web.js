import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';
import { createMolecularFiber } from './molecular-fiber.js';

export function createDetailedShankWeb({ THREE, geometries, renderKit, width = 2.2, depth = 1.2, seed = 0 }) {
  const group = new THREE.Group();
  const layers = [
    { y: 0.04, wobble: 0.06, radius: 0.042 },
    { y: -0.34, wobble: 0.08, radius: 0.04 },
    { y: -0.68, wobble: 0.1, radius: 0.038 }
  ];

  layers.forEach((layer, layerIndex) => {
    const strand = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.postsShank,
      radius: layer.radius,
      beadRadius: 0.08,
      beadCount: 16,
      points: [
        new THREE.Vector3(-width * 0.54, layer.y, -depth * 0.18),
        new THREE.Vector3(-width * 0.18, layer.y - 0.16, depth * (0.14 + layer.wobble)),
        new THREE.Vector3(width * 0.18, layer.y - 0.24, -depth * (0.12 + layer.wobble)),
        new THREE.Vector3(width * 0.56, layer.y - 0.06, depth * 0.18)
      ]
    });
    group.add(strand);

    const cross = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.postsShank,
      radius: layer.radius * 0.82,
      beadRadius: 0.074,
      beadCount: 12,
      points: [
        new THREE.Vector3(-width * 0.28, layer.y + 0.16, depth * 0.12),
        new THREE.Vector3(0, layer.y - 0.04, 0),
        new THREE.Vector3(width * 0.28, layer.y - 0.28, -depth * 0.12)
      ].map((point, pointIndex) => point.clone().add(new THREE.Vector3(
        Math.sin(seed + layerIndex + pointIndex) * 0.04,
        0,
        Math.cos(seed + layerIndex * 0.7 + pointIndex) * 0.03
      )))
    });
    group.add(cross);

    [-width * 0.18, width * 0.18].forEach((x, index) => {
      const junction = new THREE.Mesh(
        geometries.sphereSmall,
        renderKit.standardMaterial(FUTURE_PHASE_COLORS.postsShank, 0.18, 0.02)
      );
      junction.scale.set(0.12, 0.14, 0.12);
      junction.position.set(x, layer.y - 0.14, index === 0 ? -0.06 : 0.06);
      group.add(junction);
    });
  });

  [-width * 0.34, 0, width * 0.34].forEach((x, index) => {
    const stem = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: 0x9b7cd3,
      radius: 0.026,
      beadRadius: 0.064,
      beadCount: 8,
      points: [
        new THREE.Vector3(x, -0.02, 0),
        new THREE.Vector3(x + Math.sin(seed + index) * 0.04, -0.42, index === 1 ? 0 : (index === 0 ? -0.04 : 0.04)),
        new THREE.Vector3(x, -0.92, index === 1 ? 0 : (index === 0 ? -0.06 : 0.06))
      ]
    });
    group.add(stem);
  });

  [-width * 0.42, width * 0.42].forEach((x, index) => {
    const sideLoop = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: 0xa28add,
      radius: 0.022,
      beadRadius: 0.05,
      beadCount: 6,
      points: [
        new THREE.Vector3(x * 0.84, -0.16, index === 0 ? -0.12 : 0.12),
        new THREE.Vector3(x, -0.46, 0),
        new THREE.Vector3(x * 0.72, -0.72, index === 0 ? 0.12 : -0.12)
      ]
    });
    group.add(sideLoop);
  });

  return group;
}
