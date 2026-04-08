import { LLPS_CLUSTER_LAYOUT } from '../data/future-layouts.js';
import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';
import { createPhaseDroplet } from '../elements/phase-droplet.js';
import { createSynapsinCondensate } from '../elements/synapsin-condensate.js';
import { createNeuronSchematic } from '../elements/neuron-schematic.js';
import { createMolecularFiber } from '../elements/molecular-fiber.js';
import { createSoftBackdrop, createMembraneStrip, addPanelLabel, createPhaseScene } from './panel-helpers.js';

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

function loopProgress(time, speed = 0.08, offset = 0) {
  const raw = (time * speed + offset) % 1;
  return raw < 0 ? raw + 1 : raw;
}

function addLLPSVesicleCargo({ THREE, geometries, renderKit, group, count, spreadX, spreadY, depth, color, opacity }) {
  const material = renderKit.standardMaterial(color, 0.34, 0.0, {
    transparent: true,
    opacity,
    depthWrite: false
  });

  for (let index = 0; index < count; index += 1) {
    const bead = new THREE.Mesh(geometries.sphereSmall, material);
    const x = ((index % 4) - 1.5) * spreadX * (0.88 + (index % 3) * 0.12);
    const y = (Math.floor(index / 4) - (count > 6 ? 0.5 : 0.0)) * spreadY;
    bead.scale.setScalar(0.12 + (index % 3) * 0.02);
    bead.position.set(x, y, ((index % 2) - 0.5) * depth);
    group.add(bead);
  }
}

