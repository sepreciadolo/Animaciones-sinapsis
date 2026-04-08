import { ENDOCYTOSIS_LAYOUT } from '../data/future-layouts.js';
import { createSoftBackdrop, createFocusHalo, createGroundBand, addPanelLabel, createPhaseScene } from './panel-helpers.js';
import { createCurvedBilayer, createProfileFill } from '../elements/curved-bilayer.js';
import { createClathrinCoat } from '../elements/clathrin-coat.js';
import { createDynaminCollar } from '../elements/dynamin-collar.js';
import { createPIP2Patch } from '../elements/pip2-patch.js';
import { createAP2Adaptor } from '../elements/ap2-adaptor.js';
import { createBARDomainProtein } from '../elements/bar-domain-protein.js';
import { createActinFan } from '../elements/actin-fan.js';
import { createSynaptojanin } from '../elements/synaptojanin.js';
import { createSNAREBundle } from '../elements/snare-bundle.js';
import { createSynaptotagmin1 } from '../elements/synaptotagmin1.js';
import { createFusionPore } from '../elements/fusion-pore.js';
import { createVesicle } from '../../elements/vesicle.js';

const FULL_PROFILES = {
  'clathrin-mediated': [
    [-4.3, 2.46], [-3.44, 2.42], [-2.54, 2.26], [-1.76, 1.84], [-1.0, 1.06], [-0.46, 0.08], [0.0, -0.9],
    [0.46, 0.08], [1.0, 1.06], [1.76, 1.84], [2.54, 2.26], [3.44, 2.42], [4.3, 2.46]
  ],
  'kiss-and-run': [
    [-4.3, 2.54], [-3.14, 2.52], [-2.06, 2.5], [-1.12, 2.42], [-0.48, 2.06], [-0.12, 1.44], [0.0, 1.14],
    [0.12, 1.44], [0.48, 2.06], [1.12, 2.42], [2.06, 2.5], [3.14, 2.52], [4.3, 2.54]
  ],
  ultrafast: [
    [-4.3, 2.54], [-3.16, 2.48], [-2.18, 2.38], [-1.18, 2.0], [-0.46, 0.78], [0.0, -0.54],
    [0.46, 0.78], [1.18, 2.0], [2.18, 2.38], [3.16, 2.48], [4.3, 2.54]
  ],
  bulk: [
    [-4.5, 2.58], [-3.56, 2.52], [-2.7, 2.34], [-1.7, 1.94], [-0.88, 0.64], [-0.32, -0.98],
    [0.0, -1.9], [0.32, -0.98], [0.88, 0.64], [1.7, 1.94], [2.7, 2.34], [3.56, 2.52], [4.5, 2.58]
  ]
};

const CUT_PROFILES = {
  'clathrin-mediated': [
    [-3.04, 1.44], [-2.28, 1.42], [-1.46, 1.34], [-0.74, 0.9], [-0.26, 0.1], [0.0, -0.26],
    [0.26, 0.1], [0.74, 0.9], [1.46, 1.34], [2.28, 1.42], [3.04, 1.44]
  ],
  'kiss-and-run': [
    [-3.04, 1.44], [-2.12, 1.42], [-1.18, 1.4], [-0.54, 1.22], [-0.16, 0.92], [0.0, 0.8],
    [0.16, 0.92], [0.54, 1.22], [1.18, 1.4], [2.12, 1.42], [3.04, 1.44]
  ],
  ultrafast: [
    [-3.06, 1.44], [-2.16, 1.4], [-1.32, 1.28], [-0.58, 0.8], [-0.18, 0.0], [0.0, -0.48],
    [0.18, 0.0], [0.58, 0.8], [1.32, 1.28], [2.16, 1.4], [3.06, 1.44]
  ],
  bulk: [
    [-3.22, 1.46], [-2.34, 1.42], [-1.46, 1.28], [-0.68, 0.82], [-0.24, -0.08], [0.0, -0.82],
    [0.24, -0.08], [0.68, 0.82], [1.46, 1.28], [2.34, 1.42], [3.22, 1.46]
  ]
};

const MODE_META = {
  'clathrin-mediated': {
    subtitle: 'PIP2 -> AP-2 -> clatrina -> dinamina',
    cutSubtitle: 'Pozo recubierto y escision',
    color: 0x0f86cf
  },
  'kiss-and-run': {
    subtitle: 'Nanoporo transitorio y retroceso elastico',
    cutSubtitle: 'Poro estable y cierre rapido',
    color: 0xf4a33c
  },
  ultrafast: {
    subtitle: 'Invaginacion lateral impulsada por actina',
    cutSubtitle: 'Endosoma primario rapido',
    color: 0x77aef6
  },
  bulk: {
    subtitle: 'Cisterna grande y gemacion tardia',
    cutSubtitle: 'Reabsorcion por volumen',
    color: 0x8a79dc
  }
};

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

function pulse(progress, start, peak, end) {
  if (progress <= start || progress >= end) return 0;
  if (progress <= peak) return easeInOut((progress - start) / Math.max(0.0001, peak - start));
  return 1 - easeInOut((progress - peak) / Math.max(0.0001, end - peak));
}

function loopProgress(time, speed = 0.12, offset = 0) {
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

function createPanelFrame(THREE, width = 8.4, height = 12.0) {
  const group = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.08),
    new THREE.MeshBasicMaterial({
      color: 0xf6f9fd,
      transparent: true,
      opacity: 0.1,
      depthWrite: false
    })
  );
  const rim = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(width, height, 0.1)),
    new THREE.LineBasicMaterial({ color: 0x95a7c0, transparent: true, opacity: 0.34 })
  );
  group.add(plate, rim);
  return group;
}

