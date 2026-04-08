import { CLEFT_VARIANT_LAYOUT } from '../data/future-layouts.js';
import { createNLGN1 } from '../elements/nlgn1.js';
import { createNeurexinPlusS4 } from '../elements/nrxn-plus-s4.js';
import { createNeurexinMinusS4 } from '../elements/nrxn-minus-s4.js';
import { createCbln1 } from '../elements/cbln1.js';
import { createGluD1 } from '../elements/glud1.js';
import { createActinNetwork } from '../elements/actin-network.js';
import { createSoftBackdrop, createMembraneStrip, addPanelLabel, createPhaseScene } from './panel-helpers.js';
import { createLRRTM2 } from '../../elements/lrrtm2.js';
import { createAMPAR } from '../../elements/ampar.js';
import { createNMDAR } from '../../elements/nmdar.js';
import { createPsd95Chain } from '../../elements/psd95.js';

function createCleftVolume({ THREE, width, height, y = 0, opacity = 0.14 }) {
  const cleft = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 1.2),
    new THREE.MeshBasicMaterial({ color: 0xc8def3, transparent: true, opacity, depthWrite: false })
  );
  cleft.position.y = y;
  return cleft;
}

function buildBridgeSet({ THREE, geometries, renderKit, phase, bridge, coronal = false }) {
  const group = new THREE.Group();
  const actors = [];

  if (bridge === 'neuroligin') {
    const top = createNeurexinPlusS4({ THREE, geometries, renderKit, mode: coronal ? 'cut' : 'full' });
    top.position.set(0, coronal ? 1.36 : 2.0, 0);
    top.rotation.z = Math.PI;
    if (coronal) top.scale.z = 0.48;
    group.add(top);
    phase.registerLayer('neurexin', 'NRXN(+S4)', '#9198a5', top);
    actors.push({ mesh: top, baseY: top.position.y, baseRotationZ: top.rotation.z, seed: 0.2 });

    const bottom = createNLGN1({ THREE, geometries, renderKit, mode: coronal ? 'cut' : 'full' });
    bottom.position.set(0, coronal ? -1.38 : -2.0, 0);
    if (coronal) bottom.scale.z = 0.48;
    group.add(bottom);
    phase.registerLayer('neuroligin', 'NLGN1', '#e8a57c', bottom);
    actors.push({ mesh: bottom, baseY: bottom.position.y, baseRotationZ: bottom.rotation.z, seed: 0.68 });

    const nmdar = createNMDAR({ THREE, geometries, renderKit, mode: coronal ? 'cut' : 'full' });
    nmdar.position.set(1.0, coronal ? -1.38 : -2.02, 0.18);
    if (coronal) nmdar.scale.set(0.88, 0.88, 0.52);
    group.add(nmdar);
    phase.registerLayer('nmdar', 'NMDAR', '#8d5ae8', nmdar);
  }

  if (bridge === 'lrrtm2') {
    const top = createNeurexinMinusS4({ THREE, geometries, renderKit, mode: coronal ? 'cut' : 'full' });
    top.position.set(0, coronal ? 1.36 : 2.0, 0);
    top.rotation.z = Math.PI;
    if (coronal) top.scale.z = 0.48;
    group.add(top);
    phase.registerLayer('neurexin', 'NRXN(-S4)', '#9198a5', top);
    actors.push({ mesh: top, baseY: top.position.y, baseRotationZ: top.rotation.z, seed: 0.3 });

    const bridgeMesh = createLRRTM2({ THREE, geometries, renderKit, mode: coronal ? 'cut' : 'full' });
    bridgeMesh.position.set(0.0, coronal ? -1.28 : -1.88, 0.04);
    if (coronal) bridgeMesh.scale.z = 0.48;
    group.add(bridgeMesh);
    phase.registerLayer('lrrtm2', 'LRRTM2', '#ef8620', bridgeMesh);
    actors.push({ mesh: bridgeMesh, baseY: bridgeMesh.position.y, baseRotationZ: bridgeMesh.rotation.z, seed: 0.8 });

    const ampar = createAMPAR({ THREE, geometries, renderKit, mode: coronal ? 'cut' : 'full' });
    ampar.position.set(0.92, coronal ? -1.4 : -2.04, 0.14);
    if (coronal) ampar.scale.set(0.92, 0.92, 0.52);
    group.add(ampar);
    phase.registerLayer('ampar', 'AMPAR', '#49c96d', ampar);

    const psd95 = createPsd95Chain({ THREE, geometries, renderKit, mode: coronal ? 'cut' : 'full', count: coronal ? 4 : 5, phase: 0.4, spacing: 0.26 });
    psd95.position.set(0.9, coronal ? -1.82 : -2.38, 0.04);
    group.add(psd95);
    phase.registerLayer('psd95', 'PSD95', '#32b7ff', psd95);
  }

  if (bridge === 'cbln1-glud1') {
    const top = createNeurexinPlusS4({ THREE, geometries, renderKit, mode: coronal ? 'cut' : 'full' });
    top.position.set(-0.18, coronal ? 1.36 : 2.0, 0);
    top.rotation.z = Math.PI;
    if (coronal) top.scale.z = 0.48;
    group.add(top);
    phase.registerLayer('neurexin', 'NRXN(+S4)', '#9198a5', top);
    actors.push({ mesh: top, baseY: top.position.y, baseRotationZ: top.rotation.z, seed: 0.24 });

    const cbln1 = createCbln1({ THREE, geometries, renderKit });
    cbln1.position.set(0, coronal ? 0.0 : 0.02, 0);
    if (coronal) cbln1.scale.z = 0.58;
    group.add(cbln1);
    phase.registerLayer('cbln1', 'Cbln1', '#5d9b5f', cbln1);

    const glud1 = createGluD1({ THREE, geometries, renderKit });
    glud1.position.set(0.0, coronal ? -1.36 : -2.0, 0.02);
    if (coronal) glud1.scale.z = 0.58;
    group.add(glud1);
    phase.registerLayer('glud1', 'GluD1', '#a26d3a', glud1);
    actors.push({ mesh: glud1, baseY: glud1.position.y, baseRotationZ: glud1.rotation.z, seed: 0.82 });
  }

  return { group, actors };
}

