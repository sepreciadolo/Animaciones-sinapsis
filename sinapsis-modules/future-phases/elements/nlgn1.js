import { createNeuroligin } from '../../elements/neuroligin.js';

export function createNLGN1(context) {
  const group = createNeuroligin(context);
  group.scale.set(1.08, 1.0, 1.04);
  if (context?.renderKit) {
    const accent = context.renderKit.createEllipsoid(0x7fbde0, { x: 0.16, y: 0.12, z: 0.12 }, 0.2, 0.02);
    accent.position.set(0, 0.96, 0);
    group.add(accent);

    const leftRibbon = context.renderKit.createTube(0x7fbde0, [
      new context.THREE.Vector3(-0.14, 0.68, -0.02),
      new context.THREE.Vector3(-0.24, 0.9, -0.06),
      new context.THREE.Vector3(-0.1, 1.1, -0.02)
    ], 0.03, 12);
    const rightRibbon = context.renderKit.createTube(0x7fbde0, [
      new context.THREE.Vector3(0.14, 0.68, 0.02),
      new context.THREE.Vector3(0.24, 0.9, 0.06),
      new context.THREE.Vector3(0.1, 1.1, 0.02)
    ], 0.03, 12);
    const basal = context.renderKit.createEllipsoid(0x7fbde0, { x: 0.12, y: 0.08, z: 0.1 }, 0.2, 0.02);
    basal.position.set(0, 0.2, 0);
    group.add(leftRibbon, rightRibbon, basal);
  }
  return group;
}