function createPocketMembrane({ THREE, geometries, renderKit, curve, rows, rowSpacing, thickness, centerOpacity = 0.16 }) {
  return createCurvedBilayer({
    THREE,
    geometries,
    renderKit,
    points: curve,
    rows,
    rowSpacing,
    thickness,
    headRadius: 0.11,
    innerHeadRadius: 0.096,
    tailRadius: 0.024,
    headDepth: 0.13,
    innerHeadDepth: 0.1,
    tailDepth: 0.03,
    samplesPerUnit: 5.0,
    centerTint: 0xdde4ec,
    centerOpacity
  });
}

function createCytosolCap({ THREE, curve, top = 5.2, opacity = 0.18, z = -0.48 }) {
  return createProfileFill({
    THREE,
    points: curve,
    ceilingY: top,
    color: 0xd7dfe8,
    opacity,
    z
  });
}

function createPocketLumen({ THREE, curve, opacity = 0.18, z = -0.16 }) {
  const deepestY = Math.min(...curve.map((point) => point[1]));
  const width = Math.max(...curve.map((point) => Math.abs(point[0])));
  const pocket = new THREE.Mesh(
    new THREE.SphereGeometry(1, 28, 20),
    new THREE.MeshPhysicalMaterial({
      color: 0x9ba8b5,
      roughness: 0.76,
      metalness: 0.0,
      transparent: true,
      opacity
    })
  );
  pocket.scale.set(width * 0.72, Math.max(0.5, (2.8 - deepestY) * 0.64), 0.92);
  pocket.position.set(0, deepestY + 1.22, z);
  return pocket;
}

function createCargoBurst({ THREE, geometries, renderKit, count = 12, color = 0x88d6ff }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.18, 0.0);

  for (let index = 0; index < count; index += 1) {
    const particle = new THREE.Mesh(geometries.sphereSmall, material);
    particle.scale.setScalar(0.05 + (index % 3) * 0.012);
    particle.position.set(
      ((index % 4) - 1.5) * 0.16,
      -Math.floor(index / 4) * 0.18,
      ((index % 2) - 0.5) * 0.06
    );
    particle.userData.basePosition = particle.position.clone();
    group.add(particle);
  }

  return group;
}

function createSupportBrace({ THREE, renderKit, x = 0.0, y = 0.0, side = 1, color = 0xa8b0bb }) {
  return renderKit.createTube(color, [
    new THREE.Vector3(x, y, 0.0),
    new THREE.Vector3(x + side * 0.18, y - 0.22, side * 0.04),
    new THREE.Vector3(x + side * 0.3, y - 0.46, 0.0)
  ], 0.04, 10);
}

function createLateBudCluster({ THREE, geometries, renderKit, vesicleModel, count = 3, cut = false }) {
  const group = new THREE.Group();
  const actors = [];
  const vesicles = [];
  const coats = [];

  for (let index = 0; index < count; index += 1) {
    const vesicle = createVesicle({
      THREE,
      geometries,
      renderKit,
      mode: cut ? 'cut' : 'full',
      variant: vesicleModel
    });
    const scale = cut ? 0.18 + index * 0.02 : 0.22 + index * 0.02;
    vesicle.scale.set(scale, scale, cut ? scale * 0.58 : scale);
    vesicle.position.set(-0.48 + index * 0.52, 0.1 + Math.sin(index) * 0.08, cut ? 0.0 : (index - 1) * 0.08);
    rememberTransform(vesicle);
    group.add(vesicle);
    vesicles.push(vesicle);
    actors.push({ kind: 'hover', mesh: vesicle, baseY: vesicle.position.y, amp: 0.03, rate: 0.56 + index * 0.08 });

    const coat = createClathrinCoat({ THREE, renderKit, radius: cut ? 0.44 : 0.58, depthScale: cut ? 0.38 : 0.68 });
    coat.position.copy(vesicle.position);
    coat.position.y += cut ? 0.02 : 0.04;
    coat.scale.set(cut ? 0.44 : 0.5, cut ? 0.44 : 0.5, cut ? 0.26 : 0.42);
    rememberTransform(coat);
    group.add(coat);
    coats.push(coat);
    actors.push({ kind: 'pulse', mesh: coat, baseScale: coat.scale.clone(), amp: 0.08, rate: 0.68 + index * 0.08 });
  }

  return { group, actors, vesicles, coats };
}

function addPIP2AndAP2({ THREE, geometries, renderKit, phase, targetGroup, positions, coronal = false }) {
  const actors = [];
  const pip2Meshes = [];
  const ap2Meshes = [];
  positions.forEach((entry, index) => {
    const pip2 = createPIP2Patch({ THREE, geometries, renderKit, width: coronal ? 0.54 : 0.72, beads: coronal ? 4 : 6 });
    pip2.position.set(entry[0], entry[1], coronal ? 0.0 : entry[2] || 0);
    rememberTransform(pip2);
    targetGroup.add(pip2);
    pip2Meshes.push(pip2);
    phase.registerLayer('pip2', 'PIP2', '#6ccf53', pip2);
    actors.push({ kind: 'pulse', mesh: pip2, baseScale: pip2.scale.clone(), amp: 0.06, rate: 0.76 + index * 0.04 });

    const ap2 = createAP2Adaptor({ THREE, geometries, renderKit, scale: coronal ? 0.84 : 1.0 });
    ap2.position.set(entry[0], entry[1] - 0.26, coronal ? 0.0 : (entry[2] || 0));
    ap2.rotation.z = (index % 2 === 0 ? -0.26 : 0.26);
    rememberTransform(ap2);
    targetGroup.add(ap2);
    ap2Meshes.push(ap2);
    phase.registerLayer('ap2', 'AP-2', '#f0a84f', ap2);
    actors.push({ kind: 'swayZ', mesh: ap2, baseRotationZ: ap2.rotation.z, amp: 0.08, rate: 0.7 + index * 0.06 });
  });
  return { actors, pip2Meshes, ap2Meshes };
}

