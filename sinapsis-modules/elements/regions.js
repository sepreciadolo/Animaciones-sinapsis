export function createCompartmentRegions({ THREE, renderKit, mode, width, depth, upperY, lowerY }) {
  const group = new THREE.Group();
  const drawDepth = mode === 'cut' ? 0.78 : depth + 0.9;
  const regionDefs = {
    presynaptic: {
      size: [width + 0.9, 6.4, drawDepth],
      position: [0, upperY + 2.46, 0],
      color: 0xdce9ff
    },
    cleft: {
      size: [width + 0.1, 0.62, mode === 'cut' ? 0.56 : depth],
      position: [0, 0, 0],
      color: 0xf8fbff
    },
    postsynaptic: {
      size: [width + 0.9, 8.2, drawDepth],
      position: [0, lowerY - 4.14, 0],
      color: 0xe7def8
    }
  };

  const regions = {};
  Object.entries(regionDefs).forEach(([key, spec]) => {
    const boundsMesh = new THREE.Mesh(
      new THREE.BoxGeometry(spec.size[0], spec.size[1], spec.size[2]),
      renderKit.basicMaterial(spec.color, { transparent: true, opacity: 0, depthWrite: false })
    );
    boundsMesh.position.set(spec.position[0], spec.position[1], spec.position[2]);
    boundsMesh.userData.region = key;
    boundsMesh.visible = false;
    group.add(boundsMesh);

    const tintMesh = new THREE.Mesh(
      new THREE.BoxGeometry(spec.size[0], spec.size[1], spec.size[2]),
      renderKit.basicMaterial(spec.color, { transparent: true, opacity: 0, depthWrite: false })
    );
    tintMesh.position.copy(boundsMesh.position);
    tintMesh.visible = false;
    tintMesh.userData.region = key;
    tintMesh.renderOrder = 1;
    group.add(tintMesh);

    regions[key] = { boundsMesh, tintMesh, color: spec.color };
  });

  return { group, regions };
}
