import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';
import { createSoftBackdrop, createMembraneStrip, addPanelLabel, createPhaseScene } from './panel-helpers.js';
import { createTARP } from '../elements/tarp.js';
import { createHomer } from '../elements/homer.js';
import { createCaMKII } from '../elements/camkii.js';
import { createActinNetwork } from '../elements/actin-network.js';
import { createMolecularFiber } from '../elements/molecular-fiber.js';
import { createNeuronSchematic } from '../elements/neuron-schematic.js';
import { createAMPAR } from '../../elements/ampar.js';
import { createNMDAR } from '../../elements/nmdar.js';
import { createPsd95Chain } from '../../elements/psd95.js';
import { createGKAP } from '../../elements/gkap.js';
import { createSHANK } from '../../elements/shank.js';

function createLayerBand(THREE, width, height, color, opacity, y) {
  const band = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 1.9),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false
    })
  );
  band.position.y = y;
  return band;
}

function createInteractionCable({ THREE, renderKit, points, color = 0x7b92c4, radius = 0.045 }) {
  return renderKit.createTube(
    color,
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    radius,
    18
  );
}

function clamp01(value) {
  return Math.max(0, Math.min(1, value));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function easeInOut(t) {
  const clamped = clamp01(t);
  return clamped * clamped * (3 - 2 * clamped);
}

function segment(progress, start, end) {
  if (end <= start) return progress >= end ? 1 : 0;
  return easeInOut((progress - start) / (end - start));
}

function loopProgress(time, duration = 8, offset = 0) {
  const wrapped = (time + offset) % duration;
  return wrapped / duration;
}

function rememberTransform(mesh) {
  if (!mesh) return mesh;
  if (!mesh.userData.animationBase) {
    mesh.userData.animationBase = {
      position: mesh.position.clone(),
      rotation: mesh.rotation.clone(),
      scale: mesh.scale.clone()
    };
  }
  return mesh;
}

function restoreTransform(mesh) {
  const base = mesh?.userData?.animationBase;
  if (!base) return;
  mesh.position.copy(base.position);
  mesh.rotation.copy(base.rotation);
  mesh.scale.copy(base.scale);
}

function scaleFromBase(mesh, scaleX, scaleY = scaleX, scaleZ = scaleX) {
  const base = mesh?.userData?.animationBase?.scale;
  if (!base) return;
  mesh.scale.set(base.x * scaleX, base.y * scaleY, base.z * scaleZ);
}

function createNeuronContext({ THREE, geometries, renderKit, phase, showLabels }) {
  const group = new THREE.Group();
  group.position.set(6.6, -0.12, 0);

  const neuron = createNeuronSchematic({
    THREE,
    geometries,
    renderKit,
    scale: 1.22,
    bodyColor: 0xd7dfea,
    branchColor: 0xc8d5e8,
    accentColor: 0x76aef9,
    axonTilt: 0.08
  });
  neuron.position.set(-1.0, 0.1, 0);
  group.add(neuron);
  phase.registerLayer('neuron', 'Neurona', '#c8d5e8', neuron);

  const excitatoryDots = new THREE.Group();
  const inhibitoryDots = new THREE.Group();
  for (let index = 0; index < 42; index += 1) {
    const dot = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(index % 5 === 0 ? 0xeb8475 : 0x48a9ff, 0.22, 0.02)
    );
    dot.scale.setScalar(index % 5 === 0 ? 0.055 : 0.045);
    dot.position.set(
      -1.4 + Math.sin(index * 0.72) * (1.0 + (index % 6) * 0.36),
      -2.9 + (index % 12) * 0.62,
      Math.cos(index * 0.64) * 0.14
    );
    (index % 5 === 0 ? inhibitoryDots : excitatoryDots).add(dot);
  }
  group.add(excitatoryDots, inhibitoryDots);
  phase.registerLayer('neuron', 'Neurona', '#c8d5e8', excitatoryDots);
  phase.registerLayer('neuron', 'Neurona', '#c8d5e8', inhibitoryDots);

  const zoomStrip = new THREE.Group();
  zoomStrip.position.set(4.9, 0.5, 0);

  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.24, 6.0, 18),
    new THREE.MeshPhysicalMaterial({
      color: 0xe4e8ef,
      roughness: 0.42,
      metalness: 0.01,
      transparent: true,
      opacity: 0.88
    })
  );
  shaft.rotation.z = 0.06;
  zoomStrip.add(shaft);

  for (let index = 0; index < 16; index += 1) {
    const bead = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(index % 3 === 0 ? 0xeb8475 : 0x48a9ff, 0.18, 0.02)
    );
    bead.scale.setScalar(index % 3 === 0 ? 0.11 : 0.088);
    bead.position.set(
      Math.sin(index * 0.84) * 0.24,
      -2.6 + index * 0.34,
      index % 2 === 0 ? 0.08 : -0.08
    );
    zoomStrip.add(bead);
  }
  group.add(zoomStrip);
  phase.registerLayer('neuron', 'Neurona', '#c8d5e8', zoomStrip);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Distribucion neuronal', x: -0.6, y: 6.26, width: 5.8 });
    addPanelLabel({ THREE, renderKit, group, text: 'ePSD / iPSD', x: 5.0, y: 4.62, width: 3.2 });
  }

  return { group, excitatoryDots, inhibitoryDots, zoomStrip };
}