function buildFullVariantCell({ THREE, geometries, renderKit, phase, spec, showLabels }) {
  const cell = new THREE.Group();
  cell.position.x = spec.x;

  const topMembrane = createMembraneStrip({ THREE, geometries, renderKit, width: 5.7, depth: 1.0, y: 2.0, upper: true });
  const bottomMembrane = createMembraneStrip({ THREE, geometries, renderKit, width: 5.1, depth: 1.0, y: -2.0, upper: true });
  const cleft = createCleftVolume({ THREE, width: 4.0, height: 2.6, y: 0, opacity: 0.12 });
  cell.add(topMembrane, bottomMembrane, cleft);
  phase.registerLayer('membrane', 'Membranas', '#d9dfe7', topMembrane);
  phase.registerLayer('membrane', 'Membranas', '#d9dfe7', bottomMembrane);
  phase.registerLayer('cleft', 'Hendidura', '#b8d2ef', cleft);

  const bridgeSet = buildBridgeSet({ THREE, geometries, renderKit, phase, bridge: spec.bridge, coronal: false });
  cell.add(bridgeSet.group);

  const actin = createActinNetwork({ THREE, geometries, renderKit, span: 2.4 });
  actin.scale.setScalar(0.56);
  actin.position.set(0, -4.25, 0);
  cell.add(actin);
  phase.registerLayer('actin', 'Actina', '#b8c6d1', actin);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group: cell, text: spec.title, x: 0, y: 4.95, width: 5.0 });
  }

  return { group: cell, bridgeActors: bridgeSet.actors, actin };
}

