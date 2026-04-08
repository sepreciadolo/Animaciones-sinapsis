import { createNeurexin } from '../../elements/neurexin.js';

export function createNeurexinPlusS4({ THREE, geometries, renderKit, mode = 'full' }) {
  const group = createNeurexin({ THREE, geometries, renderKit, mode });
  group.scale.set(1.08, 1.0, 1.04);
  const insert = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(0x9ebce8, 0.24, 0.02));
  insert.scale.set(0.14, 0.12, 0.1);
  insert.position.set(0.04, 1.42, 0.04);
  group.add(insert);

  const loop = renderKit.createTube(0x9ebce8, [
    new THREE.Vector3(0.02, 1.2, 0.02),
    new THREE.Vector3(0.2, 1.36, 0.08),
    new THREE.Vector3(0.1, 1.56, 0.02)
  ], 0.028, 12);
  group.add(loop);
  return group;
}
