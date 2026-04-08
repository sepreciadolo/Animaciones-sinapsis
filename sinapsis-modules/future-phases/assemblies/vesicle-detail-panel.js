import { createSoftBackdrop, addPanelLabel, createPhaseScene } from './panel-helpers.js';
import { createVesicle } from '../../elements/vesicle.js';

const FULL_CALLOUTS = [
  { key: 'vatpase', x: -8.2, y: 5.8, width: 3.2 },
  { key: 'snap25', x: -8.0, y: 3.8, width: 3.0 },
  { key: 'vglut', x: -8.1, y: -2.9, width: 2.8 },
  { key: 'synaptotagmin', x: 7.6, y: 5.9, width: 3.6 },
  { key: 'synaptobrevin', x: 7.8, y: 3.8, width: 3.6 },
  { key: 'clc3', x: 7.7, y: 1.6, width: 2.6 },
  { key: 'synaptophysin', x: 8.1, y: -0.2, width: 4.0 },
  { key: 'munc18', x: 7.4, y: -3.2, width: 3.0 },
  { key: 'rab', x: 7.0, y: -5.0, width: 2.2 }
];

const CUT_CALLOUTS = [
  { label: 'Membrana vesicular', x: -7.6, y: 5.9, width: 4.8, target: 'membrane' },
  { label: 'Transportadores', x: -7.2, y: 2.8, width: 3.8, target: 'transporters' },
  { label: 'Maquinaria de fusion', x: 7.2, y: 4.2, width: 5.0, target: 'fusion' },
  { label: 'Reguladores perifericos', x: 7.0, y: -1.4, width: 5.4, target: 'regulators' },
  { label: 'Contenido vesicular', x: 6.6, y: -4.8, width: 4.6, target: 'cargo' }
];

function createCalloutLine({ THREE, points, color = 0x7f8ea7 }) {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  return new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.74 })
  );
}

function registerVesicleParts(phase, vesicle) {
  const parts = vesicle.userData.parts || {};
  (parts.membrane || []).forEach((part) => phase.registerLayer('membrane', 'Membrana', '#d9dfe7', part));
  (parts.transporters || []).forEach((part) => phase.registerLayer('transporters', 'Transportadores', '#7fa8df', part));
  (parts.fusion || []).forEach((part) => phase.registerLayer('fusion', 'Fusion', '#d86060', part));
  (parts.regulators || []).forEach((part) => phase.registerLayer('regulators', 'Reguladores', '#b596de', part));
  (parts.cargo || []).forEach((part) => phase.registerLayer('cargo', 'Contenido', '#b29b64', part));
}

function createLegend({ THREE, renderKit, items, x = 0, y = 0 }) {
  const group = new THREE.Group();
  group.position.set(x, y, 0);

  items.forEach((item, index) => {
    const row = new THREE.Group();
    row.position.set(0, -index * 0.64, 0);

    const swatch = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.22, 0.04),
      new THREE.MeshBasicMaterial({ color: item.color, transparent: true, opacity: 0.86, depthWrite: false })
    );
    swatch.position.x = -1.48;
    row.add(swatch);

    const label = renderKit.createLabelSprite(item.label, 0x617998, item.width || 2.8);
    label.position.x = 0.22;
    row.add(label);
    group.add(row);
  });

  return group;
}

function addProteinCallouts({ THREE, renderKit, group, labelGroup, vesicle, callouts }) {
  group.updateMatrixWorld(true);
  const proteinRefs = vesicle.userData.proteinRefs || {};

  callouts.forEach((callout) => {
    const ref = proteinRefs[callout.key];
    if (!ref) return;

    const anchorWorld = new THREE.Vector3();
    ref.getWorldPosition(anchorWorld);
    const anchor = group.worldToLocal(anchorWorld.clone());
    const labelPosition = new THREE.Vector3(callout.x, callout.y, 0.2);
    const elbow = new THREE.Vector3(
      callout.x < 0 ? callout.x + 1.08 : callout.x - 1.08,
      callout.y,
      0.2
    );

    labelGroup.add(createCalloutLine({ THREE, points: [anchor, elbow, labelPosition] }));
    const sprite = renderKit.createLabelSprite(ref.userData.proteinLabel || callout.key, 0x5c7190, callout.width);
    sprite.position.copy(labelPosition);
    labelGroup.add(sprite);
  });
}