function createMechanismArchitecture({ THREE, geometries, renderKit, phase, showLabels }) {
  const group = new THREE.Group();
  group.position.set(-3.4, 0.12, 0);

  const membrane = createMembraneStrip({ THREE, geometries, renderKit, width: 14.2, depth: 1.3, y: 4.06, upper: true });
  group.add(membrane);
  phase.registerLayer('membrane', 'Membrana', '#b7d7e8', membrane);
  rememberTransform(membrane);

  const coreLayer = createLayerBand(THREE, 14.5, 4.9, 0xc7dcec, 0.18, 1.18);
  const palliumLayer = createLayerBand(THREE, 14.5, 4.2, 0xe2d7f3, 0.16, -3.0);
  group.add(coreLayer, palliumLayer);
  phase.registerLayer('core', 'Core', '#b7d7e8', coreLayer);
  phase.registerLayer('pallium', 'Pallium', '#c9a7ed', palliumLayer);
  rememberTransform(coreLayer);
  rememberTransform(palliumLayer);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'AMPAR', x: -4.2, y: 6.3, width: 2.2 });
    addPanelLabel({ THREE, renderKit, group, text: 'NMDAR', x: 3.7, y: 6.3, width: 2.4 });
  }

  const sites = [
    { x: -5.1, z: -0.18, type: 'ampar', psdSeed: 0.2, shankSeed: 0.4 },
    { x: -2.8, z: 0.12, type: 'ampar', psdSeed: 1.0, shankSeed: 0.9 },
    { x: -0.4, z: -0.08, type: 'ampar', psdSeed: 1.8, shankSeed: 1.4 },
    { x: 2.4, z: 0.18, type: 'nmdar', psdSeed: 2.6, shankSeed: 2.0 },
    { x: 4.9, z: -0.12, type: 'nmdar', psdSeed: 3.4, shankSeed: 2.6 }
  ];

  const assemblies = [];
  const homerBands = [];
  const homerNodes = [];
  const camkiiNodes = [];

  sites.forEach((site, index) => {
    const columns = [];
    const tethers = [];
    let tarp = null;

    const receptor = site.type === 'ampar'
      ? createAMPAR({ THREE, geometries, renderKit, mode: 'full' })
      : createNMDAR({ THREE, geometries, renderKit, mode: 'full' });
    receptor.position.set(site.x, 4.22, site.z);
    rememberTransform(receptor);
    group.add(receptor);
    phase.registerLayer(site.type, site.type === 'ampar' ? 'AMPAR' : 'NMDAR', site.type === 'ampar' ? '#49c96d' : '#8d5ae8', receptor);

    if (site.type === 'ampar') {
      tarp = createTARP({ THREE, renderKit });
      tarp.position.set(site.x - 0.42, 4.0, site.z + 0.22);
      rememberTransform(tarp);
      group.add(tarp);
      phase.registerLayer('tarp', 'TARP', '#ff9151', tarp);
    }

    [-0.22, 0.22].forEach((offsetX, columnIndex) => {
      const column = createPsd95Chain({
        THREE,
        geometries,
        renderKit,
        mode: 'full',
        count: site.type === 'ampar' ? 11 : 12,
        phase: site.psdSeed + columnIndex,
        spacing: 0.28
      });
      column.position.set(site.x + offsetX, 3.38, site.z + (columnIndex === 0 ? -0.08 : 0.08));
      rememberTransform(column);
      group.add(column);
      phase.registerLayer('psd95', 'PSD95', '#32b7ff', column);
      columns.push(column);

      const tether = createInteractionCable({
        THREE,
        renderKit,
        points: [
          [site.x + offsetX * 0.6, 4.02, site.z],
          [site.x + offsetX * 0.4, 3.72, site.z + (columnIndex === 0 ? -0.04 : 0.04)],
          [site.x + offsetX, 3.54, site.z + (columnIndex === 0 ? -0.06 : 0.06)]
        ],
        color: site.type === 'ampar' ? 0x6cc8c1 : 0xb88dea,
        radius: 0.032
      });
      rememberTransform(tether);
      group.add(tether);
      phase.registerLayer('interaction', 'Interacciones', '#7b92c4', tether);
      tethers.push(tether);
    });

    const gkap = createGKAP({ THREE, geometries, renderKit, mode: 'full' });
    gkap.position.set(site.x, 0.14, site.z);
    rememberTransform(gkap);
    group.add(gkap);
    phase.registerLayer('gkap', 'GKAP', '#bf9468', gkap);

    const shank = createSHANK({ THREE, geometries, renderKit, mode: 'full' });
    shank.position.set(site.x, -1.18, site.z * 1.2);
    rememberTransform(shank);
    group.add(shank);
    phase.registerLayer('shank', 'SHANK', '#ef98cb', shank);

    const coreLink = createInteractionCable({
      THREE,
      renderKit,
      points: [
        [site.x, 2.8, site.z],
        [site.x, 1.42, site.z],
        [site.x, 0.54, site.z]
      ],
      color: 0x4cbbe6,
      radius: 0.03
    });
    rememberTransform(coreLink);
    group.add(coreLink);
    phase.registerLayer('interaction', 'Interacciones', '#7b92c4', coreLink);

    const palliumLink = createInteractionCable({
      THREE,
      renderKit,
      points: [
        [site.x, 0.12, site.z],
        [site.x + 0.08, -0.48, site.z * 1.1],
        [site.x, -1.0, site.z * 1.2]
      ],
      color: 0x9c84d9,
      radius: 0.036
    });
    rememberTransform(palliumLink);
    group.add(palliumLink);
    phase.registerLayer('interaction', 'Interacciones', '#7b92c4', palliumLink);

    assemblies.push({
      index,
      type: site.type,
      receptor,
      tarp,
      columns,
      tethers,
      gkap,
      shank,
      coreLink,
      palliumLink
    });
  });

  [-2.86, -3.34].forEach((yPos, bandIndex) => {
    const band = createMolecularFiber({
      THREE,
      geometries,
      renderKit,
      color: FUTURE_PHASE_COLORS.homer,
      radius: 0.07 - bandIndex * 0.01,
      beadRadius: 0.1,
      beadCount: 30,
      points: [
        new THREE.Vector3(-6.6, yPos + 0.08, -0.22),
        new THREE.Vector3(-3.8, yPos - 0.22, 0.18),
        new THREE.Vector3(-1.2, yPos + 0.12, -0.16),
        new THREE.Vector3(1.8, yPos - 0.24, 0.12),
        new THREE.Vector3(4.8, yPos + 0.14, -0.08),
        new THREE.Vector3(6.4, yPos - 0.1, 0.18)
      ]
    });
    rememberTransform(band);
    group.add(band);
    phase.registerLayer('homer', 'Homer', '#7f4cbf', band);
    homerBands.push(band);
  });

  [-5.2, -2.4, 0.0, 2.8, 5.4].forEach((entryX, index) => {
    const homer = createHomer({ THREE, geometries, renderKit, width: 2.2 + (index % 2) * 0.32 });
    homer.position.set(entryX, -4.1 + (index % 2) * 0.08, 0.12 * Math.sin(index));
    homer.scale.setScalar(0.84);
    rememberTransform(homer);
    group.add(homer);
    phase.registerLayer('homer', 'Homer', '#7f4cbf', homer);
    homerNodes.push(homer);
  });

  [-4.3, -0.2, 4.1].forEach((entryX, index) => {
    const camkii = createCaMKII({ THREE, geometries, renderKit });
    camkii.scale.setScalar(0.92);
    camkii.position.set(entryX, -4.0 + index * 0.06, -0.12 + index * 0.1);
    rememberTransform(camkii);
    group.add(camkii);
    phase.registerLayer('camkii', 'CaMKII', '#58b770', camkii);
    camkiiNodes.push(camkii);
  });

  const actin = createActinNetwork({ THREE, geometries, renderKit, span: 6.4 });
  actin.position.set(0.2, -5.36, 0);
  actin.scale.setScalar(1.04);
  rememberTransform(actin);
  group.add(actin);
  phase.registerLayer('actin', 'Actina', '#b8c6d1', actin);

  return { group, assemblies, homerBands, homerNodes, camkiiNodes, actin, coreLayer, palliumLayer };
}

