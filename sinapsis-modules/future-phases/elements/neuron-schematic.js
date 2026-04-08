export function createNeuronSchematic({
  THREE,
  geometries,
  renderKit,
  scale = 1,
  bodyColor = 0xd5dde9,
  branchColor = 0xc6d2e4,
  accentColor = 0x7cb1ff,
  mirrorX = false,
  axonTilt = 0.0
}) {
  const group = new THREE.Group();
  group.scale.set(mirrorX ? -scale : scale, scale, scale);

  const somaMaterial = renderKit.standardMaterial(bodyColor, 0.34, 0.02, {
    transparent: true,
    opacity: 0.94
  });

  const soma = new THREE.Mesh(geometries.sphereMedium, somaMaterial);
  soma.scale.set(0.52, 0.46, 0.5);
  group.add(soma);

  const somaMantle = new THREE.Mesh(
    geometries.sphereMedium,
    renderKit.standardMaterial(0xebf1f8, 0.2, 0.02, {
      transparent: true,
      opacity: 0.3,
      depthWrite: false
    })
  );
  somaMantle.scale.set(0.64, 0.52, 0.56);
  somaMantle.position.set(0.04, 0.02, 0);
  group.add(somaMantle);

  [-0.22, 0.22].forEach((x, index) => {
    const shoulder = new THREE.Mesh(geometries.sphereSmall, somaMaterial);
    shoulder.scale.set(0.16, 0.12, 0.14);
    shoulder.position.set(x, 0.08, index === 0 ? -0.06 : 0.06);
    group.add(shoulder);
  });

  const nucleus = new THREE.Mesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(accentColor, 0.16, 0.02, {
      transparent: true,
      opacity: 0.88
    })
  );
  nucleus.scale.set(0.2, 0.18, 0.18);
  nucleus.position.set(0.05, -0.02, 0.08);
  group.add(nucleus);

  const dendriteCurves = [
    [[0.06, 0.16, 0.0], [0.48, 0.5, 0.08], [1.02, 0.92, 0.0], [1.58, 1.18, 0.06], [2.08, 1.24, 0.02]],
    [[-0.04, 0.18, -0.02], [-0.44, 0.56, -0.08], [-0.98, 0.92, 0.06], [-1.58, 1.2, -0.04], [-2.14, 1.34, 0.0]],
    [[0.18, 0.04, 0.04], [0.74, 0.16, 0.1], [1.34, 0.32, -0.04], [1.96, 0.6, 0.02], [2.38, 0.92, -0.02]],
    [[-0.2, 0.04, -0.04], [-0.76, 0.14, -0.1], [-1.34, 0.3, 0.04], [-1.98, 0.52, -0.02], [-2.46, 0.82, 0.0]],
    [[0.06, 0.26, 0.0], [0.12, 0.92, 0.04], [0.0, 1.56, -0.04], [-0.18, 2.08, 0.0], [-0.36, 2.5, 0.06]],
    [[0.02, 0.22, 0.0], [0.22, 0.86, -0.04], [0.52, 1.36, 0.04], [0.92, 1.84, -0.02], [1.28, 2.24, 0.04]],
    [[-0.02, 0.24, 0.0], [-0.24, 0.84, 0.04], [-0.56, 1.34, -0.04], [-0.98, 1.86, 0.02], [-1.32, 2.2, -0.04]]
  ];

  dendriteCurves.forEach((points, index) => {
    const main = renderKit.createTube(
      branchColor,
      points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      Math.max(0.024, 0.064 - index * 0.005),
      28
    );
    group.add(main);

    const twigA = renderKit.createTube(branchColor, [
      new THREE.Vector3(points[2][0], points[2][1], points[2][2]),
      new THREE.Vector3(points[2][0] + (index % 2 === 0 ? 0.28 : -0.24), points[2][1] + 0.18, points[2][2] + 0.06),
      new THREE.Vector3(points[2][0] + (index % 2 === 0 ? 0.48 : -0.42), points[2][1] + 0.42, points[2][2] + 0.02)
    ], 0.022, 18);
    group.add(twigA);

    const twigB = renderKit.createTube(branchColor, [
      new THREE.Vector3(points[3][0], points[3][1], points[3][2]),
      new THREE.Vector3(points[3][0] + (index % 2 === 0 ? -0.22 : 0.24), points[3][1] + 0.16, points[3][2] - 0.06),
      new THREE.Vector3(points[3][0] + (index % 2 === 0 ? -0.38 : 0.42), points[3][1] + 0.34, points[3][2] - 0.02)
    ], 0.02, 16);
    group.add(twigB);

    const terminalBead = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(accentColor, 0.18, 0.02, {
        transparent: true,
        opacity: 0.78
      })
    );
    terminalBead.scale.set(0.05, 0.05, 0.05);
    terminalBead.position.set(points[4][0], points[4][1], points[4][2]);
    group.add(terminalBead);

    if (index < 5) {
      const spine = new THREE.Mesh(
        geometries.sphereSmall,
        renderKit.standardMaterial(accentColor, 0.16, 0.02, {
          transparent: true,
          opacity: 0.58
        })
      );
      spine.scale.set(0.038, 0.048, 0.038);
      spine.position.set(
        points[2][0] + (index % 2 === 0 ? 0.1 : -0.1),
        points[2][1] + 0.16,
        points[2][2] + (index % 2 === 0 ? 0.04 : -0.04)
      );
      group.add(spine);
    }
  });

  const axon = renderKit.createTube(branchColor, [
    new THREE.Vector3(0, -0.22, 0),
    new THREE.Vector3(0.06 + axonTilt * 0.2, -1.06, 0.02),
    new THREE.Vector3(0.1 + axonTilt * 0.36, -2.16, -0.03),
    new THREE.Vector3(0.08 + axonTilt * 0.56, -3.38, 0.04),
    new THREE.Vector3(0.0 + axonTilt * 0.82, -4.82, 0.02),
    new THREE.Vector3(-0.12 + axonTilt * 1.1, -6.22, 0.0)
  ], 0.058, 40);
  group.add(axon);

  const hillock = new THREE.Mesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(bodyColor, 0.28, 0.02, {
      transparent: true,
      opacity: 0.88
    })
  );
  hillock.scale.set(0.16, 0.12, 0.14);
  hillock.position.set(0.0, -0.28, 0);
  group.add(hillock);

  const collateralSpecs = [
    { y: -3.28, dir: -1, z: -0.04 },
    { y: -4.02, dir: 1, z: 0.06 },
    { y: -4.86, dir: -1, z: 0.02 }
  ];

  collateralSpecs.forEach((spec, index) => {
    const collateral = renderKit.createTube(branchColor, [
      new THREE.Vector3(0.02 + axonTilt * 0.5, spec.y, spec.z),
      new THREE.Vector3(spec.dir * 0.42, spec.y - 0.2, spec.z + (index % 2 === 0 ? -0.04 : 0.04)),
      new THREE.Vector3(spec.dir * 0.92, spec.y - 0.44, 0.0),
      new THREE.Vector3(spec.dir * 1.36, spec.y - 0.78, 0.02)
    ], 0.022, 18);
    group.add(collateral);

    const bouton = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(accentColor, 0.18, 0.02, {
        transparent: true,
        opacity: 0.72
      })
    );
    bouton.scale.set(0.1, 0.07, 0.09);
    bouton.position.set(spec.dir * 1.44, spec.y - 0.84, 0.0);
    group.add(bouton);
  });

  const terminal = new THREE.Group();
  terminal.position.set(-0.12 + axonTilt * 1.1, -6.22, 0);
  group.add(terminal);

  const terminalCore = new THREE.Mesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(accentColor, 0.2, 0.02, {
      transparent: true,
      opacity: 0.74
    })
  );
  terminalCore.scale.set(0.16, 0.1, 0.16);
  terminal.add(terminalCore);

  [
    [[0.0, 0.0, 0.0], [0.34, -0.12, 0.02], [0.72, -0.32, 0.0]],
    [[0.0, 0.0, 0.0], [-0.36, -0.1, -0.02], [-0.78, -0.28, 0.02]],
    [[0.0, 0.0, 0.0], [0.24, 0.08, 0.04], [0.56, 0.22, 0.0]]
  ].forEach((points) => {
    const twig = renderKit.createTube(
      branchColor,
      points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      0.018,
      14
    );
    terminal.add(twig);
  });

  return group;
}
