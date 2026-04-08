import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createMRNARibosomeCluster({ THREE, geometries, renderKit, length = 5.8 }) {
  const group = new THREE.Group();
  const strand = renderKit.createTube(FUTURE_PHASE_COLORS.mrna, [
    new THREE.Vector3(-length * 0.5, 0, 0),
    new THREE.Vector3(-length * 0.18, 0.18, 0.08),
    new THREE.Vector3(length * 0.12, -0.18, -0.08),
    new THREE.Vector3(length * 0.5, 0.08, 0)
  ], 0.04, 34);
  group.add(strand);
  const ribosomes = [];

  const ribosomeMaterial = renderKit.standardMaterial(FUTURE_PHASE_COLORS.ribosome, 0.2, 0.02);
  [-0.34, -0.08, 0.18, 0.42].forEach((t, index) => {
    const ribosome = new THREE.Group();
    const large = new THREE.Mesh(geometries.sphereSmall, ribosomeMaterial);
    large.scale.setScalar(0.16 + (index % 2) * 0.03);
    ribosome.add(large);

    const small = new THREE.Mesh(geometries.sphereSmall, ribosomeMaterial);
    small.scale.setScalar(0.11 + (index % 2) * 0.02);
    small.position.set(0.1, 0.08, index % 2 === 0 ? -0.04 : 0.04);
    ribosome.add(small);

    ribosome.position.set(length * t, Math.sin(index * 1.2) * 0.16, (index % 2 === 0 ? -1 : 1) * 0.08);
    ribosome.userData.basePosition = ribosome.position.clone();
    group.add(ribosome);
    ribosomes.push(ribosome);
  });

  group.userData.parts = { strand, ribosomes };
  return group;
}
