import { createSoftBackdrop, createFocusHalo, createGroundBand, addPanelLabel, createPhaseScene } from './panel-helpers.js';
import { createCurvedBilayer } from '../elements/curved-bilayer.js';
import { createVesicle } from '../../elements/vesicle.js';
import { createBassoonLeaf } from '../../elements/bassoon.js';
import { createPiccolo } from '../../elements/piccolo.js';
import { createELKS } from '../../elements/elks.js';
import { createLiprinAlpha } from '../../elements/liprin-alpha.js';
import { createRimArc } from '../../elements/rim.js';
import { createRIMBP } from '../../elements/rim-bp.js';
import { createMunc13Rod } from '../../elements/munc13.js';
import { createCaVChannel } from '../../elements/cav.js';
import { createLAR } from '../../elements/lar.js';
import { createFusionMachinery } from '../../elements/fusion-machinery.js';
import { createCalciumIonCloud } from '../elements/calcium-ion-cloud.js';
import { createFusionPore } from '../elements/fusion-pore.js';

function createShellShape(THREE, points, color, opacity = 0.26, z = -0.4) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    shape.lineTo(points[index][0], points[index][1]);
  }
  shape.closePath();

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape, 42),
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

function createDashedGuide({ THREE, from, to, color = 0x98a5b8 }) {
  const geometry = new THREE.BufferGeometry().setFromPoints([from, to]);
  const line = new THREE.Line(
    geometry,
    new THREE.LineDashedMaterial({ color, dashSize: 0.3, gapSize: 0.18, transparent: true, opacity: 0.58 })
  );
  line.computeLineDistances();
  return line;
}

function createMicrotubuleBundle({ THREE, renderKit, x = 0, y = 0 }) {
  const group = new THREE.Group();
  group.position.set(x, y, 0);
  [-0.36, -0.12, 0.12, 0.36].forEach((offset, index) => {
    const tube = renderKit.createTube(0x8f98a8, [
      new THREE.Vector3(-4.4, offset, 0),
      new THREE.Vector3(-2.0, offset * 0.8, 0),
      new THREE.Vector3(0.4, offset * 0.7, 0),
      new THREE.Vector3(3.8, offset * 0.2, 0)
    ], 0.04, 34);
    tube.position.z = (index - 1.5) * 0.08;
    group.add(tube);
  });
  return group;
}

function createCytoskeletonTracks({ THREE, renderKit }) {
  const group = new THREE.Group();
  const colors = [0x6d92da, 0x6486cc, 0x7aa5f2];
  [
    [[-3.6, 1.0, -0.2], [-1.6, 0.38, 0.02], [0.8, -0.16, 0.1], [3.4, -0.6, -0.02]],
    [[-3.2, 0.44, 0.18], [-1.0, -0.12, -0.08], [1.4, -0.54, 0.14], [3.6, -0.9, 0.08]],
    [[-2.8, 1.42, 0.08], [-0.6, 0.72, -0.12], [1.2, 0.1, 0.04], [3.2, -0.34, -0.12]]
  ].forEach((points, index) => {
    const track = renderKit.createTube(colors[index], points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), 0.035, 26);
    group.add(track);
  });
  return group;
}

