export function createSynapticBouton({
  THREE,
  topSize = [7.2, 4.6, 2.8],
  bottomSize = [6.4, 1.9, 2.4],
  topColor = 0xdfe3ea,
  bottomColor = 0xd8dce5,
  topOpacity = 0.86,
  bottomOpacity = 0.92
}) {
  const group = new THREE.Group();
  const topShellMaterial = new THREE.MeshPhysicalMaterial({
    color: topColor,
    roughness: 0.38,
    metalness: 0.01,
    transparent: true,
    opacity: topOpacity,
    clearcoat: 0.18
  });
  const bottomShellMaterial = new THREE.MeshPhysicalMaterial({
    color: bottomColor,
    roughness: 0.42,
    metalness: 0.01,
    transparent: true,
    opacity: bottomOpacity,
    clearcoat: 0.18
  });

  const top = new THREE.Mesh(
    new THREE.SphereGeometry(1, 36, 26, 0, Math.PI * 2, 0, Math.PI * 0.54),
    topShellMaterial
  );
  top.scale.set(topSize[0], topSize[1], topSize[2]);
  top.position.y = 2.6;
  group.add(top);

  const axonStem = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 20),
    topShellMaterial
  );
  axonStem.scale.set(1.18, 2.2, 0.82);
  axonStem.rotation.z = Math.PI * 0.5;
  axonStem.position.set(-topSize[0] * 0.72, 4.2, 0);
  group.add(axonStem);

  const axonFlare = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 18),
    topShellMaterial
  );
  axonFlare.scale.set(1.54, 1.22, 0.94);
  axonFlare.position.set(-topSize[0] * 0.52, 3.64, 0);
  group.add(axonFlare);

  [-1, 1].forEach((direction) => {
    const shoulder = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 18),
      topShellMaterial
    );
    shoulder.scale.set(topSize[0] * 0.2, topSize[1] * 0.36, topSize[2] * 0.3);
    shoulder.position.set(direction * topSize[0] * 0.34, 1.9 + Math.abs(direction) * 0.08, direction * 0.12);
    group.add(shoulder);
  });

  const topRim = new THREE.Mesh(
    new THREE.TorusGeometry(1.02, 0.04, 12, 52),
    new THREE.MeshStandardMaterial({ color: 0xaab4c4, roughness: 0.4, metalness: 0.02 })
  );
  topRim.rotation.x = Math.PI * 0.5;
  topRim.scale.set(topSize[0] * 0.94, topSize[2] * 0.92, 1);
  topRim.position.y = 0.36;
  group.add(topRim);

  const bottom = new THREE.Mesh(
    new THREE.CylinderGeometry(1, 1, 1, 28),
    bottomShellMaterial
  );
  bottom.scale.set(bottomSize[0] * 0.86, bottomSize[1], bottomSize[2] * 0.86);
  bottom.rotation.z = Math.PI * 0.5;
  bottom.position.y = -3.4;
  group.add(bottom);

  [-1, 1].forEach((direction) => {
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 18),
      bottomShellMaterial
    );
    cap.scale.set(bottomSize[1], bottomSize[1], bottomSize[2] * 0.86);
    cap.position.set(direction * bottomSize[0] * 0.86, -3.4, 0);
    group.add(cap);
  });

  const activeZonePlate = new THREE.Mesh(
    new THREE.SphereGeometry(1, 28, 18),
    bottomShellMaterial
  );
  activeZonePlate.scale.set(bottomSize[0] * 0.68, 0.34, bottomSize[2] * 0.72);
  activeZonePlate.position.set(0.16, -1.18, 0);
  group.add(activeZonePlate);

  const ventralBulge = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 18),
    bottomShellMaterial
  );
  ventralBulge.scale.set(bottomSize[0] * 0.46, 0.72, bottomSize[2] * 0.48);
  ventralBulge.position.set(0.4, -2.18, 0);
  group.add(ventralBulge);

  const haze = new THREE.Mesh(
    new THREE.SphereGeometry(1, 24, 18),
    new THREE.MeshStandardMaterial({
      color: 0xeaf0f8,
      roughness: 0.2,
      metalness: 0.0,
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    })
  );
  haze.scale.set(topSize[0] * 0.72, topSize[1] * 0.58, topSize[2] * 0.56);
  haze.position.set(0.2, 2.2, 0);
  group.add(haze);

  const ventralGlow = new THREE.Mesh(
    new THREE.SphereGeometry(1, 22, 16),
    new THREE.MeshStandardMaterial({
      color: 0xf2f5fa,
      roughness: 0.18,
      metalness: 0.0,
      transparent: true,
      opacity: 0.14,
      depthWrite: false
    })
  );
  ventralGlow.scale.set(bottomSize[0] * 0.52, 0.42, bottomSize[2] * 0.42);
  ventralGlow.position.set(0.28, -1.56, 0);
  group.add(ventralGlow);

  return group;
}