function createCoronalMechanism({ THREE, geometries, renderKit, phase, showLabels }) {
  const group = new THREE.Group();

  const membrane = createMembraneStrip({ THREE, geometries, renderKit, width: 9.2, depth: 1.2, y: 4.1, upper: true });
  group.add(membrane);
  phase.registerLayer('membrane', 'Membrana', '#b7d7e8', membrane);
  rememberTransform(membrane);

  const coreLayer = createLayerBand(THREE, 9.6, 4.2, 0xc7dcec, 0.18, 1.0);
  const palliumLayer = createLayerBand(THREE, 9.6, 3.8, 0xe2d7f3, 0.15, -2.4);
  group.add(coreLayer, palliumLayer);
  phase.registerLayer('core', 'Core', '#b7d7e8', coreLayer);
  phase.registerLayer('pallium', 'Pallium', '#c9a7ed', palliumLayer);
  rememberTransform(coreLayer);
  rememberTransform(palliumLayer);

  const assemblies = [];
  const camkiiNodes = [];
  const receptors = [
    { x: -2.8, type: 'ampar' },
    { x: 0.0, type: 'nmdar' },
    { x: 2.8, type: 'ampar' }
  ];

  receptors.forEach((site, index) => {
    const columns = [];
    const tethers = [];
    let tarp = null;

    const receptor = site.type === 'ampar'
      ? createAMPAR({ THREE, geometries, renderKit, mode: 'cut' })
      : createNMDAR({ THREE, geometries, renderKit, mode: 'cut' });
    receptor.position.set(site.x, 4.08, 0);
    rememberTransform(receptor);
    group.add(receptor);
    phase.registerLayer(site.type, site.type === 'ampar' ? 'AMPAR' : 'NMDAR', site.type === 'ampar' ? '#49c96d' : '#8d5ae8', receptor);

    if (site.type === 'ampar') {
      tarp = createTARP({ THREE, renderKit });
      tarp.position.set(site.x + 0.42, 4.28, 0);
      tarp.scale.set(0.8, 0.8, 0.5);
      rememberTransform(tarp);
      group.add(tarp);
      phase.registerLayer('tarp', 'TARP', '#ff9151', tarp);
    }

    [-0.18, 0.18].forEach((offset, columnIndex) => {
      const psd = createPsd95Chain({ THREE, geometries, renderKit, mode: 'cut', count: 8, phase: index * 0.5 + columnIndex, spacing: 0.3 });
      psd.position.set(site.x + offset, 3.2, 0);
      rememberTransform(psd);
      group.add(psd);
      phase.registerLayer('psd95', 'PSD95', '#32b7ff', psd);
      columns.push(psd);

      const tether = createInteractionCable({
        THREE,
        renderKit,
        points: [
          [site.x + offset * 0.6, 3.96, 0.0],
          [site.x + offset * 0.3, 3.56, 0.0],
          [site.x + offset, 3.28, 0.0]
        ],
        color: site.type === 'ampar' ? 0x6cc8c1 : 0xb88dea,
        radius: 0.026
      });
      tether.scale.z = 0.44;
      rememberTransform(tether);
      group.add(tether);
      phase.registerLayer('interaction', 'Interacciones', '#7b92c4', tether);
      tethers.push(tether);
    });

    const gkap = createGKAP({ renderKit, mode: 'cut' });
    gkap.position.set(site.x, 0.56, 0);
    rememberTransform(gkap);
    group.add(gkap);
    phase.registerLayer('gkap', 'GKAP', '#bf9468', gkap);

    const shank = createSHANK({ THREE, geometries, renderKit, mode: 'cut' });
    shank.position.set(site.x - 0.46, -0.34, 0);
    shank.rotation.z = index % 2 === 0 ? -0.12 : 0.12;
    rememberTransform(shank);
    group.add(shank);
    phase.registerLayer('shank', 'SHANK', '#ef98cb', shank);

    const coreLink = createInteractionCable({
      THREE,
      renderKit,
      points: [
        [site.x, 2.9, 0.0],
        [site.x, 1.64, 0.0],
        [site.x, 0.72, 0.0]
      ],
      color: 0x4cbbe6,
      radius: 0.026
    });
    coreLink.scale.z = 0.44;
    rememberTransform(coreLink);
    group.add(coreLink);
    phase.registerLayer('interaction', 'Interacciones', '#7b92c4', coreLink);

    assemblies.push({
      index,
      type: site.type,
      receptor,
      tarp,
      columns,
      tethers,
      gkap,
      shank,
      coreLink
    });
  });

  const homer = createHomer({ THREE, geometries, renderKit, width: 6.4 });
  homer.position.set(0, -2.18, 0);
  homer.scale.set(0.9, 0.9, 0.58);
  rememberTransform(homer);
  group.add(homer);
  phase.registerLayer('homer', 'Homer', '#7f4cbf', homer);

  [-2.6, 0.0, 2.6].forEach((entryX) => {
    const camkii = createCaMKII({ THREE, geometries, renderKit });
    camkii.scale.set(0.86, 0.86, 0.56);
    camkii.position.set(entryX, -3.56, 0);
    rememberTransform(camkii);
    group.add(camkii);
    phase.registerLayer('camkii', 'CaMKII', '#58b770', camkii);
    camkiiNodes.push(camkii);
  });

  const actin = createActinNetwork({ THREE, geometries, renderKit, span: 4.8 });
  actin.position.set(0, -4.5, 0);
  actin.scale.set(0.86, 0.84, 0.42);
  rememberTransform(actin);
  group.add(actin);
  phase.registerLayer('actin', 'Actina', '#b8c6d1', actin);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Corte coronal', x: 0, y: 6.3, width: 4.6 });
  }

  return { group, assemblies, homerBands: [], homerNodes: [homer], camkiiNodes, actin, coreLayer, palliumLayer };
}

