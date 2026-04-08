import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createCalciumIonCloud({ THREE, geometries, renderKit, count = 16, spread = [2.8, 3.2, 1.8], seed = 0 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.calciumIon, 0.18, 0.01);
  const haloMaterial = renderKit.standardMaterial(FUTURE_PHASE_COLORS.calciumIon, 0.08, 0.0, {
    transparent: true,
    opacity: 0.18,
    depthWrite: false
  });

  for (let i = 0; i < count; i += 1) {
    const particle = new THREE.Mesh(geometries.sphereSmall, material);
    const ax = i * 1.618 + seed * 0.21;
    particle.scale.setScalar(0.12 + (i % 3) * 0.015);
    particle.position.set(
      (Math.sin(ax * 1.31) * 0.5 + Math.cos(ax * 0.47) * 0.5) * spread[0],
      Math.sin(ax * 0.83) * spread[1] * 0.48,
      Math.cos(ax * 1.17) * spread[2] * 0.5
    );
    group.add(particle);

    if (i % 3 === 0) {
      const halo = new THREE.Mesh(geometries.sphereSmall, haloMaterial);
      halo.scale.setScalar(0.22 + (i % 4) * 0.02);
      halo.position.copy(particle.position);
      group.add(halo);
    }
  }

  return group;
}
