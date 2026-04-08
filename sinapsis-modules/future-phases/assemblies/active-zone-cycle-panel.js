import { ACTIVE_ZONE_CYCLE_LAYOUT } from '../data/future-layouts.js';
import { createSoftBackdrop, createFocusHalo, createGroundBand, addPanelLabel, createPhaseScene } from './panel-helpers.js';
import { createCurvedBilayer, createProfileFill } from '../elements/curved-bilayer.js';
import { createVesicle } from '../../elements/vesicle.js';
import { createMunc13Rod } from '../../elements/munc13.js';
import { createMunc18_1 } from '../elements/munc18-1.js';
import { createSNAREBundle } from '../elements/snare-bundle.js';
import { createSynaptotagmin1 } from '../elements/synaptotagmin1.js';
import { createCalciumIonCloud } from '../elements/calcium-ion-cloud.js';
import { createFusionPore } from '../elements/fusion-pore.js';
import { createSynapseOverview } from '../elements/synapse-overview.js';

const FULL_STAGE_PROFILES = {
  presynaptic: [
    [-2.7, 4.9], [-2.2, 5.28], [-1.5, 5.46], [-0.68, 5.5], [0.08, 5.36], [0.62, 4.88],
    [0.84, 4.0], [0.6, 2.76], [0.1, 1.9], [-0.8, 1.58], [-1.72, 1.78], [-2.42, 2.56], [-2.72, 3.72], [-2.7, 4.9]
  ],
  postsynaptic: [
    [-0.96, -2.1], [-0.66, -2.5], [-0.16, -2.7], [0.62, -2.76], [1.5, -2.58], [2.2, -2.14],
    [2.1, -1.56], [-0.86, -1.56], [-0.96, -2.1]
  ],
  membrane: [
    [-2.4, -0.96], [-1.8, -0.92], [-1.12, -0.9], [-0.44, -0.76], [0.0, -0.58], [0.44, -0.76],
    [1.12, -0.9], [1.8, -0.92], [2.4, -0.96]
  ]
};

const CUT_STAGE_PROFILES = {
  membrane: [
    [-2.06, 0.84], [-1.5, 0.82], [-0.88, 0.78], [-0.36, 0.64], [0.0, 0.56], [0.36, 0.64],
    [0.88, 0.78], [1.5, 0.82], [2.06, 0.84]
  ],
  bouton: [
    [-2.26, 2.42], [-1.7, 2.6], [-0.98, 2.68], [-0.12, 2.64], [0.74, 2.5], [1.54, 2.28],
    [1.9, 1.66], [1.84, 0.82], [-2.1, 0.82], [-2.26, 2.42]
  ],
  postsynaptic: [
    [-1.8, -1.18], [-1.4, -1.42], [-0.78, -1.52], [0.0, -1.56], [0.76, -1.5], [1.42, -1.4],
    [1.82, -1.16], [1.78, -0.64], [-1.76, -0.64], [-1.8, -1.18]
  ]
};

const FULL_STAGE_CONFIG = {
  primed: { vesicleY: 1.98, vesicleScale: 0.58, tightness: 0.34, calciumCount: 0, poreOpen: 0, releaseCount: 0 },
  triggered: { vesicleY: 1.62, vesicleScale: 0.64, tightness: 0.72, calciumCount: 18, poreOpen: 0.22, releaseCount: 0 },
  fusion: { vesicleY: 1.24, vesicleScale: 0.7, tightness: 1.02, calciumCount: 10, poreOpen: 0.92, releaseCount: 18 }
};

const CUT_STAGE_CONFIG = {
  primed: { vesicleY: 1.54, vesicleScale: 0.34, poreOpen: 0.08, calciumCount: 0, releaseCount: 0 },
  triggered: { vesicleY: 1.28, vesicleScale: 0.38, poreOpen: 0.24, calciumCount: 14, releaseCount: 0 },
  fusion: { vesicleY: 1.02, vesicleScale: 0.42, poreOpen: 0.88, calciumCount: 8, releaseCount: 16 }
};