function addBARFlanks({ THREE, renderKit, phase, targetGroup, y = 1.0, spread = 0.66, coronal = false }) {
  const actors = [];
  const proteins = [];
  [-1, 1].forEach((side, index) => {
    const protein = createBARDomainProtein({ THREE, renderKit, color: 0x6290eb, radius: coronal ? 0.3 : 0.42 });
    protein.position.set(side * spread, y, coronal ? 0.0 : side * 0.08);
    protein.rotation.z = side * (coronal ? 0.88 : 1.02);
    rememberTransform(protein);
    targetGroup.add(protein);
    proteins.push(protein);
    phase.registerLayer('bar', 'Endofilina/Anfifisina', '#6290eb', protein);
    actors.push({ kind: 'swayZ', mesh: protein, baseRotationZ: protein.rotation.z, amp: 0.12, rate: 0.82 + index * 0.08 });
  });
  return { actors, proteins };
}

function buildCMECell({ THREE, geometries, renderKit, phase, spec, vesicleModel, coronal, showLabels }) {
  const group = new THREE.Group();
  group.position.x = spec.x;
  group.add(createPanelFrame(THREE, coronal ? 7.2 : 8.8, coronal ? 8.4 : 12.0));

  const curve = coronal ? CUT_PROFILES[spec.id] : FULL_PROFILES[spec.id];
  const tissue = createCytosolCap({ THREE, curve, top: coronal ? 3.0 : 5.2, opacity: coronal ? 0.14 : 0.18, z: coronal ? -0.28 : -0.54 });
  const membrane = createPocketMembrane({
    THREE,
    geometries,
    renderKit,
    curve,
    rows: coronal ? 2 : 4,
    rowSpacing: coronal ? 0.08 : 0.18,
    thickness: coronal ? 0.32 : 0.48
  });
  const lumen = createPocketLumen({ THREE, curve, opacity: coronal ? 0.14 : 0.18, z: coronal ? -0.1 : -0.18 });
  if (coronal) lumen.scale.z = 0.54;
  rememberTransform(tissue);
  rememberTransform(membrane);
  rememberTransform(lumen);
  group.add(tissue, lumen, membrane);
  phase.registerLayer('membrane', 'Bicapa', '#d9dfe7', membrane);
  phase.registerLayer('pit', 'Pozo', '#98a8b5', lumen);

  const actors = [];
  const pip2Ap2 = addPIP2AndAP2({
    THREE,
    geometries,
    renderKit,
    phase,
    targetGroup: group,
    coronal,
    positions: coronal
      ? [[-0.86, 1.28], [0.86, 1.28]]
      : [[-1.3, 1.9, -0.08], [0.0, 1.64, 0.0], [1.3, 1.9, 0.08]]
  });
  actors.push(...pip2Ap2.actors);

  const coat = createClathrinCoat({
    THREE,
    renderKit,
    radius: coronal ? 1.18 : 1.86,
    depthScale: coronal ? 0.36 : 0.9
  });
  coat.position.set(0, coronal ? -0.12 : 0.52, 0);
  if (coronal) coat.scale.set(0.84, 0.84, 0.34);
  rememberTransform(coat);
  group.add(coat);
  phase.registerLayer('clathrin', 'Clatrina', '#0f86cf', coat);
  actors.push({ kind: 'pulse', mesh: coat, baseScale: coat.scale.clone(), amp: 0.08, rate: 0.56 });

  const barFlanks = addBARFlanks({
    THREE,
    renderKit,
    phase,
    targetGroup: group,
    y: coronal ? 0.76 : 1.4,
    spread: coronal ? 0.58 : 0.84,
    coronal
  });
  actors.push(...barFlanks.actors);

  const dynamin = createDynaminCollar({
    THREE,
    renderKit,
    radius: coronal ? 0.24 : 0.32,
    height: coronal ? 0.34 : 0.52,
    turns: 2.4
  });
  dynamin.position.set(0, coronal ? 1.04 : 2.14, 0);
  if (coronal) dynamin.scale.z = 0.42;
  rememberTransform(dynamin);
  group.add(dynamin);
  phase.registerLayer('dynamin', 'Dinamina', '#9d63f4', dynamin);
  actors.push({ kind: 'constrict', mesh: dynamin, baseScale: dynamin.scale.clone(), baseRotationY: dynamin.rotation.y, amp: 0.18, rate: 0.96 });

  const detached = createVesicle({
    THREE,
    geometries,
    renderKit,
    mode: coronal ? 'cut' : 'full',
    variant: vesicleModel
  });
  if (coronal) {
    detached.scale.set(0.36, 0.36, 0.36);
    detached.position.set(0, -1.82, 0.02);
  } else {
    detached.scale.set(0.22, 0.22, 0.22);
    detached.position.set(-0.18, -2.86, -0.08);
  }
  rememberTransform(detached);
  group.add(detached);
  phase.registerLayer('vesicle', 'Vesicula recuperada', '#edf2f8', detached);

  const retrievedCoat = createClathrinCoat({
    THREE,
    renderKit,
    radius: coronal ? 0.48 : 0.64,
    depthScale: coronal ? 0.24 : 0.38
  });
  retrievedCoat.position.copy(detached.position);
  retrievedCoat.position.y += coronal ? 0.04 : 0.08;
  retrievedCoat.scale.set(coronal ? 0.26 : 0.28, coronal ? 0.26 : 0.28, coronal ? 0.16 : 0.22);
  rememberTransform(retrievedCoat);
  group.add(retrievedCoat);
  phase.registerLayer('clathrin', 'Clatrina', '#0f86cf', retrievedCoat);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: spec.title, x: 0, y: coronal ? 4.18 : 6.36, width: coronal ? 4.8 : 5.4 });
    addPanelLabel({ THREE, renderKit, group, text: coronal ? MODE_META[spec.id].cutSubtitle : MODE_META[spec.id].subtitle, x: 0, y: coronal ? -3.62 : -5.72, width: coronal ? 4.8 : 6.0, color: 0x58739b });
  }

  return {
    group,
    actors,
    sequence: {
      id: 'clathrin-mediated',
      coronal,
      offset: coronal ? 0.11 : 0.04,
      pit: lumen,
      coat,
      pip2: pip2Ap2.pip2Meshes,
      ap2: pip2Ap2.ap2Meshes,
      barProteins: barFlanks.proteins,
      dynamin,
      retrievedVesicle: detached,
      retrievedCoat
    }
  };
}

