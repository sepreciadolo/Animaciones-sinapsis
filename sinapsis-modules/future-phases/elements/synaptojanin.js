export function createSynaptojanin({ THREE, geometries, renderKit, color = 0xb285f2 }) {
  const group = new THREE.Group();

  const stalk = renderKit.createTube(color, [
    new THREE.Vector3(0, -0.44, 0),
    new THREE.Vector3(0.16, -0.1, 0.04),
    new THREE.Vector3(0.04, 0.28, -0.04),
    new THREE.Vector3(-0.12, 0.56, 0)
  ], 0.045, 16);
  group.add(stalk);

  const head = new THREE.Mesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(color, 0.22, 0.02)
  );
  head.scale.set(0.18, 0.14, 0.16);
  head.position.set(-0.14, 0.62, 0.0);
  group.add(head);

  const domain = new THREE.Mesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(color, 0.22, 0.02)
  );
  domain.scale.set(0.14, 0.12, 0.14);
  domain.position.set(0.08, 0.34, 0.04);
  group.add(domain);

  const lipidArm = renderKit.createTube(color, [
    new THREE.Vector3(0.02, -0.48, 0.0),
    new THREE.Vector3(-0.14, -0.7, 0.02),
    new THREE.Vector3(-0.26, -0.92, 0.0)
  ], 0.035, 10);
  group.add(lipidArm);

  return group;
}