function createLLPSVesicle({ THREE, geometries, renderKit, mode = 'full', variant = 'schematic' }) {
  const molecular = variant === 'molecular' || variant === 'detailed';
  const group = new THREE.Group();
  const radius = 2.18;
  const shellColor = molecular ? 0xd5dbc0 : 0xe7ecf4;
  const membraneColor = molecular ? 0xc8cc97 : 0xd8dde7;
  const cargoColor = molecular ? 0xd98758 : 0xefc89a;

  if (mode === 'cut') {
    const shell = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.92, 24),
      renderKit.standardMaterial(membraneColor, 0.34, 0.0, {
        transparent: true,
        opacity: 0.84,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    group.add(shell);

    const fill = new THREE.Mesh(
      new THREE.CircleGeometry(radius * 0.74, 22),
      renderKit.standardMaterial(shellColor, 0.42, 0.0, {
        transparent: true,
        opacity: molecular ? 0.58 : 0.46,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    fill.position.z = -0.08;
    group.add(fill);

    const rim = new THREE.Mesh(
      new THREE.RingGeometry(radius * 0.76, radius * 0.92, 28),
      renderKit.standardMaterial(0x5a6170, 0.52, 0.0, {
        transparent: true,
        opacity: molecular ? 0.74 : 0.58,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    rim.position.z = 0.02;
    group.add(rim);

    const denseCore = new THREE.Mesh(
      new THREE.CircleGeometry(radius * (molecular ? 0.28 : 0.22), 18),
      renderKit.standardMaterial(cargoColor, 0.56, 0.0, {
        transparent: true,
        opacity: 0.76,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    denseCore.position.set(-radius * 0.08, radius * 0.06, -0.12);
    group.add(denseCore);

    addLLPSVesicleCargo({
      THREE,
      geometries,
      renderKit,
      group,
      count: molecular ? 8 : 5,
      spreadX: radius * 0.22,
      spreadY: radius * 0.18,
      depth: 0.1,
      color: cargoColor,
      opacity: molecular ? 0.74 : 0.66
    });
    return group;
  }

  const shell = new THREE.Mesh(
    geometries.sphereMedium,
    renderKit.standardMaterial(shellColor, 0.28, 0.0, {
      transparent: true,
      opacity: molecular ? 0.84 : 0.72
    })
  );
  shell.scale.set(radius * 1.02, radius * 0.98, radius);
  group.add(shell);

  const membraneFilm = new THREE.Mesh(
    geometries.sphereMedium,
    renderKit.standardMaterial(membraneColor, 0.4, 0.0, {
      transparent: true,
      opacity: molecular ? 0.32 : 0.22,
      depthWrite: false
    })
  );
  membraneFilm.scale.set(radius * 0.92, radius * 0.88, radius * 0.9);
  group.add(membraneFilm);

  if (molecular) {
    const halo = new THREE.Mesh(
      geometries.sphereLarge,
      renderKit.standardMaterial(0xf0e7c2, 0.22, 0.0, {
        transparent: true,
        opacity: 0.14,
        depthWrite: false
      })
    );
    halo.scale.set(radius * 0.86, radius * 0.82, radius * 0.84);
    halo.position.set(0.02, -0.02, 0);
    group.add(halo);
  }

  const denseCore = new THREE.Mesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(cargoColor, 0.5, 0.0, {
      transparent: true,
      opacity: 0.78,
      depthWrite: false
    })
  );
  denseCore.scale.setScalar(molecular ? 0.42 : 0.3);
  denseCore.position.set(-0.16, 0.08, 0.12);
  group.add(denseCore);

  addLLPSVesicleCargo({
    THREE,
    geometries,
    renderKit,
    group,
    count: molecular ? 10 : 6,
    spreadX: radius * 0.16,
    spreadY: radius * 0.14,
    depth: radius * 0.12,
    color: cargoColor,
    opacity: molecular ? 0.68 : 0.58
  });

  return group;
}

function createNeuronInset({ THREE, geometries, renderKit, phase }) {
  const group = new THREE.Group();
  group.position.set(-8.2, 0.8, 0);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 11.6, 0.08),
    new THREE.MeshBasicMaterial({
      color: 0xf7f9fd,
      transparent: true,
      opacity: 0.12,
      depthWrite: false
    })
  );
  const rim = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(3.42, 11.62, 0.1)),
    new THREE.LineBasicMaterial({ color: 0x93a7c2, transparent: true, opacity: 0.42 })
  );
  group.add(frame, rim);

  const pre = createNeuronSchematic({
    THREE,
    geometries,
    renderKit,
    scale: 0.9,
    bodyColor: 0xd9e1ee,
    branchColor: 0xc9d4e7,
    accentColor: 0x7db1ff,
    axonTilt: 0.12
  });
  pre.position.set(0.0, 3.0, 0);
  group.add(pre);

  const post = createNeuronSchematic({
    THREE,
    geometries,
    renderKit,
    scale: 0.9,
    bodyColor: 0xd9e1ee,
    branchColor: 0xc9d4e7,
    accentColor: 0x7db1ff,
    mirrorX: true,
    axonTilt: -0.08
  });
  post.position.set(0.0, -2.4, 0);
  group.add(post);

  const synapseBox = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.68, 0.68, 0.2)),
    new THREE.LineBasicMaterial({ color: 0xe26aa9, transparent: true, opacity: 0.72 })
  );
  synapseBox.position.set(0.06, -0.06, 0);
  group.add(synapseBox);

  addPanelLabel({ THREE, renderKit, group, text: 'Presynaptic neuron', x: 0, y: 5.1, width: 2.4, color: 0x58729a });
  addPanelLabel({ THREE, renderKit, group, text: 'Postsynaptic neuron', x: 0, y: -4.88, width: 2.5, color: 0x58729a });
  addPanelLabel({ THREE, renderKit, group, text: 'Synapse', x: 1.3, y: 0.24, width: 1.4, color: 0xc24687 });

  phase.registerLayer('neuron', 'Neuronas', '#c9d4e7', group);
  return group;
}

function createStateCard({ THREE, geometries, renderKit, title, x, y, tint, mode }) {
  const group = new THREE.Group();
  group.position.set(x, y, 0);

  const panel = new THREE.Mesh(
    new THREE.BoxGeometry(4.7, 3.2, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xf8fbff, transparent: true, opacity: 0.24, depthWrite: false })
  );
  const tintPanel = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 2.7, 0.04),
    new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.12, depthWrite: false })
  );
  tintPanel.position.z = 0.02;
  group.add(panel, tintPanel);

  const dots = [];
  const fibers = [];
  let droplet = null;

  for (let index = 0; index < 16; index += 1) {
    const dot = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(index % 4 === 0 ? 0xf36ba1 : 0x4aa7f0, 0.2, 0.0)
    );
    dot.scale.setScalar(index % 4 === 0 ? 0.11 : 0.09);
    dot.position.set(-1.7 + (index % 4) * 1.1, -0.84 + Math.floor(index / 4) * 0.62, index % 2 === 0 ? 0.05 : -0.05);
    dot.userData.basePosition = dot.position.clone();
    group.add(dot);
    dots.push(dot);
  }

  for (let index = 0; index < 4; index += 1) {
    const fiber = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: mode === 'solid' ? 0x6e52c6 : 0x505862,
      radius: 0.038,
      beadRadius: 0.05,
      beadCount: 12,
      points: [
        new THREE.Vector3(-1.7 + index * 1.0, 0.7 + index * 0.08, -0.04),
        new THREE.Vector3(-1.1 + index * 0.9, 0.22 - index * 0.16, 0.06),
        new THREE.Vector3(-0.4 + index * 0.82, 0.52 - index * 0.1, -0.04),
        new THREE.Vector3(0.22 + index * 0.72, 0.02 + index * 0.14, 0.04)
      ]
    });
    fiber.scale.setScalar(mode === 'solid' ? 1.12 : 1.0);
    fiber.userData.baseRotationZ = fiber.rotation.z;
    fiber.userData.basePosition = fiber.position.clone();
    group.add(fiber);
    fibers.push(fiber);
  }

  if (mode !== 'mixed') {
    droplet = createPhaseDroplet({
      THREE,
      radius: mode === 'solid' ? 0.84 : 1.06,
      color: mode === 'solid' ? 0xd8cf79 : 0xd5de75,
      opacity: mode === 'solid' ? 0.24 : 0.18,
      scale: mode === 'solid' ? [1.0, 0.98, 0.86] : [1.12, 1.0, 0.88]
    });
    droplet.position.set(0.52, 0.2, 0);
    droplet.userData.baseScale = droplet.scale.clone();
    group.add(droplet);
  }

  addPanelLabel({ THREE, renderKit, group, text: title, x: 0, y: 2.3, width: 4.8, color: 0x586f92 });
  return { group, mode, dots, fibers, droplet };
}