function createReleaseCloud({ THREE, geometries, renderKit, count = 22, color = 0xc18af6 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.18, 0.0);
  for (let index = 0; index < count; index += 1) {
    const particle = new THREE.Mesh(geometries.sphereSmall, material);
    particle.scale.setScalar(0.07 + (index % 3) * 0.012);
    particle.position.set(
      ((index % 5) - 2) * 0.22,
      -Math.floor(index / 5) * 0.24,
      ((index % 2) - 0.5) * 0.08
    );
    particle.userData.basePosition = particle.position.clone();
    group.add(particle);
  }
  return group;
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function lerp(start, end, amount) {
  return start + (end - start) * amount;
}

function easeInOut(value) {
  const t = clamp01(value);
  return t * t * (3 - 2 * t);
}

function segment(progress, start, end) {
  if (end <= start) return 0;
  return easeInOut((progress - start) / (end - start));
}

function loopProgress(time, speed = 0.1, offset = 0) {
  const raw = (time * speed + offset) % 1;
  return raw < 0 ? raw + 1 : raw;
}

function rememberTransform(mesh) {
  if (!mesh) return mesh;
  mesh.userData.basePosition ??= mesh.position.clone();
  mesh.userData.baseScale ??= mesh.scale.clone();
  mesh.userData.baseRotation ??= {
    x: mesh.rotation.x,
    y: mesh.rotation.y,
    z: mesh.rotation.z
  };
  return mesh;
}

function restoreTransform(mesh) {
  if (!mesh) return;
  if (mesh.userData.basePosition) mesh.position.copy(mesh.userData.basePosition);
  if (mesh.userData.baseScale) mesh.scale.copy(mesh.userData.baseScale);
  if (mesh.userData.baseRotation) {
    mesh.rotation.set(
      mesh.userData.baseRotation.x,
      mesh.userData.baseRotation.y,
      mesh.userData.baseRotation.z
    );
  }
}

function restoreAll(meshes = []) {
  meshes.filter(Boolean).forEach((mesh) => restoreTransform(mesh));
}

function scaleFromBase(mesh, x = 1, y = x, z = x) {
  if (!mesh?.userData?.baseScale) return;
  mesh.scale.set(
    mesh.userData.baseScale.x * x,
    mesh.userData.baseScale.y * y,
    mesh.userData.baseScale.z * z
  );
}

function createFarFieldScene({ THREE, geometries, renderKit, phase, vesicleModel, showLabels }) {
  const group = new THREE.Group();

  const fieldBand = createGroundBand({ THREE, width: 18.4, height: 5.8, color: 0xebf0f7, opacity: 0.08, z: -1.16 });
  fieldBand.position.set(-0.8, -0.56, 0);
  group.add(fieldBand);

  const shell = createShellShape(THREE, [
    [-7.2, 4.7], [-6.8, 5.18], [-5.8, 5.46], [-4.0, 5.58], [-2.2, 5.52], [-0.2, 5.36], [1.8, 4.98],
    [3.0, 4.34], [3.9, 3.16], [4.56, 1.46], [4.84, -0.2], [4.78, -1.78], [4.52, -2.12], [-7.0, -2.12], [-7.2, 4.7]
  ], 0xdbe2ea, 0.28, -0.56);
  group.add(shell);
  phase.registerLayer('bouton', 'Terminal', '#dbe2ea', shell);

  const membrane = createCurvedBilayer({
    THREE,
    geometries,
    renderKit,
    points: [
      [-6.8, -1.3], [-5.4, -1.24], [-4.0, -1.18], [-2.8, -1.04], [-1.6, -1.18], [-0.2, -1.06],
      [1.2, -1.22], [2.6, -1.18], [4.6, -1.24]
    ],
    rows: 3,
    rowSpacing: 0.18,
    thickness: 0.42,
    headRadius: 0.11,
    innerHeadRadius: 0.1,
    tailRadius: 0.024,
    headDepth: 0.12,
    innerHeadDepth: 0.1,
    tailDepth: 0.03,
    samplesPerUnit: 5.0
  });
  group.add(membrane);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', membrane);

  const postsynaptic = createShellShape(THREE, [
    [-2.2, -3.42], [-1.6, -3.7], [-0.6, -3.82], [0.8, -3.88], [2.2, -3.74], [3.4, -3.4], [3.32, -2.92], [-2.08, -2.92], [-2.2, -3.42]
  ], 0xd4dbe4, 0.22, -0.62);
  postsynaptic.position.x = 1.3;
  group.add(postsynaptic);

  const microtubules = createMicrotubuleBundle({ THREE, renderKit, x: -1.8, y: 2.76 });
  const tracks = createCytoskeletonTracks({ THREE, renderKit });
  tracks.position.set(0.6, 0.86, 0);
  group.add(microtubules, tracks);
  phase.registerLayer('cytoskeleton', 'Transporte', '#6d92da', microtubules);
  phase.registerLayer('cytoskeleton', 'Transporte', '#6d92da', tracks);

  const overviewActors = [];
  tracks.children.forEach((track, index) => {
    overviewActors.push({ type: 'track', mesh: track, baseRotationZ: track.rotation.z, rate: 0.16 + index * 0.03, amp: 0.03 });
  });

  const dockingSites = [
    { x: -4.8, role: 'capture', label: 'Captura', offset: 0.02 },
    { x: -1.2, role: 'assembly', label: 'Complejo', offset: 0.28 },
    { x: 2.4, role: 'anchoring', label: 'Anclaje', offset: 0.54 }
  ];
  const sequences = [];

  dockingSites.forEach((site, index) => {
    const halo = createFocusHalo({
      THREE,
      width: index === 1 ? 4.6 : 3.8,
      height: index === 1 ? 4.0 : 3.5,
      color: index === 0 ? 0x9cb8eb : (index === 1 ? 0xf0c36a : 0x8fd28f),
      opacity: 0.1,
      z: -0.92
    });
    halo.position.set(site.x, 0.2, 0);
    group.add(halo);
  });

  dockingSites.forEach((site, index) => {
    const siteX = site.x;
    const vesicle = createVesicle({ THREE, geometries, renderKit, mode: 'full', variant: vesicleModel });
    vesicle.scale.setScalar(index === 1 ? 0.7 : 0.58);
    vesicle.position.set(siteX, 0.68 + index * 0.08, (index - 1) * 0.16);
    rememberTransform(vesicle);
    group.add(vesicle);
    phase.registerLayer('vesicle', 'Vesiculas', '#e8edf4', vesicle);

    const piccolo = createPiccolo({ THREE, renderKit, mode: 'full' });
    piccolo.position.set(siteX - 0.8, -0.5, -0.24);
    piccolo.rotation.y = 0.18;
    piccolo.scale.setScalar(0.74);
    rememberTransform(piccolo);
    group.add(piccolo);
    phase.registerLayer('piccolo', 'Piccolo', '#ca3e3e', piccolo);

    const rimA = createRimArc({
      THREE,
      renderKit,
      mode: 'full',
      spec: { radius: 0.08, points: [[siteX - 0.62, -0.72, -0.14], [siteX - 0.28, -0.94, -0.06], [siteX, -1.04, 0.0]] }
    });
    const rimB = createRimArc({
      THREE,
      renderKit,
      mode: 'full',
      spec: { radius: 0.08, points: [[siteX + 0.62, -0.72, 0.14], [siteX + 0.28, -0.94, 0.06], [siteX, -1.04, 0.0]] }
    });
    rememberTransform(rimA);
    rememberTransform(rimB);
    group.add(rimA, rimB);
    phase.registerLayer('rim', 'RIM', '#f1d117', rimA);
    phase.registerLayer('rim', 'RIM', '#f1d117', rimB);

    const munc13 = createMunc13Rod({
      renderKit,
      mode: 'full',
      spec: { x: siteX, y: -0.26, z: 0.0, rz: index === 1 ? 0.0 : (index === 0 ? -0.4 : 0.4), rx: 0.06, len: 1.16 }
    });
    rememberTransform(munc13);
    group.add(munc13);
    phase.registerLayer('munc13', 'Munc13', '#e76bb9', munc13);

    const cavLeft = createCaVChannel({ THREE, geometries, renderKit, mode: 'full' });
    cavLeft.position.set(siteX - 0.22, -1.42, -0.12);
    cavLeft.scale.set(0.58, 0.6, 0.54);
    const cavRight = createCaVChannel({ THREE, geometries, renderKit, mode: 'full' });
    cavRight.position.set(siteX + 0.22, -1.42, 0.12);
    cavRight.scale.set(0.58, 0.6, 0.54);
    rememberTransform(cavLeft);
    rememberTransform(cavRight);
    group.add(cavLeft, cavRight);
    phase.registerLayer('cav', 'CaV', '#7a42ee', cavLeft);
    phase.registerLayer('cav', 'CaV', '#7a42ee', cavRight);

    const fusion = createFusionMachinery({ THREE, geometries, renderKit, mode: 'full' });
    fusion.position.set(siteX, -1.06, 0.02);
    fusion.scale.set(0.52, 0.52, 0.52);
    rememberTransform(fusion);
    group.add(fusion);
    phase.registerLayer('fusion', 'Fusion', '#8e949c', fusion);

    sequences.push({
      role: site.role,
      label: site.label,
      offset: site.offset,
      vesicle,
      piccolo,
      rims: [rimA, rimB],
      munc13,
      cav: [cavLeft, cavRight],
      fusion
    });
  });

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Esquematica', x: 0, y: 6.0, width: 4.4 });
    addPanelLabel({ THREE, renderKit, group, text: 'Captura', x: -4.8, y: -4.88, width: 2.2, color: 0x58739b });
    addPanelLabel({ THREE, renderKit, group, text: 'Complejo', x: -1.2, y: -4.88, width: 2.4, color: 0x58739b });
    addPanelLabel({ THREE, renderKit, group, text: 'Anclaje', x: 2.4, y: -4.88, width: 2.4, color: 0x58739b });
  }

  return { group, overviewActors, sequences };
}