function applyMechanismViewMode(fullGroup, cutGroup, mode) {
  if (mode === 'both') {
    fullGroup.position.set(-2.6, 0.0, 0);
    fullGroup.scale.setScalar(0.84);
    cutGroup.position.set(10.0, -0.08, 0);
    cutGroup.scale.setScalar(0.92);
  } else if (mode === 'cut') {
    cutGroup.position.set(1.2, 0.0, 0);
    cutGroup.scale.setScalar(1.1);
  } else {
    fullGroup.position.set(0.8, 0.0, 0);
    fullGroup.scale.setScalar(1.0);
  }
}

function animateMechanismAssembly(assembly, time, offset = 0) {
  const progress = loopProgress(time, 8.4, offset);
  const receptorStage = segment(progress, 0.0, 0.24);
  const coreStage = segment(progress, 0.18, 0.48);
  const bridgeStage = segment(progress, 0.38, 0.68);
  const palliumStage = segment(progress, 0.56, 0.9);
  const settleStage = segment(progress, 0.84, 1.0);
  const breath = Math.sin(time * 0.8 + offset * 6.0);

  [assembly.receptor, assembly.tarp, assembly.gkap, assembly.shank, assembly.coreLink, assembly.palliumLink]
    .concat(assembly.columns, assembly.tethers)
    .forEach(restoreTransform);

  assembly.receptor.position.y += receptorStage * 0.18 + breath * 0.03;
  scaleFromBase(assembly.receptor, 1 + receptorStage * 0.08 + settleStage * 0.03, 1 + receptorStage * 0.11, 1 + receptorStage * 0.08);
  assembly.receptor.rotation.z += breath * 0.012;

  if (assembly.tarp) {
    assembly.tarp.rotation.z += receptorStage * 0.16;
    assembly.tarp.rotation.y += receptorStage * 0.22;
    assembly.tarp.position.y += receptorStage * 0.08;
  }

  assembly.columns.forEach((column, index) => {
    const polarity = index === 0 ? -1 : 1;
    column.position.y -= coreStage * 0.26;
    column.position.x += polarity * coreStage * 0.06;
    column.rotation.z += polarity * (bridgeStage * 0.12);
    column.rotation.y += polarity * (palliumStage * 0.1);
  });

  assembly.tethers.forEach((tether, index) => {
    const polarity = index === 0 ? -1 : 1;
    tether.rotation.z += polarity * receptorStage * 0.14;
    tether.rotation.y += polarity * bridgeStage * 0.12;
    tether.position.y -= coreStage * 0.06;
  });

  assembly.coreLink.scale.y *= 1 + coreStage * 0.2;
  assembly.coreLink.rotation.y += bridgeStage * 0.16;
  assembly.coreLink.position.y -= coreStage * 0.08;

  if (assembly.palliumLink) {
    assembly.palliumLink.scale.y *= 1 + palliumStage * 0.26;
    assembly.palliumLink.rotation.z += palliumStage * 0.12;
    assembly.palliumLink.position.y -= palliumStage * 0.08;
  }

  scaleFromBase(assembly.gkap, 1 + bridgeStage * 0.16, 1 + bridgeStage * 0.1, 1 + bridgeStage * 0.1);
  assembly.gkap.position.y -= bridgeStage * 0.12;
  assembly.gkap.rotation.y += bridgeStage * 0.2;

  assembly.shank.rotation.z += (assembly.type === 'nmdar' ? 1 : -1) * palliumStage * 0.16;
  assembly.shank.rotation.y += bridgeStage * 0.12;
  assembly.shank.position.y -= palliumStage * 0.14;
  scaleFromBase(assembly.shank, 1 + palliumStage * 0.08, 1 + palliumStage * 0.12, 1 + palliumStage * 0.08);
}