function buildKissRunCell({ THREE, geometries, renderKit, phase, spec, vesicleModel, coronal, showLabels }) {
  const group = new THREE.Group();
  group.position.x = spec.x;
  group.add(createPanelFrame(THREE, coronal ? 7.2 : 8.8, coronal ? 8.4 : 12.0));

  const curve = coronal ? CUT_PROFILES[spec.id] : FULL_PROFILES[spec.id];
  const tissue = createCytosolCap({ THREE, curve, top: coronal ? 3.0 : 5.2, opacity: coronal ? 0.12 : 0.16, z: coronal ? -0.26 : -0.48 });
  const membrane = createPocketMembrane({
    THREE,
    geometries,
    renderKit,
    curve,
    rows: coronal ? 2 : 4,
    rowSpacing: coronal ? 0.08 : 0.18,
    thickness: coronal ? 0.32 : 0.46
  });
  group.add(tissue, membrane);
  rememberTransform(tissue);
  rememberTransform(membrane);
  phase.registerLayer('membrane', 'Bicapa', '#d9dfe7', membrane);

  const vesicle = createVesicle({
    THREE,
    geometries,
    renderKit,
    mode: coronal ? 'cut' : 'full',
    variant: vesicleModel
  });
  vesicle.scale.set(coronal ? 0.42 : 0.52, coronal ? 0.42 : 0.52, coronal ? 0.3 : 0.52);
  vesicle.position.set(0.08, coronal ? 0.18 : -0.06, 0.02);
  rememberTransform(vesicle);
  group.add(vesicle);
  phase.registerLayer('vesicle', 'Vesicula intacta', '#edf2f8', vesicle);

  const snare = createSNAREBundle({ THREE, geometries, renderKit, tightness: 0.72 });
  snare.position.set(0.0, coronal ? 1.0 : 2.0, 0.0);
  snare.scale.set(coronal ? 0.84 : 1.0, coronal ? 0.84 : 1.0, coronal ? 0.56 : 1.0);
  rememberTransform(snare);
  group.add(snare);
  phase.registerLayer('snare', 'SNARE', '#2f66d7', snare);

  const syt = createSynaptotagmin1({ THREE, geometries, renderKit });
  syt.position.set(0.62, coronal ? 1.28 : 2.28, 0.06);
  syt.scale.set(coronal ? 0.8 : 0.96, 0.96, coronal ? 0.54 : 0.96);
  syt.rotation.z = 0.12;
  rememberTransform(syt);
  group.add(syt);
  phase.registerLayer('synaptotagmin1', 'Synaptotagmina-1', '#63b7ea', syt);

  const pore = createFusionPore({ THREE, geometries, renderKit, openness: coronal ? 0.4 : 0.46 });
  pore.position.set(0.0, coronal ? 1.06 : 2.08, 0.02);
  pore.scale.z = coronal ? 0.46 : 0.78;
  rememberTransform(pore);
  group.add(pore);
  phase.registerLayer('fusionPore', 'Nanoporo', '#f47a32', pore);

  const leak = createCargoBurst({ THREE, geometries, renderKit, count: coronal ? 10 : 14, color: coronal ? 0x9ee0ff : 0xb5e4ff });
  leak.position.set(0.0, coronal ? 0.34 : 0.88, 0.02);
  group.add(leak);
  phase.registerLayer('cargo', 'Rafaga parcial', '#9ee0ff', leak);

  const braceLeft = createSupportBrace({ THREE, renderKit, x: -0.32, y: coronal ? 1.14 : 2.18, side: -1, color: 0x98a1ac });
  const braceRight = createSupportBrace({ THREE, renderKit, x: 0.32, y: coronal ? 1.14 : 2.18, side: 1, color: 0x98a1ac });
  rememberTransform(braceLeft);
  rememberTransform(braceRight);
  group.add(braceLeft, braceRight);
  phase.registerLayer('support', 'Andamiaje transitorio', '#98a1ac', braceLeft);
  phase.registerLayer('support', 'Andamiaje transitorio', '#98a1ac', braceRight);

  const actors = [
    { kind: 'recoil', mesh: vesicle, basePosition: vesicle.position.clone(), amp: coronal ? 0.1 : 0.16, rate: 0.72 },
    { kind: 'pulse', mesh: snare, baseScale: snare.scale.clone(), amp: 0.06, rate: 1.02 },
    { kind: 'swayZ', mesh: syt, baseRotationZ: syt.rotation.z, amp: 0.12, rate: 1.08 },
    { kind: 'open', mesh: pore, baseScale: pore.scale.clone(), amp: 0.16, rate: 1.2 },
    { kind: 'particles', mesh: leak, drift: coronal ? 0.12 : 0.2, rate: 1.34 }
  ];

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: spec.title, x: 0, y: coronal ? 4.18 : 6.36, width: coronal ? 4.8 : 5.4 });
    addPanelLabel({ THREE, renderKit, group, text: coronal ? MODE_META[spec.id].cutSubtitle : MODE_META[spec.id].subtitle, x: 0, y: coronal ? -3.62 : -5.72, width: coronal ? 4.8 : 6.0, color: 0x58739b });
  }

  return {
    group,
    actors,
    sequence: {
      id: 'kiss-and-run',
      coronal,
      offset: coronal ? 0.33 : 0.26,
      vesicle,
      snare,
      syt,
      pore,
      leak,
      braces: [braceLeft, braceRight]
    }
  };
}

