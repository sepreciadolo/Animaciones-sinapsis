import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createPsd95Chain({ THREE, geometries, renderKit, mode, count, phase = 0, spacing = 0.26 }) {
  const group = new THREE.Group();
  const nodeMaterial = renderKit.standardMaterial(SCENE_COLORS.psd95, 0.16, 0.02);
  const linkMaterial = renderKit.standardMaterial(SCENE_COLORS.psd95, 0.18, 0.02);
  let previousPosition = null;

  for (let index = 0; index < count; index += 1) {
    const zOffset = compressDepth(mode, Math.cos(index * 0.32 + phase) * 0.07, 0.18);
    const nodePosition = new THREE.Vector3(
      Math.sin(index * 0.44 + phase) * 0.03,
      -index * spacing,
      zOffset
    );

    if (previousPosition) {
      const link = new THREE.Mesh(geometries.cylinder8, linkMaterial);
      link.scale.set(0.022, spacing * 0.56, mode === 'cut' ? 0.026 : 0.05);
      link.position.set(
        (previousPosition.x + nodePosition.x) * 0.5,
        (previousPosition.y + nodePosition.y) * 0.5,
        (previousPosition.z + nodePosition.z) * 0.5
      );
      group.add(link);
    }

    const node = new THREE.Mesh(geometries.sphereSmall, nodeMaterial);
    node.scale.set(0.09, 0.11, mode === 'cut' ? 0.06 : 0.09);
    node.position.copy(nodePosition);
    group.add(node);

    if (index % 2 === 0) {
      const side = new THREE.Mesh(geometries.sphereSmall, nodeMaterial);
      side.scale.set(0.056, 0.066, mode === 'cut' ? 0.04 : 0.06);
      side.position.set(nodePosition.x + 0.08, nodePosition.y - 0.04, nodePosition.z);
      group.add(side);
    }

    if (index % 3 === 1) {
      const pdz = new THREE.Mesh(geometries.box, nodeMaterial);
      pdz.scale.set(0.08, 0.04, mode === 'cut' ? 0.06 : 0.1);
      pdz.position.set(nodePosition.x - 0.08, nodePosition.y + 0.02, nodePosition.z);
      group.add(pdz);
    }

    previousPosition = nodePosition;
  }

  return group;
}
