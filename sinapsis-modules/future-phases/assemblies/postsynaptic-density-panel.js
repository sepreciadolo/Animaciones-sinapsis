import { createSoftBackdrop, createFocusHalo, createGroundBand, createMembraneStrip, addPanelLabel, createPhaseScene } from './panel-helpers.js';
import { createActinNetwork } from '../elements/actin-network.js';
import { createTARP } from '../elements/tarp.js';
import { createGABAAReceptor } from '../elements/gabaa-receptor.js';
import { createGephyrin } from '../elements/gephyrin.js';
import { createSynGAP } from '../elements/syngap.js';
import { createCollybistin } from '../elements/collybistin.js';
import { createDystrophin } from '../elements/dystrophin.js';
import { createSSCAM } from '../elements/sscam.js';
import { createNLGN2 } from '../elements/nlgn2.js';
import { createAMPAR } from '../../elements/ampar.js';
import { createNMDAR } from '../../elements/nmdar.js';
import { createPsd95Chain } from '../../elements/psd95.js';
import { createGKAP } from '../../elements/gkap.js';
import { createSHANK } from '../../elements/shank.js';
import { createHomer } from '../elements/homer.js';

function createMicrographPanel({ THREE, width = 5.4, height = 4.2, color = 0xdde3ea }) {
  const group = new THREE.Group();
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.24, depthWrite: false })
  );
  group.add(panel);

  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(width * 0.76, height * 0.86),
    new THREE.MeshBasicMaterial({ color: 0xbec8d5, transparent: true, opacity: 0.22, depthWrite: false })
  );
  haze.position.set(0.16, 0.04, 0.02);
  haze.rotation.z = 0.02;
  group.add(haze);
  return group;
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