function buildUltrafastCell({ THREE, geometries, renderKit, phase, spec, vesicleModel, coronal, showLabels }) {
  const group = new THREE.Group();
  group.position.x = spec.x;
  group.add(createPanelFrame(THREE, coronal ? 7.2 : 8.8, coronal ? 8.4 : 12.0));

  const curve = coronal ? CUT_PROFILES[spec.id] : FULL_PROFILES[spec.id];
  const tissue = createCytosolCap({ THREE, curve, top: coronal ? 3.0 : 5.2, opacity: coronal ? 0.12 : 0.16, z: coronal ? -0.26 : -0.5 });
  const membrane = createPocketMembrane({
    THREE,
    geometries,
    renderKit,
    curve,
    rows: coronal ? 2 : 4,
    rowSpacing: coronal ? 0.08 : 0.18,
    thickness: coronal ? 0.32 : 0.46
  });
  const lumen = createPocketLumen({ THREE, curve, opacity: coronal ? 0.12 : 0.16, z: coronal ? -0.08 : -0.18 });
  if (coronal) lumen.scale.z = 0.52;
  rememberTransform(tissue);
  rememberTransform(membrane);
  rememberTransform(lumen);
  group.add(tissue, lumen, membrane);
  phase.registerLayer('membrane', 'Bicapa', '#d9dfe7', membrane);
  phase.registerLayer('endosome', 'Endosoma primario', '#a0adba', lumen);

  const actin = createActinFan({
    THREE,
    geometries,
    renderKit,
    width: coronal ? 2.0 : 2.8,
    height: coronal ? 1.8 : 2.8,
    filaments: coronal ? 5 : 7
  });
  actin.position.set(-1.36, coronal ? 0.6 : 1.0, coronal ? 0.0 : -0.08);
  actin.rotation.z = -0.28;
  rememberTransform(actin);
  group.add(actin);
  phase.registerLayer('actin', 'Actina', '#9fb9d6', actin);

  const synaptojanin = createSynaptojanin({ THREE, geometries, renderKit });
  synaptojanin.position.set(0.58, coronal ? 0.36 : 0.64, 0.0);
  synaptojanin.rotation.z = 0.34;
  rememberTransform(synaptojanin);
  group.add(synaptojanin);
  phase.registerLayer('synaptojanin', 'Sinaptojanina', '#b285f2', synaptojanin);

  const dynamin = createDynaminCollar({
    THREE,
    renderKit,
    radius: coronal ? 0.18 : 0.24,
    height: coronal ? 0.28 : 0.4,
    turns: 1.9
  });
  dynamin.position.set(0.0, coronal ? 0.48 : 0.82, 0.0);
  if (coronal) dynamin.scale.z = 0.42;
  rememberTransform(dynamin);
  group.add(dynamin);
  phase.registerLayer('dynamin', 'Dinamina', '#9d63f4', dynamin);

  const endosome = createVesicle({
    THREE,
    geometries,
    renderKit,
    mode: coronal ? 'cut' : 'full',
    variant: vesicleModel
  });
  endosome.scale.set(coronal ? 0.3 : 0.38, coronal ? 0.3 : 0.36, coronal ? 0.2 : 0.34);
  endosome.position.set(0, coronal ? -1.14 : -1.4, 0.02);
  rememberTransform(endosome);
  group.add(endosome);
  phase.registerLayer('vesicle', 'Endosoma', '#edf2f8', endosome);

  const actors = [
    { kind: 'actinPush', mesh: actin, baseRotationZ: actin.rotation.z, baseY: actin.position.y, amp: 0.08, rate: 0.66 },
    { kind: 'swayZ', mesh: synaptojanin, baseRotationZ: synaptojanin.rotation.z, amp: 0.1, rate: 0.94 },
    { kind: 'constrict', mesh: dynamin, baseScale: dynamin.scale.clone(), baseRotationY: dynamin.rotation.y, amp: 0.14, rate: 1.02 },
    { kind: 'recoil', mesh: endosome, basePosition: endosome.position.clone(), amp: coronal ? 0.08 : 0.12, rate: 0.54 }
  ];

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: spec.title, x: 0, y: coronal ? 4.18 : 6.36, width: coronal ? 4.8 : 5.4 });
    addPanelLabel({ THREE, renderKit, group, text: coronal ? MODE_META[spec.id].cutSubtitle : MODE_META[spec.id].subtitle, x: 0, y: coronal ? -3.62 : -5.72, width: coronal ? 4.8 : 6.0, color: 0x58739b });
  }

  return {
    group,
    actors,
    sequence: {
      id: 'ultrafast',
      coronal,
      offset: coronal ? 0.54 : 0.48,
      pit: lumen,
      actinFans: [actin],
      synaptojanin,
      dynamin,
      endosome
    }
  };
}