function createCutBoutonScene({ THREE, geometries, renderKit, phase, vesicleModel, showLabels }) {
  const group = new THREE.Group();

  const boutonShell = createPhaseDroplet({ THREE, radius: 5.0, color: 0xd8dfe8, opacity: 0.18, scale: [1.36, 1.08, 0.84] });
  boutonShell.position.set(0.2, 1.86, 0);
  group.add(boutonShell);
  phase.registerLayer('bouton', 'Bouton', '#d7dde8', boutonShell);
  boutonShell.userData.baseScale = boutonShell.scale.clone();

  const psdSlab = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 1.8, 1.6),
    new THREE.MeshBasicMaterial({ color: 0xe4e7ed, transparent: true, opacity: 0.34, depthWrite: false })
  );
  psdSlab.position.set(0.2, -4.78, 0);
  group.add(psdSlab);
  phase.registerLayer('postsynapse', 'PSD', '#d9dde5', psdSlab);

  const activeZone = createMembraneStrip({ THREE, geometries, renderKit, width: 10.4, depth: 1.16, y: -3.3, upper: true });
  group.add(activeZone);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', activeZone);

  const synapsinCondensate = createSynapsinCondensate({ THREE, geometries, renderKit, radius: 2.8 });
  synapsinCondensate.position.set(-1.4, 1.7, 0);
  group.add(synapsinCondensate);
  phase.registerLayer('condensate', 'Synapsin condensate', '#67cb77', synapsinCondensate);
  synapsinCondensate.userData.baseScale = synapsinCondensate.scale.clone();

  const endocyticCondensate = createPhaseDroplet({ THREE, radius: 1.28, color: FUTURE_PHASE_COLORS.endocyticProtein, opacity: 0.24, scale: [1.14, 0.94, 0.76] });
  endocyticCondensate.position.set(3.7, 0.78, 0);
  group.add(endocyticCondensate);
  phase.registerLayer('droplet', 'Endocytic condensate', '#9d63f4', endocyticCondensate);
  endocyticCondensate.userData.baseScale = endocyticCondensate.scale.clone();

  const vesicles = [];
  const cutPositions = [
    [-3.0, 2.6, -0.18], [-1.8, 2.72, 0.08], [-0.6, 2.3, -0.08], [0.72, 2.18, 0.12], [1.9, 1.94, -0.06],
    [-2.6, 1.12, 0.08], [-1.34, 1.2, -0.04], [-0.1, 1.0, 0.04], [1.1, 0.76, 0.08], [2.28, 0.52, -0.08],
    [-1.4, -1.2, 0.04], [0.0, -1.6, -0.04], [1.42, -1.96, 0.04]
  ];
  cutPositions.forEach((entry, index) => {
    const vesicle = createLLPSVesicle({ THREE, geometries, renderKit, mode: 'cut', variant: vesicleModel });
    vesicle.scale.setScalar(0.28 + (index % 3) * 0.018);
    vesicle.position.set(entry[0], entry[1], entry[2]);
    group.add(vesicle);
    phase.registerLayer('vesicle', 'Vesiculas', '#dcc6a1', vesicle);
    vesicles.push({ mesh: vesicle, base: vesicle.position.clone(), seed: index * 0.44 });
  });

  const activeZoneBand = new THREE.Mesh(
    new THREE.BoxGeometry(5.2, 0.62, 0.32),
    new THREE.MeshBasicMaterial({ color: 0xf39ab5, transparent: true, opacity: 0.42, depthWrite: false })
  );
  activeZoneBand.position.set(-0.8, -3.54, 0);
  group.add(activeZoneBand);
  phase.registerLayer('activeZone', 'Active zone condensate', '#f39ab5', activeZoneBand);

  const cavCluster = new THREE.Group();
  [-1.2, -0.52, 0.18].forEach((entryX) => {
    const channel = new THREE.Mesh(
      geometries.cylinder10,
      renderKit.standardMaterial(0xa46cf5, 0.34, 0.02)
    );
    channel.scale.set(0.12, 0.44, 0.12);
    channel.position.set(entryX, -3.3, 0.08);
    cavCluster.add(channel);
  });
  group.add(cavCluster);
  phase.registerLayer('cav', 'CaV', '#a46cf5', cavCluster);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Corte coronal del bouton', x: 0.2, y: 7.0, width: 7.4, color: 0x5f7696 });
    addPanelLabel({ THREE, renderKit, group, text: 'Synapsin condensate', x: -2.16, y: 4.9, width: 4.4, color: 0x446e9b });
    addPanelLabel({ THREE, renderKit, group, text: 'Endocytic condensate', x: 4.3, y: 3.3, width: 4.6, color: 0x8b4cc2 });
    addPanelLabel({ THREE, renderKit, group, text: 'Active zone protein condensate', x: -0.84, y: -2.4, width: 6.2, color: 0xc04e75 });
  }

  return {
    group,
    vesicles,
    boutonShell,
    synapsinCondensate,
    endocyticCondensate,
    activeZoneBand
  };
}

