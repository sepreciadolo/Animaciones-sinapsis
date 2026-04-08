import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';
import { createPhaseDroplet } from './phase-droplet.js';

export function createSynapsinCondensate({ THREE, geometries, renderKit, radius = 3.1 }) {
  const group = new THREE.Group();
  const droplet = createPhaseDroplet({ THREE, radius, color: FUTURE_PHASE_COLORS.synapsin, opacity: 0.18, scale: [1.2, 0.95, 1.05] });
  group.add(droplet);

  const beadMaterial = renderKit.standardMaterial(FUTURE_PHASE_COLORS.synapsin, 0.2, 0.02);
  for (let chain = 0; chain < 7; chain += 1) {
    const startX = -radius * 0.72 + chain * (radius * 0.24);
    const filament = renderKit.createTube(FUTURE_PHASE_COLORS.synapsin, [
      new THREE.Vector3(startX, -radius * 0.25, -0.3),
      new THREE.Vector3(startX * 0.55, -0.2, 0.24),
      new THREE.Vector3(startX * 0.25, 0.36 + Math.sin(chain) * 0.18, -0.18),
      new THREE.Vector3(startX * 0.1, radius * 0.34, 0.18)
    ], 0.06, 22);
    group.add(filament);

    for (let i = 0; i < 3; i += 1) {
      const bead = new THREE.Mesh(geometries.sphereSmall, beadMaterial);
      bead.scale.setScalar(0.14 + i * 0.02);
      bead.position.set(startX * (0.8 - i * 0.18), -0.3 + i * 0.32, (i % 2 === 0 ? -1 : 1) * 0.22);
      group.add(bead);
    }

    const branch = renderKit.createTube(FUTURE_PHASE_COLORS.synapsin, [
      new THREE.Vector3(startX * 0.22, -0.02, 0.04),
      new THREE.Vector3(startX * 0.12, 0.24, -0.12),
      new THREE.Vector3(startX * 0.04, 0.58, 0.12)
    ], 0.034, 14);
    group.add(branch);
  }

  return group;
}