function animateMechanismNetwork(context, time) {
  const wave = loopProgress(time, 10.2, 0.18);
  const camkiiStage = segment(wave, 0.62, 0.92);
  const actinStage = segment(wave, 0.72, 1.0);
  const homerBands = context.homerBands ?? [];
  const homerNodes = context.homerNodes ?? [];
  const camkiiNodes = context.camkiiNodes ?? [];

  restoreTransform(context.coreLayer);
  restoreTransform(context.palliumLayer);
  context.coreLayer.position.y -= segment(wave, 0.2, 0.5) * 0.06;
  context.palliumLayer.position.y -= segment(wave, 0.52, 0.92) * 0.12;

  homerBands.forEach((band, index) => {
    restoreTransform(band);
    band.rotation.y += Math.sin(time * 0.32 + index * 0.7) * 0.08;
    band.position.y += Math.sin(time * 0.46 + index) * 0.06;
  });

  homerNodes.forEach((node, index) => {
    restoreTransform(node);
    node.position.y += Math.sin(time * 0.52 + index * 0.34) * 0.08 + actinStage * 0.08;
    node.rotation.y += Math.sin(time * 0.26 + index * 0.2) * 0.16;
  });

  camkiiNodes.forEach((node, index) => {
    restoreTransform(node);
    const pulse = 1 + camkiiStage * 0.18 + Math.sin(time * 0.9 + index * 0.7) * 0.05;
    scaleFromBase(node, pulse);
    node.position.y += camkiiStage * 0.16;
    node.rotation.y += time * 0.42 + index * 0.6;
  });

  restoreTransform(context.actin);
  context.actin.rotation.y += Math.sin(time * 0.18) * 0.12;
  context.actin.position.y -= actinStage * 0.16;
  scaleFromBase(context.actin, 1 + actinStage * 0.04, 1 + actinStage * 0.08, 1 + actinStage * 0.04);
}

