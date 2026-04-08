export function createSpineMorphology({
  THREE,
  geometries,
  renderKit,
  scale = 1,
  headScale = [1.0, 0.92, 0.96],
  neckLength = 2.2,
  shaftLength = 8.0,
  coronal = false,
  shellOpacity = 0.7
}) {
  const group = new THREE.Group();
  const bodyMaterial = new THREE.MeshPhysicalMaterial({
    color: 0xdde5ef,
    roughness: 0.28,
    metalness: 0.02,
    clearcoat: 0.24,
    transparent: true,
    opacity: shellOpacity
  });

  const dendrite = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24), bodyMaterial);
  dendrite.scale.set(shaftLength, 0.84, coronal ? 0.58 : 1.26);
  dendrite.rotation.z = Math.PI * 0.5;
  dendrite.position.set(-1.3, -4.8, 0);
  group.add(dendrite);

  const shaftShoulder = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), bodyMaterial);
  shaftShoulder.scale.set(1.28, 0.72, coronal ? 0.42 : 0.84);
  shaftShoulder.position.set(-0.2, -4.16, 0);
  group.add(shaftShoulder);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 18), bodyMaterial);
  neck.scale.set(0.42, neckLength, coronal ? 0.28 : 0.42);
  neck.position.set(0.18, -1.7 + neckLength * 0.5, 0);
  group.add(neck);

  const neckCollar = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), bodyMaterial);
  neckCollar.scale.set(0.42, 0.24, coronal ? 0.2 : 0.28);
  neckCollar.position.set(0.18, 0.12, 0);
  group.add(neckCollar);

  const head = new THREE.Mesh(new THREE.SphereGeometry(1.7, 28, 24), bodyMaterial);
  head.scale.set(headScale[0], headScale[1], coronal ? headScale[2] * 0.56 : headScale[2]);
  head.position.set(0.18, 2.5, 0);
  group.add(head);

  const headBulge = new THREE.Mesh(new THREE.SphereGeometry(1.2, 24, 18), bodyMaterial);
  headBulge.scale.set(headScale[0] * 0.48, headScale[1] * 0.34, coronal ? headScale[2] * 0.22 : headScale[2] * 0.34);
  headBulge.position.set(0.86, 2.14, 0.12);
  group.add(headBulge);

  const psdCap = new THREE.Mesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(0xeef3f8, 0.18, 0.01, {
      transparent: true,
      opacity: 0.48,
      depthWrite: false
    })
  );
  psdCap.scale.set(headScale[0] * 0.58, 0.16, coronal ? headScale[2] * 0.22 : headScale[2] * 0.34);
  psdCap.position.set(0.26, 1.42, 0);
  group.add(psdCap);

  const core = new THREE.Mesh(
    geometries.sphereMedium,
    renderKit.standardMaterial(0xeaf0f8, 0.18, 0.01, {
      transparent: true,
      opacity: 0.32,
      depthWrite: false
    })
  );
  core.scale.set(headScale[0] * 0.78, headScale[1] * 0.66, coronal ? headScale[2] * 0.34 : headScale[2] * 0.58);
  core.position.copy(head.position);
  group.add(core);

  const neckCore = new THREE.Mesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(0xeaf0f8, 0.18, 0.01, {
      transparent: true,
      opacity: 0.24,
      depthWrite: false
    })
  );
  neckCore.scale.set(0.22, neckLength * 0.42, coronal ? 0.12 : 0.18);
  neckCore.position.set(0.18, -1.62 + neckLength * 0.52, 0);
  group.add(neckCore);

  group.userData.parts = { dendrite, shaftShoulder, neck, neckCollar, head, headBulge, psdCap, core, neckCore };
  group.scale.setScalar(scale);
  return group;
}