function buildBulkCell({ THREE, geometries, renderKit, phase, spec, vesicleModel, coronal, showLabels }) {
  const group = new THREE.Group();
  group.position.x = spec.x;
  group.add(createPanelFrame(THREE, coronal ? 7.2 : 8.8, coronal ? 8.4 : 12.0));

  const curve = coronal ? CUT_PROFILES[spec.id] : FULL_PROFILES[spec.id];
  const tissue = createCytosolCap({ THREE, curve, top: coronal ? 3.0 : 5.2, opacity: coronal ? 0.12 : 0.18, z: coronal ? -0.26 : -0.52 });
  const membrane = createPocketMembrane({
    THREE,
    geometries,
    renderKit,
    curve,
    rows: coronal ? 2 : 4,
    rowSpacing: coronal ? 0.08 : 0.18,
    thickness: coronal ? 0.32 : 0.48
  });
  const cisterna = createPocketLumen({ THREE, curve, opacity: coronal ? 0.18 : 0.22, z: coronal ? -0.08 : -0.18 });
  if (coronal) cisterna.scale.z = 0.56;
  rememberTransform(tissue);
  rememberTransform(membrane);
  rememberTransform(cisterna);
  group.add(tissue, cisterna, membrane);
  phase.registerLayer('membrane', 'Bicapa', '#d9dfe7', membrane);
  phase.registerLayer('cisterna', 'Cisterna', '#9faab7', cisterna);

  const actinLeft = createActinFan({ THREE, geometries, renderKit, width: coronal ? 1.8 : 2.3, height: coronal ? 1.6 : 2.4, filaments: coronal ? 4 : 6 });
  actinLeft.position.set(-1.8, coronal ? 0.6 : 1.0, coronal ? 0.0 : -0.1);
  actinLeft.rotation.z = -0.44;
  const actinRight = createActinFan({ THREE, geometries, renderKit, width: coronal ? 1.8 : 2.3, height: coronal ? 1.6 : 2.4, filaments: coronal ? 4 : 6 });
  actinRight.position.set(1.8, coronal ? 0.6 : 1.0, coronal ? 0.0 : 0.1);
  actinRight.rotation.z = 0.44;
  rememberTransform(actinLeft);
  rememberTransform(actinRight);
  group.add(actinLeft, actinRight);
  phase.registerLayer('actin', 'Actina', '#9fb9d6', actinLeft);
  phase.registerLayer('actin', 'Actina', '#9fb9d6', actinRight);

  const buds = createLateBudCluster({ THREE, geometries, renderKit, vesicleModel, count: coronal ? 2 : 3, cut: coronal });
  buds.group.position.set(0.0, coronal ? -1.4 : -1.58, 0.02);
  group.add(buds.group);
  phase.registerLayer('vesicle', 'Vesiculas hijas', '#edf2f8', buds.group);
  phase.registerLayer('clathrin', 'Clatrina tardia', '#0f86cf', buds.group);

  const actors = [
    { kind: 'actinPush', mesh: actinLeft, baseRotationZ: actinLeft.rotation.z, baseY: actinLeft.position.y, amp: 0.06, rate: 0.54 },
    { kind: 'actinPush', mesh: actinRight, baseRotationZ: actinRight.rotation.z, baseY: actinRight.position.y, amp: 0.06, rate: 0.58 },
    { kind: 'pulse', mesh: cisterna, baseScale: cisterna.scale.clone(), amp: 0.04, rate: 0.38 },
    ...buds.actors
  ];

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: spec.title, x: 0, y: coronal ? 4.18 : 6.36, width: coronal ? 4.8 : 5.4 });
    addPanelLabel({ THREE, renderKit, group, text: coronal ? MODE_META[spec.id].cutSubtitle : MODE_META[spec.id].subtitle, x: 0, y: coronal ? -3.62 : -5.72, width: coronal ? 4.8 : 6.0, color: 0x58739b });
  }

  return {
    group,
    actors,
    sequence: {
      id: 'bulk',
      coronal,
      offset: coronal ? 0.73 : 0.66,
      cisterna,
      actinFans: [actinLeft, actinRight],
      budsGroup: buds.group,
      budVesicles: buds.vesicles,
      budCoats: buds.coats
    }
  };
}

function buildModeCell(context) {
  const { spec } = context;
  const result = spec.id === 'clathrin-mediated'
    ? buildCMECell(context)
    : spec.id === 'kiss-and-run'
      ? buildKissRunCell(context)
      : spec.id === 'ultrafast'
        ? buildUltrafastCell(context)
        : buildBulkCell(context);

  const { THREE, coronal = false } = context;
  const band = createGroundBand({
    THREE,
    width: coronal ? 5.8 : 7.8,
    height: coronal ? 2.0 : 3.0,
    color: 0xebf0f7,
    opacity: 0.08,
    z: coronal ? -0.92 : -1.18
  });
  band.position.set(0, coronal ? -1.18 : -2.02, 0);
  const halo = createFocusHalo({
    THREE,
    width: coronal ? 3.8 : 5.2,
    height: coronal ? 2.8 : 4.2,
    color: MODE_META[spec.id].color,
    opacity: coronal ? 0.11 : 0.09,
    z: coronal ? -0.72 : -0.92
  });
  halo.position.set(0, coronal ? 0.46 : 1.08, 0);
  result.group.add(band, halo);
  return result;
}

function applyReabsorptionViewMode(fullGroup, cutGroup, mode) {
  if (mode === 'both') {
    fullGroup.position.set(1.6, 2.42, 0);
    fullGroup.scale.setScalar(0.88);
    cutGroup.position.set(1.8, -4.42, 0);
    cutGroup.scale.setScalar(0.84);
  } else if (mode === 'cut') {
    cutGroup.position.set(1.4, 0.0, 0);
    cutGroup.scale.setScalar(1.06);
  } else {
    fullGroup.position.set(1.4, 0.0, 0);
    fullGroup.scale.setScalar(1.0);
  }
}