function createPostsynapticPad({ THREE }) {
  const group = new THREE.Group();
  const shell = createShellShape(THREE, [
    [-4.2, -2.54], [-3.6, -2.96], [-2.6, -3.16], [-1.2, -3.28], [0.2, -3.34], [1.7, -3.22],
    [2.9, -2.96], [3.8, -2.56], [4.1, -2.0], [-4.0, -2.0], [-4.2, -2.54]
  ], 0xd0d9e2, 0.22, -0.56);
  group.add(shell);
  return group;
}

function createCloseupDock({ THREE, geometries, renderKit, phase, vesicleModel, mode, showLabels }) {
  const group = new THREE.Group();
  const isCut = mode === 'cut';

  const dockBand = createGroundBand({
    THREE,
    width: isCut ? 8.4 : 10.2,
    height: isCut ? 3.2 : 4.6,
    color: 0xebf0f7,
    opacity: 0.08,
    z: isCut ? -0.94 : -1.18
  });
  dockBand.position.set(0, -1.24, 0);
  const dockHalo = createFocusHalo({
    THREE,
    width: isCut ? 4.8 : 6.4,
    height: isCut ? 4.2 : 5.6,
    color: 0xf0c16f,
    opacity: 0.1,
    z: isCut ? -0.8 : -0.96
  });
  dockHalo.position.set(0, 0.64, 0);
  group.add(dockBand, dockHalo);

  const shell = createShellShape(THREE, [
    [-4.8, 6.0], [-4.1, 6.44], [-2.6, 6.86], [-0.8, 7.0], [1.2, 6.88], [2.8, 6.36],
    [3.92, 5.28], [4.52, 3.84], [4.72, 2.0], [4.46, 0.22], [-4.54, 0.22], [-4.8, 6.0]
  ], 0xdce3ea, 0.22, -0.6);
  rememberTransform(shell);
  group.add(shell);
  phase.registerLayer('bouton', 'Bouton', '#dce3ea', shell);

  const membrane = createCurvedBilayer({
    THREE,
    geometries,
    renderKit,
    points: [
      [-4.2, -1.16], [-3.2, -1.14], [-2.1, -1.08], [-1.0, -0.96], [-0.34, -0.82], [0.0, -0.72],
      [0.34, -0.82], [1.0, -0.96], [2.1, -1.08], [3.2, -1.14], [4.2, -1.16]
    ],
    rows: isCut ? 2 : 4,
    rowSpacing: isCut ? 0.08 : 0.2,
    thickness: isCut ? 0.34 : 0.48,
    headRadius: 0.12,
    innerHeadRadius: 0.106,
    tailRadius: 0.026,
    headDepth: 0.14,
    innerHeadDepth: 0.1,
    tailDepth: 0.032,
    samplesPerUnit: 5.6
  });
  rememberTransform(membrane);
  group.add(membrane);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', membrane);

  const postsynapticPad = createPostsynapticPad({ THREE });
  rememberTransform(postsynapticPad);
  group.add(postsynapticPad);

  const postsynapticMembrane = createCurvedBilayer({
    THREE,
    geometries,
    renderKit,
    points: [
      [-3.8, -2.28], [-2.8, -2.26], [-1.8, -2.24], [-0.8, -2.22], [0.0, -2.2], [0.8, -2.22],
      [1.8, -2.24], [2.8, -2.26], [3.8, -2.28]
    ],
    rows: isCut ? 2 : 3,
    rowSpacing: isCut ? 0.08 : 0.18,
    thickness: isCut ? 0.28 : 0.42,
    headRadius: 0.1,
    innerHeadRadius: 0.092,
    tailRadius: 0.022,
    headDepth: 0.12,
    innerHeadDepth: 0.1,
    tailDepth: 0.028,
    samplesPerUnit: 5.0,
    centerTint: 0xd2dae4,
    centerOpacity: 0.16
  });
  rememberTransform(postsynapticMembrane);
  group.add(postsynapticMembrane);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', postsynapticMembrane);

  const vesicle = createVesicle({ THREE, geometries, renderKit, mode: isCut ? 'cut' : 'full', variant: vesicleModel });
  vesicle.scale.set(isCut ? 0.76 : 0.92, isCut ? 0.76 : 0.92, isCut ? 0.58 : 0.92);
  vesicle.position.set(0.0, 2.58, 0.04);
  rememberTransform(vesicle);
  group.add(vesicle);
  phase.registerLayer('vesicle', 'Vesicula', '#e8edf4', vesicle);

  const piccolo = createPiccolo({ THREE, renderKit, mode: 'full' });
  piccolo.position.set(-2.0, 1.22, isCut ? -0.14 : -0.52);
  piccolo.rotation.y = 0.28;
  piccolo.scale.set(isCut ? 0.9 : 1.04, 1.02, isCut ? 0.62 : 1.04);
  rememberTransform(piccolo);
  group.add(piccolo);
  phase.registerLayer('piccolo', 'Piccolo', '#ca3e3e', piccolo);

  const bassoonA = createBassoonLeaf({
    THREE,
    renderKit,
    mode: 'full',
    spec: { x: -2.58, y: 4.7, z: isCut ? -0.18 : -1.18, rz: 1.12, rx: 0.14, sx: 0.42, sy: 1.74, sz: isCut ? 0.16 : 0.28 }
  });
  const bassoonB = createBassoonLeaf({
    THREE,
    renderKit,
    mode: 'full',
    spec: { x: 2.62, y: 4.62, z: isCut ? 0.18 : 1.14, rz: -1.04, rx: -0.12, sx: 0.42, sy: 1.72, sz: isCut ? 0.16 : 0.28 }
  });
  rememberTransform(bassoonA);
  rememberTransform(bassoonB);
  group.add(bassoonA, bassoonB);
  phase.registerLayer('bassoon', 'Bassoon', '#2f91f4', bassoonA);
  phase.registerLayer('bassoon', 'Bassoon', '#2f91f4', bassoonB);

  const elks = createELKS({ THREE, geometries, renderKit, mode: 'full' });
  elks.position.set(-0.62, 0.86, isCut ? -0.08 : -0.34);
  elks.scale.set(isCut ? 1.0 : 1.12, 1.08, isCut ? 0.62 : 1.08);
  rememberTransform(elks);
  group.add(elks);
  phase.registerLayer('elks', 'ELKS', '#8ac76d', elks);

  const liprin = createLiprinAlpha({ THREE, renderKit, mode: 'full' });
  liprin.position.set(1.56, 0.76, isCut ? 0.08 : 0.76);
  liprin.rotation.y = -0.2;
  liprin.scale.set(isCut ? 0.94 : 1.02, 1.02, isCut ? 0.58 : 1.02);
  rememberTransform(liprin);
  group.add(liprin);
  phase.registerLayer('liprinAlpha', 'Liprina-a', '#e57c3c', liprin);

  const rimLeft = createRimArc({
    THREE,
    renderKit,
    mode: 'full',
    spec: { radius: 0.11, points: [[-1.08, -0.24, isCut ? -0.06 : -0.34], [-0.54, -0.54, -0.08], [-0.12, -0.72, -0.04]] }
  });
  const rimRight = createRimArc({
    THREE,
    renderKit,
    mode: 'full',
    spec: { radius: 0.11, points: [[1.08, -0.24, isCut ? 0.06 : 0.34], [0.54, -0.54, 0.08], [0.12, -0.72, 0.04]] }
  });
  rememberTransform(rimLeft);
  rememberTransform(rimRight);
  group.add(rimLeft, rimRight);
  phase.registerLayer('rim', 'RIM', '#f1d117', rimLeft);
  phase.registerLayer('rim', 'RIM', '#f1d117', rimRight);

  const rimbpLeft = createRIMBP({ THREE, renderKit, mode: 'full' });
  rimbpLeft.position.set(-0.72, -0.9, isCut ? -0.06 : -0.38);
  rimbpLeft.scale.set(isCut ? 0.7 : 0.84, 0.84, isCut ? 0.48 : 0.84);
  const rimbpRight = createRIMBP({ THREE, renderKit, mode: 'full' });
  rimbpRight.position.set(0.72, -0.9, isCut ? 0.06 : 0.38);
  rimbpRight.scale.set(isCut ? 0.7 : 0.84, 0.84, isCut ? 0.48 : 0.84);
  group.add(rimbpLeft, rimbpRight);
  phase.registerLayer('rimbp', 'RIM-BP', '#c54888', rimbpLeft);
  phase.registerLayer('rimbp', 'RIM-BP', '#c54888', rimbpRight);

  const munc13Left = createMunc13Rod({ renderKit, mode: 'full', spec: { x: -0.56, y: 0.32, z: isCut ? -0.06 : -0.16, rz: -0.64, rx: 0.04, len: 1.82 } });
  const munc13Right = createMunc13Rod({ renderKit, mode: 'full', spec: { x: 0.56, y: 0.32, z: isCut ? 0.06 : 0.16, rz: 0.64, rx: 0.04, len: 1.82 } });
  if (isCut) {
    munc13Left.scale.z = 0.58;
    munc13Right.scale.z = 0.58;
  }
  rememberTransform(munc13Left);
  rememberTransform(munc13Right);
  group.add(munc13Left, munc13Right);
  phase.registerLayer('munc13', 'Munc13', '#e76bb9', munc13Left);
  phase.registerLayer('munc13', 'Munc13', '#e76bb9', munc13Right);

  const cavLeft = createCaVChannel({ THREE, geometries, renderKit, mode: 'full' });
  cavLeft.position.set(-0.92, -1.52, isCut ? -0.08 : -0.54);
  cavLeft.scale.set(isCut ? 0.78 : 1.0, 0.92, isCut ? 0.5 : 0.92);
  const cavRight = createCaVChannel({ THREE, geometries, renderKit, mode: 'full' });
  cavRight.position.set(0.92, -1.52, isCut ? 0.08 : 0.54);
  cavRight.scale.set(isCut ? 0.78 : 1.0, 0.92, isCut ? 0.5 : 0.92);
  rememberTransform(cavLeft);
  rememberTransform(cavRight);
  group.add(cavLeft, cavRight);
  phase.registerLayer('cav', 'CaV', '#7a42ee', cavLeft);
  phase.registerLayer('cav', 'CaV', '#7a42ee', cavRight);

  const fusion = createFusionMachinery({ THREE, geometries, renderKit, mode: 'full' });
  fusion.position.set(0, -1.12, 0.02);
  fusion.scale.set(isCut ? 0.78 : 0.96, 0.94, isCut ? 0.52 : 0.96);
  rememberTransform(fusion);
  group.add(fusion);
  phase.registerLayer('fusion', 'Fusion', '#8e949c', fusion);

  const larLeft = createLAR({ THREE, geometries, renderKit, mode: 'full' });
  larLeft.position.set(-2.74, -1.5, isCut ? 0.12 : 0.94);
  larLeft.rotation.y = 0.22;
  larLeft.scale.set(isCut ? 0.84 : 1.0, 1.0, isCut ? 0.6 : 1.0);
  const larRight = createLAR({ THREE, geometries, renderKit, mode: 'full' });
  larRight.position.set(2.7, -1.52, isCut ? -0.12 : -0.94);
  larRight.rotation.y = -0.22;
  larRight.scale.set(isCut ? 0.84 : 1.0, 1.0, isCut ? 0.6 : 1.0);
  rememberTransform(larLeft);
  rememberTransform(larRight);
  group.add(larLeft, larRight);
  phase.registerLayer('lar', 'LAR', '#76c77a', larLeft);
  phase.registerLayer('lar', 'LAR', '#76c77a', larRight);

  const calcium = createCalciumIonCloud({
    THREE,
    geometries,
    renderKit,
    count: isCut ? 16 : 24,
    spread: isCut ? [1.2, 2.8, 0.18] : [1.4, 3.4, 0.72],
    seed: 0.42
  });
  calcium.position.set(3.54, 0.72, isCut ? 0 : -0.18);
  calcium.children.forEach((ion) => {
    ion.userData.basePosition = ion.position.clone();
  });
  group.add(calcium);
  phase.registerLayer('calcium', 'Ca2+', '#f2cf1a', calcium);

  const pore = createFusionPore({ THREE, geometries, renderKit, openness: isCut ? 0.78 : 0.44 });
  pore.position.set(0, -0.9, 0.02);
  pore.scale.z = isCut ? 0.42 : 0.82;
  rememberTransform(pore);
  group.add(pore);
  phase.registerLayer('fusionPore', 'Poro', '#f47a32', pore);

  const release = createReleaseCloud({ THREE, geometries, renderKit, count: isCut ? 18 : 22 });
  release.position.set(0.04, -1.54, 0.02);
  group.add(release);
  phase.registerLayer('neurotransmitter', 'NT', '#c18af6', release);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: isCut ? 'Acercamiento coronal' : 'Acercamiento molecular', x: 0, y: 5.96, width: 6.4 });
  }

  return {
    group,
    sequence: {
      role: 'closeup',
      coronal: isCut,
      offset: isCut ? 0.24 : 0.18,
      vesicle,
      piccolo,
      bassoon: [bassoonA, bassoonB],
      elks,
      liprin,
      rim: [rimLeft, rimRight],
      rimbp: [rimbpLeft, rimbpRight],
      munc13: [munc13Left, munc13Right],
      cav: [cavLeft, cavRight],
      fusion,
      lar: [larLeft, larRight],
      calcium,
      pore,
      release
    }
  };
}