const STAGE_ACCENTS = {
  primed: 0x9fc0f3,
  triggered: 0xf1c06b,
  fusion: 0xf29a73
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

function pulse(progress, start, peak, end) {
  if (progress <= start || progress >= end) return 0;
  if (progress <= peak) return easeInOut((progress - start) / Math.max(0.0001, peak - start));
  return 1 - easeInOut((progress - peak) / Math.max(0.0001, end - peak));
}

function segment(progress, start, end) {
  if (end <= start) return 0;
  return easeInOut((progress - start) / (end - start));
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

function createPanelFrame(THREE, width = 6.6, height = 11.4) {
  const group = new THREE.Group();
  const plate = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.12),
    new THREE.MeshBasicMaterial({
      color: 0xf7f9fd,
      transparent: true,
      opacity: 0.14,
      depthWrite: false
    })
  );
  const rim = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(width, height, 0.14)),
    new THREE.LineBasicMaterial({ color: 0x97a8c1, transparent: true, opacity: 0.38 })
  );
  group.add(plate, rim);
  return group;
}

function createSoftShell(THREE, points, color, opacity = 0.26, z = -0.46) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    shape.lineTo(points[index][0], points[index][1]);
  }
  shape.closePath();

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape, 32),
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.46,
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

function createDockPlatform({ THREE, renderKit, width = 1.2, color = 0x70d051 }) {
  const group = new THREE.Group();
  [-1, 1].forEach((direction) => {
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(width * 0.48, 0.08, 0.18),
      renderKit.standardMaterial(color, 0.24, 0.02)
    );
    bar.position.set(direction * width * 0.24, 0, direction * 0.06);
    group.add(bar);
  });
  return group;
}

function createReleaseCloud({ THREE, geometries, renderKit, count = 16, color = 0xf28a3b }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.18, 0.0);

  for (let index = 0; index < count; index += 1) {
    const particle = new THREE.Mesh(geometries.sphereSmall, material);
    particle.scale.setScalar(0.09 + (index % 3) * 0.018);
    particle.position.set(
      ((index % 4) - 1.5) * 0.24,
      -Math.floor(index / 4) * 0.26,
      ((index % 2) - 0.5) * 0.08
    );
    particle.userData.basePosition = particle.position.clone();
    group.add(particle);
  }

  return group;
}

function createMembraneSlice({ THREE, geometries, renderKit, points, rows, rowSpacing, thickness, centerOpacity = 0.14 }) {
  return createCurvedBilayer({
    THREE,
    geometries,
    renderKit,
    points,
    rows,
    rowSpacing,
    thickness,
    headRadius: 0.1,
    innerHeadRadius: 0.092,
    tailRadius: 0.022,
    headDepth: 0.12,
    innerHeadDepth: 0.1,
    tailDepth: 0.028,
    samplesPerUnit: 5.2,
    centerTint: 0xdce3eb,
    centerOpacity
  });
}

function createStageSequenceId(specId, coronal) {
  return `${specId}-${coronal ? 'cut' : 'full'}`;
}