function addCategoryCallouts({ THREE, renderKit, group, labelGroup, vesicle, callouts }) {
  const parts = vesicle.userData.parts || {};

  callouts.forEach((callout) => {
    const targetParts = parts[callout.target] || [];
    if (!targetParts.length) return;

    const anchor = new THREE.Vector3();
    const points = targetParts.map((part) => {
      const world = new THREE.Vector3();
      part.getWorldPosition(world);
      return group.worldToLocal(world);
    });

    points.forEach((point) => anchor.add(point));
    anchor.multiplyScalar(1 / points.length);

    const labelPosition = new THREE.Vector3(callout.x, callout.y, 0.2);
    const elbow = new THREE.Vector3(
      callout.x < 0 ? callout.x + 1.28 : callout.x - 1.28,
      callout.y,
      0.2
    );

    labelGroup.add(createCalloutLine({ THREE, points: [anchor, elbow, labelPosition] }));
    const sprite = renderKit.createLabelSprite(callout.label, 0x5c7190, callout.width);
    sprite.position.copy(labelPosition);
    labelGroup.add(sprite);
  });
}

function applyVesicleDetailViewMode(fullGroup, cutGroup, mode) {
  if (mode === 'both') {
    fullGroup.position.set(-8.6, 0.0, 0);
    fullGroup.scale.setScalar(0.84);
    cutGroup.position.set(8.6, 0.0, 0);
    cutGroup.scale.setScalar(0.84);
  } else if (mode === 'cut') {
    cutGroup.position.set(0.6, 0.0, 0);
    cutGroup.scale.setScalar(1.0);
  } else {
    fullGroup.position.set(0.6, 0.0, 0);
    fullGroup.scale.setScalar(0.98);
  }
}

function spinMotors(vesicle, time, speed = 1) {
  const motors = vesicle?.userData?.motors || [];
  motors.forEach((motor, index) => {
    motor.rotation.y = time * (1.6 + index * 0.08) * speed;
    motor.rotation.x = Math.sin(time * 0.42 + index * 0.6) * 0.08;
  });
}

