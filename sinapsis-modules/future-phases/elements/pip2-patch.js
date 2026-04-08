export function createPIP2Patch({ THREE, geometries, renderKit, width = 1.0, beads = 6 }) {
  const group = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(width, 0.08, 0.24),
    renderKit.standardMaterial(0x6ccf53, 0.2, 0.0, {
      transparent: true,
      opacity: 0.74
    })
  );
  group.add(plate);

  for (let index = 0; index < beads; index += 1) {
    const bead = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(0x9af768, 0.2, 0.0)
    );
    bead.scale.setScalar(0.08 + (index % 2) * 0.012);
    bead.position.set(
      -width * 0.4 + (index / Math.max(1, beads - 1)) * width * 0.8,
      0.06,
      ((index % 2) - 0.5) * 0.05
    );
    group.add(bead);

    const phosphate = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(0xc8ff8d, 0.18, 0.0)
    );
    phosphate.scale.setScalar(0.04 + (index % 2) * 0.01);
    phosphate.position.set(bead.position.x, 0.16, bead.position.z * 0.7);
    group.add(phosphate);
  }

  return group;
}