function buildFullStage({ THREE, geometries, renderKit, phase, spec, vesicleModel, showLabels }) {
  const config = FULL_STAGE_CONFIG[spec.id];
  const cell = new THREE.Group();
  cell.position.x = spec.x;

  cell.add(createPanelFrame(THREE));

  const bouton = createSoftShell(THREE, FULL_STAGE_PROFILES.presynaptic, 0xd8e0e8, 0.3, -0.54);
  const postsynaptic = createSoftShell(THREE, FULL_STAGE_PROFILES.postsynaptic, 0xd2d9e2, 0.24, -0.56);
  const membrane = createMembraneSlice({
    THREE,
    geometries,
    renderKit,
    points: FULL_STAGE_PROFILES.membrane,
    rows: 3,
    rowSpacing: 0.16,
    thickness: 0.38
  });
  rememberTransform(bouton);
  rememberTransform(postsynaptic);
  rememberTransform(membrane);
  cell.add(bouton, postsynaptic, membrane);
  phase.registerLayer('bouton', 'Presinapsis', '#d8e0e8', bouton);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', membrane);

  const platform = createDockPlatform({ THREE, renderKit, width: 1.14, color: 0x74d04b });
  platform.position.set(0.52, -0.62, 0);
  rememberTransform(platform);
  cell.add(platform);
  phase.registerLayer('fusionPore', 'Plataforma', '#74d04b', platform);

  const vesicle = createVesicle({ THREE, geometries, renderKit, mode: 'full', variant: vesicleModel });
  vesicle.scale.setScalar(config.vesicleScale);
  vesicle.position.set(-1.42, config.vesicleY, 0.06);
  rememberTransform(vesicle);
  cell.add(vesicle);
  phase.registerLayer('vesicle', 'Vesicula', '#edf2f8', vesicle);

  const snare = createSNAREBundle({ THREE, geometries, renderKit, tightness: config.tightness });
  snare.position.set(0.46, -0.08, 0.02);
  snare.rotation.z = -0.14;
  rememberTransform(snare);
  cell.add(snare);
  phase.registerLayer('snare', 'SNARE', '#2f66d7', snare);

  const munc13 = createMunc13Rod({
    renderKit,
    mode: 'full',
    spec: { x: -0.08, y: 0.22, z: -0.04, rz: -0.72, rx: 0.06, len: 1.84 }
  });
  rememberTransform(munc13);
  cell.add(munc13);
  phase.registerLayer('munc13', 'Munc13', '#e76bb9', munc13);

  const munc18 = createMunc18_1({ THREE, renderKit });
  munc18.position.set(0.82, -0.94, 0.0);
  munc18.scale.setScalar(0.92);
  rememberTransform(munc18);
  cell.add(munc18);
  phase.registerLayer('munc18', 'Munc18-1', '#3c86c2', munc18);

  const synaptotagmin = createSynaptotagmin1({ THREE, geometries, renderKit });
  synaptotagmin.position.set(-0.46, 0.78, 0.04);
  synaptotagmin.rotation.z = 0.2;
  rememberTransform(synaptotagmin);
  cell.add(synaptotagmin);
  phase.registerLayer('synaptotagmin1', 'Syt-1', '#63b7ea', synaptotagmin);

  let calcium = null;
  if (config.calciumCount > 0) {
    calcium = createCalciumIonCloud({
      THREE,
      geometries,
      renderKit,
      count: config.calciumCount,
      spread: [1.2, 3.6, 0.5],
      seed: spec.x * 0.06
    });
    calcium.position.set(2.12, 1.56, 0);
    calcium.children.forEach((ion) => {
      ion.userData.basePosition = ion.position.clone();
    });
    cell.add(calcium);
    phase.registerLayer('calcium', 'Ca2+', '#f2cf1a', calcium);
  }

  let pore = null;
  if (config.poreOpen > 0) {
    pore = createFusionPore({ THREE, geometries, renderKit, openness: config.poreOpen });
    pore.position.set(0.48, -0.66, 0);
    rememberTransform(pore);
    cell.add(pore);
    phase.registerLayer('fusionPore', 'Poro', '#f47a32', pore);
  }

  let release = null;
  if (config.releaseCount > 0) {
    release = createReleaseCloud({ THREE, geometries, renderKit, count: config.releaseCount });
    release.position.set(0.92, -1.08, 0);
    cell.add(release);
    phase.registerLayer('neurotransmitter', 'Neurotransmisor', '#f28a3b', release);
  }

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group: cell, text: spec.title, x: 0, y: 6.62, width: 3.6 });
  }

  return {
    cell,
    sequence: {
      id: createStageSequenceId(spec.id, false),
      stage: spec.id,
      coronal: false,
      offset: spec.id === 'primed' ? 0.0 : spec.id === 'triggered' ? 0.22 : 0.44,
      bouton,
      postsynaptic,
      membrane,
      platform,
      vesicle,
      snare,
      munc13,
      munc18,
      synaptotagmin,
      calcium,
      pore,
      release
    }
  };
}

