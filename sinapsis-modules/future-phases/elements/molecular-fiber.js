export function createMolecularFiber({
  THREE,
  geometries,
  renderKit,
  color,
  points,
  radius = 0.06,
  beadRadius = 0.1,
  beadCount = 18,
  roughness = 0.42,
  metalness = 0.02
}) {
  const group = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal', 0.5);
  const material = renderKit.standardMaterial(color, roughness, metalness);
  const accentMaterial = renderKit.standardMaterial(color, Math.max(0.16, roughness - 0.14), metalness);

  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(28, points.length * 12), radius, 10, false),
    material
  );
  group.add(tube);

  const sheath = new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(24, points.length * 10), radius * 1.18, 10, false),
    renderKit.standardMaterial(color, Math.min(0.72, roughness + 0.16), metalness, {
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    })
  );
  group.add(sheath);

  const up = new THREE.Vector3(0, 1, 0);
  const offsetA = [];
  const offsetB = [];

  for (let index = 0; index < points.length; index += 1) {
    const t = points.length <= 1 ? 0 : index / (points.length - 1);
    const point = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    let normal = new THREE.Vector3().crossVectors(tangent, up);
    if (normal.lengthSq() < 0.001) {
      normal = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(1, 0, 0));
    }
    normal.normalize();
    const binormal = new THREE.Vector3().crossVectors(tangent, normal).normalize();
    const drift = radius * 0.46;

    offsetA.push(point.clone().addScaledVector(normal, drift).addScaledVector(binormal, drift * 0.3));
    offsetB.push(point.clone().addScaledVector(normal, -drift * 0.92).addScaledVector(binormal, -drift * 0.26));
  }

  const companionA = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offsetA, false, 'centripetal', 0.5), Math.max(20, points.length * 10), radius * 0.34, 8, false),
    accentMaterial
  );
  const companionB = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offsetB, false, 'centripetal', 0.5), Math.max(20, points.length * 10), radius * 0.28, 8, false),
    accentMaterial
  );
  const offsetC = offsetA.map((point, index) => point.clone().lerp(offsetB[index], 0.52));
  const companionC = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(offsetC, false, 'centripetal', 0.5), Math.max(18, points.length * 9), radius * 0.18, 8, false),
    accentMaterial
  );
  group.add(companionA, companionB, companionC);

  for (let index = 0; index <= beadCount; index += 1) {
    const t = index / beadCount;
    const bead = new THREE.Mesh(geometries.sphereSmall, material);
    const point = curve.getPoint(t);
    const tangent = curve.getTangent(t).normalize();
    let normal = new THREE.Vector3(-tangent.z, 0, tangent.x);
    if (normal.lengthSq() < 0.001) {
      normal = new THREE.Vector3(1, 0, 0);
    }
    normal.normalize();
    const offsetAmount = Math.sin(index * 1.73) * radius * 0.34;

    bead.scale.set(beadRadius * (0.74 + (index % 4) * 0.08), beadRadius * (0.86 + (index % 3) * 0.1), beadRadius * (0.74 + (index % 2) * 0.06));
    bead.position.copy(point).addScaledVector(normal, offsetAmount);
    bead.rotation.z = Math.sin(index * 0.7) * 0.4;
    group.add(bead);
  }

  group.userData.curve = curve;
  return group;
}