function applyLLPSViewMode(fullGroup, cutGroup, mode) {
  if (mode === 'both') {
    fullGroup.position.set(-2.8, 0.0, 0);
    fullGroup.scale.setScalar(0.78);
    cutGroup.position.set(10.8, 0.0, 0);
    cutGroup.scale.setScalar(0.84);
  } else if (mode === 'cut') {
    cutGroup.position.set(1.2, 0.0, 0);
    cutGroup.scale.setScalar(1.02);
  } else {
    fullGroup.position.set(1.0, 0.0, 0);
    fullGroup.scale.setScalar(0.98);
  }
}

export function buildLLPSClusterPanel(context) {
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
  const phase = createPhaseScene({ THREE, id: 'llps-cluster', x, y, z });
  const { group } = phase;

  group.add(createSoftBackdrop({ THREE, width: 30, height: 18, opacity: 0.1 }));

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'LLPS vesicle cluster', x: 0, y: 8.4, width: 8.2 });
  }

  const fullGroup = new THREE.Group();
  const cutGroup = new THREE.Group();

  const envelope = createPhaseDroplet({ THREE, radius: 6.2, color: 0xdadfe8, opacity: 0.12, scale: [1.2, 1.02, 0.92] });
  envelope.position.set(0.1, 1.2, 0);
  fullGroup.add(envelope);
  phase.registerLayer('bouton', 'Bouton', '#d7dde8', envelope);

  fullGroup.add(createNeuronInset({ THREE, geometries, renderKit, phase }));

  const activeZone = createMembraneStrip({ THREE, geometries, renderKit, width: 8.8, depth: 1.1, y: -4.3, upper: true });
  fullGroup.add(activeZone);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', activeZone);

  const condensate = createSynapsinCondensate({ THREE, geometries, renderKit, radius: 3.4 });
  condensate.position.set(-0.6, 1.1, 0);
  fullGroup.add(condensate);
  phase.registerLayer('condensate', 'Condensado', '#67cb77', condensate);

  const vesicles = [];
  LLPS_CLUSTER_LAYOUT.vesiclePositions.forEach((entry, index) => {
    const vesicle = createLLPSVesicle({ THREE, geometries, renderKit, mode: 'full', variant: vesicleModel });
    vesicle.scale.setScalar(0.26 + (index % 4) * 0.015);
    vesicle.position.set(entry[0], entry[1], entry[2]);
    fullGroup.add(vesicle);
    vesicles.push({ mesh: vesicle, basePosition: vesicle.position.clone(), seed: index * 0.43 });
    phase.registerLayer('vesicle', 'Vesiculas', '#dcc6a1', vesicle);
  });

  const droplets = [];
  LLPS_CLUSTER_LAYOUT.accessoryDroplets.forEach((entry, index) => {
    const droplet = createPhaseDroplet({ THREE, radius: entry.radius, color: FUTURE_PHASE_COLORS.endocyticProtein, opacity: 0.18, scale: [1.0, 0.9, 0.92] });
    droplet.position.set(entry.x, entry.y, entry.z);
    fullGroup.add(droplet);
    droplets.push({ mesh: droplet, baseScale: droplet.scale.clone(), seed: 1.2 + index * 0.64 });
    phase.registerLayer('droplet', 'Cofactores', '#9d63f4', droplet);
  });

  const cards = [
    createStateCard({ THREE, geometries, renderKit, title: 'Mixed liquid state', x: 7.0, y: 5.2, tint: 0x9bd6ff, mode: 'mixed' }),
    createStateCard({ THREE, geometries, renderKit, title: 'Phase separation', x: 7.0, y: 0.4, tint: 0xd9e57b, mode: 'separated' }),
    createStateCard({ THREE, geometries, renderKit, title: 'Solid aggregates', x: 7.0, y: -4.4, tint: 0xc5b8f3, mode: 'solid' })
  ];
  cards.forEach((card) => {
    fullGroup.add(card.group);
    phase.registerLayer('states', 'Estados LLPS', '#8fa5c7', card.group);
  });

  const cutScene = createCutBoutonScene({ THREE, geometries, renderKit, phase, vesicleModel, showLabels });
  cutGroup.add(cutScene.group);

  group.add(fullGroup, cutGroup);
  phase.defineViews({ full: fullGroup, cut: cutGroup });
  phase.setViewMode((mode) => applyLLPSViewMode(fullGroup, cutGroup, mode));
  applyLLPSViewMode(fullGroup, cutGroup, viewMode);

  phase.addAnimation((time) => {
    envelope.scale.set(
      1.2 * (1 + Math.sin(time * 0.32) * 0.01),
      1.02 * (1 + Math.cos(time * 0.28) * 0.01),
      0.92 * (1 + Math.sin(time * 0.36) * 0.01)
    );
    condensate.scale.set(
      1 + Math.sin(time * 1.1) * 0.02,
      1 + Math.cos(time * 0.9) * 0.024,
      1 + Math.sin(time * 1.3) * 0.018
    );

    vesicles.forEach((item, index) => {
      item.mesh.position.x = item.basePosition.x + Math.sin(time * 0.9 + item.seed) * 0.12;
      item.mesh.position.y = item.basePosition.y + Math.cos(time * 0.86 + item.seed * 1.3) * 0.1;
      item.mesh.position.z = item.basePosition.z + Math.sin(time * 0.72 + index) * 0.08;
    });

    droplets.forEach((item) => {
      const pulse = 1 + Math.sin(time * 1.2 + item.seed) * 0.06;
      item.mesh.scale.set(item.baseScale.x * pulse, item.baseScale.y * pulse, item.baseScale.z * pulse);
    });

    cards.forEach((card, cardIndex) => {
      const progress = loopProgress(time, 0.07, cardIndex * 0.18);
      card.dots.forEach((dot, index) => {
        const base = dot.userData.basePosition;
        if (card.mode === 'mixed') {
          dot.position.x = base.x + Math.sin(time * 0.9 + index * 0.4) * 0.08;
          dot.position.y = base.y + Math.cos(time * 0.72 + index * 0.33) * 0.06;
        } else if (card.mode === 'separated') {
          const condense = segment(progress, 0.18, 0.72);
          dot.position.x = lerp(base.x, base.x * 0.32 + 0.4, condense);
          dot.position.y = lerp(base.y, base.y * 0.22 + 0.1, condense);
        } else {
          const aggregate = segment(progress, 0.28, 0.84);
          const targetX = index % 3 === 0 ? 0.7 : (index % 2 === 0 ? 0.28 : -0.24);
          const targetY = index % 4 < 2 ? 0.18 : -0.12;
          dot.position.x = lerp(base.x, targetX, aggregate);
          dot.position.y = lerp(base.y, targetY, aggregate);
        }
      });

      card.fibers.forEach((fiber, index) => {
        if (card.mode === 'mixed') {
          fiber.rotation.z = fiber.userData.baseRotationZ + Math.sin(time * 0.34 + index * 0.6) * 0.08;
        } else if (card.mode === 'separated') {
          const condense = segment(progress, 0.18, 0.72);
          fiber.rotation.z = fiber.userData.baseRotationZ + condense * (index % 2 === 0 ? -0.18 : 0.16);
          fiber.position.x = fiber.userData.basePosition.x + condense * 0.18;
        } else {
          const aggregate = segment(progress, 0.28, 0.84);
          fiber.rotation.z = fiber.userData.baseRotationZ + aggregate * (index % 2 === 0 ? 0.42 : -0.32);
          fiber.position.y = fiber.userData.basePosition.y - aggregate * 0.18;
        }
      });

      if (card.droplet) {
        const pulse = card.mode === 'solid'
          ? 1 + Math.sin(time * 0.8 + cardIndex) * 0.03
          : 1 + Math.sin(time * 0.92 + cardIndex) * 0.05;
        card.droplet.scale.set(
          card.droplet.userData.baseScale.x * pulse,
          card.droplet.userData.baseScale.y * pulse,
          card.droplet.userData.baseScale.z * pulse
        );
        if (card.mode === 'separated') {
          const condense = segment(progress, 0.18, 0.72);
          card.droplet.position.y = 0.2 + condense * 0.08;
        }
        if (card.mode === 'solid') {
          const stiffen = segment(progress, 0.28, 0.84);
          card.droplet.position.x = 0.52 + stiffen * 0.1;
        }
      }
    });

    const boutonProgress = loopProgress(time, 0.08, 0.18);
    const cluster = segment(boutonProgress, 0.0, 0.38);
    const recruit = segment(boutonProgress, 0.34, 0.72);
    const endocytic = segment(boutonProgress, 0.7, 1.0);

    const shellPulse = 1 + Math.sin(time * 0.52) * 0.012;
    cutScene.boutonShell.scale.set(
      cutScene.boutonShell.userData.baseScale.x * shellPulse,
      cutScene.boutonShell.userData.baseScale.y * shellPulse,
      cutScene.boutonShell.userData.baseScale.z * shellPulse
    );
    const condensatePulse = 1 + Math.sin(time * 0.94 + 0.8) * 0.04;
    cutScene.synapsinCondensate.scale.set(
      cutScene.synapsinCondensate.userData.baseScale.x * condensatePulse,
      cutScene.synapsinCondensate.userData.baseScale.y * condensatePulse,
      cutScene.synapsinCondensate.userData.baseScale.z * condensatePulse
    );
    const endoPulse = 1 + Math.sin(time * 0.86 + 2.0) * 0.05;
    cutScene.endocyticCondensate.scale.set(
      cutScene.endocyticCondensate.userData.baseScale.x * endoPulse,
      cutScene.endocyticCondensate.userData.baseScale.y * endoPulse,
      cutScene.endocyticCondensate.userData.baseScale.z * endoPulse
    );
    cutScene.activeZoneBand.position.y = -3.54 - recruit * 0.08;

    cutScene.vesicles.forEach((item, index) => {
      const base = item.base;
      if (index < 8) {
        item.mesh.position.x = lerp(base.x, -1.5 + (index % 3) * 0.5, cluster) + Math.sin(time * 0.6 + item.seed) * 0.04;
        item.mesh.position.y = lerp(base.y, 1.7 - Math.floor(index / 3) * 0.38, cluster) + Math.cos(time * 0.7 + item.seed) * 0.04;
      } else if (index < 11) {
        item.mesh.position.x = lerp(base.x, -0.8 + (index - 8) * 0.56, recruit);
        item.mesh.position.y = lerp(base.y, -2.9 - (index - 8) * 0.14, recruit);
      } else {
        item.mesh.position.x = lerp(base.x, 3.1 + (index - 11) * 0.42, endocytic);
        item.mesh.position.y = lerp(base.y, 0.56 - (index - 11) * 0.22, endocytic);
      }
    });
  });

  return phase;
}