function buildCutStage({ THREE, geometries, renderKit, phase, spec, vesicleModel, showLabels }) {
  const config = CUT_STAGE_CONFIG[spec.id];
  const cell = new THREE.Group();
  cell.position.x = spec.x;

  cell.add(createPanelFrame(THREE, 6.0, 8.4));

  const bouton = createSoftShell(THREE, CUT_STAGE_PROFILES.bouton, 0xd8e0e8, 0.24, -0.36);
  const postsynaptic = createSoftShell(THREE, CUT_STAGE_PROFILES.postsynaptic, 0xd2d9e2, 0.22, -0.4);
  const membrane = createMembraneSlice({
    THREE,
    geometries,
    renderKit,
    points: CUT_STAGE_PROFILES.membrane,
    rows: 2,
    rowSpacing: 0.08,
    thickness: 0.32,
    centerOpacity: 0.12
  });
  rememberTransform(bouton);
  rememberTransform(postsynaptic);
  rememberTransform(membrane);
  cell.add(bouton, postsynaptic, membrane);
  phase.registerLayer('bouton', 'Presinapsis', '#d8e0e8', bouton);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', membrane);

  const platform = createDockPlatform({ THREE, renderKit, width: 0.98, color: 0x74d04b });
  platform.position.set(0.0, 0.56, 0);
  rememberTransform(platform);
  cell.add(platform);
  phase.registerLayer('fusionPore', 'Plataforma', '#74d04b', platform);

  const vesicle = createVesicle({ THREE, geometries, renderKit, mode: 'cut', variant: vesicleModel });
  vesicle.scale.setScalar(config.vesicleScale);
  vesicle.position.set(0, config.vesicleY, 0.04);
  rememberTransform(vesicle);
  cell.add(vesicle);
  phase.registerLayer('vesicle', 'Vesicula', '#edf2f8', vesicle);

  const snare = createSNAREBundle({ THREE, geometries, renderKit, tightness: FULL_STAGE_CONFIG[spec.id].tightness });
  snare.position.set(0.02, 0.1, 0);
  snare.scale.set(0.86, 0.86, 0.62);
  rememberTransform(snare);
  cell.add(snare);
  phase.registerLayer('snare', 'SNARE', '#2f66d7', snare);

  const munc13 = createMunc13Rod({
    renderKit,
    mode: 'full',
    spec: { x: -0.34, y: 1.1, z: -0.02, rz: -0.82, rx: 0.02, len: 1.28 }
  });
  munc13.scale.z = 0.56;
  rememberTransform(munc13);
  cell.add(munc13);
  phase.registerLayer('munc13', 'Munc13', '#e76bb9', munc13);

  const synaptotagmin = createSynaptotagmin1({ THREE, geometries, renderKit });
  synaptotagmin.position.set(0.46, 1.36, 0.02);
  synaptotagmin.scale.set(0.74, 0.74, 0.52);
  synaptotagmin.rotation.z = 0.16;
  rememberTransform(synaptotagmin);
  cell.add(synaptotagmin);
  phase.registerLayer('synaptotagmin1', 'Syt-1', '#63b7ea', synaptotagmin);

  let calcium = null;
  if (config.calciumCount > 0) {
    calcium = createCalciumIonCloud({
      THREE,
      geometries,
      renderKit,
      count: config.calciumCount,
      spread: [1.0, 2.4, 0.18],
      seed: spec.x * 0.04
    });
    calcium.position.set(1.72, 1.76, 0);
    calcium.children.forEach((ion) => {
      ion.userData.basePosition = ion.position.clone();
    });
    cell.add(calcium);
    phase.registerLayer('calcium', 'Ca2+', '#f2cf1a', calcium);
  }

  const pore = createFusionPore({ THREE, geometries, renderKit, openness: config.poreOpen });
  pore.position.set(0, 0.62, 0.02);
  pore.scale.z = 0.42;
  rememberTransform(pore);
  cell.add(pore);
  phase.registerLayer('fusionPore', 'Poro', '#f47a32', pore);

  let release = null;
  if (config.releaseCount > 0) {
    release = createReleaseCloud({ THREE, geometries, renderKit, count: config.releaseCount, color: 0x86d8ff });
    release.position.set(0.08, -0.1, 0);
    cell.add(release);
    phase.registerLayer('neurotransmitter', 'Neurotransmisor', '#86d8ff', release);
  }

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group: cell, text: spec.title, x: 0, y: 4.82, width: 3.4 });
  }

  return {
    cell,
    sequence: {
      id: createStageSequenceId(spec.id, true),
      stage: spec.id,
      coronal: true,
      offset: spec.id === 'primed' ? 0.08 : spec.id === 'triggered' ? 0.3 : 0.52,
      bouton,
      postsynaptic,
      membrane,
      platform,
      vesicle,
      snare,
      munc13,
      synaptotagmin,
      calcium,
      pore,
      release
    }
  };
}