function applyArchitectureViewMode(fullGroup, cutGroup, guideGroup, mode) {
  if (mode === 'both') {
    fullGroup.position.set(-9.2, -0.36, 0);
    fullGroup.scale.setScalar(0.9);
    cutGroup.position.set(9.6, -0.04, 0);
    cutGroup.scale.setScalar(0.9);
    guideGroup.visible = true;
  } else if (mode === 'cut') {
    cutGroup.position.set(1.2, -0.04, 0);
    cutGroup.scale.setScalar(1.08);
    guideGroup.visible = false;
  } else {
    fullGroup.position.set(1.2, -0.2, 0);
    fullGroup.scale.setScalar(1.12);
    guideGroup.visible = false;
  }
}

function animateFarFieldSite(sequence, time) {
  const progress = loopProgress(time, 0.085, sequence.offset);
  const breathe = Math.sin(time * 0.72 + sequence.offset * 10) * 0.02;
  restoreAll([sequence.vesicle, sequence.piccolo, sequence.munc13, sequence.fusion, ...sequence.rims, ...sequence.cav]);

  if (sequence.role === 'capture') {
    const travel = segment(progress, 0.0, 0.52);
    const dock = segment(progress, 0.48, 1.0);
    sequence.vesicle.position.x = lerp(sequence.vesicle.userData.basePosition.x - 1.34, sequence.vesicle.userData.basePosition.x, travel);
    sequence.vesicle.position.y = lerp(sequence.vesicle.userData.basePosition.y + 0.56, sequence.vesicle.userData.basePosition.y, travel) - dock * 0.06 + breathe * (1 - dock * 0.4);
    sequence.piccolo.rotation.y -= dock * 0.12;
    sequence.munc13.rotation.z += dock * 0.18;
    sequence.munc13.position.y += dock * 0.12;
    sequence.rims.forEach((rim, index) => scaleFromBase(rim, lerp(0.72, 1.0, dock), 1, 1 + index * 0.02));
    sequence.cav.forEach((cav) => scaleFromBase(cav, lerp(0.72, 1.0, dock), 1, lerp(0.72, 1.0, dock)));
    sequence.fusion.position.y += dock * 0.06;
  } else if (sequence.role === 'assembly') {
    const gather = segment(progress, 0.0, 0.38);
    const tighten = segment(progress, 0.3, 0.78);
    const settle = segment(progress, 0.74, 1.0);
    sequence.vesicle.position.y -= gather * 0.16 + tighten * 0.06 + breathe * 0.5;
    sequence.vesicle.position.x += settle * 0.04;
    sequence.piccolo.rotation.y -= gather * 0.08;
    sequence.munc13.rotation.z += tighten * 0.22;
    sequence.rims.forEach((rim, index) => {
      const side = index === 0 ? -1 : 1;
      rim.position.x -= side * tighten * 0.08;
      rim.position.y -= tighten * 0.06;
      scaleFromBase(rim, lerp(0.8, 1.08, tighten));
    });
    sequence.cav.forEach((cav, index) => {
      const side = index === 0 ? -1 : 1;
      cav.position.x -= side * tighten * 0.06;
      scaleFromBase(cav, lerp(0.92, 1.08, tighten), lerp(0.92, 1.02, tighten), lerp(0.92, 1.06, tighten));
    });
    sequence.fusion.position.y += tighten * 0.1;
  } else {
    const dock = segment(progress, 0.0, 0.34);
    const prime = segment(progress, 0.28, 0.68);
    const release = segment(progress, 0.64, 1.0);
    sequence.vesicle.position.y -= dock * 0.2 + release * 0.08 + breathe * 0.4;
    scaleFromBase(sequence.vesicle, 1 + release * 0.04, 1 - release * 0.12, 1);
    sequence.piccolo.rotation.y -= dock * 0.1;
    sequence.munc13.rotation.z -= prime * 0.18;
    sequence.munc13.position.y += prime * 0.1;
    sequence.cav.forEach((cav, index) => {
      const pulse = 1 + Math.sin((progress + index * 0.1) * Math.PI * 6) * 0.05 * prime;
      scaleFromBase(cav, pulse, 1, pulse);
    });
    sequence.fusion.position.y += dock * 0.1 + release * 0.08;
    scaleFromBase(sequence.fusion, lerp(0.94, 1.12, release));
  }
}

