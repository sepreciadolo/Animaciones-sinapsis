import { PRESYNAPTIC_LAYOUT } from '../data/layout.js';
import { compressDepth } from '../core/helpers.js';
import { createNeurexin } from '../elements/neurexin.js';
import { createNeuroligin } from '../elements/neuroligin.js';

export function buildAdhesionAssembly(context) {
  const { THREE, mode, group, upperY, lowerY, geometries, renderKit, moduleState } = context;

  [...PRESYNAPTIC_LAYOUT.adhesions.core, ...PRESYNAPTIC_LAYOUT.adhesions.peripheral].forEach((entry) => {
    const neurexin = createNeurexin({ THREE, geometries, renderKit, mode });
    neurexin.position.set(entry.x, upperY + 0.02, compressDepth(mode, entry.neurexinZ, 0.22));
    neurexin.rotation.z = Math.PI;
    group.add(neurexin);
    moduleState.registerLayer('neurexin', neurexin);

    const neuroligin = createNeuroligin({ THREE, geometries, renderKit, mode });
    neuroligin.position.set(entry.x + 0.03, lowerY + 0.05, compressDepth(mode, entry.neuroliginZ, 0.22));
    group.add(neuroligin);
    moduleState.registerLayer('neuroligin', neuroligin);
  });
}