function applyCycleViewMode(fullGroup, cutGroup, mode) {
  if (mode === 'both') {
    fullGroup.position.set(0.9, 2.34, 0);
    fullGroup.scale.setScalar(0.9);
    cutGroup.position.set(1.4, -4.28, 0);
    cutGroup.scale.setScalar(0.86);
  } else if (mode === 'cut') {
    cutGroup.position.set(1.2, 0, 0);
    cutGroup.scale.setScalar(1.08);
  } else {
    fullGroup.position.set(0.8, 0, 0);
    fullGroup.scale.setScalar(1.02);
  }
}

function animatePrimedSequence(sequence, time) {
  const progress = loopProgress(time, 0.085, sequence.offset);
  const capture = segment(progress, 0.0, 0.34);
  const assembly = segment(progress, 0.24, 0.78);
  const settle = segment(progress, 0.72, 1.0);
  const preload = pulse(progress, 0.12, 0.42, 0.8);
  const hover = Math.sin(time * 0.82 + sequence.offset * 18) * (sequence.coronal ? 0.012 : 0.02);

  restoreAll([
    sequence.vesicle,
    sequence.snare,
    sequence.munc13,
    sequence.munc18,
    sequence.synaptotagmin
  ]);

  sequence.vesicle.position.x = lerp(sequence.vesicle.userData.basePosition.x - (sequence.coronal ? 0.16 : 0.28), sequence.vesicle.userData.basePosition.x, capture);
  sequence.vesicle.position.x += preload * (sequence.coronal ? 0.02 : 0.05);
  sequence.vesicle.position.y += capture * (sequence.coronal ? -0.1 : -0.16) + settle * 0.04 + hover * (1 - assembly * 0.4);
  scaleFromBase(
    sequence.vesicle,
    lerp(0.88, 1.0, capture),
    lerp(1.06, 1.0, assembly),
    1
  );

  sequence.munc13.rotation.z += assembly * 0.18;
  sequence.munc13.position.y += capture * 0.08 + preload * 0.04;
  scaleFromBase(sequence.snare, lerp(0.74, 1.0, assembly), lerp(0.68, 1.08, assembly), lerp(0.74, 1.0, assembly));
  sequence.snare.position.y += assembly * 0.1 - settle * 0.02;
  sequence.snare.position.x -= assembly * 0.04;

  if (sequence.munc18) {
    sequence.munc18.rotation.y += assembly * 0.22;
    sequence.munc18.position.x -= assembly * 0.06;
    sequence.munc18.position.y += preload * 0.03;
  }

  sequence.synaptotagmin.rotation.z -= settle * 0.08;
  sequence.synaptotagmin.position.y += preload * 0.06 + hover * 0.3;
}

