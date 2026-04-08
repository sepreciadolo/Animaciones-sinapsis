import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';
import { createMolecularFiber } from './molecular-fiber.js';

function createBranchNode({ THREE, geometries, renderKit }) {
  const node = new THREE.Group();
  const coreMaterial = renderKit.standardMaterial(0x9ad39a, 0.2, 0.02);

  const core = new THREE.Mesh(geometries.sphereSmall, coreMaterial);
  core.scale.set(0.18, 0.14, 0.18);
  node.add(core);

  [-0.14, 0.14].forEach((x, index) => {
    const arm = renderKit.createTube(0x8bc98f, [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(x * 0.5, 0.08, index === 0 ? -0.04 : 0.04),
      new THREE.Vector3(x, 0.16, index === 0 ? -0.06 : 0.06)
    ], 0.026, 12);
    node.add(arm);
  });

  return node;
}

export function createActinNetwork({ THREE, geometries, renderKit, span = 3.4 }) {
  const group = new THREE.Group();
  const roots = [-span * 0.34, -span * 0.12, span * 0.12, span * 0.34];

  roots.forEach((x, index) => {
    const branch = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.actin,
      radius: 0.045,
      beadRadius: 0.08,
      beadCount: 12,
      points: [
        new THREE.Vector3(x, -1.2, (index % 2 === 0 ? -1 : 1) * 0.22),
        new THREE.Vector3(x * 0.6, -0.38, 0),
        new THREE.Vector3(x * 0.3, 0.44, (index % 2 === 0 ? 1 : -1) * 0.12),
        new THREE.Vector3(x * 0.12, 1.2, 0)
      ]
    });
    group.add(branch);

    const cap = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(0xa3d7a7, 0.18, 0.02)
    );
    cap.scale.set(0.12, 0.12, 0.12);
    cap.position.set(x * 0.12, 1.2, 0);
    group.add(cap);
  });

  for (let i = 0; i < roots.length - 1; i += 1) {
    const cross = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.actin,
      radius: 0.032,
      beadRadius: 0.06,
      beadCount: 8,
      points: [
        new THREE.Vector3(roots[i] * 0.46, -0.32, 0.12),
        new THREE.Vector3((roots[i] + roots[i + 1]) * 0.12, 0.02, -0.08),
        new THREE.Vector3(roots[i + 1] * 0.46, 0.36, 0.1)
      ]
    });
    group.add(cross);
  }

  [
    { x: -span * 0.18, y: -0.1, z: 0.06, tilt: -1 },
    { x: span * 0.18, y: 0.1, z: -0.06, tilt: 1 }
  ].forEach((spec, index) => {
    const diagonal = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.actin,
      radius: 0.028,
      beadRadius: 0.056,
      beadCount: 7,
      points: [
        new THREE.Vector3(spec.x - 0.42 * spec.tilt, spec.y - 0.54, spec.z),
        new THREE.Vector3(spec.x - 0.1 * spec.tilt, spec.y - 0.14, -spec.z * 0.3),
        new THREE.Vector3(spec.x + 0.3 * spec.tilt, spec.y + 0.34, spec.z * 0.8)
      ]
    });
    group.add(diagonal);

    const node = createBranchNode({ THREE, geometries, renderKit });
    node.position.set(spec.x, spec.y, spec.z * 0.5);
    node.rotation.z = index === 0 ? -0.4 : 0.4;
    group.add(node);
  });

  return group;
}