function animateCloseupSequence(sequence, time) {
  const progress = loopProgress(time, 0.1, sequence.offset);
  const scaffold = segment(progress, 0.0, 0.28);
  const tether = segment(progress, 0.22, 0.6);
  const calcium = segment(progress, 0.56, 0.82);
  const release = segment(progress, 0.76, 1.0);
  const breathe = Math.sin(time * 0.68 + sequence.offset * 12) * (sequence.coronal ? 0.014 : 0.022);

  restoreAll([
    sequence.vesicle,
    sequence.piccolo,
    sequence.elks,
    sequence.liprin,
    sequence.fusion,
    sequence.pore,
    ...sequence.bassoon,
    ...sequence.rim,
    ...sequence.rimbp,
    ...sequence.munc13,
    ...sequence.cav,
    ...sequence.lar
  ]);

  sequence.vesicle.position.y -= tether * (sequence.coronal ? 0.28 : 0.44) + release * (sequence.coronal ? 0.08 : 0.14) + breathe * (1 - release * 0.4);
  sequence.vesicle.position.x += release * (sequence.coronal ? 0.02 : 0.04);
  scaleFromBase(sequence.vesicle, 1 + release * 0.04, 1 - release * 0.14, sequence.coronal ? 1 - release * 0.06 : 1);

  sequence.piccolo.rotation.y -= scaffold * 0.14;
  sequence.piccolo.position.x += scaffold * 0.12;
  sequence.bassoon.forEach((leaf, index) => {
    const side = index === 0 ? -1 : 1;
    leaf.rotation.z -= side * scaffold * 0.16;
    leaf.position.y -= scaffold * 0.12;
  });
  sequence.elks.position.x += scaffold * 0.2;
  sequence.elks.position.y -= scaffold * 0.08;
  sequence.elks.rotation.y += scaffold * 0.08;
  sequence.liprin.position.x -= scaffold * 0.2;
  sequence.liprin.position.y -= scaffold * 0.08;
  sequence.liprin.rotation.y -= scaffold * 0.1;

  sequence.rim.forEach((rim, index) => {
    const side = index === 0 ? -1 : 1;
    rim.position.x -= side * tether * 0.08;
    rim.position.y -= tether * 0.08;
    scaleFromBase(rim, lerp(0.84, 1.06, tether));
  });
  sequence.rimbp.forEach((protein) => {
    protein.position.y += tether * 0.16;
    scaleFromBase(protein, lerp(0.92, 1.08, tether));
  });
  sequence.munc13.forEach((protein, index) => {
    const side = index === 0 ? -1 : 1;
    protein.rotation.z += side * tether * 0.18;
    protein.position.x -= side * tether * 0.08;
    protein.position.y += tether * 0.1;
  });

  sequence.cav.forEach((channel, index) => {
    const pulse = 1 + Math.sin(progress * Math.PI * 8 + index * 0.4) * 0.05 * calcium;
    channel.position.y += calcium * 0.06;
    scaleFromBase(channel, pulse, 1 + calcium * 0.08, pulse);
  });
  sequence.fusion.position.y += tether * 0.14 + release * 0.08;
  scaleFromBase(sequence.fusion, lerp(1.0, 1.12, tether + release * 0.2));

  sequence.lar.forEach((protein, index) => {
    const side = index === 0 ? -1 : 1;
    protein.rotation.y += side * scaffold * 0.08;
  });

  sequence.calcium.children.forEach((ion, index) => {
    const base = ion.userData.basePosition;
    ion.position.x = base.x - calcium * (sequence.coronal ? 0.92 : 1.24) - Math.sin(time * 0.84 + index * 0.34) * 0.04;
    ion.position.y = base.y - calcium * (sequence.coronal ? 0.36 : 0.54) + Math.cos(time * 0.62 + index * 0.22) * 0.05;
  });

  scaleFromBase(sequence.pore, lerp(sequence.coronal ? 0.88 : 0.78, 1.38, release), 1, lerp(0.82, 1.28, release));
  sequence.pore.position.y -= release * 0.06 - breathe * 0.4;

  sequence.release.children.forEach((particle, index) => {
    const base = particle.userData.basePosition;
    const spreadX = (index % 2 === 0 ? -1 : 1) * release * (sequence.coronal ? 0.2 : 0.3) * (1 + (index % 4) * 0.08);
    const spreadY = release * (sequence.coronal ? 0.34 : 0.52) * (1 + (index % 5) * 0.06);
    const swirl = Math.sin(time * 1.06 + index * 0.52) * release * (sequence.coronal ? 0.03 : 0.05);
    particle.position.x = base.x + spreadX + swirl;
    particle.position.y = base.y - spreadY;
    particle.scale.setScalar(Math.max(0.26, 1 - release * 0.32));
  });
}

