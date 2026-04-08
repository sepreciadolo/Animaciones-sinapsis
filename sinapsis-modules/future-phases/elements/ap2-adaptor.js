export function createAP2Adaptor({ THREE, geometries, renderKit, scale = 1 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(0xf0a84f, 0.24, 0.02);

  const core = new THREE.Mesh(geometries.sphereSmall, material);
  core.scale.set(0.18 * scale, 0.16 * scale, 0.18 * scale);
  group.add(core);

  [
    [[0, 0, 0], [-0.18, -0.22, 0.06], [-0.28, -0.42, 0.0]],
    [[0, 0, 0], [0.18, -0.22, -0.06], [0.28, -0.42, 0.0]],
    [[0, 0, 0], [0.0, 0.18, 0.04], [0.0, 0.34, 0.0]]
  ].forEach((points) => {
    const arm = renderKit.createTube(
      0xf0a84f,
      points.map(([x, y, z]) => new THREE.Vector3(x * scale, y * scale, z * scale)),
      0.04 * scale,
      12
    );
    group.add(arm);
  });

  [-0.18, 0.18].forEach((x) => {
    const ear = new THREE.Mesh(geometries.sphereSmall, material);
    ear.scale.set(0.12 * scale, 0.1 * scale, 0.12 * scale);
    ear.position.set(x * scale, 0.12 * scale, 0);
    group.add(ear);
  });

  const foot = new THREE.Mesh(geometries.box, material);
  foot.scale.set(0.16 * scale, 0.05 * scale, 0.12 * scale);
  foot.position.set(0, -0.46 * scale, 0);
  group.add(foot);

  return group;
}
