import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';
import { createMolecularFiber } from './molecular-fiber.js';

export function createDetailedGKAPBridge({ THREE, geometries, renderKit, width = 1.0, seed = 0 }) {
  const group = new THREE.Group();
  const baseY = -0.1;
  const nodeMaterial = renderKit.standardMaterial(FUTURE_PHASE_COLORS.postsGkap, 0.22, 0.02);

  const spine = createMolecularFiber({
    THREE,
    geometries,
    renderKit,
    color: FUTURE_PHASE_COLORS.postsGkap,
    radius: 0.034,
    beadRadius: 0.08,
    beadCount: 10,
    points: [
      new THREE.Vector3(-width * 0.52, baseY - 0.04, -0.06),
      new THREE.Vector3(-width * 0.18, baseY - 0.12, 0.04),
      new THREE.Vector3(width * 0.18, baseY + 0.1, -0.02),
      new THREE.Vector3(width * 0.52, baseY - 0.02, 0.06)
    ]
  });
  group.add(spine);

  const parallelSpine = createMolecularFiber({
    THREE,
    geometries,
    renderKit,
    color: 0xa8b2ee,
    radius: 0.022,
    beadRadius: 0.052,
    beadCount: 7,
    points: [
      new THREE.Vector3(-width * 0.44, baseY + 0.08, 0.08),
      new THREE.Vector3(-width * 0.1, baseY - 0.02, -0.02),
      new THREE.Vector3(width * 0.16, baseY + 0.14, 0.04),
      new THREE.Vector3(width * 0.44, baseY + 0.06, -0.08)
    ]
  });
  group.add(parallelSpine);

  [-width * 0.24, 0, width * 0.24].forEach((x, index) => {
    const node = new THREE.Mesh(geometries.sphereSmall, nodeMaterial);
    node.scale.set(0.16, 0.2, 0.14);
    node.position.set(x, baseY - 0.02 + Math.sin(seed + index) * 0.04, index === 1 ? 0 : (index === 0 ? -0.05 : 0.05));
    group.add(node);
  });

  [-width * 0.28, width * 0.28].forEach((x, index) => {
    const pendant = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.postsGkap,
      radius: 0.024,
      beadRadius: 0.06,
      beadCount: 6,
      points: [
        new THREE.Vector3(x, baseY - 0.12, 0),
        new THREE.Vector3(x + Math.sin(seed + index) * 0.05, baseY - 0.32, index === 0 ? 0.04 : -0.04),
        new THREE.Vector3(x, baseY - 0.58, index === 0 ? -0.02 : 0.02)
      ]
    });
    group.add(pendant);
  });

  [-width * 0.14, width * 0.14].forEach((x, index) => {
    const sideClamp = new THREE.Mesh(geometries.sphereSmall, nodeMaterial);
    sideClamp.scale.set(0.11, 0.14, 0.11);
    sideClamp.position.set(x, baseY + 0.08, index === 0 ? -0.1 : 0.1);
    group.add(sideClamp);

    const brace = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.postsGkap,
      radius: 0.02,
      beadRadius: 0.045,
      beadCount: 5,
      points: [
        new THREE.Vector3(x, baseY + 0.04, 0),
        new THREE.Vector3(x * 1.2, baseY - 0.16, index === 0 ? -0.06 : 0.06),
        new THREE.Vector3(x * 1.06, baseY - 0.34, index === 0 ? -0.1 : 0.1)
      ]
    });
    group.add(brace);
  });

  return group;
}