export function buildActiveZoneArchitecturePanel(context) {
  const {
    THREE,
    geometries,
    renderKit,
    x = 0,
    y = 0,
    z = 0,
    showLabels = true,
    vesicleModel = 'schematic',
    viewMode = 'full'
  } = context;
  const phase = createPhaseScene({ THREE, id: 'active-zone-architecture', x, y, z });
  const { group } = phase;

  group.add(createSoftBackdrop({ THREE, width: 40, height: 18, opacity: 0.1 }));

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Zona activa', x: 0, y: 7.58, width: 7.8 });
  }

  const fullGroup = new THREE.Group();
  const cutGroup = new THREE.Group();
  const guideGroup = new THREE.Group();

  const farField = createFarFieldScene({ THREE, geometries, renderKit, phase, vesicleModel, showLabels });
  const closeup = createCloseupDock({ THREE, geometries, renderKit, phase, vesicleModel, mode: 'cut', showLabels });
  fullGroup.add(farField.group);
  cutGroup.add(closeup.group);

  guideGroup.add(
    createDashedGuide({
      THREE,
      from: new THREE.Vector3(-8.2, 1.0, 0),
      to: new THREE.Vector3(4.3, 4.4, 0)
    }),
    createDashedGuide({
      THREE,
      from: new THREE.Vector3(-6.0, -1.2, 0),
      to: new THREE.Vector3(4.0, -0.2, 0)
    })
  );

  group.add(fullGroup, cutGroup, guideGroup);
  phase.defineViews({ full: fullGroup, cut: cutGroup });
  phase.setViewMode((mode) => applyArchitectureViewMode(fullGroup, cutGroup, guideGroup, mode));
  applyArchitectureViewMode(fullGroup, cutGroup, guideGroup, viewMode);

  const overviewActors = farField.overviewActors;
  const sequences = [...farField.sequences, closeup.sequence];
  phase.addAnimation((time) => {
    overviewActors.forEach((item, index) => {
      if (item.type === 'track') {
        item.mesh.rotation.z = item.baseRotationZ + Math.sin(time * item.rate + index * 0.24) * item.amp;
      }
    });

    sequences.forEach((sequence, index) => {
      if (sequence.role === 'closeup') {
        animateCloseupSequence(sequence, time + index * 0.12);
      } else {
        animateFarFieldSite(sequence, time + index * 0.12);
      }
    });
  });

  return phase;
}