export function buildVesicleDetailPanel(context) {
  const {
    THREE,
    geometries,
    renderKit,
    x = 0,
    y = 0,
    z = 0,
    showLabels = true,
    viewMode = 'full'
  } = context;
  const phase = createPhaseScene({ THREE, id: 'vesicle-detail', x, y, z });
  const { group } = phase;

  group.add(createSoftBackdrop({ THREE, width: 38, height: 18, opacity: 0.12 }));

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group, text: 'Vesicula sinaptica densa', x: 0, y: 8.12, width: 10.2 });
  }

  const fullGroup = new THREE.Group();
  const cutGroup = new THREE.Group();

  const fullDisplay = new THREE.Group();
  fullGroup.add(fullDisplay);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group: fullGroup, text: 'Superficie molecular', x: -0.2, y: 6.92, width: 7.2, color: 0x6f87aa });
    addPanelLabel({ THREE, renderKit, group: fullGroup, text: 'Uso en escena', x: 8.2, y: -5.8, width: 3.8, color: 0x5f7696 });
  }

  const detailedVesicle = createVesicle({ THREE, geometries, renderKit, mode: 'full', variant: 'detailed' });
  detailedVesicle.scale.setScalar(2.48);
  detailedVesicle.rotation.x = -0.16;
  detailedVesicle.rotation.y = 0.52;
  detailedVesicle.position.set(-0.6, -0.16, 0);
  fullDisplay.add(detailedVesicle);
  registerVesicleParts(phase, detailedVesicle);

  if (showLabels) {
    const fullLegend = createLegend({
      THREE,
      renderKit,
      items: [
        { label: 'Membrana', color: 0xd9dfe7, width: 2.2 },
        { label: 'Transportadores', color: 0x7fa8df, width: 3.2 },
        { label: 'Fusion', color: 0xd86060, width: 1.9 },
        { label: 'Reguladores', color: 0xb596de, width: 2.6 },
        { label: 'Contenido', color: 0xb29b64, width: 2.2 }
      ],
      x: -11.2,
      y: -4.6
    });
    fullGroup.add(fullLegend);
    phase.registerLayer('labels', 'Etiquetas', '#8fa5c7', fullLegend);

    const fullLabels = new THREE.Group();
    fullGroup.add(fullLabels);
    phase.registerLayer('labels', 'Etiquetas', '#8fa5c7', fullLabels);
    addProteinCallouts({ THREE, renderKit, group: fullGroup, labelGroup: fullLabels, vesicle: detailedVesicle, callouts: FULL_CALLOUTS });
  }

  const cutDisplay = new THREE.Group();
  cutGroup.add(cutDisplay);

  if (showLabels) {
    addPanelLabel({ THREE, renderKit, group: cutGroup, text: 'Corte coronal', x: -0.2, y: 6.92, width: 5.6, color: 0x6f87aa });
    addPanelLabel({ THREE, renderKit, group: cutGroup, text: 'Modelo simplificado', x: 8.0, y: -5.86, width: 4.2, color: 0x5f7696 });
  }

  const cutBackdrop = new THREE.Mesh(
    new THREE.BoxGeometry(9.6, 10.6, 0.06),
    new THREE.MeshBasicMaterial({ color: 0xe6edf5, transparent: true, opacity: 0.18, depthWrite: false })
  );
  cutBackdrop.position.set(-0.6, -0.2, -0.8);
  cutDisplay.add(cutBackdrop);

  const cutDetailed = createVesicle({ THREE, geometries, renderKit, mode: 'cut', variant: 'detailed' });
  cutDetailed.scale.setScalar(3.14);
  cutDetailed.rotation.y = 0.24;
  cutDetailed.position.set(-0.2, -0.28, 0.0);
  cutDisplay.add(cutDetailed);
  registerVesicleParts(phase, cutDetailed);

  if (showLabels) {
    const cutLegend = createLegend({
      THREE,
      renderKit,
      items: [
        { label: 'Bicapa', color: 0xd9dfe7, width: 1.8 },
        { label: 'Carga vesicular', color: 0xb29b64, width: 3.2 },
        { label: 'Proteinas de fusion', color: 0xd86060, width: 4.2 }
      ],
      x: -10.8,
      y: -4.7
    });
    cutGroup.add(cutLegend);
    phase.registerLayer('labels', 'Etiquetas', '#8fa5c7', cutLegend);

    const cutLabels = new THREE.Group();
    cutGroup.add(cutLabels);
    phase.registerLayer('labels', 'Etiquetas', '#8fa5c7', cutLabels);
    addCategoryCallouts({ THREE, renderKit, group: cutGroup, labelGroup: cutLabels, vesicle: cutDetailed, callouts: CUT_CALLOUTS });
  }

  group.add(fullGroup, cutGroup);
  phase.defineViews({ full: fullGroup, cut: cutGroup });
  phase.setViewMode((mode) => applyVesicleDetailViewMode(fullGroup, cutGroup, mode));
  applyVesicleDetailViewMode(fullGroup, cutGroup, viewMode);

  phase.addAnimation((time) => {
    detailedVesicle.rotation.y = 0.52 + Math.sin(time * 0.34) * 0.16;
    detailedVesicle.rotation.x = -0.16 + Math.cos(time * 0.28) * 0.06;
    cutDetailed.rotation.y = 0.24 + Math.sin(time * 0.42) * 0.12;
    spinMotors(detailedVesicle, time, 1.0);
    spinMotors(cutDetailed, time, 0.9);
  });

  return phase;
}
