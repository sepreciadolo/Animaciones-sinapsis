import { POSTSYNAPTIC_EXTENDED_LAYOUT } from '../data/future-layouts.js';
import { createTARP } from '../elements/tarp.js';
import { createHomer } from '../elements/homer.js';
import { createCaMKII } from '../elements/camkii.js';
import { createGABAAReceptor } from '../elements/gabaa-receptor.js';
import { createGephyrin } from '../elements/gephyrin.js';
import { createActinNetwork } from '../elements/actin-network.js';
import { createSoftBackdrop, createMembraneStrip, addPanelLabel } from './panel-helpers.js';
import { createAMPAR } from '../../elements/ampar.js';
import { createNMDAR } from '../../elements/nmdar.js';
import { createPsd95Chain } from '../../elements/psd95.js';
import { createGKAP } from '../../elements/gkap.js';
import { createSHANK } from '../../elements/shank.js';

export function buildPostsynapticExtendedPanel(context) {
  const { THREE, geometries, renderKit, x = 0, y = 0, z = 0, showLabels = true } = context;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.userData.phase = 'postsynaptic-extended';
  group.add(createSoftBackdrop({ THREE, width: 32, height: 18, opacity: 0.1 }));

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Extended postsynaptic scaffold', x: 0, y: 8.2, width: 10.2 });
  }

  const excitatory = new THREE.Group();
  excitatory.position.x = POSTSYNAPTIC_EXTENDED_LAYOUT.excitatoryX;
  excitatory.add(createMembraneStrip({ THREE, geometries, renderKit, width: 7.2, depth: 1.1, y: 2.2, upper: true }));

  POSTSYNAPTIC_EXTENDED_LAYOUT.amparX.forEach((entryX) => {
    const ampar = createAMPAR({ THREE, geometries, renderKit, mode: 'full' });
    ampar.position.set(entryX, 2.18, 0.14 * Math.sign(entryX));
    excitatory.add(ampar);

    const tarp = createTARP({ THREE, renderKit });
    tarp.position.set(entryX + Math.sign(entryX) * 0.42, 2.6, 0.16 * Math.sign(entryX));
    excitatory.add(tarp);

    const psd = createPsd95Chain({ THREE, geometries, renderKit, mode: 'full', count: 7, phase: entryX, spacing: 0.28 });
    psd.position.set(entryX, 1.72, 0.08 * Math.sign(entryX));
    excitatory.add(psd);
  });

  POSTSYNAPTIC_EXTENDED_LAYOUT.nmdarX.forEach((entryX) => {
    const nmdar = createNMDAR({ THREE, geometries, renderKit, mode: 'full' });
    nmdar.position.set(entryX, 2.2, 0);
    excitatory.add(nmdar);

    const psd = createPsd95Chain({ THREE, geometries, renderKit, mode: 'full', count: 8, phase: 0.8, spacing: 0.27 });
    psd.position.set(entryX, 1.74, 0);
    excitatory.add(psd);
  });

  [-1.6, 0, 1.6].forEach((entryX, index) => {
    const gkap = createGKAP({ renderKit, mode: 'full' });
    gkap.position.set(entryX, -0.08, 0);
    excitatory.add(gkap);

    const shank = createSHANK({ THREE, geometries, renderKit, mode: 'full' });
    shank.position.set(entryX - 0.48, -0.86 - index * 0.08, 0.12 * (index - 1));
    shank.rotation.z = -0.16 - index * 0.04;
    excitatory.add(shank);
  });

  const homer = createHomer({ THREE, geometries, renderKit, width: 4.8 });
  homer.position.set(0, -2.05, 0);
  excitatory.add(homer);

  POSTSYNAPTIC_EXTENDED_LAYOUT.camkiiNodes.forEach((entryX) => {
    const camkii = createCaMKII({ THREE, geometries, renderKit });
    camkii.scale.setScalar(0.82);
    camkii.position.set(entryX, -2.8, entryX * 0.04);
    excitatory.add(camkii);
  });

  const actinExc = createActinNetwork({ THREE, renderKit, span: 3.4 });
  actinExc.position.set(0, -3.85, 0);
  actinExc.scale.setScalar(0.82);
  excitatory.add(actinExc);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group: excitatory, text: 'ePSD', x: 0, y: 5.95, width: 3.2 });
  }
  group.add(excitatory);

  const inhibitory = new THREE.Group();
  inhibitory.position.x = POSTSYNAPTIC_EXTENDED_LAYOUT.inhibitoryX;
  inhibitory.add(createMembraneStrip({ THREE, geometries, renderKit, width: 6.2, depth: 1.0, y: 2.2, upper: true }));

  POSTSYNAPTIC_EXTENDED_LAYOUT.gabaarX.forEach((entryX) => {
    const gabaar = createGABAAReceptor({ THREE, geometries, renderKit });
    gabaar.position.set(entryX, 2.2, 0.12 * Math.sign(entryX));
    inhibitory.add(gabaar);

    const gephyrin = createGephyrin({ THREE, geometries, renderKit });
    gephyrin.position.set(entryX * 0.86, 0.6, 0);
    inhibitory.add(gephyrin);
  });

  const actinInh = createActinNetwork({ THREE, renderKit, span: 2.6 });
  actinInh.position.set(0, -1.9, 0);
  actinInh.scale.setScalar(0.62);
  inhibitory.add(actinInh);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group: inhibitory, text: 'iPSD', x: 0, y: 5.95, width: 3.2 });
  }
  group.add(inhibitory);

  return group;
}