function animateNeuronContext(neuronContext, time) {
  const wave = loopProgress(time, 9.6, 0.2);
  const excitatoryStage = segment(wave, 0.0, 0.48);
  const inhibitoryStage = segment(wave, 0.38, 0.82);
  const zoomStage = segment(wave, 0.2, 0.92);

  neuronContext.excitatoryDots.rotation.y = Math.sin(time * 0.18) * 0.06 + excitatoryStage * 0.08;
  neuronContext.inhibitoryDots.rotation.y = -Math.sin(time * 0.18) * 0.06 - inhibitoryStage * 0.06;
  neuronContext.zoomStrip.rotation.y = Math.sin(time * 0.22) * 0.1 + zoomStage * 0.08;
  neuronContext.zoomStrip.position.y = 0.5 + Math.sin(time * 0.26) * 0.08;
}

export function buildPostsynapticMechanismsPanel(context) {
  const { THREE, geometries, renderKit, x = 0, y = 0, z = 0, showLabels = true, viewMode = 'full' } = context;
  const phase = createPhaseScene({ THREE, id: 'postsynaptic-mechanisms', x, y, z });
  const { group } = phase;

  group.add(createSoftBackdrop({ THREE, width: 36, height: 18, opacity: 0.08 }));

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Mecanismos postsinapticos', x: 0, y: 8.2, width: 10.8 });
  }

  const fullGroup = new THREE.Group();
  const cutGroup = new THREE.Group();

  const architecture = createMechanismArchitecture({ THREE, geometries, renderKit, phase, showLabels });
  const neuronContext = createNeuronContext({ THREE, geometries, renderKit, phase, showLabels });
  const coronal = createCoronalMechanism({ THREE, geometries, renderKit, phase, showLabels });

  fullGroup.add(architecture.group, neuronContext.group);
  cutGroup.add(coronal.group);

  group.add(fullGroup, cutGroup);
  phase.defineViews({ full: fullGroup, cut: cutGroup });
  phase.setViewMode((mode) => applyMechanismViewMode(fullGroup, cutGroup, mode));
  applyMechanismViewMode(fullGroup, cutGroup, viewMode);

  phase.addAnimation((time) => {
    architecture.assemblies.forEach((assembly, index) => animateMechanismAssembly(assembly, time, index * 0.54));
    coronal.assemblies.forEach((assembly, index) => animateMechanismAssembly(assembly, time, 1.6 + index * 0.62));
    animateMechanismNetwork(architecture, time);
    animateMechanismNetwork(coronal, time + 0.6);
    animateNeuronContext(neuronContext, time);
  });

  return phase;
}
