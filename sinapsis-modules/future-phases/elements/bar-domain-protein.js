export function createBARDomainProtein({ THREE, renderKit, color = 0x5d8de6, radius = 0.42 }) {
  const group = new THREE.Group();
  const points = [
    new THREE.Vector3(-radius, -0.12, 0.0),
    new THREE.Vector3(-radius * 0.46, 0.12, 0.06),
    new THREE.Vector3(0.0, 0.22, 0.0),
    new THREE.Vector3(radius * 0.46, 0.12, -0.06),
    new THREE.Vector3(radius, -0.12, 0.0)
  ];
  const crescent = renderKit.createTube(color, points, 0.05, 18);
  group.add(crescent);

  const inner = renderKit.createTube(color, points.map((point, index) => point.clone().multiplyScalar(0.76).add(new THREE.Vector3(0, 0.04 + index * 0.01, 0))), 0.026, 16);
  group.add(inner);

  [-0.6, 0.6].forEach((direction) => {
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 10),
      renderKit.standardMaterial(color, 0.24, 0.02)
    );
    tip.scale.set(0.08, 0.06, 0.08);
    tip.position.set(direction * radius, -0.12, 0);
    group.add(tip);
  });

  const center = new THREE.Mesh(
    new THREE.SphereGeometry(1, 12, 10),
    renderKit.standardMaterial(color, 0.24, 0.02)
  );
  center.scale.set(0.08, 0.06, 0.08);
  center.position.set(0, 0.16, 0);
  group.add(center);

  return group;
}
