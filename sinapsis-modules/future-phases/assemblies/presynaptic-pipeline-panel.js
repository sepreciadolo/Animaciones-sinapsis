import { createSoftBackdrop, addPanelLabel } from './panel-helpers.js';
import { createSynapsinCondensate } from '../elements/synapsin-condensate.js';
import { createCalciumIonCloud } from '../elements/calcium-ion-cloud.js';
import { createSNAREBundle } from '../elements/snare-bundle.js';
import { createSynaptotagmin1 } from '../elements/synaptotagmin1.js';
import { createMunc18_1 } from '../elements/munc18-1.js';
import { createVesicle } from '../../elements/vesicle.js';
import { createRimArc } from '../../elements/rim.js';
import { createCaVChannel } from '../../elements/cav.js';
import { createMunc13Rod } from '../../elements/munc13.js';

export function buildPresynapticPipelinePanel(context) {
  const { THREE, geometries, renderKit, x = 0, y = 0, z = 0, showLabels = true, vesicleModel = 'schematic' } = context;
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.userData.phase = 'presynaptic-pipeline';
  group.add(createSoftBackdrop({ THREE, width: 34, height: 16, opacity: 0.1 }));

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Presynaptic workflow', x: 0, y: 7.2, width: 8.8 });
    addPanelLabel({ THREE, renderKit, group, text: 'Storage', x: -11.8, y: 5.1, width: 3.0 });
    addPanelLabel({ THREE, renderKit, group, text: 'Anchoring', x: -3.8, y: 5.1, width: 3.6 });
    addPanelLabel({ THREE, renderKit, group, text: 'Activation', x: 4.2, y: 5.1, width: 3.8 });
    addPanelLabel({ THREE, renderKit, group, text: 'Fusion', x: 12.0, y: 5.1, width: 3.0 });
  }

  const condensate = createSynapsinCondensate({ THREE, geometries, renderKit, radius: 2.8 });
  condensate.position.set(-11.4, 0.2, 0);
  group.add(condensate);

  [-12.7, -11.4, -10.2, -11.9, -10.8].forEach((xPos, index) => {
    const vesicle = createVesicle({ THREE, geometries, renderKit, mode: 'full', variant: vesicleModel });
    vesicle.scale.setScalar(0.28 + (index % 2) * 0.03);
    vesicle.position.set(xPos, -0.2 + Math.sin(index) * 0.5, (index % 2 === 0 ? -1 : 1) * 0.38);
    group.add(vesicle);
  });

  const rim = createRimArc({ THREE, renderKit, mode: 'full', spec: { radius: 0.13, points: [[-4.8, -0.42, -0.22], [-4.2, -0.9, -0.08], [-3.4, -1.12, 0.0], [-2.6, -0.9, 0.08], [-2.0, -0.42, 0.22]] } });
  group.add(rim);

  const cav = createCaVChannel({ THREE, geometries, renderKit, mode: 'full' });
  cav.position.set(-3.2, -1.7, 0);
  cav.scale.setScalar(1.08);
  group.add(cav);

  const munc13 = createMunc13Rod({ renderKit, mode: 'full', spec: { x: 4.0, y: -0.3, z: 0.0, rz: -0.22, rx: 0.18, len: 2.46 } });
  group.add(munc13);

  const munc18 = createMunc18_1({ THREE, renderKit });
  munc18.position.set(10.4, -1.0, 0.12);
  group.add(munc18);

  const snare = createSNAREBundle({ THREE, geometries, renderKit, tightness: 0.92 });
  snare.position.set(12.1, -0.65, 0);
  group.add(snare);

  const syt1 = createSynaptotagmin1({ THREE, geometries, renderKit });
  syt1.position.set(13.2, 0.7, 0.1);
  syt1.rotation.z = -0.78;
  group.add(syt1);

  const calcium = createCalciumIonCloud({ THREE, geometries, renderKit, count: 16, spread: [1.8, 2.2, 1.0], seed: 7 });
  calcium.position.set(15.1, 1.0, 0.0);
  group.add(calcium);

  const dockedVesicle = createVesicle({ THREE, geometries, renderKit, mode: 'full', variant: vesicleModel });
  dockedVesicle.scale.setScalar(0.54);
  dockedVesicle.position.set(11.9, 2.05, 0);
  group.add(dockedVesicle);

  return group;
}