function createInteractionCable({ THREE, renderKit, points, color = 0x7b92c4, radius = 0.028 }) {
  return renderKit.createTube(
    color,
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    radius,
    18
  );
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

function createExcitatoryState({ THREE, geometries, renderKit, phase, showLabels }) {
  const group = new THREE.Group();
  group.position.set(-5.8, 0.0, 0);

  const receptorHalo = createFocusHalo({ THREE, width: 5.4, height: 3.6, color: 0x86a9ef, opacity: 0.1, z: -1.0 });
  receptorHalo.position.set(0, 1.52, 0);
  const scaffoldBand = createGroundBand({ THREE, width: 5.8, height: 2.6, color: 0xebf0f7, opacity: 0.08, z: -1.14 });
  scaffoldBand.position.set(0, -1.88, 0);
  group.add(receptorHalo, scaffoldBand);

  const em = createMicrographPanel({ THREE, width: 5.8, height: 4.4 });
  em.position.set(0, 3.8, -1.4);
  group.add(em);
  phase.registerLayer('em', 'EM', '#d8dde6', em);

  const membrane = createMembraneStrip({ THREE, geometries, renderKit, width: 5.6, depth: 1.0, y: 1.82, upper: true });
  group.add(membrane);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', membrane);

  const assemblies = [];
  const receptors = [
    { x: -1.58, type: 'nmdar', z: -0.14 },
    { x: 0.2, type: 'ampar', z: 0.08 },
    { x: 1.64, type: 'ampar', z: 0.16 }
  ];

  receptors.forEach((entry, index) => {
    const columns = [];
    const links = [];
    let tarp = null;

    const receptor = entry.type === 'ampar'
      ? createAMPAR({ THREE, geometries, renderKit, mode: 'full' })
      : createNMDAR({ THREE, geometries, renderKit, mode: 'full' });
    receptor.scale.setScalar(0.82);
    receptor.position.set(entry.x, 1.92, entry.z);
    rememberTransform(receptor);
    group.add(receptor);
    phase.registerLayer(entry.type, entry.type === 'ampar' ? 'AMPAR' : 'NMDAR', entry.type === 'ampar' ? '#49c96d' : '#8d5ae8', receptor);

    if (entry.type === 'ampar') {
      tarp = createTARP({ THREE, renderKit });
      tarp.position.set(entry.x + 0.36, 2.2, entry.z);
      rememberTransform(tarp);
      group.add(tarp);
      phase.registerLayer('tarp', 'TARP', '#ff9151', tarp);
    }

    [-0.14, 0.14].forEach((offset, columnIndex) => {
      const psd = createPsd95Chain({
        THREE,
        geometries,
        renderKit,
        mode: 'full',
        count: 10,
        phase: index + columnIndex * 0.6,
        spacing: 0.29
      });
      psd.position.set(entry.x + offset, 1.14, entry.z + (columnIndex === 0 ? -0.04 : 0.04));
      rememberTransform(psd);
      group.add(psd);
      phase.registerLayer('psd95', 'PSD95', '#32b7ff', psd);
      columns.push(psd);

      const tether = createInteractionCable({
        THREE,
        renderKit,
        points: [
          [entry.x + offset * 0.5, 1.78, entry.z],
          [entry.x + offset * 0.35, 1.48, entry.z],
          [entry.x + offset, 1.22, entry.z]
        ],
        color: entry.type === 'ampar' ? 0x6cc8c1 : 0xb88dea,
        radius: 0.024
      });
      rememberTransform(tether);
      group.add(tether);
      phase.registerLayer('interaction', 'Interacciones', '#7b92c4', tether);
      links.push(tether);
    });

    const gkap = createGKAP({ THREE, geometries, renderKit, mode: 'full' });
    gkap.position.set(entry.x, -0.34, entry.z);
    rememberTransform(gkap);
    group.add(gkap);
    phase.registerLayer('gkap', 'GKAP', '#bf9468', gkap);

    const shank = createSHANK({ THREE, geometries, renderKit, mode: 'full' });
    shank.position.set(entry.x, -1.28, entry.z);
    rememberTransform(shank);
    group.add(shank);
    phase.registerLayer('shank', 'SHANK', '#ef98cb', shank);

    const coreLink = createInteractionCable({
      THREE,
      renderKit,
      points: [
        [entry.x, 1.0, entry.z],
        [entry.x, 0.22, entry.z],
        [entry.x, -0.22, entry.z]
      ],
      color: 0x4cbbe6,
      radius: 0.024
    });
    rememberTransform(coreLink);
    group.add(coreLink);
    phase.registerLayer('interaction', 'Interacciones', '#7b92c4', coreLink);
    links.push(coreLink);

    const palliumLink = createInteractionCable({
      THREE,
      renderKit,
      points: [
        [entry.x, -0.34, entry.z],
        [entry.x + 0.06, -0.8, entry.z],
        [entry.x, -1.12, entry.z]
      ],
      color: 0x9c84d9,
      radius: 0.026
    });
    rememberTransform(palliumLink);
    group.add(palliumLink);
    phase.registerLayer('interaction', 'Interacciones', '#7b92c4', palliumLink);
    links.push(palliumLink);

    assemblies.push({
      index,
      receptor,
      tarp,
      columns,
      gkap,
      shank,
      links
    });
  });

  const syngap = createSynGAP({ THREE, geometries, renderKit });
  syngap.position.set(-0.84, 0.58, 0.02);
  rememberTransform(syngap);
  group.add(syngap);
  phase.registerLayer('syngap', 'SynGAP', '#e8db7d', syngap);

  const homer = createHomer({ THREE, geometries, renderKit, width: 2.8 });
  homer.position.set(-0.1, -2.3, 0);
  rememberTransform(homer);
  group.add(homer);
  phase.registerLayer('homer', 'Homer', '#7f4cbf', homer);

  const actin = createActinNetwork({ THREE, geometries, renderKit, span: 2.4 });
  actin.position.set(0.0, -3.24, 0);
  actin.scale.setScalar(0.62);
  rememberTransform(actin);
  group.add(actin);
  phase.registerLayer('actin', 'Actina', '#b8c6d1', actin);

  if (showLabels) addPanelLabel({ THREE, renderKit, group, text: 'ePSD', x: 0, y: 6.18, width: 3.0 });
  return { group, assemblies, syngap, homerNodes: [homer], actin };
}

function createInhibitoryState({ THREE, geometries, renderKit, phase, showLabels }) {
  const group = new THREE.Group();
  group.position.set(4.8, 0.0, 0);

  const receptorHalo = createFocusHalo({ THREE, width: 5.0, height: 3.4, color: 0xf0b1c8, opacity: 0.1, z: -1.0 });
  receptorHalo.position.set(0, 1.34, 0);
  const scaffoldBand = createGroundBand({ THREE, width: 5.6, height: 2.4, color: 0xebf0f7, opacity: 0.08, z: -1.14 });
  scaffoldBand.position.set(0, -1.84, 0);
  group.add(receptorHalo, scaffoldBand);

  const em = createMicrographPanel({ THREE, width: 5.8, height: 4.4, color: 0xdedfe5 });
  em.position.set(0, 3.8, -1.4);
  group.add(em);
  phase.registerLayer('em', 'EM', '#d8dde6', em);

  const membrane = createMembraneStrip({ THREE, geometries, renderKit, width: 5.2, depth: 1.0, y: 1.82, upper: true });
  group.add(membrane);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', membrane);

  const gabaars = [];
  const links = [];
  [-1.2, 0.0, 1.2].forEach((entryX, index) => {
    const gabaar = createGABAAReceptor({ THREE, geometries, renderKit });
    gabaar.position.set(entryX, 1.84, index === 1 ? 0 : (index === 0 ? -0.08 : 0.08));
    rememberTransform(gabaar);
    group.add(gabaar);
    phase.registerLayer('gabaar', 'GABAAR', '#f2a8bb', gabaar);
    gabaars.push(gabaar);
  });

  const nlgn2 = createNLGN2({ THREE, geometries, renderKit });
  nlgn2.position.set(-1.52, 0.72, 0);
  rememberTransform(nlgn2);
  group.add(nlgn2);
  phase.registerLayer('nlgn2', 'NLGN2', '#f2b4cf', nlgn2);

  const collybistin = createCollybistin({ THREE, geometries, renderKit });
  collybistin.position.set(0.06, 0.46, 0);
  rememberTransform(collybistin);
  group.add(collybistin);
  phase.registerLayer('collybistin', 'Collybistin', '#f0b35a', collybistin);

  const gephyrin = createGephyrin({ THREE, geometries, renderKit });
  gephyrin.position.set(0.0, -0.44, 0);
  rememberTransform(gephyrin);
  group.add(gephyrin);
  phase.registerLayer('gephyrin', 'Gephyrin', '#e58a7a', gephyrin);

  const dystrophin = createDystrophin({ THREE, geometries, renderKit });
  dystrophin.position.set(-1.44, -1.46, 0);
  rememberTransform(dystrophin);
  group.add(dystrophin);
  phase.registerLayer('dystrophin', 'Dystrophin', '#d79dd4', dystrophin);

  const sscam = createSSCAM({ THREE, geometries, renderKit });
  sscam.position.set(0.72, -2.18, 0);
  rememberTransform(sscam);
  group.add(sscam);
  phase.registerLayer('sscam', 'S-SCAM', '#bfaeea', sscam);

  const actin = createActinNetwork({ THREE, geometries, renderKit, span: 2.0 });
  actin.position.set(0.0, -3.08, 0);
  actin.scale.setScalar(0.56);
  rememberTransform(actin);
  group.add(actin);
  phase.registerLayer('actin', 'Actina', '#b8c6d1', actin);

  gabaars.forEach((gabaar) => {
    const tether = createInteractionCable({
      THREE,
      renderKit,
      points: [
        [gabaar.position.x, 1.44, gabaar.position.z],
        [gabaar.position.x * 0.8, 0.56, 0],
        [gabaar.position.x * 0.42, -0.08, 0]
      ],
      color: 0xf0b1bf,
      radius: 0.024
    });
    rememberTransform(tether);
    group.add(tether);
    phase.registerLayer('interaction', 'Interacciones', '#7b92c4', tether);
    links.push(tether);
  });

  [
    createInteractionCable({
      THREE,
      renderKit,
      points: [[-1.42, 0.58, 0], [-0.72, 0.54, 0], [-0.08, 0.42, 0]],
      color: 0xf0b1bf,
      radius: 0.022
    }),
    createInteractionCable({
      THREE,
      renderKit,
      points: [[0.08, 0.3, 0], [0.0, -0.06, 0], [0.0, -0.3, 0]],
      color: 0xf09a75,
      radius: 0.024
    }),
    createInteractionCable({
      THREE,
      renderKit,
      points: [[0.0, -0.54, 0], [-0.64, -1.02, 0], [-1.34, -1.38, 0]],
      color: 0xd79dd4,
      radius: 0.022
    }),
    createInteractionCable({
      THREE,
      renderKit,
      points: [[0.18, -0.58, 0], [0.42, -1.28, 0], [0.7, -2.0, 0]],
      color: 0xbfaeea,
      radius: 0.022
    })
  ].forEach((cable) => {
    rememberTransform(cable);
    group.add(cable);
    phase.registerLayer('interaction', 'Interacciones', '#7b92c4', cable);
    links.push(cable);
  });

  if (showLabels) addPanelLabel({ THREE, renderKit, group, text: 'iPSD', x: 0, y: 6.18, width: 3.0 });
  return { group, gabaars, nlgn2, collybistin, gephyrin, dystrophin, sscam, actin, links };
}

function createCoronalExcitatory({ THREE, geometries, renderKit, phase, showLabels }) {
  const group = new THREE.Group();
  group.position.set(-5.0, 0.2, 0);

  const receptorHalo = createFocusHalo({ THREE, width: 6.0, height: 2.8, color: 0x86a9ef, opacity: 0.08, z: -0.86 });
  receptorHalo.position.set(0, 1.72, 0);
  const scaffoldBand = createGroundBand({ THREE, width: 6.6, height: 1.8, color: 0xebf0f7, opacity: 0.08, z: -0.94 });
  scaffoldBand.position.set(0, -0.8, 0);
  group.add(receptorHalo, scaffoldBand);

  const membrane = createMembraneStrip({ THREE, geometries, renderKit, width: 8.2, depth: 1.0, y: 2.7, upper: true });
  group.add(membrane);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', membrane);

  const assemblies = [];
  [
    { x: -2.2, kind: 'nmdar' },
    { x: 0.0, kind: 'ampar' },
    { x: 2.2, kind: 'ampar' }
  ].forEach((entry, index) => {
    const columns = [];
    const links = [];
    const receptor = entry.kind === 'ampar'
      ? createAMPAR({ THREE, geometries, renderKit, mode: 'cut' })
      : createNMDAR({ THREE, geometries, renderKit, mode: 'cut' });
    receptor.position.set(entry.x, 2.76, 0);
    rememberTransform(receptor);
    group.add(receptor);
    phase.registerLayer(entry.kind, entry.kind === 'ampar' ? 'AMPAR' : 'NMDAR', entry.kind === 'ampar' ? '#49c96d' : '#8d5ae8', receptor);

    const psd = createPsd95Chain({ THREE, geometries, renderKit, mode: 'cut', count: 7, phase: index * 0.7, spacing: 0.28 });
    psd.position.set(entry.x, 1.88, 0);
    rememberTransform(psd);
    group.add(psd);
    phase.registerLayer('psd95', 'PSD95', '#32b7ff', psd);
    columns.push(psd);

    const coreLink = createInteractionCable({
      THREE,
      renderKit,
      points: [
        [entry.x, 2.42, 0],
        [entry.x, 1.72, 0],
        [entry.x, 0.54, 0]
      ],
      color: entry.kind === 'ampar' ? 0x6cc8c1 : 0xb88dea,
      radius: 0.024
    });
    coreLink.scale.z = 0.46;
    rememberTransform(coreLink);
    group.add(coreLink);
    phase.registerLayer('interaction', 'Interacciones', '#7b92c4', coreLink);
    links.push(coreLink);

    const gkap = createGKAP({ renderKit, mode: 'cut' });
    gkap.position.set(entry.x, 0.36, 0);
    rememberTransform(gkap);
    group.add(gkap);
    phase.registerLayer('gkap', 'GKAP', '#bf9468', gkap);

    const shank = createSHANK({ THREE, geometries, renderKit, mode: 'cut' });
    shank.position.set(entry.x - 0.46, -0.36, 0);
    shank.rotation.z = index % 2 === 0 ? -0.08 : 0.08;
    rememberTransform(shank);
    group.add(shank);
    phase.registerLayer('shank', 'SHANK', '#ef98cb', shank);
    assemblies.push({ index, receptor, columns, gkap, shank, links });
  });

  const homer = createHomer({ THREE, geometries, renderKit, width: 5.6 });
  homer.position.set(0.0, -1.88, 0);
  homer.scale.set(0.84, 0.84, 0.56);
  rememberTransform(homer);
  group.add(homer);
  phase.registerLayer('homer', 'Homer', '#7f4cbf', homer);

  if (showLabels) addPanelLabel({ THREE, renderKit, group, text: 'ePSD coronal', x: 0, y: 4.8, width: 4.2 });
  return { group, assemblies, homerNodes: [homer], actin: null, syngap: null };
}

function createCoronalInhibitory({ THREE, geometries, renderKit, phase, showLabels }) {
  const group = new THREE.Group();
  group.position.set(5.0, 0.2, 0);

  const receptorHalo = createFocusHalo({ THREE, width: 5.8, height: 2.8, color: 0xf0b1c8, opacity: 0.08, z: -0.86 });
  receptorHalo.position.set(0, 1.72, 0);
  const scaffoldBand = createGroundBand({ THREE, width: 6.2, height: 1.8, color: 0xebf0f7, opacity: 0.08, z: -0.94 });
  scaffoldBand.position.set(0, -0.76, 0);
  group.add(receptorHalo, scaffoldBand);

  const membrane = createMembraneStrip({ THREE, geometries, renderKit, width: 7.6, depth: 1.0, y: 2.6, upper: true });
  group.add(membrane);
  phase.registerLayer('membrane', 'Membrana', '#d9dfe7', membrane);

  const gabaars = [];
  const links = [];
  [-1.8, 0.0, 1.8].forEach((entryX, index) => {
    const gabaar = createGABAAReceptor({ THREE, geometries, renderKit });
    gabaar.scale.set(0.88, 0.88, 0.58);
    gabaar.position.set(entryX, 2.7, 0);
    rememberTransform(gabaar);
    group.add(gabaar);
    phase.registerLayer('gabaar', 'GABAAR', '#f2a8bb', gabaar);
    gabaars.push(gabaar);
  });

  const gephyrin = createGephyrin({ THREE, geometries, renderKit });
  gephyrin.position.set(0.0, 0.58, 0);
  gephyrin.scale.set(1.0, 1.0, 0.58);
  rememberTransform(gephyrin);
  group.add(gephyrin);
  phase.registerLayer('gephyrin', 'Gephyrin', '#e58a7a', gephyrin);

  const collybistin = createCollybistin({ THREE, geometries, renderKit });
  collybistin.position.set(-1.18, 1.36, 0);
  rememberTransform(collybistin);
  group.add(collybistin);
  phase.registerLayer('collybistin', 'Collybistin', '#f0b35a', collybistin);

  const nlgn2 = createNLGN2({ THREE, geometries, renderKit });
  nlgn2.position.set(-2.42, 1.68, 0);
  rememberTransform(nlgn2);
  group.add(nlgn2);
  phase.registerLayer('nlgn2', 'NLGN2', '#f2b4cf', nlgn2);

  const dystrophin = createDystrophin({ THREE, geometries, renderKit });
  dystrophin.position.set(-1.8, -1.04, 0);
  rememberTransform(dystrophin);
  group.add(dystrophin);
  phase.registerLayer('dystrophin', 'Dystrophin', '#d79dd4', dystrophin);

  const sscam = createSSCAM({ THREE, geometries, renderKit });
  sscam.position.set(1.1, -1.48, 0);
  rememberTransform(sscam);
  group.add(sscam);
  phase.registerLayer('sscam', 'S-SCAM', '#bfaeea', sscam);

  [
    createInteractionCable({
      THREE,
      renderKit,
      points: [[-1.8, 2.32, 0], [-0.9, 1.32, 0], [-0.12, 0.76, 0]],
      color: 0xf0b1bf,
      radius: 0.022
    }),
    createInteractionCable({
      THREE,
      renderKit,
      points: [[0.0, 2.26, 0], [0.0, 1.46, 0], [0.0, 0.88, 0]],
      color: 0xf0b1bf,
      radius: 0.022
    }),
    createInteractionCable({
      THREE,
      renderKit,
      points: [[1.8, 2.32, 0], [0.94, 1.32, 0], [0.12, 0.76, 0]],
      color: 0xf0b1bf,
      radius: 0.022
    }),
    createInteractionCable({
      THREE,
      renderKit,
      points: [[-1.16, 1.28, 0], [-0.54, 1.02, 0], [-0.1, 0.76, 0]],
      color: 0xf0b35a,
      radius: 0.02
    }),
    createInteractionCable({
      THREE,
      renderKit,
      points: [[0.02, 0.4, 0], [-0.68, -0.26, 0], [-1.72, -0.96, 0]],
      color: 0xd79dd4,
      radius: 0.02
    }),
    createInteractionCable({
      THREE,
      renderKit,
      points: [[0.12, 0.34, 0], [0.58, -0.32, 0], [1.06, -1.34, 0]],
      color: 0xbfaeea,
      radius: 0.02
    })
  ].forEach((cable) => {
    cable.scale.z = 0.46;
    rememberTransform(cable);
    group.add(cable);
    phase.registerLayer('interaction', 'Interacciones', '#7b92c4', cable);
    links.push(cable);
  });

  if (showLabels) addPanelLabel({ THREE, renderKit, group, text: 'iPSD coronal', x: 0, y: 4.62, width: 4.2 });
  return { group, gabaars, gephyrin, collybistin, nlgn2, dystrophin, sscam, actin: null, links };
}

function applyDensityViewMode(fullGroup, cutGroup, mode) {
  if (mode === 'both') {
    fullGroup.position.set(-1.8, 0.08, 0);
    fullGroup.scale.setScalar(0.86);
    cutGroup.position.set(10.8, 0.12, 0);
    cutGroup.scale.setScalar(0.88);
  } else if (mode === 'cut') {
    cutGroup.position.set(0.8, 0.0, 0);
    cutGroup.scale.setScalar(1.06);
  } else {
    fullGroup.position.set(0.5, 0.0, 0);
    fullGroup.scale.setScalar(1.02);
  }
}

function animateExcitatoryAssembly(assembly, time, offset = 0) {
  const progress = loopProgress(time, 8.2, offset);
  const receptorStage = segment(progress, 0.0, 0.28);
  const scaffoldStage = segment(progress, 0.22, 0.58);
  const palliumStage = segment(progress, 0.52, 0.9);
  const receptorBreath = Math.sin(time * 0.74 + offset * 4.0) * 0.03;

  [assembly.receptor, assembly.tarp, assembly.gkap, assembly.shank]
    .concat(assembly.columns, assembly.links)
    .forEach(restoreTransform);

  assembly.receptor.position.y += receptorStage * 0.14 + receptorBreath;
  assembly.receptor.position.x += (assembly.index - 1) * receptorStage * 0.03;
  scaleFromBase(assembly.receptor, 1 + receptorStage * 0.08, 1 + receptorStage * 0.1, 1 + receptorStage * 0.08);

  if (assembly.tarp) {
    assembly.tarp.position.y += receptorStage * 0.08;
    assembly.tarp.rotation.z += receptorStage * 0.14 + receptorBreath * 0.8;
  }

  assembly.columns.forEach((column, index) => {
    const polarity = index === 0 ? -1 : 1;
    column.position.y -= scaffoldStage * 0.16;
    column.position.x += polarity * scaffoldStage * 0.04;
    column.rotation.z += polarity * scaffoldStage * 0.08;
  });

  assembly.links.forEach((link, index) => {
    link.rotation.y += scaffoldStage * 0.1 * (index % 2 === 0 ? 1 : -1);
    link.position.y -= scaffoldStage * 0.05;
  });

  assembly.gkap.position.y -= scaffoldStage * 0.1;
  assembly.gkap.rotation.z += (assembly.index % 2 === 0 ? -1 : 1) * scaffoldStage * 0.06;
  scaleFromBase(assembly.gkap, 1 + scaffoldStage * 0.12, 1 + scaffoldStage * 0.08, 1 + scaffoldStage * 0.08);

  assembly.shank.rotation.z += (assembly.index % 2 === 0 ? -1 : 1) * palliumStage * 0.14;
  assembly.shank.position.y -= palliumStage * 0.1 + receptorBreath * 0.3;
  scaleFromBase(assembly.shank, 1 + palliumStage * 0.05, 1 + palliumStage * 0.1, 1 + palliumStage * 0.05);
}

function animateExcitatoryState(state, time, offset = 0) {
  state.assemblies.forEach((assembly, index) => animateExcitatoryAssembly(assembly, time, offset + index * 0.4));

  if (state.syngap) {
    restoreTransform(state.syngap);
    const stage = segment(loopProgress(time, 8.2, offset + 0.6), 0.26, 0.62);
    state.syngap.position.x += lerp(0, 0.34, stage);
    state.syngap.position.y -= stage * 0.08 - Math.sin(time * 0.48 + offset * 3) * 0.03;
    state.syngap.rotation.y += stage * 0.18;
  }

  (state.homerNodes ?? []).forEach((node, index) => {
    restoreTransform(node);
    node.position.y += Math.sin(time * 0.46 + index * 0.3) * 0.06;
    node.rotation.y += Math.sin(time * 0.28 + index * 0.4) * 0.12;
  });

  if (state.actin) {
    restoreTransform(state.actin);
    const stage = segment(loopProgress(time, 8.2, offset + 1.2), 0.56, 1.0);
    state.actin.rotation.y += Math.sin(time * 0.22) * 0.1;
    state.actin.position.y -= stage * 0.12 - Math.sin(time * 0.34 + offset) * 0.04;
    scaleFromBase(state.actin, 1 + stage * 0.04, 1 + stage * 0.08, 1 + stage * 0.04);
  }
}

function animateInhibitoryState(state, time, offset = 0) {
  const progress = loopProgress(time, 8.0, offset);
  const receptorStage = segment(progress, 0.0, 0.24);
  const anchorStage = segment(progress, 0.22, 0.54);
  const latticeStage = segment(progress, 0.48, 0.86);

  (state.gabaars ?? []).forEach((gabaar, index) => {
    restoreTransform(gabaar);
    const pulse = 1 + receptorStage * 0.08 + Math.sin(time * 0.82 + index * 0.6) * 0.04;
    scaleFromBase(gabaar, pulse);
    gabaar.position.y += receptorStage * 0.08;
    gabaar.position.x += (index - 1) * receptorStage * 0.02;
  });

  [state.nlgn2, state.collybistin, state.gephyrin, state.dystrophin, state.sscam]
    .concat(state.links ?? [])
    .forEach(restoreTransform);

  if (state.nlgn2) {
    state.nlgn2.rotation.z += anchorStage * 0.12;
    state.nlgn2.position.y += anchorStage * 0.06;
  }
  if (state.collybistin) {
    state.collybistin.position.y -= anchorStage * 0.08;
    state.collybistin.rotation.y += anchorStage * 0.16;
  }
  if (state.gephyrin) {
    scaleFromBase(state.gephyrin, 1 + latticeStage * 0.08, 1 + latticeStage * 0.1, 1 + latticeStage * 0.08);
    state.gephyrin.rotation.y += latticeStage * 0.16;
    state.gephyrin.position.y -= latticeStage * 0.08 - Math.sin(time * 0.32 + offset * 4) * 0.03;
  }
  if (state.dystrophin) {
    state.dystrophin.rotation.z -= latticeStage * 0.08;
  }
  if (state.sscam) {
    state.sscam.rotation.y += latticeStage * 0.12;
  }
  if (state.actin) {
    restoreTransform(state.actin);
    state.actin.rotation.y += Math.sin(time * 0.24) * 0.08 + latticeStage * 0.08;
    state.actin.position.y += Math.sin(time * 0.34 + offset) * 0.03;
  }
  (state.links ?? []).forEach((link, index) => {
    link.rotation.y += latticeStage * 0.08 * (index % 2 === 0 ? 1 : -1);
    link.position.y -= latticeStage * 0.04;
  });
}

export function buildPostsynapticDensityPanel(context) {
  const { THREE, geometries, renderKit, x = 0, y = 0, z = 0, showLabels = true, viewMode = 'full' } = context;
  const phase = createPhaseScene({ THREE, id: 'postsynaptic-density', x, y, z });
  const { group } = phase;

  group.add(createSoftBackdrop({ THREE, width: 36, height: 18, opacity: 0.1 }));

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Postsynaptic density states', x: 0, y: 8.18, width: 10.2 });
  }

  const fullGroup = new THREE.Group();
  const cutGroup = new THREE.Group();

  const excitatory = createExcitatoryState({ THREE, geometries, renderKit, phase, showLabels });
  const inhibitory = createInhibitoryState({ THREE, geometries, renderKit, phase, showLabels });
  fullGroup.add(excitatory.group, inhibitory.group);

  const coronalExc = createCoronalExcitatory({ THREE, geometries, renderKit, phase, showLabels });
  const coronalInh = createCoronalInhibitory({ THREE, geometries, renderKit, phase, showLabels });
  cutGroup.add(coronalExc.group, coronalInh.group);

  group.add(fullGroup, cutGroup);
  phase.defineViews({ full: fullGroup, cut: cutGroup });
  phase.setViewMode((mode) => applyDensityViewMode(fullGroup, cutGroup, mode));
  applyDensityViewMode(fullGroup, cutGroup, viewMode);

  phase.addAnimation((time) => {
    animateExcitatoryState(excitatory, time, 0.0);
    animateInhibitoryState(inhibitory, time, 0.9);
    animateExcitatoryState(coronalExc, time, 1.5);
    animateInhibitoryState(coronalInh, time, 2.0);
  });

  return phase;
}