function buildCutVariantCell({ THREE, geometries, renderKit, phase, spec, showLabels }) {
  const cell = new THREE.Group();
  cell.position.x = spec.x;

  const topMembrane = createMembraneStrip({ THREE, geometries, renderKit, width: 5.2, depth: 0.9, y: 1.4, upper: true });
  const bottomMembrane = createMembraneStrip({ THREE, geometries, renderKit, width: 4.7, depth: 0.9, y: -1.4, upper: true });
  const cleft = createCleftVolume({ THREE, width: 3.8, height: 1.8, y: 0, opacity: 0.18 });
  cell.add(topMembrane, bottomMembrane, cleft);
  phase.registerLayer('membrane', 'Membranas', '#d9dfe7', topMembrane);
  phase.registerLayer('membrane', 'Membranas', '#d9dfe7', bottomMembrane);
  phase.registerLayer('cleft', 'Hendidura', '#b8d2ef', cleft);

  const bridgeSet = buildBridgeSet({ THREE, geometries, renderKit, phase, bridge: spec.bridge, coronal: true });
  cell.add(bridgeSet.group);

  const actin = createActinNetwork({ THREE, geometries, renderKit, span: 2.0 });
  actin.scale.set(0.46, 0.46, 0.3);
  actin.position.set(0, -3.0, 0);
  cell.add(actin);
  phase.registerLayer('actin', 'Actina', '#b8c6d1', actin);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group: cell, text: spec.title, x: 0, y: 3.5, width: 4.6 });
  }

  return { group: cell, bridgeActors: bridgeSet.actors, actin };
}

function applyCleftViewMode(fullGroup, cutGroup, mode) {
  if (mode === 'both') {
    fullGroup.position.set(2.2, 2.2, 0);
    fullGroup.scale.setScalar(0.78);
    cutGroup.position.set(2.2, -4.3, 0);
    cutGroup.scale.setScalar(0.86);
  } else if (mode === 'cut') {
    cutGroup.position.set(1.4, 0, 0);
    cutGroup.scale.setScalar(1.06);
  } else {
    fullGroup.position.set(1.4, 0, 0);
    fullGroup.scale.setScalar(1.0);
  }
}

export function buildCleftVariantsPanel(context) {
  const { THREE, geometries, renderKit, x = 0, y = 0, z = 0, showLabels = true, viewMode = 'full' } = context;
  const phase = createPhaseScene({ THREE, id: 'cleft-variants', x, y, z });
  const { group } = phase;

  group.add(createSoftBackdrop({ THREE, width: 32, height: 15, opacity: 0.1 }));

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Cleft composition and force', x: 0, y: 6.8, width: 8.2 });
  }

  const fullGroup = new THREE.Group();
  const cutGroup = new THREE.Group();
  const bridgeActors = [];
  const actinActors = [];

  CLEFT_VARIANT_LAYOUT.forEach((spec) => {
    const fullCell = buildFullVariantCell({ THREE, geometries, renderKit, phase, spec, showLabels });
    const cutCell = buildCutVariantCell({ THREE, geometries, renderKit, phase, spec, showLabels });
    fullGroup.add(fullCell.group);
    cutGroup.add(cutCell.group);
    bridgeActors.push(...fullCell.bridgeActors, ...cutCell.bridgeActors);
    actinActors.push(fullCell.actin, cutCell.actin);
  });

  group.add(fullGroup, cutGroup);
  phase.defineViews({ full: fullGroup, cut: cutGroup });
  phase.setViewMode((mode) => applyCleftViewMode(fullGroup, cutGroup, mode));
  applyCleftViewMode(fullGroup, cutGroup, viewMode);

  phase.addAnimation((time) => {
    bridgeActors.forEach((item, index) => {
      item.mesh.position.y = item.baseY + Math.sin(time * 0.9 + item.seed) * 0.08;
      item.mesh.rotation.z = item.baseRotationZ + Math.sin(time * 0.7 + index) * 0.06;
    });
    actinActors.forEach((actin, index) => {
      actin.rotation.y = Math.sin(time * 0.24 + index * 0.3) * 0.16;
    });
  });

  return phase;
}
