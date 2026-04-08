import { ACTIVE_ZONE_NETWORK_LAYOUT, PRESYNAPTIC_LAYOUT } from '../data/layout.js';
import { compressDepth } from '../core/helpers.js';
import { SCENE_COLORS } from '../core/constants.js';
import { createVesicle } from '../elements/vesicle.js';
import { createNeurotransmitterCloud } from '../elements/neurotransmitters.js';
import { createBassoonLeaf } from '../elements/bassoon.js';
import { createPiccolo } from '../elements/piccolo.js';
import { createELKS } from '../elements/elks.js';
import { createLiprinAlpha } from '../elements/liprin-alpha.js';
import { createRimArc } from '../elements/rim.js';
import { createRIMBP } from '../elements/rim-bp.js';
import { createMunc13Rod } from '../elements/munc13.js';
import { createCaVChannel } from '../elements/cav.js';
import { createLAR } from '../elements/lar.js';
import { createFusionMachinery } from '../elements/fusion-machinery.js';

export function buildPresynapticAssembly(context) {
  const { THREE, mode, group, moduleState, upperY, geometries, renderKit, wobblers, vesicleModel = 'schematic' } = context;

  const vesicleFrame = new THREE.Group();
  vesicleFrame.position.set(0, upperY + 3.55, 0);
  vesicleFrame.userData.home = vesicleFrame.position.clone();
  vesicleFrame.userData.dockY = upperY + 2.32;

  const vesicleShell = new THREE.Group();
  vesicleShell.add(createVesicle({ THREE, geometries, renderKit, mode, variant: vesicleModel }));
  vesicleFrame.add(vesicleShell);
  moduleState.registerLayer('vesicle', vesicleShell);

  const neurotransmitters = createNeurotransmitterCloud({ THREE, geometries, renderKit, mode, count: 24 });
  vesicleFrame.add(neurotransmitters.group);
  moduleState.registerLayer('vesicleCore', neurotransmitters.group);
  moduleState.ntParticles.push(...neurotransmitters.particles);

  group.add(vesicleFrame);
  moduleState.vesicle = vesicleFrame;
  wobblers.push({ mesh: vesicleFrame, baseY: vesicleFrame.position.y, amp: 0.08, phase: Math.random() * Math.PI * 2 });

  ACTIVE_ZONE_NETWORK_LAYOUT.piccolo.forEach((spec) => {
    const piccolo = createPiccolo({ THREE, renderKit, mode });
    piccolo.position.set(spec.x, upperY + spec.y, compressDepth(mode, spec.z, 0.22));
    piccolo.rotation.y = spec.ry;
    piccolo.scale.multiplyScalar(spec.scale);
    group.add(piccolo);
    moduleState.registerLayer('piccolo', piccolo);
    moduleState.registerStageActor('scaffold', piccolo);
  });

  ACTIVE_ZONE_NETWORK_LAYOUT.elks.forEach((spec) => {
    const elks = createELKS({ THREE, geometries, renderKit, mode });
    elks.position.set(spec.x, upperY + spec.y, compressDepth(mode, spec.z, 0.22));
    elks.rotation.y = spec.ry;
    elks.scale.multiplyScalar(spec.scale);
    group.add(elks);
    moduleState.registerLayer('elks', elks);
    moduleState.registerStageActor('scaffold', elks);
  });

  ACTIVE_ZONE_NETWORK_LAYOUT.liprinAlpha.forEach((spec) => {
    const liprin = createLiprinAlpha({ THREE, renderKit, mode });
    liprin.position.set(spec.x, upperY + spec.y, compressDepth(mode, spec.z, 0.22));
    liprin.rotation.y = spec.ry;
    liprin.scale.multiplyScalar(spec.scale);
    group.add(liprin);
    moduleState.registerLayer('liprinAlpha', liprin);
    moduleState.registerStageActor('scaffold', liprin);
  });

  PRESYNAPTIC_LAYOUT.bassoon.forEach((spec) => {
    const leaf = createBassoonLeaf({ THREE, renderKit, mode, spec });
    group.add(leaf);
    moduleState.registerLayer('bassoon', leaf);
    moduleState.registerStageActor('scaffold', leaf);
    wobblers.push({ mesh: leaf, baseY: leaf.position.y, amp: 0.03, phase: Math.random() * Math.PI * 2 });
  });

  PRESYNAPTIC_LAYOUT.rimCurves.forEach((spec) => {
    const arc = createRimArc({ THREE, renderKit, mode, spec });
    group.add(arc);
    moduleState.registerLayer('rim', arc);
    moduleState.registerStageActor('scaffold', arc);
  });

  ACTIVE_ZONE_NETWORK_LAYOUT.rimbp.forEach((spec) => {
    const rimbp = createRIMBP({ THREE, renderKit, mode });
    rimbp.position.set(spec.x, upperY + spec.y, compressDepth(mode, spec.z, 0.22));
    rimbp.rotation.y = spec.ry;
    rimbp.scale.multiplyScalar(spec.scale);
    group.add(rimbp);
    moduleState.registerLayer('rimbp', rimbp);
    moduleState.registerStageActor('priming', rimbp);
  });

  PRESYNAPTIC_LAYOUT.munc13.forEach((spec) => {
    const rod = createMunc13Rod({ renderKit, mode, spec });
    group.add(rod);
    moduleState.registerLayer('munc13', rod);
    moduleState.registerStageActor('priming', rod);
  });

  PRESYNAPTIC_LAYOUT.cav.forEach((spec) => {
    const channel = createCaVChannel({ THREE, geometries, renderKit, mode });
    channel.position.set(spec.x, spec.y, compressDepth(mode, spec.z, 0.24));
    group.add(channel);
    moduleState.registerLayer('cav', channel);

    const glow = new THREE.PointLight(SCENE_COLORS.cav, 0, 5.5, 2);
    glow.position.set(spec.x, upperY - 1.08, compressDepth(mode, spec.z, 0.24));
    group.add(glow);
    moduleState.registerLayer('cav', glow);
    moduleState.calciumLights.push(glow);
  });

  ACTIVE_ZONE_NETWORK_LAYOUT.fusionMachinery.forEach((spec) => {
    const fusion = createFusionMachinery({ THREE, geometries, renderKit, mode });
    fusion.position.set(spec.x, upperY + spec.y, compressDepth(mode, spec.z, 0.22));
    fusion.rotation.y = spec.ry;
    fusion.scale.multiplyScalar(spec.scale);
    group.add(fusion);
    moduleState.registerLayer('fusionMachinery', fusion);
    moduleState.registerStageActor('fusion', fusion);
  });

  ACTIVE_ZONE_NETWORK_LAYOUT.lar.forEach((spec) => {
    const lar = createLAR({ THREE, geometries, renderKit, mode });
    lar.position.set(spec.x, spec.y, compressDepth(mode, spec.z, 0.22));
    lar.rotation.y = spec.ry;
    lar.scale.multiplyScalar(spec.scale);
    group.add(lar);
    moduleState.registerLayer('lar', lar);
  });
}