function animateCMESequence(sequence, time) {
  const progress = loopProgress(time, 0.09, sequence.offset);
  const nucleation = segment(progress, 0.0, 0.34);
  const maturation = segment(progress, 0.26, 0.72);
  const fission = segment(progress, 0.7, 1.0);
  const neckPulse = pulse(progress, 0.62, 0.8, 0.96);
  const coatBreath = pulse(progress, 0.18, 0.48, 0.84);

  restoreAll([
    sequence.pit,
    sequence.coat,
    sequence.dynamin,
    sequence.retrievedVesicle,
    sequence.retrievedCoat,
    ...sequence.pip2,
    ...sequence.ap2,
    ...sequence.barProteins
  ]);

  sequence.pip2.forEach((mesh, index) => {
    const sway = Math.sin(progress * Math.PI * 2 + index * 0.8) * 0.03;
    mesh.position.y += nucleation * 0.06 + sway;
    scaleFromBase(mesh, lerp(0.78, 1.08, nucleation), lerp(0.72, 1.08, nucleation), 1);
  });

  sequence.ap2.forEach((mesh, index) => {
    const appear = segment(progress, 0.06, 0.3);
    scaleFromBase(mesh, lerp(0.52, 1.0, appear), lerp(0.5, 1.0, appear), lerp(0.72, 1.0, appear));
    mesh.position.y += appear * 0.12 + maturation * 0.08;
    mesh.rotation.z += (index % 2 === 0 ? -1 : 1) * maturation * 0.14;
  });

  sequence.coat.position.y -= maturation * (sequence.coronal ? 0.18 : 0.3);
  sequence.coat.position.x += Math.sin(time * 0.44 + sequence.offset * 8) * 0.02 * coatBreath;
  scaleFromBase(
    sequence.coat,
    lerp(0.34, 1.0, nucleation),
    lerp(0.18, 1.0, Math.max(nucleation, maturation)),
    lerp(sequence.coronal ? 0.4 : 0.52, 1.0, nucleation)
  );

  sequence.pit.position.y -= maturation * (sequence.coronal ? 0.26 : 0.42) + fission * 0.08;
  sequence.pit.position.x += Math.sin(time * 0.38 + sequence.offset * 10) * 0.02 * maturation;
  scaleFromBase(
    sequence.pit,
    lerp(0.92, 1.0, maturation),
    lerp(0.82, 1.26, maturation),
    1
  );

  sequence.barProteins.forEach((protein, index) => {
    const side = index === 0 ? -1 : 1;
    protein.position.x -= side * maturation * (sequence.coronal ? 0.08 : 0.12);
    protein.position.y -= maturation * 0.08;
    protein.rotation.z += side * maturation * 0.18;
    scaleFromBase(protein, lerp(0.72, 1.0, maturation));
  });

  const dynaminAppear = segment(progress, 0.54, 0.82);
  sequence.dynamin.position.y -= dynaminAppear * 0.08 + neckPulse * 0.04;
  sequence.dynamin.rotation.y += neckPulse * 0.54;
  scaleFromBase(
    sequence.dynamin,
    lerp(0.42, 1.0, dynaminAppear) * lerp(1.0, 0.74, neckPulse),
    lerp(0.36, 1.0, dynaminAppear) * lerp(1.0, 1.26, neckPulse),
    lerp(sequence.coronal ? 0.36 : 0.52, 1.0, dynaminAppear) * lerp(1.0, 0.76, neckPulse)
  );

  const daughterOriginY = sequence.coronal ? 0.56 : 1.48;
  const daughterOriginX = sequence.coronal ? 0.0 : -0.04;
  sequence.retrievedVesicle.position.set(
    lerp(daughterOriginX, sequence.retrievedVesicle.userData.basePosition.x, fission),
    lerp(daughterOriginY, sequence.retrievedVesicle.userData.basePosition.y, fission),
    sequence.retrievedVesicle.userData.basePosition.z
  );
  sequence.retrievedVesicle.position.x += Math.sin(time * 0.72 + sequence.offset * 4) * 0.03 * fission;
  scaleFromBase(sequence.retrievedVesicle, lerp(0.04, 1.0, fission));

  sequence.retrievedCoat.position.copy(sequence.retrievedVesicle.position);
  sequence.retrievedCoat.position.y += sequence.coronal ? 0.04 : 0.08;
  sequence.retrievedCoat.rotation.y += fission * 0.32;
  scaleFromBase(sequence.retrievedCoat, lerp(0.02, 1.0, fission));
}

function animateKissRunSequence(sequence, time) {
  const progress = loopProgress(time, 0.13, sequence.offset);
  const opening = segment(progress, 0.0, 0.32);
  const release = segment(progress, 0.12, 0.48);
  const closure = segment(progress, 0.44, 0.76);
  const recoil = segment(progress, 0.62, 1.0);
  const snap = pulse(progress, 0.42, 0.58, 0.78);

  restoreAll([
    sequence.vesicle,
    sequence.snare,
    sequence.syt,
    sequence.pore,
    ...sequence.braces
  ]);

  sequence.vesicle.position.y += opening * (sequence.coronal ? 0.1 : 0.16) - recoil * (sequence.coronal ? 0.22 : 0.34) + Math.sin(time * 0.8 + sequence.offset * 9) * 0.02 * (1 - closure);
  sequence.vesicle.position.x += recoil * (sequence.coronal ? 0.16 : 0.28);
  scaleFromBase(
    sequence.vesicle,
    lerp(1.0, 1.08, opening),
    lerp(1.0, 0.9, opening) + recoil * 0.06,
    sequence.coronal ? lerp(1.0, 0.94, recoil) : 1.0
  );

  scaleFromBase(sequence.snare, 1, lerp(0.9, 1.16, opening), 1);
  sequence.snare.position.y += opening * 0.08 - closure * 0.03;
  sequence.snare.rotation.z += opening * 0.06;

  sequence.syt.rotation.z -= opening * 0.24 - snap * 0.08;
  sequence.syt.position.x -= opening * 0.16 - snap * 0.04;

  const poreWidth = 1 + opening * 0.64 - closure * 0.72 + snap * 0.08;
  scaleFromBase(sequence.pore, poreWidth, 1, poreWidth);
  sequence.pore.position.y += opening * 0.04;

  sequence.braces.forEach((brace, index) => {
    const side = index === 0 ? -1 : 1;
    scaleFromBase(brace, lerp(0.72, 1.08, opening), lerp(0.72, 1.02, opening), 1);
    brace.position.x += side * opening * 0.06;
    brace.position.y -= closure * 0.08;
  });

  sequence.leak.children.forEach((particle, index) => {
    const base = particle.userData.basePosition;
    const spread = release * (sequence.coronal ? 0.22 : 0.34) * (1 + (index % 4) * 0.08);
    const closeReturn = closure * 0.7;
    const swirl = Math.sin(time * 1.2 + index * 0.5) * release * (sequence.coronal ? 0.03 : 0.05);
    particle.position.x = base.x + (index % 2 === 0 ? -1 : 1) * spread * (1 - closeReturn) + swirl;
    particle.position.y = base.y - spread * 0.82 * (1 - closeReturn);
    particle.position.z = base.z;
    const particleScale = Math.max(0.18, 1 - closure * 0.78);
    particle.scale.setScalar(particleScale);
  });
}