function animateTriggeredSequence(sequence, time) {
  const progress = loopProgress(time, 0.11, sequence.offset);
  const influx = segment(progress, 0.0, 0.34);
  const engagement = segment(progress, 0.2, 0.64);
  const priming = segment(progress, 0.56, 0.92);
  const calciumSurge = pulse(progress, 0.04, 0.22, 0.48);
  const clamp = pulse(progress, 0.46, 0.68, 0.94);

  restoreAll([
    sequence.vesicle,
    sequence.snare,
    sequence.munc13,
    sequence.synaptotagmin,
    sequence.pore
  ]);

  sequence.vesicle.position.y -= engagement * (sequence.coronal ? 0.18 : 0.28) - clamp * 0.04;
  sequence.vesicle.position.x += priming * (sequence.coronal ? 0.03 : 0.06) - clamp * (sequence.coronal ? 0.01 : 0.03);
  scaleFromBase(sequence.vesicle, lerp(0.96, 1.06, engagement), lerp(1.0, 0.92, priming), 1);

  scaleFromBase(sequence.snare, lerp(0.96, 1.08, engagement), lerp(0.96, 1.22, priming), 1);
  sequence.snare.position.y += priming * 0.1 - clamp * 0.03;
  sequence.snare.position.x -= engagement * 0.04;

  sequence.munc13.rotation.z += engagement * 0.14;
  sequence.munc13.position.x += engagement * 0.05;
  sequence.synaptotagmin.rotation.z -= engagement * 0.34 - clamp * 0.08;
  sequence.synaptotagmin.position.x -= engagement * 0.18 - clamp * 0.04;
  sequence.synaptotagmin.position.y -= priming * 0.08 - clamp * 0.03;

  if (sequence.pore) {
    const poreGrow = segment(progress, 0.64, 0.92);
    const porePulse = pulse(progress, 0.68, 0.82, 0.96);
    scaleFromBase(sequence.pore, lerp(0.42, 1.0, poreGrow) * (1 + porePulse * 0.08), 1, lerp(0.42, 1.0, poreGrow) * (1 + porePulse * 0.08));
  }

  if (sequence.calcium) {
    sequence.calcium.children.forEach((ion, index) => {
      const base = ion.userData.basePosition;
      const stream = influx + calciumSurge * (0.18 + (index % 4) * 0.03);
      ion.position.x = base.x - stream * (sequence.coronal ? 0.8 : 1.2) - Math.sin(time * 0.8 + index * 0.34) * 0.04;
      ion.position.y = base.y - stream * (sequence.coronal ? 0.42 : 0.58) + Math.cos(time * 0.62 + index * 0.28) * 0.04;
    });
  }
}

