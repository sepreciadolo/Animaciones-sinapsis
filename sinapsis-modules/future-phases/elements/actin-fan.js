import { createMolecularFiber } from './molecular-fiber.js';

export function createActinFan({ THREE, geometries, renderKit, width = 2.4, height = 2.6, filaments = 6 }) {
  const group = new THREE.Group();

  for (let index = 0; index < filaments; index += 1) {
    const x = -width * 0.5 + (index / Math.max(1, filaments - 1)) * width;
    const fiber = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: 0x9fb9d6,
      radius: 0.03 + (index % 2) * 0.004,
      beadRadius: 0.06,
      beadCount: 8,
      points: [
        new THREE.Vector3(x * 0.6, -height * 0.52, ((index % 2) - 0.5) * 0.08),
        new THREE.Vector3(x * 0.34, -height * 0.12, 0.02),
        new THREE.Vector3(x * 0.12, height * 0.2, -0.02),
        new THREE.Vector3(x * 0.04, height * 0.5, 0.0)
      ]
    });
    group.add(fiber);
  }

  const root = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 18),
    renderKit.standardMaterial(0x88a8c7, 0.26, 0.02)
  );
  root.scale.set(width * 0.34, 0.1, 0.18);
  root.rotation.z = Math.PI * 0.5;
  root.position.y = -height * 0.56;
  group.add(root);

  return group;
}
