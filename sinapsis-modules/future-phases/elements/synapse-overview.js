import { createCurvedBilayer } from './curved-bilayer.js';
import { createVesicle } from '../../elements/vesicle.js';
import { createPiccolo } from '../../elements/piccolo.js';
import { createELKS } from '../../elements/elks.js';
import { createRimArc } from '../../elements/rim.js';
import { createMunc13Rod } from '../../elements/munc13.js';
import { createCaVChannel } from '../../elements/cav.js';
import { createFusionMachinery } from '../../elements/fusion-machinery.js';

function createShellShape(THREE, points, color, opacity = 0.22, z = -0.44) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    shape.lineTo(points[index][0], points[index][1]);
  }
  shape.closePath();

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape, 40),
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.42,
      metalness: 0.0,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  mesh.position.z = z;
  return mesh;
}

export function createSynapseOverview({
  THREE,
  geometries,
  renderKit,
  vesicleModel = 'schematic',
  scale = 1,
  coronal = false,
  showMolecularRig = true
}) {
  const group = new THREE.Group();
  const zScale = coronal ? 0.5 : 1.0;

  const axon = renderKit.createTube(0xb2bac7, [
    new THREE.Vector3(-8.8, 5.6, -0.04),
    new THREE.Vector3(-5.6, 5.7, 0.04),
    new THREE.Vector3(-2.2, 5.58, -0.02),
    new THREE.Vector3(0.8, 5.0, 0.04),
    new THREE.Vector3(3.2, 4.1, -0.02),
    new THREE.Vector3(4.8, 2.9, 0.04)
  ], 0.08, 42);
  axon.scale.z = zScale;
  group.add(axon);

  const boutonShell = createShellShape(THREE, [
    [-4.6, 3.2], [-4.2, 4.14], [-3.0, 4.74], [-1.2, 4.98], [0.8, 4.88], [2.7, 4.42],
    [4.1, 3.52], [5.0, 2.0], [5.1, 0.38], [4.6, -0.26], [-4.2, -0.26], [-4.6, 3.2]
  ], 0xd8e0e9, 0.3, -0.54);
  group.add(boutonShell);

  const boutonInnerShell = createShellShape(THREE, [
    [-4.1, 2.74], [-3.72, 3.58], [-2.74, 4.08], [-1.08, 4.26], [0.68, 4.2], [2.16, 3.84],
    [3.36, 3.12], [4.08, 1.92], [4.18, 0.42], [3.78, 0.06], [-3.74, 0.04], [-4.1, 2.74]
  ], 0xecf2f7, 0.12, -0.36);
  group.add(boutonInnerShell);

  const activeMembrane = createCurvedBilayer({
    THREE,
    geometries,
    renderKit,
    points: [
      [-4.0, -0.36], [-2.8, -0.32], [-1.6, -0.24], [-0.6, -0.1], [0.0, 0.02], [0.6, -0.1],
      [1.6, -0.24], [2.8, -0.32], [4.0, -0.36]
    ],
    rows: coronal ? 2 : 3,
    rowSpacing: coronal ? 0.08 : 0.16,
    thickness: coronal ? 0.28 : 0.42,
    headRadius: 0.1,
    innerHeadRadius: 0.09,
    tailRadius: 0.022,
    headDepth: 0.12,
    innerHeadDepth: 0.1,
    tailDepth: 0.028,
    samplesPerUnit: 4.8
  });
  group.add(activeMembrane);

  const postsynaptic = createShellShape(THREE, [
    [-3.8, -2.26], [-3.2, -2.62], [-2.0, -2.78], [-0.6, -2.86], [0.8, -2.82], [2.2, -2.66],
    [3.2, -2.34], [3.7, -1.84], [-3.6, -1.84], [-3.8, -2.26]
  ], 0xd0d8e2, 0.24, -0.58);
  group.add(postsynaptic);

  const postsynapticBacker = createShellShape(THREE, [
    [-3.34, -2.2], [-2.78, -2.46], [-1.74, -2.58], [-0.5, -2.64], [0.66, -2.6], [1.84, -2.48],
    [2.66, -2.2], [3.08, -1.94], [-3.14, -1.94], [-3.34, -2.2]
  ], 0xebf1f7, 0.12, -0.4);
  group.add(postsynapticBacker);

  const releasePocket = createShellShape(THREE, [
    [-1.24, 0.06], [-0.72, -0.14], [0.0, -0.24], [0.72, -0.14], [1.24, 0.06], [0.0, 0.18], [-1.24, 0.06]
  ], 0xf2f6fb, 0.14, -0.12);
  group.add(releasePocket);

  const vesiclePositions = [
    [-2.2, 2.18, -0.2],
    [-0.84, 2.04, 0.18],
    [0.82, 2.16, -0.06],
    [2.4, 1.98, 0.2],
    [0.16, 0.96, -0.04]
  ];
  const vesicles = vesiclePositions.map((entry, index) => {
    const vesicle = createVesicle({ THREE, geometries, renderKit, mode: coronal ? 'cut' : 'full', variant: vesicleModel });
    vesicle.scale.set(index === 4 ? 0.42 : 0.5, index === 4 ? 0.42 : 0.5, coronal ? 0.34 : (index === 4 ? 0.42 : 0.5));
    vesicle.position.set(entry[0], entry[1], coronal ? 0.0 : entry[2]);
    group.add(vesicle);
    return vesicle;
  });

  const tracks = new THREE.Group();
  [
    [[-0.2, 4.42, -0.12], [0.2, 3.66, 0.04], [0.36, 2.78, -0.06], [0.26, 1.54, 0.02]],
    [[-3.0, 4.0, 0.08], [-2.5, 3.2, -0.04], [-2.2, 2.46, 0.04], [-2.02, 1.52, -0.02]],
    [[2.6, 4.04, -0.06], [2.32, 3.2, 0.04], [2.18, 2.48, -0.02], [2.2, 1.46, 0.02]]
  ].forEach((points, index) => {
    const track = renderKit.createTube(0x6a96de, points.map(([x, y, z]) => new THREE.Vector3(x, y, coronal ? 0.0 : z)), 0.032, 24);
    track.userData.seed = index * 0.6;
    tracks.add(track);
  });
  group.add(tracks);

  const azProteins = new THREE.Group();
  if (showMolecularRig) {
    const piccoloLeft = createPiccolo({ THREE, renderKit, mode: 'full' });
    piccoloLeft.position.set(-0.96, 0.66, coronal ? -0.04 : -0.24);
    piccoloLeft.scale.set(coronal ? 0.74 : 0.84, 0.84, coronal ? 0.52 : 0.84);
    azProteins.add(piccoloLeft);

    const elks = createELKS({ THREE, geometries, renderKit, mode: 'full' });
    elks.position.set(0.0, 0.74, 0.0);
    elks.scale.set(coronal ? 0.82 : 0.94, 0.94, coronal ? 0.54 : 0.94);
    azProteins.add(elks);

    const rimLeft = createRimArc({
      THREE,
      renderKit,
      mode: 'full',
      spec: { radius: 0.09, points: [[-0.8, -0.04, coronal ? 0.0 : -0.14], [-0.32, -0.24, -0.02], [0.0, -0.32, 0.0]] }
    });
    const rimRight = createRimArc({
      THREE,
      renderKit,
      mode: 'full',
      spec: { radius: 0.09, points: [[0.8, -0.04, coronal ? 0.0 : 0.14], [0.32, -0.24, 0.02], [0.0, -0.32, 0.0]] }
    });
    azProteins.add(rimLeft, rimRight);

    const muncLeft = createMunc13Rod({ renderKit, mode: 'full', spec: { x: -0.34, y: 0.34, z: coronal ? 0.0 : -0.08, rz: -0.72, rx: 0.04, len: 1.24 } });
    const muncRight = createMunc13Rod({ renderKit, mode: 'full', spec: { x: 0.34, y: 0.34, z: coronal ? 0.0 : 0.08, rz: 0.72, rx: 0.04, len: 1.24 } });
    if (coronal) {
      muncLeft.scale.z = 0.5;
      muncRight.scale.z = 0.5;
    }
    azProteins.add(muncLeft, muncRight);

    const cavLeft = createCaVChannel({ THREE, geometries, renderKit, mode: 'full' });
    cavLeft.position.set(-0.62, -0.62, coronal ? 0.0 : -0.26);
    cavLeft.scale.set(coronal ? 0.74 : 0.86, 0.86, coronal ? 0.48 : 0.8);
    const cavRight = createCaVChannel({ THREE, geometries, renderKit, mode: 'full' });
    cavRight.position.set(0.62, -0.62, coronal ? 0.0 : 0.26);
    cavRight.scale.set(coronal ? 0.74 : 0.86, 0.86, coronal ? 0.48 : 0.8);
    azProteins.add(cavLeft, cavRight);

    const fusion = createFusionMachinery({ THREE, geometries, renderKit, mode: 'full' });
    fusion.position.set(0.0, -0.44, 0.02);
    fusion.scale.set(coronal ? 0.72 : 0.84, 0.84, coronal ? 0.48 : 0.84);
    azProteins.add(fusion);
  }
  group.add(azProteins);

  group.scale.setScalar(scale);
  group.userData.parts = {
    axon,
    boutonShell,
    boutonInnerShell,
    activeMembrane,
    postsynaptic,
    postsynapticBacker,
    releasePocket,
    vesicles,
    tracks,
    azProteins
  };
  return group;
}