function animateFusionSequence(sequence, time) {
  const progress = loopProgress(time, 0.12, sequence.offset);
  const zipper = segment(progress, 0.0, 0.26);
  const poreOpen = segment(progress, 0.2, 0.54);
  const release = segment(progress, 0.42, 0.84);
  const collapse = segment(progress, 0.74, 1.0);
  const flare = pulse(progress, 0.18, 0.42, 0.7);
  const aftershock = pulse(progress, 0.76, 0.9, 1.0);

  restoreAll([
    sequence.vesicle,
    sequence.snare,
    sequence.munc13,
    sequence.synaptotagmin,
    sequence.pore
  ]);

  sequence.vesicle.position.y -= zipper * (sequence.coronal ? 0.18 : 0.28) + collapse * (sequence.coronal ? 0.12 : 0.18);
  sequence.vesicle.position.x += flare * (sequence.coronal ? 0.02 : 0.04) - collapse * (sequence.coronal ? 0.01 : 0.03);
  scaleFromBase(
    sequence.vesicle,
    lerp(1.0, 1.08, zipper),
    lerp(1.0, 0.82, collapse),
    sequence.coronal ? lerp(1.0, 0.92, collapse) : 1.0
  );

  scaleFromBase(sequence.snare, lerp(1.0, 1.1, zipper), lerp(1.0, 1.26, zipper + release * 0.2), 1);
  sequence.snare.position.y += zipper * 0.08 - aftershock * 0.03;
  sequence.snare.rotation.z += flare * 0.06;

  sequence.munc13.rotation.z += zipper * 0.12;
  sequence.synaptotagmin.rotation.z -= poreOpen * 0.24;
  sequence.synaptotagmin.position.x -= poreOpen * 0.12;

  if (sequence.pore) {
    const poreBloom = 1 + flare * 0.12 - aftershock * 0.05;
    scaleFromBase(sequence.pore, lerp(0.72, 1.3, poreOpen) * poreBloom, 1, lerp(0.72, 1.3, poreOpen) * poreBloom);
    sequence.pore.position.y -= poreOpen * 0.04 - flare * 0.02;
  }

  if (sequence.calcium) {
    sequence.calcium.children.forEach((ion, index) => {
      const base = ion.userData.basePosition;
      ion.position.x = base.x - poreOpen * (sequence.coronal ? 0.42 : 0.64) - Math.sin(time * 0.76 + index * 0.3) * 0.05;
      ion.position.y = base.y - poreOpen * (sequence.coronal ? 0.26 : 0.34) + Math.cos(time * 0.58 + index * 0.2) * 0.05;
    });
  }

  if (sequence.release) {
    sequence.release.children.forEach((particle, index) => {
      const base = particle.userData.basePosition;
      const spreadX = (index % 2 === 0 ? -1 : 1) * release * (sequence.coronal ? 0.22 : 0.34) * (1 + (index % 3) * 0.08);
      const spreadY = release * (sequence.coronal ? 0.34 : 0.52) * (1 + (index % 4) * 0.06);
      const swirl = Math.sin(time * 1.12 + index * 0.58) * release * (sequence.coronal ? 0.04 : 0.06);
      particle.position.x = base.x + spreadX + swirl;
      particle.position.y = base.y - spreadY;
      particle.scale.setScalar(Math.max(0.2, 1 - collapse * 0.74));
    });
  }
}

function animateStageSequence(sequence, time) {
  if (sequence.stage === 'primed') {
    animatePrimedSequence(sequence, time);
  } else if (sequence.stage === 'triggered') {
    animateTriggeredSequence(sequence, time);
  } else if (sequence.stage === 'fusion') {
    animateFusionSequence(sequence, time);
  }
}

