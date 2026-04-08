import { createNeurexin } from '../../elements/neurexin.js';

export function createNeurexinMinusS4({ THREE, geometries, renderKit, mode = 'full' }) {
  const group = createNeurexin({ THREE, geometries, renderKit, mode });
  group.scale.set(0.92, 0.98, 0.96);
  group.rotation.z = -0.06;
  const trim = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(0x8aa9d8, 0.24, 0.02));
  trim.scale.set(0.1, 0.08, 0.08);
  trim.position.set(0, 1.62, 0);
  group.add(trim);

  [-0.08, 0.08].forEach((x, index) => {
    const cap = new THREE.Mesh(geometries.sphereSmall, renderKit.standardMaterial(0x8aa9d8, 0.24, 0.02));
    cap.scale.set(0.06, 0.07, 0.06);
    cap.position.set(x, 1.34, index === 0 ? -0.04 : 0.04);
    group.add(cap);
  });
  return group;
}
