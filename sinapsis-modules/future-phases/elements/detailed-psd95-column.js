import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';
import { createMolecularFiber } from './molecular-fiber.js';

export function createDetailedPSD95Column({ THREE, geometries, renderKit, height = 3.2, spread = 0.34, seed = 0 }) {
  const group = new THREE.Group();
  const nodes = [];
  const strands = [
    { x: -spread * 0.82, z: -0.14, phase: seed + 0.3 },
    { x: -spread * 0.26, z: 0.04, phase: seed + 0.86 },
    { x: spread * 0.26, z: -0.04, phase: seed + 1.44 },
    { x: spread * 0.82, z: 0.12, phase: seed + 2.06 }
  ];

  strands.forEach((strand, index) => {
    const fiber = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.postsPsd95,
      radius: 0.046 + index * 0.003,
      beadRadius: 0.086,
      beadCount: 16,
      points: [
        new THREE.Vector3(strand.x, 0, strand.z),
        new THREE.Vector3(strand.x + Math.sin(strand.phase) * 0.08, -height * 0.24, strand.z + Math.cos(strand.phase) * 0.06),
        new THREE.Vector3(strand.x + Math.cos(strand.phase * 0.7) * 0.12, -height * 0.58, strand.z - Math.sin(strand.phase) * 0.05),
        new THREE.Vector3(strand.x + Math.sin(strand.phase * 1.2) * 0.1, -height, strand.z + Math.cos(strand.phase * 0.8) * 0.08)
      ]
    });
    group.add(fiber);

    const topPad = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(0x83d4df, 0.16, 0.02)
    );
    topPad.scale.set(0.14, 0.12, 0.12);
    topPad.position.set(strand.x, 0.04, strand.z);
    group.add(topPad);

    [-height * 0.24, -height * 0.54, -height * 0.82].forEach((y, nodeIndex) => {
      const node = new THREE.Mesh(
        geometries.sphereSmall,
        renderKit.standardMaterial(FUTURE_PHASE_COLORS.postsPsd95, 0.18, 0.02)
      );
      node.scale.set(0.1, 0.12, 0.1);
      node.position.set(
        strand.x + Math.sin(seed + index + nodeIndex) * 0.04,
        y,
        strand.z + Math.cos(seed * 0.6 + index + nodeIndex) * 0.03
      );
      group.add(node);
      nodes.push(node);
    });
  });

  [-height * 0.22, -height * 0.48, -height * 0.74].forEach((y, index) => {
    const bridge = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.postsPsd95,
      radius: 0.028,
      beadRadius: 0.064,
      beadCount: 8,
      points: [
        new THREE.Vector3(-spread * 0.78, y, index === 1 ? 0.04 : -0.06),
        new THREE.Vector3(0, y + 0.1, 0),
        new THREE.Vector3(spread * 0.78, y, index === 1 ? -0.04 : 0.06)
      ]
    });
    group.add(bridge);
  });

  [-spread * 0.62, spread * 0.62].forEach((x, index) => {
    const sideArm = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.postsPsd95,
      radius: 0.022,
      beadRadius: 0.055,
      beadCount: 5,
      points: [
        new THREE.Vector3(x, -height * 0.18, index === 0 ? -0.06 : 0.06),
        new THREE.Vector3(x * 1.08, -height * 0.34, 0),
        new THREE.Vector3(x * 1.18, -height * 0.5, index === 0 ? -0.08 : 0.08)
      ]
    });
    group.add(sideArm);
  });

  const lowerForks = [-spread * 0.5, spread * 0.5].map((x, index) => createMolecularFiber({
    THREE,
    geometries,
    renderKit,
    color: 0x9986d8,
    radius: 0.032,
    beadRadius: 0.07,
    beadCount: 7,
    points: [
      new THREE.Vector3(x, -height * 0.88, 0),
      new THREE.Vector3(x * 0.82, -height * 1.02, index === 0 ? -0.06 : 0.06),
      new THREE.Vector3(x * 0.6, -height * 1.14, index === 0 ? -0.08 : 0.08)
    ]
  }));
  lowerForks.forEach((fork) => group.add(fork));

  const lowerHub = new THREE.Mesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(0x9b88da, 0.18, 0.02)
  );
  lowerHub.scale.set(0.14, 0.1, 0.14);
  lowerHub.position.set(0, -height * 0.92, 0);
  group.add(lowerHub);

  group.userData.nodes = nodes;
  return group;
}