export function buildActiveZoneCyclePanel(context) {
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
  const phase = createPhaseScene({ THREE, id: 'active-zone-cycle', x, y, z });
  const { group } = phase;

  group.add(createSoftBackdrop({ THREE, width: 40, height: 19, opacity: 0.12 }));

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Zona activa: transporte, ensamblaje y fusion', x: 0, y: 8.2, width: 12.8 });
  }

  const fullGroup = new THREE.Group();
  const cutGroup = new THREE.Group();
  const overviewActors = [];
  const sequences = [];

  const overview = createSynapseOverview({
    THREE,
    geometries,
    renderKit,
    vesicleModel,
    scale: 1.16,
    coronal: false,
    showMolecularRig: true
  });
  overview.position.set(-0.8, 2.2, 0);
  const overviewBand = createGroundBand({ THREE, width: 17.8, height: 6.6, color: 0xebf0f7, opacity: 0.08, z: -1.4 });
  overviewBand.position.set(-0.8, 1.18, 0);
  const overviewHalo = createFocusHalo({ THREE, width: 11.8, height: 7.0, color: 0xc6d7f0, opacity: 0.08, z: -1.08 });
  overviewHalo.position.set(-0.8, 2.3, 0);
  fullGroup.add(overviewBand, overviewHalo);
  fullGroup.add(overview);
  overview.userData.parts.vesicles.forEach((vesicle, index) => {
    overviewActors.push({ kind: 'hover', mesh: vesicle, baseY: vesicle.position.y, amp: 0.07, rate: 0.6 + index * 0.05 });
  });
  overview.userData.parts.tracks.children.forEach((track, index) => {
    overviewActors.push({ kind: 'track', mesh: track, baseRotationZ: track.rotation.z, rate: 0.18 + index * 0.03, amp: 0.04 });
  });
  overviewActors.push({ kind: 'shift', mesh: overview.userData.parts.azProteins, baseY: overview.userData.parts.azProteins.position.y, rate: 0.42, amp: 0.06 });

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group: fullGroup, text: 'Vista lejana del terminal axonal', x: -0.8, y: 8.0, width: 6.8, color: 0x58739b });
  }

  ACTIVE_ZONE_CYCLE_LAYOUT.forEach((spec) => {
    const full = buildFullStage({ THREE, geometries, renderKit, phase, spec, vesicleModel, showLabels });
    const cut = buildCutStage({ THREE, geometries, renderKit, phase, spec, vesicleModel, showLabels });

    const fullBand = createGroundBand({ THREE, width: 5.2, height: 2.6, color: 0xebf0f7, opacity: 0.08, z: -1.04 });
    fullBand.position.set(0, -1.24, 0);
    const fullHalo = createFocusHalo({ THREE, width: 4.0, height: 4.2, color: STAGE_ACCENTS[spec.id], opacity: 0.11, z: -0.88 });
    fullHalo.position.set(spec.id === 'primed' ? -0.56 : (spec.id === 'triggered' ? 0.0 : 0.54), 0.46, 0);
    full.cell.add(fullBand, fullHalo);

    const cutBand = createGroundBand({ THREE, width: 4.8, height: 1.9, color: 0xebf0f7, opacity: 0.08, z: -0.88 });
    cutBand.position.set(0, -0.72, 0);
    const cutHalo = createFocusHalo({ THREE, width: 3.4, height: 2.8, color: STAGE_ACCENTS[spec.id], opacity: 0.1, z: -0.72 });
    cutHalo.position.set(0, 1.02, 0);
    cut.cell.add(cutBand, cutHalo);

    full.cell.position.y = -5.0;
    full.cell.scale.setScalar(0.54);
    cut.cell.position.y = 0.2;
    fullGroup.add(full.cell);
    cutGroup.add(cut.cell);
    sequences.push(full.sequence, cut.sequence);
  });

  group.add(fullGroup, cutGroup);
  phase.defineViews({ full: fullGroup, cut: cutGroup });
  phase.setViewMode((mode) => applyCycleViewMode(fullGroup, cutGroup, mode));
  applyCycleViewMode(fullGroup, cutGroup, viewMode);

  phase.addAnimation((time) => {
    overviewActors.forEach((actor, index) => {
      if (actor.kind === 'hover') {
        actor.mesh.position.y = actor.baseY + Math.sin(time * actor.rate + index * 0.44) * actor.amp;
      } else if (actor.kind === 'track') {
        actor.mesh.rotation.z = actor.baseRotationZ + Math.sin(time * actor.rate + index * 0.24) * actor.amp;
      } else if (actor.kind === 'shift') {
        actor.mesh.position.y = actor.baseY + Math.sin(time * actor.rate) * actor.amp;
      }
    });

    sequences.forEach((sequence, index) => {
      animateStageSequence(sequence, time + index * 0.1);
    });
  });

  return phase;
}
