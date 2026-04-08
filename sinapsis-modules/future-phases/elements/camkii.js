import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createCaMKII({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.camkii, 0.2, 0.02);

  const hub = new THREE.Mesh(geometries.sphereSmall, material);
  hub.scale.set(0.2, 0.14, 0.2);
  group.add(hub);

  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.035, 10, 20), material);
  hubRing.rotation.x = Math.PI * 0.5;
  group.add(hubRing);

  for (let i = 0; i < 6; i += 1) {
    const angle = (i / 6) * Math.PI * 2;
    const arm = renderKit.createTube(FUTURE_PHASE_COLORS.camkii, [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(Math.cos(angle) * 0.24, 0.04 * (i % 2 === 0 ? 1 : -1), Math.sin(angle) * 0.24),
      new THREE.Vector3(Math.cos(angle) * 0.44, 0.0, Math.sin(angle) * 0.44)
    ], 0.032, 14);
    group.add(arm);

    const lobe = new THREE.Mesh(geometries.sphereSmall, material);
    lobe.scale.set(0.16, 0.14, 0.16);
    lobe.position.set(Math.cos(angle) * 0.56, 0.02 * (i % 2 === 0 ? 1 : -1), Math.sin(angle) * 0.56);
    group.add(lobe);
  }

  return group;
}