function animateUltrafastSequence(sequence, time) {
  const progress = loopProgress(time, 0.1, sequence.offset);
  const wedge = segment(progress, 0.0, 0.46);
  const sever = segment(progress, 0.44, 0.78);
  const travel = segment(progress, 0.72, 1.0);
  const recoil = pulse(progress, 0.72, 0.86, 1.0);

  restoreAll([
    sequence.pit,
    sequence.synaptojanin,
    sequence.dynamin,
    sequence.endosome,
    ...sequence.actinFans
  ]);

  sequence.pit.position.y -= wedge * (sequence.coronal ? 0.34 : 0.54);
  sequence.pit.position.x += sever * (sequence.coronal ? 0.04 : 0.08);
  scaleFromBase(sequence.pit, lerp(0.94, 1.04, wedge), lerp(0.82, 1.32, wedge), 1);

  sequence.actinFans.forEach((fan, index) => {
    const side = index === 0 ? -1 : 1;
    fan.rotation.z += side * wedge * 0.16;
    fan.position.y += wedge * 0.18;
    fan.position.x += side * wedge * -0.06;
  });

  sequence.synaptojanin.rotation.z -= sever * 0.22;
  sequence.synaptojanin.position.y += sever * 0.08;
  sequence.synaptojanin.position.x -= sever * 0.08;

  sequence.dynamin.rotation.y += sever * 0.48 + recoil * 0.12;
  scaleFromBase(sequence.dynamin, lerp(1.0, 0.78, sever), lerp(1.0, 1.2, sever), lerp(1.0, 0.8, sever));

  sequence.endosome.position.y -= travel * (sequence.coronal ? 0.4 : 0.62);
  sequence.endosome.position.x += travel * 0.08 + Math.sin(time * 0.64 + sequence.offset * 4) * 0.03 * travel;
  sequence.endosome.rotation.y += travel * 0.24;
  scaleFromBase(sequence.endosome, lerp(0.66, 1.0, travel), lerp(0.66, 1.0, travel), lerp(0.66, 1.0, travel));
}

function animateBulkSequence(sequence, time) {
  const progress = loopProgress(time, 0.075, sequence.offset);
  const folding = segment(progress, 0.0, 0.42);
  const expansion = segment(progress, 0.22, 0.68);
  const budding = segment(progress, 0.64, 1.0);
  const settle = pulse(progress, 0.78, 0.9, 1.0);

  restoreAll([
    sequence.cisterna,
    sequence.budsGroup,
    ...sequence.actinFans,
    ...sequence.budVesicles,
    ...sequence.budCoats
  ]);

  sequence.cisterna.position.y -= folding * 0.18 + expansion * (sequence.coronal ? 0.22 : 0.34) + Math.sin(time * 0.36 + sequence.offset * 6) * 0.03 * expansion;
  scaleFromBase(
    sequence.cisterna,
    lerp(0.92, 1.08, expansion),
    lerp(0.88, 1.22, expansion),
    1
  );

  sequence.actinFans.forEach((fan, index) => {
    const side = index === 0 ? -1 : 1;
    fan.rotation.z += side * folding * 0.14;
    fan.position.y += folding * 0.16;
  });

  scaleFromBase(sequence.budsGroup, lerp(0.86, 1.0, budding));
  sequence.budsGroup.position.y -= budding * 0.1 - settle * 0.04;
  sequence.budVesicles.forEach((vesicle, index) => {
    const localBud = segment(progress, 0.62 + index * 0.05, 0.92 + index * 0.02);
    scaleFromBase(vesicle, lerp(0.08, 1.0, localBud));
    vesicle.position.y -= localBud * 0.12;
    vesicle.position.x += (index - 1) * 0.02 * localBud;
  });

  sequence.budCoats.forEach((coat, index) => {
    const localBud = segment(progress, 0.68 + index * 0.05, 0.98);
    scaleFromBase(coat, lerp(0.04, 1.0, localBud));
    coat.rotation.y += localBud * 0.28 + settle * 0.08 * (index % 2 === 0 ? 1 : -1);
  });
}

function animateReabsorptionSequence(sequence, time) {
  if (sequence.id === 'clathrin-mediated') {
    animateCMESequence(sequence, time);
  } else if (sequence.id === 'kiss-and-run') {
    animateKissRunSequence(sequence, time);
  } else if (sequence.id === 'ultrafast') {
    animateUltrafastSequence(sequence, time);
  } else if (sequence.id === 'bulk') {
    animateBulkSequence(sequence, time);
  }
}

export function buildEndocytosisPanel(context) {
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

  const phase = createPhaseScene({ THREE, id: 'endocytosis', x, y, z });
  const { group } = phase;
  group.add(createSoftBackdrop({ THREE, width: 42, height: 18, opacity: 0.12 }));

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Reabsorcion sinaptica', x: 0, y: 8.18, width: 10.8 });
  }

  const fullGroup = new THREE.Group();
  const cutGroup = new THREE.Group();
  const sequences = [];

  ENDOCYTOSIS_LAYOUT.forEach((spec) => {
    const fullCell = buildModeCell({ THREE, geometries, renderKit, phase, spec, vesicleModel, coronal: false, showLabels });
    const cutCell = buildModeCell({ THREE, geometries, renderKit, phase, spec, vesicleModel, coronal: true, showLabels });
    fullGroup.add(fullCell.group);
    cutGroup.add(cutCell.group);
    sequences.push(fullCell.sequence, cutCell.sequence);
  });

  group.add(fullGroup, cutGroup);
  phase.defineViews({ full: fullGroup, cut: cutGroup });
  phase.setViewMode((mode) => applyReabsorptionViewMode(fullGroup, cutGroup, mode));
  applyReabsorptionViewMode(fullGroup, cutGroup, viewMode);

  phase.addAnimation((time) => {
    sequences.forEach((sequence, index) => {
      animateReabsorptionSequence(sequence, time + index * 0.12);
    });
  });

  return phase;
}
