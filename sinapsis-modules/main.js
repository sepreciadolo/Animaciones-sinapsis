import {
  CAMERA_PRESETS,
  MODULE_LAYOUT,
  PHASE_ITEMS,
  SCENE_COLORS,
  UI_DEFAULTS,
  UI_LAYER_ITEMS
} from './core/constants.js';
import { getElementManifestEntry } from './data/elements-manifest.js';
import { clamp, easeInOut, easeOut } from './core/helpers.js';
import { createGeometryLibrary } from './core/geometries.js';
import { createRenderKit } from './core/render-kit.js';
import { createSceneAtmosphere } from './elements/background.js';
import { buildSynapseModule } from './assemblies/module-assembly.js';
import {
  buildVesicleDetailPanel,
  buildActiveZoneArchitecturePanel,
  buildActiveZoneCyclePanel,
  buildCleftVariantsPanel,
  buildEndocytosisPanel,
  buildLLPSClusterPanel,
  buildPostsynapticDensityPanel,
  buildPostsynapticMechanismsPanel,
} from './future-phases/index.js';
import {
  applyPositionPrecision,
  applyRotationPrecision,
  clampWithLimits,
  normalizePrecisionState
} from '../engine/transforms/snapSystem.js';
import {
  beginIsolationSnapshot,
  applyIsolationVisibility,
  restoreIsolationVisibility
} from '../engine/transforms/selectionIsolation.js';
import {
  buildDuplicateInstanceId,
  buildDuplicateOffset
} from '../engine/transforms/transformController.js';
import {
  centerCameraOnSelection,
  frameSelectionBounds
} from '../engine/camera/focusSelection.js';

const THREE = window.THREE;

const BIOLOGICAL_STAGES = {
  calciumRise: [0.0, 0.42],
  calciumFall: [0.42, 0.95],
  docking: [0.14, 0.92],
  priming: [0.22, 0.92],
  fusion: [0.82, 1.32],
  release: [0.62, 2.1],
  receptors: [1.22, 1.9],
  receptorDecay: [1.9, 2.8],
  scaffold: [0.16, 1.18]
};

const FUTURE_PHASE_BUILDERS = {
  'vesicle-detail': buildVesicleDetailPanel,
  endocytosis: buildEndocytosisPanel,
  'active-zone-cycle': buildActiveZoneCyclePanel,
  'active-zone-architecture': buildActiveZoneArchitecturePanel,
  'llps-cluster': buildLLPSClusterPanel,
  'cleft-variants': buildCleftVariantsPanel,
  'postsynaptic-mechanisms': buildPostsynapticMechanismsPanel,
  'postsynaptic-density': buildPostsynapticDensityPanel
};

const FUTURE_PHASE_CAMERAS = {
  'vesicle-detail': { targetY: 0.15, radius: 21, phi: 0.16 },
  endocytosis: { targetY: 0.35, radius: 37, phi: 0.08 },
  'active-zone-cycle': { targetY: 0.2, radius: 24, phi: 0.18 },
  'active-zone-architecture': { targetY: 0.1, radius: 30, phi: 0.16 },
  'llps-cluster': { targetY: 0.6, radius: 28, phi: 0.18 },
  'cleft-variants': { targetY: 0.1, radius: 30, phi: 0.14 },
  'postsynaptic-mechanisms': { targetY: 0.0, radius: 27, phi: 0.14 },
  'postsynaptic-density': { targetY: 0.0, radius: 28, phi: 0.16 }
};

const PHASE_META = Object.fromEntries(PHASE_ITEMS.map((item) => [item.key, item]));

const VIEW_LABELS = {
  full: 'Completa',
  cut: 'Corte coronal',
  both: 'Ambas'
};

const LAYER_CATEGORY_LABELS = {
  base: 'Base estructural',
  vesicle: 'Vesicula y trafico',
  presynaptic: 'Presinapsis',
  receptors: 'Receptores',
  scaffolds: 'Andamiaje',
  adhesion: 'Hendidura y adhesion',
  cell: 'Celula y plasticidad',
  other: 'Otros elementos'
};

const PHASE_GROUP_ORDER = ['Base sinaptica', 'Reciclaje presinaptico', 'Postsinapsis'];

const dom = {
  wrap: document.getElementById('canvas-wrap'),
  sidebar: document.getElementById('sidebar'),
  sidebarToggle: document.getElementById('sidebar-toggle'),
  error: document.getElementById('error'),
  legend: document.getElementById('legend'),
  phaseGrid: document.getElementById('phase-grid'),
  layerGrid: document.getElementById('layer-grid'),
  lightSlider: document.getElementById('light-slider'),
  lightValue: document.getElementById('light-value'),
  ambientSlider: document.getElementById('ambient-slider'),
  ambientValue: document.getElementById('ambient-value'),
  speedSlider: document.getElementById('speed-slider'),
  speedValue: document.getElementById('speed-value'),
  labelSlider: document.getElementById('label-slider'),
  labelValue: document.getElementById('label-value'),
  btnToggleAllLayers: document.getElementById('btn-toggle-all-layers'),
  btnVesicleSchematic: document.getElementById('btn-vesicle-schematic'),
  btnVesicleMolecular: document.getElementById('btn-vesicle-molecular'),
  btnToggleLabels: document.getElementById('btn-toggle-labels'),
  btnFire: document.getElementById('btn-fire'),
  btnReset: document.getElementById('btn-reset'),
  btnBoth: document.getElementById('btn-both'),
  btnCut: document.getElementById('btn-cut'),
  btnFull: document.getElementById('btn-full'),
  modelSection: document.getElementById('model-section'),
  viewSection: document.getElementById('view-section'),
  layerSection: document.getElementById('layer-section'),
  referenceSection: document.getElementById('reference-section'),
  statusGroup: document.getElementById('status-group'),
  statusPhase: document.getElementById('status-phase'),
  statusCopy: document.getElementById('status-copy'),
  statusBadge: document.getElementById('status-badge'),
  statusView: document.getElementById('status-view'),
  statusModel: document.getElementById('status-model'),
  statusLayers: document.getElementById('status-layers'),
  layersMeta: document.getElementById('layers-meta')
};

const phaseKeys = new Set(PHASE_ITEMS.map((item) => item.key));
phaseKeys.add('nanocolumn');

const urlParams = new URLSearchParams(window.location.search);
const SANDBOX_CHANNEL = 'sinapsis-sandbox';
const isEmbeddedMode = urlParams.get('embed') === '1';
const initialPhase = phaseKeys.has(urlParams.get('phase')) ? urlParams.get('phase') : 'nanocolumn';
const initialVesicleModel = urlParams.get('vesicle') === 'molecular' ? 'molecular' : 'schematic';
const initialView = ['full', 'cut', 'both'].includes(urlParams.get('view')) ? urlParams.get('view') : 'full';

const viewButtons = {
  both: dom.btnBoth,
  cut: dom.btnCut,
  full: dom.btnFull
};

const state = {
  activePhase: initialPhase,
  viewMode: initialView,
  currentPreset: 'overview',
  firing: false,
  fireTime: 0,
  phaseTime: 0,
  phasePlaying: false,
  collapsed: false,
  lightLevel: UI_DEFAULTS.exposure,
  ambientLevel: UI_DEFAULTS.ambient,
  animationSpeed: 1,
  labelScale: 1,
  showLabels: false,
  showGuides: false,
  vesicleModel: initialVesicleModel,
  lightRig: null,
  modules: [],
  phaseAnimations: [],
  phaseViewGroups: null,
  phaseViewHandler: null,
  wobblers: [],
  activeLayerItems: UI_LAYER_ITEMS,
  phaseLayerRegistry: {},
  phaseObjectRegistry: {},
  layerVisibilityByPhase: {
    nanocolumn: Object.fromEntries(UI_LAYER_ITEMS.map((item) => [item.key, true]))
  },
  layerOffsetsByPhase: {
    nanocolumn: Object.fromEntries(UI_LAYER_ITEMS.map((item) => [item.key, { x: 0, y: 0, z: 0 }]))
  },
  objectOffsetsByPhase: {
    nanocolumn: {}
  },
  objectRotationsByPhase: {
    nanocolumn: {}
  },
  objectScalesByPhase: {
    nanocolumn: {}
  },
  objectVisibilityByPhase: {
    nanocolumn: {}
  },
  objectLockedByPhase: {
    nanocolumn: {}
  },
  syntheticObjectIdsByPhase: {
    nanocolumn: []
  },
  phaseObjectCounters: {
    nanocolumn: 0
  },
  sandboxMoveMode: {
    enabled: false,
    mode: 'layer',
    layerKey: null,
    objectId: null
  },
  transformPrecision: normalizePrecisionState(),
  sandboxIsolation: {
    active: false,
    objectVisibility: {}
  },
  didactic: {
    clips: [],
    activeClipId: null,
    playback: {
      status: 'idle',
      clipId: null,
      currentTimeMs: 0,
      currentStepIndex: 0
    },
    cameraTransition: null,
    lastBroadcastMs: 0,
    emphasis: {
      targetId: null,
      color: '#ffd166',
      intensity: 0
    }
  },
  sceneHydrationReport: {
    warnings: [],
    appliedCount: 0,
    skippedCount: 0,
    timestamp: 0
  },
  selectedObjectOutline: null,
  selectedPivot: null,
  performance: {
    fpsNow: 0,
    fpsAvg: 0,
    fpsMin: 0,
    fpsMax: 0,
    frameTimeMs: 0,
    sampleSize: 0
  }
};

const orbit = {
  theta: 0,
  phi: 0.42,
  radius: CAMERA_PRESETS.overview.radiusBoth,
  target: null,
  dragging: false,
  mode: 'orbit',
  lastX: 0,
  lastY: 0
};

const interaction = {
  raycaster: null,
  pointer: null,
  dragPlane: null,
  dragAnchorWorld: null,
  dragTargetParent: null,
  dragTargetObjectId: null,
  dragTargetLayerKey: null,
  dragStartObjectOffset: null,
  dragStartLayerOffset: null
};

const CURSOR_DRAG_SMOOTHING = 0.32;
const FPS_SAMPLE_WINDOW = 120;
let interactionNoticeCooldownUntil = 0;
let interactionNoticeTimer = null;

const fpsSamples = [];

let scene;
let camera;
let renderer;
let clock;
let root;
let geometries;
let renderKit;
let sandboxBridgeReady = false;
let sandboxSnapshotQueued = false;
let sandboxSnapshotReason = 'sync';

boot();

function boot() {
  buildPhaseControls();
  setActiveLayerItems(UI_LAYER_ITEMS);
  syncVesicleModelButtons();
  syncLabelButton();
  setAnimationSpeed(state.animationSpeed);
  setLabelScale(state.labelScale);
  updateStatusCard();

  if (!THREE) {
    showError('Three.js no pudo cargarse.');
    return;
  }

  orbit.target = new THREE.Vector3(0, CAMERA_PRESETS.overview.y, 0);

  try {
    initScene();
    bindUI();
    applyEmbeddedLayout();
    setupSandboxBridge();
    queueSandboxSnapshot('boot');
    renderer.setAnimationLoop(renderFrame);
  } catch (error) {
    console.error(error);
    showError('La escena 3D encontro un error al iniciar.');
  }
}

function getPhaseMeta(phaseKey = state.activePhase) {
  return PHASE_META[phaseKey] || PHASE_META.nanocolumn;
}

function phaseNote(text, maxLength = 56) {
  if (!text) return '';
  return text.length > maxLength ? `${text.slice(0, maxLength - 1).trim()}...` : text;
}

function buildPhaseControls() {
  const groups = new Map();
  PHASE_GROUP_ORDER.forEach((group) => groups.set(group, []));
  PHASE_ITEMS.forEach((item) => {
    const bucket = groups.get(item.group) || [];
    bucket.push(item);
    groups.set(item.group, bucket);
  });

  dom.phaseGrid.innerHTML = Array.from(groups.entries())
    .filter(([, items]) => items.length)
    .map(([group, items]) => `
      <div class="phase-group">
        <div class="phase-group-title">
          <span class="phase-group-label">${group}</span>
          <span class="phase-group-line"></span>
        </div>
        <div class="phase-group-grid">
          ${items.map((item) => `
            <button class="phase${item.key === state.activePhase ? ' active' : ''}" data-phase="${item.key}" title="${item.description || item.label}">
              <span class="phase-label">${item.label}</span>
              <span class="phase-note">${phaseNote(item.description || '')}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `)
    .join('');
}

function detectLayerCategory(item) {
  if (item.category) return item.category;
  const manifestEntry = getElementManifestEntry(item.key);
  if (manifestEntry?.category) return manifestEntry.category;
  const key = String(item.key || '').toLowerCase();
  if (key.includes('membrane') || key.includes('guide') || key.includes('background')) return 'base';
  if (key.includes('vesicle') || key.includes('glutamate') || key.includes('clathrin') || key.includes('dynamin') || key.includes('synapsin') || key.includes('rab') || key.includes('vglut') || key.includes('vatpase')) return 'vesicle';
  if (['bassoon', 'piccolo', 'elks', 'liprinalpha', 'rim', 'rimbp', 'munc13', 'cav', 'fusionmachinery', 'lar', 'syntaxin1'].includes(key)) return 'presynaptic';
  if (key.includes('ampa') || key.includes('nmda') || key.includes('gabaa') || key.includes('glyr') || key.includes('receptor') || key.includes('tarp') || key.includes('glud')) return 'receptors';
  if (key.includes('psd') || key.includes('gkap') || key.includes('shank') || key.includes('homer') || key.includes('camkii') || key.includes('gephyrin') || key.includes('collybistin') || key.includes('dystrophin') || key.includes('syngap') || key.includes('sscam')) return 'scaffolds';
  if (key.includes('neurexin') || key.includes('neuroligin') || key.includes('lrrtm') || key.includes('cbln')) return 'adhesion';
  if (key.includes('neuron') || key.includes('spine') || key.includes('dendrite') || key.includes('actin') || key.includes('mrna') || key.includes('ribosome') || key.includes('arc')) return 'cell';
  return 'other';
}

function groupLayerItems(items) {
  const grouped = new Map();
  items.forEach((item) => {
    const category = detectLayerCategory(item);
    const bucket = grouped.get(category) || [];
    bucket.push(item);
    grouped.set(category, bucket);
  });
  return grouped;
}

function buildLegend(items = state.activeLayerItems) {
  dom.legend.innerHTML = items
    .map((item) => `<div class="legend-item"><span class="swatch" style="background:${item.color}"></span>${item.label}</div>`)
    .join('');
}

function buildLayerControls(items = state.activeLayerItems) {
  const grouped = groupLayerItems(items);
  const order = Object.keys(LAYER_CATEGORY_LABELS);
  dom.layerGrid.innerHTML = order
    .filter((category) => grouped.get(category)?.length)
    .map((category) => `
      <div class="layer-group">
        <div class="layer-group-title">
          <span class="layer-group-label">${LAYER_CATEGORY_LABELS[category]}</span>
          <span class="layer-group-line"></span>
        </div>
        <div class="layer-group-grid">
          ${grouped.get(category).map((item) => `
            <button class="layer-toggle${isLayerVisible(item.key) ? ' active' : ''}" data-layer="${item.key}">
              <span class="layer-dot" style="background:${item.color}"></span>
              <span>${item.label}</span>
            </button>
          `).join('')}
        </div>
      </div>
    `)
    .join('');
}

function setActiveLayerItems(items) {
  state.activeLayerItems = items;
  ensurePhaseVisibility(state.activePhase, items);
  ensurePhaseOffsets(state.activePhase, items);
  ensurePhaseObjectOffsets(state.activePhase);
  ensurePhaseObjectRotations(state.activePhase);
  ensurePhaseObjectScales(state.activePhase);
  ensurePhaseObjectVisibility(state.activePhase);
  ensurePhaseObjectLocks(state.activePhase);
  ensurePhaseSyntheticIds(state.activePhase);
  buildLayerControls(items);
  buildLegend(items);
  const hasLayers = items.length > 0;
  dom.layerSection.classList.toggle('hidden', !hasLayers);
  dom.referenceSection.classList.toggle('hidden', !hasLayers);
  syncToggleAllButton();
  updateStatusCard();
}

function ensurePhaseVisibility(phaseKey, items) {
  if (!state.layerVisibilityByPhase[phaseKey]) {
    state.layerVisibilityByPhase[phaseKey] = Object.fromEntries(items.map((item) => [item.key, true]));
    return;
  }

  items.forEach((item) => {
    if (state.layerVisibilityByPhase[phaseKey][item.key] === undefined) {
      state.layerVisibilityByPhase[phaseKey][item.key] = true;
    }
  });
}

function ensurePhaseOffsets(phaseKey, items) {
  if (!state.layerOffsetsByPhase[phaseKey]) {
    state.layerOffsetsByPhase[phaseKey] = Object.fromEntries(
      items.map((item) => [item.key, { x: 0, y: 0, z: 0 }])
    );
    return;
  }

  items.forEach((item) => {
    if (!state.layerOffsetsByPhase[phaseKey][item.key]) {
      state.layerOffsetsByPhase[phaseKey][item.key] = { x: 0, y: 0, z: 0 };
    }
  });
}

function ensurePhaseObjectOffsets(phaseKey) {
  if (!state.objectOffsetsByPhase[phaseKey]) {
    state.objectOffsetsByPhase[phaseKey] = {};
  }
}

function ensurePhaseObjectRotations(phaseKey) {
  if (!state.objectRotationsByPhase[phaseKey]) {
    state.objectRotationsByPhase[phaseKey] = {};
  }
}

function ensurePhaseObjectScales(phaseKey) {
  if (!state.objectScalesByPhase[phaseKey]) {
    state.objectScalesByPhase[phaseKey] = {};
  }
}

function ensurePhaseObjectVisibility(phaseKey) {
  if (!state.objectVisibilityByPhase[phaseKey]) {
    state.objectVisibilityByPhase[phaseKey] = {};
  }
}

function ensurePhaseObjectLocks(phaseKey) {
  if (!state.objectLockedByPhase[phaseKey]) {
    state.objectLockedByPhase[phaseKey] = {};
  }
}

function ensurePhaseSyntheticIds(phaseKey) {
  if (!Array.isArray(state.syntheticObjectIdsByPhase[phaseKey])) {
    state.syntheticObjectIdsByPhase[phaseKey] = [];
  }
}

function ensurePhaseObjectCounter(phaseKey) {
  if (state.phaseObjectCounters[phaseKey] === undefined) {
    state.phaseObjectCounters[phaseKey] = 0;
  }
}

function getLayerLabelByKey(key) {
  return state.activeLayerItems.find((item) => item.key === key)?.label || key;
}

function registerSandboxObject(object3d, layerKey, options = {}) {
  if (!object3d.userData.sandboxObjectId) {
    ensurePhaseObjectCounter(state.activePhase);
    state.phaseObjectCounters[state.activePhase] += 1;
    object3d.userData.sandboxObjectId = `${state.activePhase}-obj-${state.phaseObjectCounters[state.activePhase]}`;
    object3d.userData.sandboxObjectIndex = state.phaseObjectCounters[state.activePhase];
  }

  const objectId = object3d.userData.sandboxObjectId;
  object3d.userData.layerKey = layerKey;
  object3d.userData.sandboxDisplayName = `${getLayerLabelByKey(layerKey)} #${object3d.userData.sandboxObjectIndex}`;
  if (!object3d.userData.sandboxSourceObjectId) {
    object3d.userData.sandboxSourceObjectId = options.sourceObjectId || objectId;
  }
  if (typeof options.assetId === 'string' && options.assetId.trim()) {
    object3d.userData.sandboxAssetId = options.assetId.trim();
  }
  if (options.isSynthetic === true) {
    object3d.userData.sandboxSynthetic = true;
  }

  state.phaseObjectRegistry[objectId] = object3d;
  ensurePhaseObjectOffsets(state.activePhase);
  ensurePhaseObjectRotations(state.activePhase);
  ensurePhaseObjectScales(state.activePhase);
  ensurePhaseObjectVisibility(state.activePhase);
  ensurePhaseObjectLocks(state.activePhase);

  if (!state.objectOffsetsByPhase[state.activePhase][objectId]) {
    state.objectOffsetsByPhase[state.activePhase][objectId] = { x: 0, y: 0, z: 0 };
  }
  if (!state.objectRotationsByPhase[state.activePhase][objectId]) {
    state.objectRotationsByPhase[state.activePhase][objectId] = { x: 0, y: 0, z: 0 };
  }
  if (!state.objectScalesByPhase[state.activePhase][objectId]) {
    state.objectScalesByPhase[state.activePhase][objectId] = { x: 1, y: 1, z: 1 };
  }
  if (state.objectVisibilityByPhase[state.activePhase][objectId] === undefined) {
    state.objectVisibilityByPhase[state.activePhase][objectId] = true;
  }
  if (state.objectLockedByPhase[state.activePhase][objectId] === undefined) {
    state.objectLockedByPhase[state.activePhase][objectId] = false;
  }

  return objectId;
}

function clearSelectedObjectOutline() {
  if (!state.selectedObjectOutline || !scene) return;
  scene.remove(state.selectedObjectOutline);
  if (state.selectedObjectOutline.geometry) {
    state.selectedObjectOutline.geometry.dispose?.();
  }
  if (state.selectedObjectOutline.material) {
    if (Array.isArray(state.selectedObjectOutline.material)) {
      state.selectedObjectOutline.material.forEach((material) => material.dispose?.());
    } else {
      state.selectedObjectOutline.material.dispose?.();
    }
  }
  state.selectedObjectOutline = null;
}

function clearSelectedPivot() {
  if (!state.selectedPivot || !scene) return;
  scene.remove(state.selectedPivot);
  state.selectedPivot.traverse((item) => {
    if (item.geometry) item.geometry.dispose?.();
    if (!item.material) return;
    if (Array.isArray(item.material)) {
      item.material.forEach((material) => material.dispose?.());
    } else {
      item.material.dispose?.();
    }
  });
  state.selectedPivot = null;
}

function syncSelectedObjectOutline() {
  clearSelectedObjectOutline();
  const objectId = state.sandboxMoveMode.objectId;
  if (!objectId || !scene) return;
  const target = state.phaseObjectRegistry[objectId];
  if (!target) return;

  const outline = new THREE.BoxHelper(target, 0x5cf0d0);
  outline.renderOrder = 998;
  if (outline.material) {
    outline.material.depthTest = false;
    outline.material.transparent = true;
    outline.material.opacity = 0.88;
    outline.material.toneMapped = false;
  }
  scene.add(outline);
  state.selectedObjectOutline = outline;
}

function syncSelectedPivot() {
  clearSelectedPivot();
  const objectId = state.sandboxMoveMode.objectId;
  if (!objectId || !scene) return;
  const target = state.phaseObjectRegistry[objectId];
  if (!target) return;

  const pivot = new THREE.Group();
  const axisLength = 1.2;
  const axisRadius = 0.025;
  const centerMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.94,
    toneMapped: false,
    depthTest: false,
    depthWrite: false
  });
  const xMaterial = new THREE.MeshBasicMaterial({
    color: 0xff7a7a,
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
    depthTest: false,
    depthWrite: false
  });
  const yMaterial = new THREE.MeshBasicMaterial({
    color: 0x7bf59d,
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
    depthTest: false,
    depthWrite: false
  });
  const zMaterial = new THREE.MeshBasicMaterial({
    color: 0x73cfff,
    transparent: true,
    opacity: 0.92,
    toneMapped: false,
    depthTest: false,
    depthWrite: false
  });
  const centerSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 12, 12),
    centerMaterial
  );
  pivot.add(centerSphere);

  const xAxis = new THREE.Mesh(
    new THREE.CylinderGeometry(axisRadius, axisRadius, axisLength, 10),
    xMaterial
  );
  xAxis.rotation.z = Math.PI / 2;
  pivot.add(xAxis);

  const yAxis = new THREE.Mesh(
    new THREE.CylinderGeometry(axisRadius, axisRadius, axisLength, 10),
    yMaterial
  );
  pivot.add(yAxis);

  const zAxis = new THREE.Mesh(
    new THREE.CylinderGeometry(axisRadius, axisRadius, axisLength, 10),
    zMaterial
  );
  zAxis.rotation.x = Math.PI / 2;
  pivot.add(zAxis);

  const centerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.12, 0.012, 8, 24),
    centerMaterial
  );
  centerRing.rotation.x = Math.PI / 2;
  pivot.add(centerRing);

  pivot.renderOrder = 999;
  pivot.userData.materials = {
    center: centerMaterial,
    x: xMaterial,
    y: yMaterial,
    z: zMaterial
  };
  pivot.traverse((item) => {
    item.frustumCulled = false;
    item.renderOrder = 999;
  });
  scene.add(pivot);
  state.selectedPivot = pivot;
}

function setSelectedSandboxObject(objectId, reason = 'object-select') {
  const nextObjectId = objectId && state.phaseObjectRegistry[objectId] ? objectId : null;
  const changed = state.sandboxMoveMode.objectId !== nextObjectId;
  state.sandboxMoveMode.objectId = nextObjectId;
  if (!changed) return;
  syncSelectedObjectOutline();
  syncSelectedPivot();
  queueSandboxSnapshot(reason);
}

function getLayerOffset(key) {
  const offset = state.layerOffsetsByPhase[state.activePhase]?.[key];
  return {
    x: Number(offset?.x || 0),
    y: Number(offset?.y || 0),
    z: Number(offset?.z || 0)
  };
}

function getObjectOffset(objectId) {
  const offset = state.objectOffsetsByPhase[state.activePhase]?.[objectId];
  return {
    x: Number(offset?.x || 0),
    y: Number(offset?.y || 0),
    z: Number(offset?.z || 0)
  };
}

function getObjectRotation(objectId) {
  const rotation = state.objectRotationsByPhase[state.activePhase]?.[objectId];
  return {
    x: Number(rotation?.x || 0),
    y: Number(rotation?.y || 0),
    z: Number(rotation?.z || 0)
  };
}

function getObjectScale(objectId) {
  const scale = state.objectScalesByPhase[state.activePhase]?.[objectId];
  return {
    x: Number(scale?.x || 1),
    y: Number(scale?.y || 1),
    z: Number(scale?.z || 1)
  };
}

function isObjectVisible(objectId) {
  return state.objectVisibilityByPhase[state.activePhase]?.[objectId] !== false;
}

function isObjectLocked(objectId) {
  return state.objectLockedByPhase[state.activePhase]?.[objectId] === true;
}

function buildObjectCommandFailureMessage(objectId, actionLabel = 'editarla') {
  if (objectId && state.phaseObjectRegistry[objectId] && isObjectLocked(objectId)) {
    return `La molecula esta bloqueada (Freeze). Desbloqueala para ${actionLabel}.`;
  }
  return 'La molecula no esta disponible en esta fase.';
}

function getObjectSourceId(objectId) {
  const object3d = state.phaseObjectRegistry[objectId];
  if (!object3d) return objectId;
  const sourceId = object3d.userData?.sandboxSourceObjectId;
  return sourceId || objectId;
}

function normalizeDidacticCameraKeyframe(input = {}) {
  return {
    timeMs: Math.max(0, Math.round(Number(input?.timeMs || 0))),
    target: {
      x: Number(input?.target?.x || 0),
      y: Number(input?.target?.y || 0),
      z: Number(input?.target?.z || 0)
    },
    radius: Math.max(1, Number(input?.radius || 18)),
    theta: Number(input?.theta || 0),
    phi: Number.isFinite(Number(input?.phi)) ? Number(input?.phi) : 0.24,
    transitionMs: Math.max(0, Math.round(Number(input?.transitionMs || 800)))
  };
}

function normalizeDidacticVisibilityKeyframe(input = {}) {
  return {
    timeMs: Math.max(0, Math.round(Number(input?.timeMs || 0))),
    targetType: input?.targetType === 'object' ? 'object' : 'layer',
    targetId: String(input?.targetId || '').trim(),
    visible: input?.visible !== false
  };
}

function normalizeDidacticEmphasisKeyframe(input = {}) {
  return {
    timeMs: Math.max(0, Math.round(Number(input?.timeMs || 0))),
    targetId: String(input?.targetId || '').trim(),
    color: typeof input?.color === 'string' && input.color.trim() ? input.color : '#ffd166',
    intensity: clamp(Number(input?.intensity || 1), 0.1, 2)
  };
}

function normalizeDidacticStep(input = {}, index = 0) {
  return {
    stepId: String(input?.stepId || '').trim() || `step-${index + 1}`,
    title: typeof input?.title === 'string' && input.title.trim() ? input.title : `Paso ${index + 1}`,
    note: typeof input?.note === 'string' ? input.note : '',
    durationMs: Math.max(200, Math.round(Number(input?.durationMs || 1600))),
    camera: input?.camera ? normalizeDidacticCameraKeyframe(input.camera) : null,
    visibility: Array.isArray(input?.visibility) ? input.visibility.map((item) => normalizeDidacticVisibilityKeyframe(item)).filter((item) => item.targetId) : [],
    emphasis: input?.emphasis ? normalizeDidacticEmphasisKeyframe(input.emphasis) : null
  };
}

function normalizeDidacticTrack(track = {}, index = 0) {
  const type = track?.type === 'visibility' || track?.type === 'emphasis' ? track.type : 'camera';
  return {
    trackId: String(track?.trackId || '').trim() || `track-${index + 1}`,
    type,
    cameraKeyframes: Array.isArray(track?.cameraKeyframes) ? track.cameraKeyframes.map((item) => normalizeDidacticCameraKeyframe(item)) : [],
    visibilityKeyframes: Array.isArray(track?.visibilityKeyframes) ? track.visibilityKeyframes.map((item) => normalizeDidacticVisibilityKeyframe(item)).filter((item) => item.targetId) : [],
    emphasisKeyframes: Array.isArray(track?.emphasisKeyframes) ? track.emphasisKeyframes.map((item) => normalizeDidacticEmphasisKeyframe(item)).filter((item) => item.targetId) : []
  };
}

function normalizeDidacticClip(clip = {}, index = 0) {
  const steps = Array.isArray(clip?.steps) ? clip.steps.map((step, stepIndex) => normalizeDidacticStep(step, stepIndex)) : [];
  const tracks = Array.isArray(clip?.tracks) ? clip.tracks.map((track, trackIndex) => normalizeDidacticTrack(track, trackIndex)) : [];
  const stepDuration = steps.reduce((acc, step) => acc + step.durationMs, 0);
  return {
    schemaVersion: Number(clip?.schemaVersion || 1),
    clipId: String(clip?.clipId || '').trim() || `clip-${index + 1}`,
    name: typeof clip?.name === 'string' && clip.name.trim() ? clip.name : `Clip ${index + 1}`,
    description: typeof clip?.description === 'string' ? clip.description : '',
    loop: clip?.loop === true,
    durationMs: Math.max(0, Math.round(Number(clip?.durationMs || stepDuration))),
    steps,
    tracks
  };
}

function setDidacticClips(clips = [], activeClipId = null, options = {}) {
  state.didactic.clips = Array.isArray(clips) ? clips.map((clip, index) => normalizeDidacticClip(clip, index)) : [];
  const firstId = state.didactic.clips[0]?.clipId || null;
  state.didactic.activeClipId = activeClipId && state.didactic.clips.some((clip) => clip.clipId === activeClipId)
    ? activeClipId
    : firstId;
  if (options.resetPlayback !== false) {
    state.didactic.playback = {
      status: 'idle',
      clipId: state.didactic.activeClipId,
      currentTimeMs: 0,
      currentStepIndex: 0
    };
    state.didactic.cameraTransition = null;
    state.didactic.lastBroadcastMs = 0;
  }
  if (options.sync !== false) {
    queueSandboxSnapshot('didactic-clips');
  }
}

function getDidacticClipById(clipId) {
  if (!clipId) return null;
  return state.didactic.clips.find((clip) => clip.clipId === clipId) || null;
}

function getActiveDidacticClip() {
  if (!state.didactic.activeClipId && state.didactic.clips.length) {
    state.didactic.activeClipId = state.didactic.clips[0].clipId;
  }
  return getDidacticClipById(state.didactic.activeClipId);
}

function getDidacticStepStartTime(clip, stepIndex) {
  if (!clip || stepIndex <= 0) return 0;
  return clip.steps.slice(0, stepIndex).reduce((acc, step) => acc + step.durationMs, 0);
}

function getDidacticStepIndexByTime(clip, timeMs) {
  if (!clip?.steps?.length) return 0;
  const bounded = clamp(Number(timeMs || 0), 0, Math.max(clip.durationMs, 0));
  let cursor = 0;
  for (let index = 0; index < clip.steps.length; index += 1) {
    cursor += clip.steps[index].durationMs;
    if (bounded <= cursor) return index;
  }
  return Math.max(clip.steps.length - 1, 0);
}

function setDidacticCameraInstant(keyframe) {
  if (!keyframe || !orbit?.target) return;
  orbit.target.set(
    Number(keyframe.target?.x || 0),
    Number(keyframe.target?.y || 0),
    Number(keyframe.target?.z || 0)
  );
  orbit.radius = clamp(Number(keyframe.radius || orbit.radius), 3, 84);
  orbit.theta = Number.isFinite(Number(keyframe.theta)) ? Number(keyframe.theta) : orbit.theta;
  orbit.phi = clamp(Number.isFinite(Number(keyframe.phi)) ? Number(keyframe.phi) : orbit.phi, -1.2, 1.2);
}

function beginDidacticCameraTransition(keyframe) {
  if (!keyframe || !orbit?.target) return;
  const durationMs = Math.max(0, Math.round(Number(keyframe.transitionMs || 700)));
  if (durationMs <= 0) {
    setDidacticCameraInstant(keyframe);
    state.didactic.cameraTransition = null;
    return;
  }

  state.didactic.cameraTransition = {
    elapsedMs: 0,
    durationMs,
    from: {
      target: { x: orbit.target.x, y: orbit.target.y, z: orbit.target.z },
      radius: orbit.radius,
      theta: orbit.theta,
      phi: orbit.phi
    },
    to: normalizeDidacticCameraKeyframe(keyframe)
  };
}

function updateDidacticCameraTransition(deltaMs) {
  const transition = state.didactic.cameraTransition;
  if (!transition) return;
  transition.elapsedMs += Math.max(0, Number(deltaMs || 0));
  const t = clamp(transition.elapsedMs / Math.max(1, transition.durationMs), 0, 1);
  const eased = easeInOut(t);
  orbit.target.set(
    transition.from.target.x + (transition.to.target.x - transition.from.target.x) * eased,
    transition.from.target.y + (transition.to.target.y - transition.from.target.y) * eased,
    transition.from.target.z + (transition.to.target.z - transition.from.target.z) * eased
  );
  orbit.radius = transition.from.radius + (transition.to.radius - transition.from.radius) * eased;
  orbit.theta = transition.from.theta + (transition.to.theta - transition.from.theta) * eased;
  orbit.phi = transition.from.phi + (transition.to.phi - transition.from.phi) * eased;
  if (t >= 1) {
    state.didactic.cameraTransition = null;
  }
}

function applyDidacticVisibilityKeyframe(item) {
  if (!item?.targetId) return;
  if (item.targetType === 'object') {
    setObjectVisible(item.targetId, item.visible, { sync: false });
  } else if (state.phaseLayerRegistry[item.targetId]) {
    setLayerVisibility(item.targetId, item.visible);
  }
}

function syncDidacticEmphasisVisual(timeMs = 0) {
  const emphasis = state.didactic.emphasis;
  const selectedId = state.sandboxMoveMode.objectId;
  const enabled = emphasis?.targetId && selectedId === emphasis.targetId && state.selectedObjectOutline;
  if (!enabled) return;
  const opacityWave = 0.55 + Math.sin((Number(timeMs || 0) / 1000) * 6) * 0.2 * (emphasis.intensity || 1);
  const outlineMaterial = state.selectedObjectOutline.material;
  if (outlineMaterial && !Array.isArray(outlineMaterial)) {
    if (outlineMaterial.color && typeof outlineMaterial.color.set === 'function') {
      outlineMaterial.color.set(emphasis.color || '#ffd166');
    }
    outlineMaterial.opacity = clamp(opacityWave, 0.25, 0.95);
  }
}

function applyDidacticEmphasisKeyframe(item, options = {}) {
  if (!item?.targetId) {
    state.didactic.emphasis = {
      targetId: null,
      color: '#ffd166',
      intensity: 0
    };
    return;
  }
  state.didactic.emphasis = {
    targetId: item.targetId,
    color: item.color || '#ffd166',
    intensity: clamp(Number(item.intensity || 1), 0.1, 2)
  };
  if (options.select !== false) {
    setSelectedSandboxObject(item.targetId, 'didactic-emphasis');
  }
  syncDidacticEmphasisVisual();
}

function applyDidacticStep(clip, stepIndex, options = {}) {
  if (!clip?.steps?.length) return false;
  const boundedIndex = clamp(Number(stepIndex || 0), 0, clip.steps.length - 1);
  const step = clip.steps[boundedIndex];
  if (!step) return false;

  if (step.camera) {
    if (options.immediate === true) {
      setDidacticCameraInstant(step.camera);
    } else {
      beginDidacticCameraTransition(step.camera);
    }
  }

  (step.visibility || []).forEach((item) => applyDidacticVisibilityKeyframe(item));
  if (step.emphasis) {
    applyDidacticEmphasisKeyframe(step.emphasis);
  }
  queueSandboxSnapshot('didactic-step');
  return true;
}

function interpolateDidacticCameraTrack(track, timeMs) {
  const keyframes = (track?.cameraKeyframes || []).slice().sort((a, b) => a.timeMs - b.timeMs);
  if (!keyframes.length) return null;
  const bounded = clamp(Number(timeMs || 0), keyframes[0].timeMs, keyframes[keyframes.length - 1].timeMs);
  if (bounded <= keyframes[0].timeMs) return keyframes[0];
  if (bounded >= keyframes[keyframes.length - 1].timeMs) return keyframes[keyframes.length - 1];

  let left = keyframes[0];
  let right = keyframes[keyframes.length - 1];
  for (let index = 0; index < keyframes.length - 1; index += 1) {
    if (bounded >= keyframes[index].timeMs && bounded <= keyframes[index + 1].timeMs) {
      left = keyframes[index];
      right = keyframes[index + 1];
      break;
    }
  }

  const span = Math.max(1, right.timeMs - left.timeMs);
  const t = clamp((bounded - left.timeMs) / span, 0, 1);
  return {
    timeMs: bounded,
    target: {
      x: left.target.x + (right.target.x - left.target.x) * t,
      y: left.target.y + (right.target.y - left.target.y) * t,
      z: left.target.z + (right.target.z - left.target.z) * t
    },
    radius: left.radius + (right.radius - left.radius) * t,
    theta: left.theta + (right.theta - left.theta) * t,
    phi: left.phi + (right.phi - left.phi) * t,
    transitionMs: 0
  };
}

function applyDidacticTracksAtTime(clip, timeMs) {
  if (!clip?.tracks?.length) return;
  clip.tracks.forEach((track) => {
    if (track.type === 'camera' && Array.isArray(track.cameraKeyframes) && track.cameraKeyframes.length) {
      const frame = interpolateDidacticCameraTrack(track, timeMs);
      if (frame) {
        setDidacticCameraInstant(frame);
      }
      return;
    }

    if (track.type === 'visibility' && Array.isArray(track.visibilityKeyframes) && track.visibilityKeyframes.length) {
      const events = track.visibilityKeyframes
        .filter((item) => item.timeMs <= timeMs)
        .sort((a, b) => a.timeMs - b.timeMs);
      events.forEach((eventItem) => applyDidacticVisibilityKeyframe(eventItem));
      return;
    }

    if (track.type === 'emphasis' && Array.isArray(track.emphasisKeyframes) && track.emphasisKeyframes.length) {
      const events = track.emphasisKeyframes
        .filter((item) => item.timeMs <= timeMs)
        .sort((a, b) => a.timeMs - b.timeMs);
      const latest = events[events.length - 1];
      if (latest) {
        applyDidacticEmphasisKeyframe(latest);
      }
    }
  });
}

function playDidacticClip(clipId) {
  const clip = getDidacticClipById(clipId) || getActiveDidacticClip();
  if (!clip) return false;
  state.didactic.activeClipId = clip.clipId;
  const playback = state.didactic.playback;
  const sameClip = playback.clipId === clip.clipId;
  state.didactic.playback = {
    status: 'playing',
    clipId: clip.clipId,
    currentTimeMs: sameClip ? playback.currentTimeMs : 0,
    currentStepIndex: sameClip ? playback.currentStepIndex : 0
  };
  state.didactic.lastBroadcastMs = state.didactic.playback.currentTimeMs;
  if (!sameClip) {
    applyDidacticStep(clip, 0, { immediate: false });
  }
  queueSandboxSnapshot('didactic-play');
  return true;
}

function pauseDidacticClip() {
  if (state.didactic.playback.status !== 'playing') return false;
  state.didactic.playback.status = 'paused';
  queueSandboxSnapshot('didactic-pause');
  return true;
}

function stopDidacticClip() {
  state.didactic.playback = {
    status: 'idle',
    clipId: state.didactic.activeClipId,
    currentTimeMs: 0,
    currentStepIndex: 0
  };
  state.didactic.cameraTransition = null;
  state.didactic.lastBroadcastMs = 0;
  queueSandboxSnapshot('didactic-stop');
  return true;
}

function goToDidacticStep(clipId, stepIndex) {
  const clip = getDidacticClipById(clipId) || getActiveDidacticClip();
  if (!clip) return false;
  const boundedIndex = clamp(Number(stepIndex || 0), 0, Math.max(clip.steps.length - 1, 0));
  state.didactic.activeClipId = clip.clipId;
  state.didactic.playback = {
    ...state.didactic.playback,
    clipId: clip.clipId,
    currentStepIndex: boundedIndex,
    currentTimeMs: getDidacticStepStartTime(clip, boundedIndex)
  };
  state.didactic.lastBroadcastMs = state.didactic.playback.currentTimeMs;
  applyDidacticStep(clip, boundedIndex, { immediate: false });
  applyDidacticTracksAtTime(clip, state.didactic.playback.currentTimeMs);
  queueSandboxSnapshot('didactic-goto-step');
  return true;
}

function scrubDidacticTimeline(clipId, timeMs) {
  const clip = getDidacticClipById(clipId) || getActiveDidacticClip();
  if (!clip) return false;
  const boundedTime = clamp(Number(timeMs || 0), 0, Math.max(clip.durationMs, 0));
  const stepIndex = getDidacticStepIndexByTime(clip, boundedTime);
  state.didactic.activeClipId = clip.clipId;
  state.didactic.playback = {
    ...state.didactic.playback,
    clipId: clip.clipId,
    currentTimeMs: boundedTime,
    currentStepIndex: stepIndex
  };
  state.didactic.lastBroadcastMs = boundedTime;
  applyDidacticStep(clip, stepIndex, { immediate: true });
  applyDidacticTracksAtTime(clip, boundedTime);
  queueSandboxSnapshot('didactic-scrub');
  return true;
}

function updateDidacticPlayback(deltaMs) {
  const playback = state.didactic.playback;
  const clip = getDidacticClipById(playback.clipId) || getActiveDidacticClip();
  if (!clip) {
    updateDidacticCameraTransition(deltaMs);
    return;
  }

  if (playback.status === 'playing') {
    const nextTime = playback.currentTimeMs + Math.max(0, Number(deltaMs || 0));
    if (nextTime >= clip.durationMs) {
      if (clip.loop) {
        playback.currentTimeMs = 0;
        playback.currentStepIndex = 0;
        applyDidacticStep(clip, 0, { immediate: false });
      } else {
        playback.currentTimeMs = clip.durationMs;
        playback.currentStepIndex = Math.max(clip.steps.length - 1, 0);
        playback.status = 'paused';
      }
    } else {
      playback.currentTimeMs = nextTime;
      const nextStepIndex = getDidacticStepIndexByTime(clip, nextTime);
      if (nextStepIndex !== playback.currentStepIndex) {
        playback.currentStepIndex = nextStepIndex;
        applyDidacticStep(clip, nextStepIndex, { immediate: false });
      }
      applyDidacticTracksAtTime(clip, nextTime);
    }

    if (Math.abs(playback.currentTimeMs - (state.didactic.lastBroadcastMs || 0)) >= 220) {
      state.didactic.lastBroadcastMs = playback.currentTimeMs;
      queueSandboxSnapshot('didactic-progress');
    }
  }

  updateDidacticCameraTransition(deltaMs);
  syncDidacticEmphasisVisual(playback.currentTimeMs);
}

function hasCustomLayerOffsets() {
  const offsets = state.layerOffsetsByPhase[state.activePhase] || {};
  return Object.values(offsets).some((offset) => {
    const x = Number(offset?.x || 0);
    const y = Number(offset?.y || 0);
    const z = Number(offset?.z || 0);
    return Math.abs(x) > 0.0001 || Math.abs(y) > 0.0001 || Math.abs(z) > 0.0001;
  });
}

function hasCustomObjectOffsets() {
  const offsets = state.objectOffsetsByPhase[state.activePhase] || {};
  return Object.values(offsets).some((offset) => {
    const x = Number(offset?.x || 0);
    const y = Number(offset?.y || 0);
    const z = Number(offset?.z || 0);
    return Math.abs(x) > 0.0001 || Math.abs(y) > 0.0001 || Math.abs(z) > 0.0001;
  });
}

function hasCustomObjectRotations() {
  const rotations = state.objectRotationsByPhase[state.activePhase] || {};
  return Object.values(rotations).some((rotation) => {
    const x = Number(rotation?.x || 0);
    const y = Number(rotation?.y || 0);
    const z = Number(rotation?.z || 0);
    return Math.abs(x) > 0.0001 || Math.abs(y) > 0.0001 || Math.abs(z) > 0.0001;
  });
}

function hasCustomObjectScales() {
  const scales = state.objectScalesByPhase[state.activePhase] || {};
  return Object.values(scales).some((scale) => {
    const x = Number(scale?.x || 1);
    const y = Number(scale?.y || 1);
    const z = Number(scale?.z || 1);
    return Math.abs(x - 1) > 0.0001 || Math.abs(y - 1) > 0.0001 || Math.abs(z - 1) > 0.0001;
  });
}

function isLayerVisible(key) {
  return state.layerVisibilityByPhase[state.activePhase]?.[key] !== false;
}

function countVisibleLayers() {
  return state.activeLayerItems.filter((item) => isLayerVisible(item.key)).length;
}

function updateStatusCard() {
  const meta = getPhaseMeta();
  const visibleCount = countVisibleLayers();
  const canAnimatePhase = state.activePhase === 'nanocolumn' || state.phaseAnimations.length > 0;
  const hasSandboxOffsets = hasCustomLayerOffsets() || hasCustomObjectOffsets() || hasCustomObjectRotations() || hasCustomObjectScales();
  dom.statusGroup.textContent = meta.group || 'Escena';
  dom.statusPhase.textContent = meta.label || 'Nanocolumna';
  dom.statusCopy.textContent = meta.description || 'Visualizacion 3D interactiva.';
  dom.statusView.textContent = `Vista: ${VIEW_LABELS[state.viewMode] || 'Completa'}`;
  dom.statusModel.textContent = meta.usesVesicleModel
    ? `Modelo: ${state.vesicleModel === 'molecular' ? 'Vesicula densa' : 'Vesicula esquema'}`
    : 'Modelo: No aplica';
  dom.statusLayers.textContent = `Capas: ${visibleCount} / ${state.activeLayerItems.length}`;
  dom.layersMeta.textContent = `${visibleCount} visibles`;
  dom.statusBadge.textContent = state.activePhase === 'nanocolumn'
    ? hasSandboxOffsets
      ? 'Sandbox libre'
      : 'Impulso'
    : state.phasePlaying
      ? 'Animando'
      : 'Lista';
  dom.btnFire.disabled = !canAnimatePhase || hasSandboxOffsets;
  dom.modelSection.classList.toggle('hidden', !meta.usesVesicleModel);
  queueSandboxSnapshot('status-card');
}

function initScene() {
  geometries = createGeometryLibrary(THREE);
  renderKit = createRenderKit(THREE, geometries);

  scene = new THREE.Scene();
  scene.background = new THREE.Color(SCENE_COLORS.sceneBg);
  scene.fog = new THREE.Fog(SCENE_COLORS.sceneBg, 62, 134);

  camera = new THREE.PerspectiveCamera(36, window.innerWidth / window.innerHeight, 0.1, 220);
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, UI_DEFAULTS.pixelRatioCap));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = state.lightLevel;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  dom.wrap.appendChild(renderer.domElement);

  clock = new THREE.Clock();
  interaction.raycaster = new THREE.Raycaster();
  interaction.pointer = new THREE.Vector2();
  root = new THREE.Group();
  scene.add(root);

  addLights();
  setLighting(state.lightLevel);
  setAmbient(state.ambientLevel);
  scene.add(createSceneAtmosphere({ THREE, renderKit }));
  loadPhase(state.activePhase);
}

function addLights() {
  const ambient = new THREE.AmbientLight(0xffffff, 0.46);
  const hemi = new THREE.HemisphereLight(0xfcfeff, 0xb5c5de, 0.38);
  hemi.position.set(0, 28, 0);

  const key = new THREE.DirectionalLight(0xffffff, 0.42);
  key.position.set(20, 24, 18);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);

  const fill = new THREE.DirectionalLight(0xaec8f4, 0.1);
  fill.position.set(-14, 10, -12);

  scene.add(ambient, hemi, key, fill);
  state.lightRig = { ambient, hemi, key, fill };
}

function bindUI() {
  dom.btnFire.addEventListener('click', triggerImpulse);
  dom.btnReset.addEventListener('click', resetScene);
  dom.btnBoth.addEventListener('click', () => applyView('both'));
  dom.btnCut.addEventListener('click', () => applyView('cut'));
  dom.btnFull.addEventListener('click', () => applyView('full'));
  dom.btnToggleAllLayers.addEventListener('click', toggleAllLayers);
  dom.btnVesicleSchematic.addEventListener('click', () => setVesicleModel('schematic'));
  dom.btnVesicleMolecular.addEventListener('click', () => setVesicleModel('molecular'));
  dom.btnToggleLabels.addEventListener('click', () => setShowLabels(!state.showLabels));
  dom.sidebarToggle.addEventListener('click', toggleSidebar);
  dom.lightSlider.addEventListener('input', (event) => setLighting(Number(event.target.value)));
  dom.ambientSlider.addEventListener('input', (event) => setAmbient(Number(event.target.value)));
  dom.speedSlider.addEventListener('input', (event) => setAnimationSpeed(Number(event.target.value)));
  dom.labelSlider.addEventListener('input', (event) => setLabelScale(Number(event.target.value)));
  dom.phaseGrid.addEventListener('click', onPhaseGridClick);
  dom.layerGrid.addEventListener('click', onLayerGridClick);

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('contextmenu', (event) => event.preventDefault());
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
  renderer.domElement.addEventListener('dblclick', () => resetScene());
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('resize', onResize);
  window.addEventListener('keydown', onKeyDown);
}

function setLighting(level) {
  state.lightLevel = clamp(level, 0.12, 1.2);
  if (renderer) renderer.toneMappingExposure = state.lightLevel;
  if (state.lightRig) {
    state.lightRig.key.intensity = 0.78 * state.lightLevel;
    state.lightRig.fill.intensity = 0.2 * state.lightLevel;
  }
  dom.lightSlider.value = state.lightLevel.toFixed(2);
  dom.lightValue.textContent = state.lightLevel.toFixed(2);
}

function setAmbient(level) {
  state.ambientLevel = clamp(level, 0.05, 1.2);
  if (state.lightRig) {
    state.lightRig.ambient.intensity = 0.82 * state.ambientLevel;
    state.lightRig.hemi.intensity = 0.68 * state.ambientLevel;
  }
  dom.ambientSlider.value = state.ambientLevel.toFixed(2);
  dom.ambientValue.textContent = state.ambientLevel.toFixed(2);
}

function setAnimationSpeed(value) {
  state.animationSpeed = clamp(value, 0.2, 2.4);
  dom.speedSlider.value = state.animationSpeed.toFixed(2);
  dom.speedValue.textContent = state.animationSpeed.toFixed(2);
}

function applyLabelScale() {
  if (!root) return;
  root.traverse((object3d) => {
    if (!object3d.userData?.isLabel || !object3d.userData.baseScale) return;
    object3d.scale.set(
      object3d.userData.baseScale.x * state.labelScale,
      object3d.userData.baseScale.y * state.labelScale,
      object3d.userData.baseScale.z
    );
  });
}

function setLabelScale(value) {
  state.labelScale = clamp(value, 0.7, 1.6);
  dom.labelSlider.value = state.labelScale.toFixed(2);
  dom.labelValue.textContent = state.labelScale.toFixed(2);
  applyLabelScale();
}

function syncLabelButton() {
  dom.btnToggleLabels.classList.toggle('active', state.showLabels);
  dom.btnToggleLabels.textContent = state.showLabels ? 'Ocultar etiquetas' : 'Mostrar etiquetas';
}

function setShowLabels(visible) {
  if (state.showLabels === visible) return;
  state.showLabels = visible;
  syncLabelButton();
  loadPhase(state.activePhase);
}

function loadPhase(phaseKey) {
  const builder = phaseKey === 'nanocolumn' ? null : FUTURE_PHASE_BUILDERS[phaseKey];
  if (phaseKey !== 'nanocolumn' && !builder) {
    showError(`No existe la fase "${phaseKey}".`);
    return;
  }

  clearError();

  try {
    state.activePhase = phaseKey;
    state.firing = false;
    state.fireTime = 0;
    state.phaseTime = 0;
    state.phasePlaying = false;
    state.modules = [];
    state.phaseAnimations = [];
    state.phaseViewGroups = null;
    state.phaseViewHandler = null;
    state.wobblers = [];
    state.phaseLayerRegistry = {};
    state.phaseObjectRegistry = {};
    clearSelectedObjectOutline();
    clearSelectedPivot();
    clearRoot();

    if (phaseKey === 'nanocolumn') {
      ensurePhaseVisibility('nanocolumn', UI_LAYER_ITEMS);
      buildNanocolumnPhase();
      setActiveLayerItems(UI_LAYER_ITEMS);
      applyPhaseLayerVisibility();
      setPhaseControlMode(true);
      applyView(state.viewMode);
      applyCameraPreset(state.currentPreset, false);
    } else {
      const phaseScene = normalizePhaseResult(builder({
        THREE,
        geometries,
        renderKit,
        x: 0,
        y: 0,
        z: 0,
        showLabels: state.showLabels,
        vesicleModel: state.vesicleModel,
        viewMode: state.viewMode
      }));
      root.add(phaseScene.group);
      state.phaseLayerRegistry = phaseScene.layers;
      state.phaseAnimations = phaseScene.animations;
      state.phaseViewGroups = phaseScene.viewGroups;
      state.phaseViewHandler = phaseScene.onViewModeChange;
      setActiveLayerItems(phaseScene.layerItems);
      applyPhaseLayerVisibility();
      setPhaseControlMode(false, Boolean(phaseScene.viewGroups), phaseScene.animations.length > 0);
      applyView(state.viewMode);
      focusFuturePhase(phaseKey, true);
    }

    if (state.sandboxMoveMode.layerKey && !state.phaseLayerRegistry[state.sandboxMoveMode.layerKey]) {
      state.sandboxMoveMode.enabled = false;
      state.sandboxMoveMode.layerKey = null;
      setSelectedSandboxObject(null, 'layer-missing');
    }

    if (state.sandboxMoveMode.objectId && !state.phaseObjectRegistry[state.sandboxMoveMode.objectId]) {
      setSelectedSandboxObject(null, 'object-missing');
      if (state.sandboxMoveMode.mode === 'object') {
        state.sandboxMoveMode.enabled = false;
      }
    }

    applyLabelScale();
    syncPhaseButtons();
    syncVesicleModelButtons();
    syncLabelButton();
    updateStatusCard();
  } catch (error) {
    console.error(error);
    showError(`No se pudo cargar la fase "${phaseKey}".`);
  }
}

function clearRoot() {
  while (root.children.length) {
    const child = root.children[root.children.length - 1];
    root.remove(child);
  }
}

function buildNanocolumnPhase() {
  state.modules = [
    buildSynapseModule({
      THREE,
      root,
      geometries,
      renderKit,
      mode: 'cut',
      x: MODULE_LAYOUT.cut.x,
      label: MODULE_LAYOUT.cut.label,
      phaseShift: MODULE_LAYOUT.cut.phaseShift,
      showGuides: state.showGuides,
      showLabels: state.showLabels,
      vesicleModel: state.vesicleModel,
      wobblers: state.wobblers,
      layerVisibility: state.layerVisibilityByPhase.nanocolumn
    }),
    buildSynapseModule({
      THREE,
      root,
      geometries,
      renderKit,
      mode: 'full',
      x: MODULE_LAYOUT.full.x,
      label: MODULE_LAYOUT.full.label,
      phaseShift: MODULE_LAYOUT.full.phaseShift,
      showGuides: state.showGuides,
      showLabels: state.showLabels,
      vesicleModel: state.vesicleModel,
      wobblers: state.wobblers,
      layerVisibility: state.layerVisibilityByPhase.nanocolumn
    })
  ];

  state.phaseLayerRegistry = mergeModuleLayers(state.modules);
}

function mergeModuleLayers(modules) {
  const registry = {};
  modules.forEach((moduleState) => {
    Object.entries(moduleState.layers).forEach(([key, objects]) => {
      if (!registry[key]) registry[key] = [];
      registry[key].push(...objects);
    });
  });
  return registry;
}

function normalizePhaseResult(result) {
  if (!result?.group) {
    return {
      group: result,
      layers: {},
      layerItems: [],
      animations: [],
      viewGroups: null,
      onViewModeChange: null
    };
  }

  return {
    group: result.group,
    layers: result.layers || {},
    layerItems: result.layerItems || [],
    animations: result.animations || [],
    viewGroups: result.viewGroups || null,
    onViewModeChange: result.onViewModeChange || null
  };
}

function applyObjectTransform(object3d, layerKey) {
  if (!object3d.userData.sandboxBasePosition) {
    object3d.userData.sandboxBasePosition = object3d.position.clone();
  }
  if (!object3d.userData.sandboxBaseRotation) {
    object3d.userData.sandboxBaseRotation = object3d.rotation.clone();
  }
  if (!object3d.userData.sandboxBaseScale) {
    object3d.userData.sandboxBaseScale = object3d.scale.clone();
  }

  const objectId = registerSandboxObject(object3d, layerKey);
  const basePosition = object3d.userData.sandboxBasePosition;
  const baseRotation = object3d.userData.sandboxBaseRotation;
  const baseScale = object3d.userData.sandboxBaseScale;
  const layerOffset = getLayerOffset(layerKey);
  const objectOffset = getObjectOffset(objectId);
  const objectRotation = getObjectRotation(objectId);
  const objectScale = getObjectScale(objectId);
  object3d.visible = isLayerVisible(layerKey) && isObjectVisible(objectId);
  object3d.position.set(
    basePosition.x + layerOffset.x + objectOffset.x,
    basePosition.y + layerOffset.y + objectOffset.y,
    basePosition.z + layerOffset.z + objectOffset.z
  );
  object3d.rotation.set(
    baseRotation.x + objectRotation.x,
    baseRotation.y + objectRotation.y,
    baseRotation.z + objectRotation.z
  );
  object3d.scale.set(
    baseScale.x * objectScale.x,
    baseScale.y * objectScale.y,
    baseScale.z * objectScale.z
  );
}

function applyLayerTransform(key) {
  const objects = state.phaseLayerRegistry[key] || [];
  objects.forEach((object3d) => applyObjectTransform(object3d, key));
}

function applyPhaseLayerVisibility() {
  Object.keys(state.phaseLayerRegistry).forEach((key) => {
    applyLayerTransform(key);
  });
  syncLayerButtons();
  syncToggleAllButton();
  updateStatusCard();
}

function setPhaseControlMode(isNanocolumn, hasViews = false, hasAnimation = false) {
  const enableViews = isNanocolumn || hasViews;
  const enableAnimation = isNanocolumn || hasAnimation;
  const allowBothView = state.activePhase !== 'vesicle-detail';
  dom.btnFull.disabled = !enableViews;
  dom.btnCut.disabled = !enableViews;
  dom.btnBoth.disabled = !enableViews || !allowBothView;
  dom.btnFire.disabled = !enableAnimation || hasCustomLayerOffsets() || hasCustomObjectOffsets() || hasCustomObjectRotations() || hasCustomObjectScales();
  dom.btnFire.textContent = isNanocolumn
    ? 'Impulso'
    : state.phasePlaying
      ? 'Pausar'
      : 'Animar';
  updateStatusCard();
}

function syncPhaseButtons() {
  dom.phaseGrid.querySelectorAll('[data-phase]').forEach((button) => {
    button.classList.toggle('active', button.dataset.phase === state.activePhase);
  });
}

function setLayerVisibility(key, visible) {
  if (!state.phaseLayerRegistry[key]) return false;
  state.layerVisibilityByPhase[state.activePhase][key] = Boolean(visible);
  applyPhaseLayerVisibility();
  return true;
}

function setLayerOffset(key, offset = { x: 0, y: 0, z: 0 }, options = {}) {
  if (!state.phaseLayerRegistry[key]) return false;
  ensurePhaseOffsets(state.activePhase, state.activeLayerItems);
  state.firing = false;
  state.phasePlaying = false;
  const current = getLayerOffset(key);
  const precision = state.transformPrecision;
  const nextOffset = applyPositionPrecision(
    current,
    {
      x: Number(offset.x || 0),
      y: Number(offset.y || 0),
      z: Number(offset.z || 0)
    },
    {
      enabled: options.applyPrecision !== false && precision.snapEnabled,
      step: precision.positionStep,
      axisLocks: precision.axisLocks
    }
  );
  state.layerOffsetsByPhase[state.activePhase][key] = {
    x: clampWithLimits(nextOffset.x, -28, 28),
    y: clampWithLimits(nextOffset.y, -28, 28),
    z: clampWithLimits(nextOffset.z, -28, 28)
  };
  if (options.sync !== false) {
    applyPhaseLayerVisibility();
  }
  return true;
}

function nudgeLayerOffset(key, delta = { x: 0, y: 0, z: 0 }, options = {}) {
  const current = getLayerOffset(key);
  return setLayerOffset(key, {
    x: current.x + Number(delta.x || 0),
    y: current.y + Number(delta.y || 0),
    z: current.z + Number(delta.z || 0)
  }, options);
}

function resetLayerOffset(key) {
  return setLayerOffset(key, { x: 0, y: 0, z: 0 });
}

function resetAllLayerOffsets() {
  state.activeLayerItems.forEach((item) => {
    setLayerOffset(item.key, { x: 0, y: 0, z: 0 }, { sync: false });
  });
  applyPhaseLayerVisibility();
}

function setObjectOffset(objectId, offset = { x: 0, y: 0, z: 0 }, options = {}) {
  const object3d = state.phaseObjectRegistry[objectId];
  if (!object3d) return false;
  if (isObjectLocked(objectId) && options.ignoreLock !== true) return false;
  ensurePhaseObjectOffsets(state.activePhase);
  state.firing = false;
  state.phasePlaying = false;
  const current = getObjectOffset(objectId);
  const precision = state.transformPrecision;
  const nextOffset = applyPositionPrecision(
    current,
    {
      x: Number(offset.x || 0),
      y: Number(offset.y || 0),
      z: Number(offset.z || 0)
    },
    {
      enabled: options.applyPrecision !== false && precision.snapEnabled,
      step: precision.positionStep,
      axisLocks: precision.axisLocks
    }
  );
  state.objectOffsetsByPhase[state.activePhase][objectId] = {
    x: clampWithLimits(nextOffset.x, -28, 28),
    y: clampWithLimits(nextOffset.y, -28, 28),
    z: clampWithLimits(nextOffset.z, -28, 28)
  };

  applyObjectTransform(object3d, object3d.userData.layerKey || '');
  if (options.sync !== false) {
    syncToggleAllButton();
    updateStatusCard();
  }
  return true;
}

function setObjectRotation(objectId, rotation = { x: 0, y: 0, z: 0 }, options = {}) {
  const object3d = state.phaseObjectRegistry[objectId];
  if (!object3d) return false;
  if (isObjectLocked(objectId) && options.ignoreLock !== true) return false;
  ensurePhaseObjectRotations(state.activePhase);
  state.firing = false;
  state.phasePlaying = false;
  const current = getObjectRotation(objectId);
  const precision = state.transformPrecision;
  const nextRotation = applyRotationPrecision(
    current,
    {
      x: Number(rotation.x || 0),
      y: Number(rotation.y || 0),
      z: Number(rotation.z || 0)
    },
    {
      enabled: options.applyPrecision !== false && precision.rotationSnapEnabled,
      step: (Math.PI / 180) * Number(precision.rotationStepDeg || 15),
      axisLocks: precision.axisLocks
    }
  );
  state.objectRotationsByPhase[state.activePhase][objectId] = {
    x: clampWithLimits(nextRotation.x, -Math.PI * 4, Math.PI * 4),
    y: clampWithLimits(nextRotation.y, -Math.PI * 4, Math.PI * 4),
    z: clampWithLimits(nextRotation.z, -Math.PI * 4, Math.PI * 4)
  };

  applyObjectTransform(object3d, object3d.userData.layerKey || '');
  if (options.sync !== false) {
    syncToggleAllButton();
    updateStatusCard();
  }
  return true;
}

function setObjectScale(objectId, scale = { x: 1, y: 1, z: 1 }, options = {}) {
  const object3d = state.phaseObjectRegistry[objectId];
  if (!object3d) return false;
  if (isObjectLocked(objectId) && options.ignoreLock !== true) return false;
  ensurePhaseObjectScales(state.activePhase);
  state.firing = false;
  state.phasePlaying = false;
  const current = getObjectScale(objectId);
  const axisLocks = state.transformPrecision.axisLocks;
  state.objectScalesByPhase[state.activePhase][objectId] = {
    x: clampWithLimits(axisLocks.x ? current.x : Number(scale.x || 1), 0.05, 6),
    y: clampWithLimits(axisLocks.y ? current.y : Number(scale.y || 1), 0.05, 6),
    z: clampWithLimits(axisLocks.z ? current.z : Number(scale.z || 1), 0.05, 6)
  };
  applyObjectTransform(object3d, object3d.userData.layerKey || '');
  if (options.sync !== false) {
    syncToggleAllButton();
    updateStatusCard();
  }
  return true;
}

function setObjectTransform(objectId, transform = {}, options = {}) {
  const nextTransform = transform && typeof transform === 'object' ? transform : {};
  const okOffset = setObjectOffset(objectId, nextTransform.position || { x: 0, y: 0, z: 0 }, {
    sync: false,
    ignoreLock: options.ignoreLock === true,
    applyPrecision: options.applyPrecision
  });
  const okRotation = setObjectRotation(objectId, nextTransform.rotation || { x: 0, y: 0, z: 0 }, {
    sync: false,
    ignoreLock: options.ignoreLock === true,
    applyPrecision: options.applyPrecision
  });
  const okScale = setObjectScale(objectId, nextTransform.scale || { x: 1, y: 1, z: 1 }, {
    sync: false,
    ignoreLock: options.ignoreLock === true
  });
  if (!(okOffset && okRotation && okScale)) {
    return false;
  }
  syncToggleAllButton();
  updateStatusCard();
  if (options.sync !== false) {
    queueSandboxSnapshot('object-transform');
  }
  return true;
}

function nudgeObjectScale(objectId, delta = { x: 0, y: 0, z: 0 }, options = {}) {
  const current = getObjectScale(objectId);
  return setObjectScale(objectId, {
    x: current.x + Number(delta.x || 0),
    y: current.y + Number(delta.y || 0),
    z: current.z + Number(delta.z || 0)
  }, options);
}

function setObjectVisible(objectId, visible, options = {}) {
  const object3d = state.phaseObjectRegistry[objectId];
  if (!object3d) return false;
  ensurePhaseObjectVisibility(state.activePhase);
  state.objectVisibilityByPhase[state.activePhase][objectId] = Boolean(visible);
  applyObjectTransform(object3d, object3d.userData.layerKey || '');
  if (options.sync !== false) {
    queueSandboxSnapshot('object-visibility');
  }
  return true;
}

function setObjectLocked(objectId, locked, options = {}) {
  if (!state.phaseObjectRegistry[objectId]) return false;
  ensurePhaseObjectLocks(state.activePhase);
  state.objectLockedByPhase[state.activePhase][objectId] = Boolean(locked);
  if (options.sync !== false) {
    queueSandboxSnapshot('object-lock');
  }
  return true;
}

function resetObjectScale(objectId) {
  return setObjectScale(objectId, { x: 1, y: 1, z: 1 });
}

function resetObjectTransform(objectId) {
  const okOffset = setObjectOffset(objectId, { x: 0, y: 0, z: 0 }, { ignoreLock: true });
  const okRotation = setObjectRotation(objectId, { x: 0, y: 0, z: 0 }, { ignoreLock: true });
  const okScale = setObjectScale(objectId, { x: 1, y: 1, z: 1 }, { ignoreLock: true });
  return okOffset && okRotation && okScale;
}

function nudgeObjectOffset(objectId, delta = { x: 0, y: 0, z: 0 }, options = {}) {
  const current = getObjectOffset(objectId);
  return setObjectOffset(objectId, {
    x: current.x + Number(delta.x || 0),
    y: current.y + Number(delta.y || 0),
    z: current.z + Number(delta.z || 0)
  }, options);
}

function nudgeObjectRotation(objectId, delta = { x: 0, y: 0, z: 0 }, options = {}) {
  const current = getObjectRotation(objectId);
  return setObjectRotation(objectId, {
    x: current.x + Number(delta.x || 0),
    y: current.y + Number(delta.y || 0),
    z: current.z + Number(delta.z || 0)
  }, options);
}

function resetObjectOffset(objectId) {
  return setObjectOffset(objectId, { x: 0, y: 0, z: 0 });
}

function resetObjectRotation(objectId) {
  return setObjectRotation(objectId, { x: 0, y: 0, z: 0 });
}

function resetAllObjectOffsets() {
  ensurePhaseObjectOffsets(state.activePhase);
  Object.keys(state.objectOffsetsByPhase[state.activePhase]).forEach((objectId) => {
    setObjectOffset(objectId, { x: 0, y: 0, z: 0 }, { sync: false });
  });
  applyPhaseLayerVisibility();
}

function resetAllObjectRotations() {
  ensurePhaseObjectRotations(state.activePhase);
  Object.keys(state.objectRotationsByPhase[state.activePhase]).forEach((objectId) => {
    setObjectRotation(objectId, { x: 0, y: 0, z: 0 }, { sync: false });
  });
  applyPhaseLayerVisibility();
}

function resetAllObjectScales() {
  ensurePhaseObjectScales(state.activePhase);
  Object.keys(state.objectScalesByPhase[state.activePhase]).forEach((objectId) => {
    setObjectScale(objectId, { x: 1, y: 1, z: 1 }, { sync: false });
  });
  applyPhaseLayerVisibility();
}

function setTransformPrecision(options = {}) {
  const next = normalizePrecisionState({
    ...state.transformPrecision,
    ...options,
    axisLocks: {
      ...state.transformPrecision.axisLocks,
      ...(options.axisLocks || {})
    }
  });
  state.transformPrecision = next;
  queueSandboxSnapshot('precision');
  return next;
}

function duplicateSelectedObject(options = {}) {
  const selectedId = state.sandboxMoveMode.objectId;
  if (!selectedId) return null;
  const selected = state.phaseObjectRegistry[selectedId];
  if (!selected) return null;

  const sourceId = getObjectSourceId(selectedId);
  const instanceId = options.instanceId || buildDuplicateInstanceId(selectedId);
  const clone = selected.clone(true);
  clone.userData = {
    ...(clone.userData || {}),
    sandboxObjectId: instanceId,
    sandboxObjectIndex: state.phaseObjectCounters[state.activePhase] + 1,
    sandboxSourceObjectId: sourceId,
    sandboxSynthetic: true,
    sandboxAssetId: selected.userData?.sandboxAssetId || null,
    sandboxSourcePhaseKey: selected.userData?.sandboxSourcePhaseKey || null
  };

  if (selected.userData?.sandboxBasePosition) {
    clone.userData.sandboxBasePosition = selected.userData.sandboxBasePosition.clone();
  }
  if (selected.userData?.sandboxBaseRotation) {
    clone.userData.sandboxBaseRotation = selected.userData.sandboxBaseRotation.clone();
  }
  if (selected.userData?.sandboxBaseScale) {
    clone.userData.sandboxBaseScale = selected.userData.sandboxBaseScale.clone();
  }

  const parent = selected.parent || root;
  parent.add(clone);
  const layerKey = selected.userData?.layerKey || null;
  if (!layerKey) return null;
  if (!state.phaseLayerRegistry[layerKey]) {
    state.phaseLayerRegistry[layerKey] = [];
  }
  state.phaseLayerRegistry[layerKey].push(clone);
  registerSandboxObject(clone, layerKey, {
    sourceObjectId: sourceId,
    isSynthetic: true,
    assetId: clone.userData.sandboxAssetId || undefined
  });
  ensurePhaseSyntheticIds(state.activePhase);
  const phaseSynthetic = new Set(state.syntheticObjectIdsByPhase[state.activePhase]);
  phaseSynthetic.add(instanceId);
  state.syntheticObjectIdsByPhase[state.activePhase] = Array.from(phaseSynthetic);

  const offsetBase = getObjectOffset(selectedId);
  const duplicateOffset = buildDuplicateOffset(offsetBase, options.offsetDelta);
  setObjectOffset(instanceId, duplicateOffset, { sync: false, ignoreLock: true, applyPrecision: false });
  setObjectRotation(instanceId, getObjectRotation(selectedId), { sync: false, ignoreLock: true, applyPrecision: false });
  setObjectScale(instanceId, getObjectScale(selectedId), { sync: false, ignoreLock: true });
  setObjectVisible(instanceId, isObjectVisible(selectedId), { sync: false });
  setObjectLocked(instanceId, false, { sync: false });
  applyObjectTransform(clone, layerKey);
  setSelectedSandboxObject(instanceId, 'object-duplicate');
  queueSandboxSnapshot('object-duplicate');
  return instanceId;
}

function collectSandboxObjectList() {
  return Object.keys(state.phaseObjectRegistry).map((objectId) => ({
    id: objectId,
    visible: isObjectVisible(objectId)
  }));
}

function isolateSelectedObject() {
  const selectedId = state.sandboxMoveMode.objectId;
  if (!selectedId) return false;
  state.sandboxIsolation = beginIsolationSnapshot(collectSandboxObjectList());
  const updates = applyIsolationVisibility(collectSandboxObjectList(), selectedId, { keepSelected: true });
  updates.forEach((item) => {
    setObjectVisible(item.id, item.visible, { sync: false });
  });
  applyPhaseLayerVisibility();
  queueSandboxSnapshot('isolate-selected');
  return true;
}

function hideNonSelectedObjects() {
  const selectedId = state.sandboxMoveMode.objectId;
  if (!selectedId) return false;
  if (!state.sandboxIsolation.active) {
    state.sandboxIsolation = beginIsolationSnapshot(collectSandboxObjectList());
  }
  const updates = applyIsolationVisibility(collectSandboxObjectList(), selectedId, { keepSelected: true });
  updates.forEach((item) => {
    setObjectVisible(item.id, item.visible, { sync: false });
  });
  applyPhaseLayerVisibility();
  queueSandboxSnapshot('hide-others');
  return true;
}

function restoreIsolatedVisibility() {
  const updates = restoreIsolationVisibility(collectSandboxObjectList(), state.sandboxIsolation);
  if (!updates.length) return false;
  updates.forEach((item) => {
    setObjectVisible(item.id, item.visible, { sync: false });
  });
  state.sandboxIsolation = {
    active: false,
    objectVisibility: {}
  };
  applyPhaseLayerVisibility();
  queueSandboxSnapshot('restore-isolation');
  return true;
}

function centerSelectedObject() {
  const selected = state.sandboxMoveMode.objectId
    ? state.phaseObjectRegistry[state.sandboxMoveMode.objectId]
    : null;
  if (!selected) return false;
  const world = new THREE.Vector3();
  selected.getWorldPosition(world);
  return centerCameraOnSelection(orbit, world, { minRadius: 6, maxRadius: 42 });
}

function frameSelectedObject() {
  const selected = state.sandboxMoveMode.objectId
    ? state.phaseObjectRegistry[state.sandboxMoveMode.objectId]
    : null;
  if (!selected) return false;
  const frameState = {
    target: orbit.target,
    radius: orbit.radius,
    fovDeg: camera?.fov || 36
  };
  const framed = frameSelectionBounds(THREE, frameState, selected, {
    minRadius: 4,
    maxRadius: 84,
    paddingMultiplier: 1.4
  });
  if (!framed) return false;
  orbit.radius = frameState.radius;
  return true;
}

function removeObjectInstance(objectId) {
  const object3d = state.phaseObjectRegistry[objectId];
  if (!object3d) return false;
  const layerKey = object3d.userData?.layerKey;
  if (layerKey && Array.isArray(state.phaseLayerRegistry[layerKey])) {
    state.phaseLayerRegistry[layerKey] = state.phaseLayerRegistry[layerKey].filter((item) => item !== object3d);
  }
  if (object3d.parent) {
    object3d.parent.remove(object3d);
  }
  delete state.phaseObjectRegistry[objectId];
  delete state.objectOffsetsByPhase[state.activePhase]?.[objectId];
  delete state.objectRotationsByPhase[state.activePhase]?.[objectId];
  delete state.objectScalesByPhase[state.activePhase]?.[objectId];
  delete state.objectVisibilityByPhase[state.activePhase]?.[objectId];
  delete state.objectLockedByPhase[state.activePhase]?.[objectId];
  if (state.sandboxMoveMode.objectId === objectId) {
    setSelectedSandboxObject(null, 'object-removed');
  }
  return true;
}

function createSyntheticObjectFromSource(sourceObjectId, instanceId, options = {}) {
  const source = state.phaseObjectRegistry[sourceObjectId];
  if (!source) return false;
  const layerKey = source.userData?.layerKey;
  if (!layerKey) return false;
  const parent = source.parent || root;
  const clone = source.clone(true);
  clone.userData = {
    ...(clone.userData || {}),
    sandboxObjectId: instanceId,
    sandboxObjectIndex: state.phaseObjectCounters[state.activePhase] + 1,
    sandboxSourceObjectId: source.userData?.sandboxSourceObjectId || sourceObjectId,
    sandboxSynthetic: true,
    sandboxAssetId: typeof options.assetId === 'string' && options.assetId.trim()
      ? options.assetId.trim()
      : (source.userData?.sandboxAssetId || null),
    sandboxSourcePhaseKey: typeof options.sourcePhaseKey === 'string' && options.sourcePhaseKey.trim()
      ? options.sourcePhaseKey.trim()
      : (source.userData?.sandboxSourcePhaseKey || null)
  };
  if (source.userData?.sandboxBasePosition) {
    clone.userData.sandboxBasePosition = source.userData.sandboxBasePosition.clone();
  }
  if (source.userData?.sandboxBaseRotation) {
    clone.userData.sandboxBaseRotation = source.userData.sandboxBaseRotation.clone();
  }
  if (source.userData?.sandboxBaseScale) {
    clone.userData.sandboxBaseScale = source.userData.sandboxBaseScale.clone();
  }
  parent.add(clone);
  if (!state.phaseLayerRegistry[layerKey]) {
    state.phaseLayerRegistry[layerKey] = [];
  }
  state.phaseLayerRegistry[layerKey].push(clone);
  registerSandboxObject(clone, layerKey, {
    sourceObjectId: clone.userData.sandboxSourceObjectId,
    isSynthetic: true,
    assetId: clone.userData.sandboxAssetId || undefined
  });
  if (typeof options.displayName === 'string' && options.displayName.trim()) {
    clone.userData.sandboxDisplayName = options.displayName.trim();
  }
  ensurePhaseSyntheticIds(state.activePhase);
  const setIds = new Set(state.syntheticObjectIdsByPhase[state.activePhase]);
  setIds.add(instanceId);
  state.syntheticObjectIdsByPhase[state.activePhase] = Array.from(setIds);
  return true;
}

function hydrateSceneInstances(instances = [], options = {}) {
  ensurePhaseSyntheticIds(state.activePhase);
  const normalized = Array.isArray(instances) ? instances : [];
  const desiredSyntheticIds = new Set();
  normalized.forEach((item) => {
    if (typeof item?.instanceId !== 'string' || !item.instanceId.trim()) return;
    const instanceId = item.instanceId.trim();
    const assetId = String(item?.assetId || '').trim();
    let sourceObjectId = typeof item?.sourceObjectId === 'string' && item.sourceObjectId.trim()
      ? item.sourceObjectId.trim()
      : '';
    if (!sourceObjectId && assetId.startsWith('legacy:')) {
      sourceObjectId = assetId.slice('legacy:'.length).trim() || instanceId;
    }
    const existingObject = state.phaseObjectRegistry[instanceId];
    const isExistingSynthetic = existingObject?.userData?.sandboxSynthetic === true;
    const isSyntheticBySource = Boolean(sourceObjectId && sourceObjectId !== instanceId);
    const isAssetSynthetic = Boolean(assetId && !assetId.startsWith('legacy:'));
    if (isExistingSynthetic || isSyntheticBySource || isAssetSynthetic) {
      desiredSyntheticIds.add(instanceId);
    }
  });

  const report = {
    warnings: [],
    appliedCount: 0,
    skippedCount: 0,
    timestamp: Date.now()
  };

  (state.syntheticObjectIdsByPhase[state.activePhase] || []).forEach((objectId) => {
    if (desiredSyntheticIds.has(objectId)) return;
    removeObjectInstance(objectId);
  });

  state.syntheticObjectIdsByPhase[state.activePhase] = Array.from(desiredSyntheticIds);

  normalized.forEach((entry) => {
    if (!entry || typeof entry !== 'object') return;
    if (typeof entry.instanceId !== 'string' || !entry.instanceId.trim()) return;
    const instanceId = entry.instanceId.trim();
    const assetId = String(entry.assetId || '').trim();
    const sourcePhaseKey = typeof entry.sourcePhaseKey === 'string' && entry.sourcePhaseKey.trim()
      ? entry.sourcePhaseKey.trim()
      : null;
    const displayName = typeof entry.displayName === 'string' && entry.displayName.trim()
      ? entry.displayName.trim()
      : null;
    let sourceObjectId = typeof entry.sourceObjectId === 'string' && entry.sourceObjectId.trim()
      ? entry.sourceObjectId.trim()
      : '';

    if (!sourceObjectId && assetId.startsWith('legacy:')) {
      sourceObjectId = assetId.slice('legacy:'.length).trim() || instanceId;
    }

    if (sourcePhaseKey && sourcePhaseKey !== state.activePhase) {
      report.warnings.push(`Instancia ${instanceId} omitida: asset de fase ${sourcePhaseKey} en fase activa ${state.activePhase}.`);
      report.skippedCount += 1;
      return;
    }

    if (!state.phaseObjectRegistry[instanceId]) {
      if (!sourceObjectId) {
        report.warnings.push(`Instancia ${instanceId} omitida: no tiene sourceObjectId.`);
        report.skippedCount += 1;
        return;
      }

      const created = createSyntheticObjectFromSource(sourceObjectId, instanceId, {
        assetId: assetId || null,
        sourcePhaseKey,
        displayName
      });
      if (!created) {
        report.warnings.push(`Instancia ${instanceId} omitida: no se encontro objeto fuente ${sourceObjectId}.`);
        report.skippedCount += 1;
        return;
      }
    }

    const object3d = state.phaseObjectRegistry[instanceId];
    if (!object3d) {
      report.warnings.push(`Instancia ${instanceId} omitida: no existe en la fase activa.`);
      report.skippedCount += 1;
      return;
    }

    if (assetId) {
      object3d.userData.sandboxAssetId = assetId;
    }
    if (sourcePhaseKey) {
      object3d.userData.sandboxSourcePhaseKey = sourcePhaseKey;
    }
    if (displayName) {
      object3d.userData.sandboxDisplayName = displayName;
    }

    if (entry.transform?.position) {
      setObjectOffset(instanceId, entry.transform.position, { sync: false, ignoreLock: true, applyPrecision: false });
    }
    if (entry.transform?.rotation) {
      setObjectRotation(instanceId, entry.transform.rotation, { sync: false, ignoreLock: true, applyPrecision: false });
    }
    if (entry.transform?.scale) {
      setObjectScale(instanceId, entry.transform.scale, { sync: false, ignoreLock: true });
    }
    if (typeof entry.visible === 'boolean') {
      setObjectVisible(instanceId, entry.visible, { sync: false });
    }
    if (typeof entry.locked === 'boolean') {
      setObjectLocked(instanceId, entry.locked, { sync: false });
    }

    report.appliedCount += 1;
  });

  const selectedInstanceId = typeof options.selectedInstanceId === 'string' && options.selectedInstanceId.trim()
    ? options.selectedInstanceId.trim()
    : '';
  if (selectedInstanceId) {
    if (state.phaseObjectRegistry[selectedInstanceId]) {
      setSelectedSandboxObject(selectedInstanceId, 'hydrate-scene-select');
    } else {
      report.warnings.push(`No se pudo seleccionar la instancia ${selectedInstanceId}.`);
      report.skippedCount += 1;
    }
  }

  state.sceneHydrationReport = report;
  state.syntheticObjectIdsByPhase[state.activePhase] = Object.keys(state.phaseObjectRegistry)
    .filter((objectId) => state.phaseObjectRegistry[objectId]?.userData?.sandboxSynthetic === true);
  applyPhaseLayerVisibility();
  queueSandboxSnapshot('hydrate-scene-instances');
  return report;
}

function toggleLayer(key) {
  setLayerVisibility(key, !isLayerVisible(key));
}

function syncLayerButtons() {
  dom.layerGrid.querySelectorAll('[data-layer]').forEach((button) => {
    const key = button.dataset.layer;
    button.classList.toggle('active', isLayerVisible(key));
  });
}

function allLayersVisible() {
  return state.activeLayerItems.length > 0 && state.activeLayerItems.every((item) => isLayerVisible(item.key));
}

function syncToggleAllButton() {
  const hasLayers = state.activeLayerItems.length > 0;
  dom.btnToggleAllLayers.disabled = !hasLayers;
  dom.btnToggleAllLayers.textContent = allLayersVisible() ? 'Apagar todas' : 'Prender todas';
  updateStatusCard();
}

function setAllLayersVisible(visible) {
  if (!state.activeLayerItems.length) return;
  state.activeLayerItems.forEach((item) => {
    state.layerVisibilityByPhase[state.activePhase][item.key] = visible;
  });
  applyPhaseLayerVisibility();
}

function toggleAllLayers() {
  setAllLayersVisible(!allLayersVisible());
}

function syncVesicleModelButtons() {
  dom.btnVesicleSchematic.classList.toggle('active', state.vesicleModel === 'schematic');
  dom.btnVesicleMolecular.classList.toggle('active', state.vesicleModel === 'molecular');
}

function setVesicleModel(model) {
  if (state.vesicleModel === model) return;
  state.vesicleModel = model;
  syncVesicleModelButtons();
  updateStatusCard();
  loadPhase(state.activePhase);
}

function triggerImpulse() {
  if (hasCustomLayerOffsets() || hasCustomObjectOffsets() || hasCustomObjectRotations() || hasCustomObjectScales()) return;

  if (state.activePhase === 'nanocolumn') {
    state.firing = true;
    state.fireTime = 0;
    updateStatusCard();
    return;
  }

  if (!state.phaseAnimations.length) return;
  state.phasePlaying = !state.phasePlaying;
  setPhaseControlMode(false, Boolean(state.phaseViewGroups), state.phaseAnimations.length > 0);
}

function restoreStageActors(moduleState) {
  Object.values(moduleState.stageActors || {}).forEach((actors) => {
    actors.forEach((actor) => {
      if (actor.userData.basePosition) actor.position.copy(actor.userData.basePosition);
      if (actor.userData.baseScale) actor.scale.copy(actor.userData.baseScale);
      if (actor.userData.baseRotation) actor.rotation.copy(actor.userData.baseRotation);
    });
  });
}

function resetScene() {
  if (state.activePhase !== 'nanocolumn') {
    state.phasePlaying = false;
    state.phaseTime = 0;
    loadPhase(state.activePhase);
    return;
  }

  state.firing = false;
  state.fireTime = 0;
  state.modules.forEach((moduleState) => {
    restoreStageActors(moduleState);
    if (moduleState.vesicle) {
      moduleState.vesicle.position.copy(moduleState.vesicle.userData.home);
      moduleState.vesicle.scale.set(1, 1, 1);
    }
    moduleState.ntParticles.forEach((particle) => particle.position.copy(particle.userData.home));
    moduleState.calciumLights.forEach((light) => {
      light.intensity = 0;
    });
    moduleState.receptorLights.forEach((light) => {
      light.intensity = 0;
    });
    moduleState.receptorGroups.forEach((receptor) => {
      receptor.scale.set(1, 1, 1);
    });
  });
  applyPhaseLayerVisibility();
  applyCameraPreset(state.currentPreset);
  updateStatusCard();
}

function applyView(mode) {
  if (state.activePhase === 'vesicle-detail' && mode === 'both') {
    mode = 'full';
  }
  state.viewMode = mode;
  Object.entries(viewButtons).forEach(([key, button]) => {
    button.classList.toggle('active', key === mode);
  });

  if (state.activePhase !== 'nanocolumn') {
    if (state.phaseViewGroups) {
      const fullGroup = state.phaseViewGroups.full;
      const cutGroup = state.phaseViewGroups.cut;
      if (fullGroup) fullGroup.visible = mode === 'both' || mode === 'full';
      if (cutGroup) cutGroup.visible = mode === 'both' || mode === 'cut';
      if (state.phaseViewHandler) state.phaseViewHandler(mode);
    }
    updateStatusCard();
    return;
  }

  state.modules.forEach((moduleState) => {
    moduleState.group.visible = mode === 'both' || moduleState.mode === mode;
  });

  applyCameraPreset(state.currentPreset, true);
  updateStatusCard();
}

function applyCameraPreset(name, keepAngles = false) {
  if (state.activePhase !== 'nanocolumn') {
    focusFuturePhase(state.activePhase, !keepAngles);
    return;
  }

  const preset = CAMERA_PRESETS[name] || CAMERA_PRESETS.overview;
  state.currentPreset = CAMERA_PRESETS[name] ? name : 'overview';

  if (!keepAngles) {
    orbit.theta = 0;
    orbit.phi = name === 'overview' ? 0.42 : 0.24;
    if (name === 'postsynaptic') orbit.phi = 0.18;
  }

  const focusX = state.viewMode === 'both'
    ? 0
    : state.viewMode === 'cut'
      ? MODULE_LAYOUT.cut.x
      : MODULE_LAYOUT.full.x;

  orbit.target.set(focusX, preset.y, 0);
  orbit.radius = state.viewMode === 'both' ? preset.radiusBoth : preset.radiusSolo;
}

function focusFuturePhase(phaseKey, resetAngles = true) {
  const settings = FUTURE_PHASE_CAMERAS[phaseKey] || { targetY: 0.2, radius: 28, phi: 0.16 };
  if (resetAngles) {
    orbit.theta = 0;
    orbit.phi = settings.phi;
  }
  orbit.target.set(0, settings.targetY, 0);
  orbit.radius = settings.radius;
}

function toggleSidebar() {
  state.collapsed = !state.collapsed;
  dom.sidebar.classList.toggle('collapsed', state.collapsed);
  dom.sidebarToggle.classList.toggle('compact', state.collapsed);
  dom.sidebarToggle.textContent = state.collapsed ? 'Mostrar' : 'Ocultar';
  dom.sidebarToggle.setAttribute('aria-expanded', String(!state.collapsed));
}

function onPhaseGridClick(event) {
  const button = event.target.closest('[data-phase]');
  if (!button) return;
  loadPhase(button.dataset.phase);
}

function onLayerGridClick(event) {
  const button = event.target.closest('[data-layer]');
  if (!button) return;
  toggleLayer(button.dataset.layer);
}

function isTypingTargetForShortcuts(target) {
  if (!target) return false;
  const element = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
  if (!element) return false;
  if (element.closest?.('[contenteditable="true"]')) return true;
  const tagName = String(element.tagName || '').toUpperCase();
  if (tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT') return true;
  return Boolean(element.isContentEditable);
}

function relayEmbeddedShortcutToHost(event) {
  if (!isEmbeddedMode || !canPostToSandboxHost()) return false;
  if (isTypingTargetForShortcuts(event.target)) return false;

  const key = String(event.key || '').toLowerCase();
  const hasCommandKey = Boolean(event.ctrlKey || event.metaKey);
  const isViewportShortcut = (
    key === 'w'
    || key === 'e'
    || key === 'f'
    || key === 'q'
    || key === 'i'
    || key === 'l'
    || key === 'escape'
  );
  const isDuplicateShortcut = hasCommandKey && key === 'd';
  if (!isViewportShortcut && !isDuplicateShortcut) return false;

  event.preventDefault();
  event.stopPropagation();

  postSandboxMessage('shortcut', {
    key,
    ctrlKey: Boolean(event.ctrlKey),
    metaKey: Boolean(event.metaKey),
    shiftKey: Boolean(event.shiftKey),
    altKey: Boolean(event.altKey),
    repeat: Boolean(event.repeat)
  });
  return true;
}

function onKeyDown(event) {
  if (relayEmbeddedShortcutToHost(event)) return;
  if (isTypingTargetForShortcuts(event.target)) return;

  const key = event.key.toLowerCase();
  if (key === '1') {
    applyView('full');
  } else if (key === '2') {
    applyView('cut');
  } else if (key === '3') {
    applyView('both');
  } else if (key === 'l') {
    setShowLabels(!state.showLabels);
  } else if (key === 'r') {
    resetScene();
  } else if (event.key === ' ') {
    event.preventDefault();
    triggerImpulse();
  } else if (key === 'm') {
    toggleSidebar();
  } else if (key === 'escape') {
    setSelectedSandboxObject(null, 'object-clear');
  }
}

function clearDragFollowContext() {
  interaction.dragPlane = null;
  interaction.dragAnchorWorld = null;
  interaction.dragTargetParent = null;
  interaction.dragTargetObjectId = null;
  interaction.dragTargetLayerKey = null;
  interaction.dragStartObjectOffset = null;
  interaction.dragStartLayerOffset = null;
}

function updateRayFromPointerEvent(event) {
  if (!interaction.raycaster || !interaction.pointer || !camera || !renderer) {
    return false;
  }

  const canvas = renderer.domElement;
  const rect = canvas.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;

  interaction.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  interaction.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  interaction.raycaster.setFromCamera(interaction.pointer, camera);
  return true;
}

function intersectPointerWithDragPlane(event) {
  if (!interaction.dragPlane) return null;
  if (!updateRayFromPointerEvent(event)) return null;
  const hit = new THREE.Vector3();
  return interaction.raycaster.ray.intersectPlane(interaction.dragPlane, hit) ? hit : null;
}

function beginCursorFollowDragForObject(event, objectId) {
  const object3d = state.phaseObjectRegistry[objectId];
  if (!object3d || !camera) return false;

  const world = new THREE.Vector3();
  object3d.getWorldPosition(world);
  const normal = new THREE.Vector3();
  camera.getWorldDirection(normal);
  interaction.dragPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, world);

  const hit = intersectPointerWithDragPlane(event);
  if (!hit) {
    clearDragFollowContext();
    return false;
  }

  interaction.dragAnchorWorld = hit;
  interaction.dragTargetParent = object3d.parent || null;
  interaction.dragTargetObjectId = objectId;
  interaction.dragTargetLayerKey = null;
  interaction.dragStartObjectOffset = getObjectOffset(objectId);
  interaction.dragStartLayerOffset = null;
  return true;
}

function beginCursorFollowDragForLayer(event, layerKey, anchorObject = null) {
  if (!layerKey || !camera) return false;

  let reference = anchorObject;
  if (!reference) {
    reference = (state.phaseLayerRegistry[layerKey] || []).find((item) => item.visible) || null;
  }
  if (!reference) return false;

  const world = new THREE.Vector3();
  reference.getWorldPosition(world);
  const normal = new THREE.Vector3();
  camera.getWorldDirection(normal);
  interaction.dragPlane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, world);

  const hit = intersectPointerWithDragPlane(event);
  if (!hit) {
    clearDragFollowContext();
    return false;
  }

  interaction.dragAnchorWorld = hit;
  interaction.dragTargetParent = reference.parent || null;
  interaction.dragTargetLayerKey = layerKey;
  interaction.dragTargetObjectId = null;
  interaction.dragStartLayerOffset = getLayerOffset(layerKey);
  interaction.dragStartObjectOffset = null;
  return true;
}

function findMovableObjectAtPointer(event) {
  if (!updateRayFromPointerEvent(event)) {
    return null;
  }

  const roots = Object.values(state.phaseObjectRegistry).filter((object3d) => object3d.visible);
  if (!roots.length) return null;

  const hits = interaction.raycaster.intersectObjects(roots, true);
  for (const hit of hits) {
    let cursor = hit.object;
    while (cursor) {
      const objectId = cursor.userData?.sandboxObjectId;
      if (objectId && state.phaseObjectRegistry[objectId]) {
        const layerKey = cursor.userData?.layerKey || state.phaseObjectRegistry[objectId]?.userData?.layerKey;
        if (state.sandboxMoveMode.mode === 'layer' && state.sandboxMoveMode.layerKey && layerKey !== state.sandboxMoveMode.layerKey) {
          break;
        }
        return {
          objectId,
          object3d: state.phaseObjectRegistry[objectId]
        };
      }
      cursor = cursor.parent;
    }
  }

  return null;
}

function notifyLockedInteraction() {
  const now = Date.now();
  if (now < interactionNoticeCooldownUntil) return;
  interactionNoticeCooldownUntil = now + 900;
  dom.error.style.display = 'block';
  dom.error.textContent = 'Molecula bloqueada (Freeze). Desbloqueala para mover o rotar.';
  if (interactionNoticeTimer) {
    clearTimeout(interactionNoticeTimer);
  }
  interactionNoticeTimer = setTimeout(() => {
    if (dom.error.textContent?.includes('Molecula bloqueada (Freeze)')) {
      clearError();
    }
    interactionNoticeTimer = null;
  }, 1500);
}

function onPointerDown(event) {
  clearDragFollowContext();
  orbit.dragging = true;
  if (event.button === 2 && event.ctrlKey) {
    const picked = findMovableObjectAtPointer(event);
    if (picked?.objectId) {
      setSelectedSandboxObject(picked.objectId, 'object-select-rotate-quick');
      orbit.mode = 'rotate-object-quick';
    } else {
      orbit.mode = event.shiftKey ? 'pan' : 'orbit';
    }
  } else if (event.button === 0 && event.ctrlKey) {
    const picked = findMovableObjectAtPointer(event);
    if (picked?.objectId) {
      setSelectedSandboxObject(picked.objectId, 'object-select-quick');
      orbit.mode = 'move-object-quick';
      beginCursorFollowDragForObject(event, picked.objectId);
    } else {
      orbit.mode = event.shiftKey ? 'pan' : 'orbit';
    }
  } else if (state.sandboxMoveMode.enabled && state.sandboxMoveMode.mode === 'object' && event.button === 2 && !event.shiftKey) {
    const picked = findMovableObjectAtPointer(event);
    if (picked?.objectId) {
      setSelectedSandboxObject(picked.objectId, 'object-select-rotate');
      orbit.mode = 'rotate-object';
    } else if (state.sandboxMoveMode.objectId && state.phaseObjectRegistry[state.sandboxMoveMode.objectId]) {
      orbit.mode = 'rotate-object';
    } else {
      orbit.mode = 'pan';
    }
  } else if (state.sandboxMoveMode.enabled && event.button === 0 && !event.shiftKey) {
    if (state.sandboxMoveMode.mode === 'object') {
      const picked = findMovableObjectAtPointer(event);
      if (picked?.objectId) {
        setSelectedSandboxObject(picked.objectId, 'object-select');
        orbit.mode = 'move-object';
        beginCursorFollowDragForObject(event, picked.objectId);
      } else if (state.sandboxMoveMode.objectId && state.phaseObjectRegistry[state.sandboxMoveMode.objectId]) {
        orbit.mode = 'move-object';
        beginCursorFollowDragForObject(event, state.sandboxMoveMode.objectId);
      } else {
        orbit.mode = 'orbit';
      }
    } else if (state.sandboxMoveMode.layerKey) {
      orbit.mode = 'move-layer';
      const picked = findMovableObjectAtPointer(event);
      const anchorObject = picked?.object3d?.userData?.layerKey === state.sandboxMoveMode.layerKey
        ? picked.object3d
        : null;
      beginCursorFollowDragForLayer(event, state.sandboxMoveMode.layerKey, anchorObject);
    } else {
      orbit.mode = 'orbit';
    }
  } else {
    orbit.mode = event.button === 1 || event.button === 2 || event.shiftKey ? 'pan' : 'orbit';
  }
  orbit.lastX = event.clientX;
  orbit.lastY = event.clientY;
  renderer.domElement.setPointerCapture?.(event.pointerId);
}

function onPointerMove(event) {
  if (!orbit.dragging) return;
  const dx = event.clientX - orbit.lastX;
  const dy = event.clientY - orbit.lastY;

  if ((orbit.mode === 'move-object' || orbit.mode === 'move-object-quick') && state.sandboxMoveMode.objectId) {
    if (isObjectLocked(state.sandboxMoveMode.objectId)) {
      notifyLockedInteraction();
      orbit.lastX = event.clientX;
      orbit.lastY = event.clientY;
      return;
    }
    const hit = intersectPointerWithDragPlane(event);
    if (hit && interaction.dragAnchorWorld && interaction.dragStartObjectOffset && interaction.dragTargetObjectId === state.sandboxMoveMode.objectId) {
      let delta;
      if (interaction.dragTargetParent) {
        const localHit = interaction.dragTargetParent.worldToLocal(hit.clone());
        const localAnchor = interaction.dragTargetParent.worldToLocal(interaction.dragAnchorWorld.clone());
        delta = localHit.sub(localAnchor);
      } else {
        delta = hit.clone().sub(interaction.dragAnchorWorld);
      }

      const targetOffset = {
        x: interaction.dragStartObjectOffset.x + delta.x,
        y: interaction.dragStartObjectOffset.y + delta.y,
        z: interaction.dragStartObjectOffset.z + (event.altKey ? -dy * 0.02 : delta.z)
      };
      const currentOffset = getObjectOffset(state.sandboxMoveMode.objectId);
      setObjectOffset(state.sandboxMoveMode.objectId, {
        x: currentOffset.x + (targetOffset.x - currentOffset.x) * CURSOR_DRAG_SMOOTHING,
        y: currentOffset.y + (targetOffset.y - currentOffset.y) * CURSOR_DRAG_SMOOTHING,
        z: currentOffset.z + (targetOffset.z - currentOffset.z) * CURSOR_DRAG_SMOOTHING
      }, { sync: false });
    } else {
      const moveScale = Math.max(orbit.radius * 0.0015, 0.006);
      const dz = event.altKey ? -dy * moveScale : 0;
      nudgeObjectOffset(state.sandboxMoveMode.objectId, {
        x: dx * moveScale,
        y: -dy * moveScale,
        z: dz
      }, { sync: false });
    }
    syncToggleAllButton();
    updateStatusCard();
    queueSandboxSnapshot('object-drag');
  } else if ((orbit.mode === 'rotate-object' || orbit.mode === 'rotate-object-quick') && state.sandboxMoveMode.objectId) {
    if (isObjectLocked(state.sandboxMoveMode.objectId)) {
      notifyLockedInteraction();
      orbit.lastX = event.clientX;
      orbit.lastY = event.clientY;
      return;
    }
    const rotationScale = 0.008;
    nudgeObjectRotation(state.sandboxMoveMode.objectId, {
      x: -dy * rotationScale,
      y: dx * rotationScale,
      z: event.altKey ? dx * rotationScale * 0.65 : 0
    }, { sync: false });
    syncToggleAllButton();
    updateStatusCard();
    queueSandboxSnapshot('object-rotate');
  } else if (orbit.mode === 'move-layer' && state.sandboxMoveMode.layerKey) {
    const hit = intersectPointerWithDragPlane(event);
    if (hit && interaction.dragAnchorWorld && interaction.dragStartLayerOffset && interaction.dragTargetLayerKey === state.sandboxMoveMode.layerKey) {
      let delta;
      if (interaction.dragTargetParent) {
        const localHit = interaction.dragTargetParent.worldToLocal(hit.clone());
        const localAnchor = interaction.dragTargetParent.worldToLocal(interaction.dragAnchorWorld.clone());
        delta = localHit.sub(localAnchor);
      } else {
        delta = hit.clone().sub(interaction.dragAnchorWorld);
      }

      const targetOffset = {
        x: interaction.dragStartLayerOffset.x + delta.x,
        y: interaction.dragStartLayerOffset.y + delta.y,
        z: interaction.dragStartLayerOffset.z + (event.altKey ? -dy * 0.02 : delta.z)
      };
      const currentOffset = getLayerOffset(state.sandboxMoveMode.layerKey);
      setLayerOffset(state.sandboxMoveMode.layerKey, {
        x: currentOffset.x + (targetOffset.x - currentOffset.x) * CURSOR_DRAG_SMOOTHING,
        y: currentOffset.y + (targetOffset.y - currentOffset.y) * CURSOR_DRAG_SMOOTHING,
        z: currentOffset.z + (targetOffset.z - currentOffset.z) * CURSOR_DRAG_SMOOTHING
      }, { sync: false });
    } else {
      const moveScale = Math.max(orbit.radius * 0.0015, 0.006);
      const dz = event.altKey ? -dy * moveScale : 0;
      nudgeLayerOffset(state.sandboxMoveMode.layerKey, {
        x: dx * moveScale,
        y: -dy * moveScale,
        z: dz
      }, { sync: false });
    }
    syncToggleAllButton();
    updateStatusCard();
    queueSandboxSnapshot('layer-drag');
  } else if (orbit.mode === 'pan') {
    const panScale = orbit.radius * 0.0012;
    const forward = new THREE.Vector3().subVectors(orbit.target, camera.position).normalize();
    const right = new THREE.Vector3().crossVectors(forward, camera.up).normalize();
    const up = new THREE.Vector3().copy(camera.up).normalize();
    orbit.target.addScaledVector(right, -dx * panScale);
    orbit.target.addScaledVector(up, dy * panScale);
  } else {
    orbit.theta -= dx * 0.006;
    orbit.phi = clamp(orbit.phi + dy * 0.005, -1.05, 1.05);
  }

  orbit.lastX = event.clientX;
  orbit.lastY = event.clientY;
}

function onPointerUp() {
  orbit.dragging = false;
  orbit.mode = 'orbit';
  clearDragFollowContext();
}

function onWheel(event) {
  event.preventDefault();
  if (event.ctrlKey && state.sandboxMoveMode.objectId) {
    if (isObjectLocked(state.sandboxMoveMode.objectId)) {
      notifyLockedInteraction();
      return;
    }
    nudgeObjectOffset(state.sandboxMoveMode.objectId, { z: event.deltaY > 0 ? -0.35 : 0.35 }, { sync: false });
    syncToggleAllButton();
    updateStatusCard();
    queueSandboxSnapshot('object-wheel-z-quick');
    return;
  }
  if (state.sandboxMoveMode.enabled && state.sandboxMoveMode.mode === 'object' && state.sandboxMoveMode.objectId && event.shiftKey) {
    if (isObjectLocked(state.sandboxMoveMode.objectId)) {
      notifyLockedInteraction();
      return;
    }
    nudgeObjectOffset(state.sandboxMoveMode.objectId, { z: event.deltaY > 0 ? -0.35 : 0.35 }, { sync: false });
    syncToggleAllButton();
    updateStatusCard();
    queueSandboxSnapshot('object-wheel-z');
    return;
  }
  if (state.sandboxMoveMode.enabled && state.sandboxMoveMode.mode === 'layer' && state.sandboxMoveMode.layerKey && event.shiftKey) {
    nudgeLayerOffset(state.sandboxMoveMode.layerKey, { z: event.deltaY > 0 ? -0.35 : 0.35 }, { sync: false });
    syncToggleAllButton();
    updateStatusCard();
    queueSandboxSnapshot('layer-wheel-z');
    return;
  }
  orbit.radius = clamp(orbit.radius + event.deltaY * 0.01, 3, 84);
}

function updateCamera() {
  const x = orbit.target.x + Math.sin(orbit.theta) * Math.cos(orbit.phi) * orbit.radius;
  const y = orbit.target.y + Math.sin(orbit.phi) * orbit.radius;
  const z = orbit.target.z + Math.cos(orbit.theta) * Math.cos(orbit.phi) * orbit.radius;
  camera.position.set(x, y, z);
  camera.lookAt(orbit.target);
}

function amount(t, start, end, easing = 'inout') {
  if (t <= start) return 0;
  if (t >= end) return 1;
  const x = (t - start) / (end - start);
  return easing === 'out' ? easeOut(x) : easeInOut(x);
}

function peakAmount(t, start, peak, end) {
  if (t <= start || t >= end) return 0;
  if (t <= peak) return easeOut((t - start) / (peak - start));
  return 1 - easeInOut((t - peak) / (end - peak));
}

function animateStageActors(moduleState, t) {
  restoreStageActors(moduleState);

  const primingK = amount(t, BIOLOGICAL_STAGES.priming[0], BIOLOGICAL_STAGES.priming[1]);
  const fusionK = peakAmount(t, BIOLOGICAL_STAGES.fusion[0], 1.04, BIOLOGICAL_STAGES.fusion[1]);
  const scaffoldK = peakAmount(t, BIOLOGICAL_STAGES.scaffold[0], 0.64, BIOLOGICAL_STAGES.scaffold[1]);

  (moduleState.stageActors.scaffold || []).forEach((actor, index) => {
    actor.position.y = actor.userData.basePosition.y + Math.sin(index * 0.62) * 0.08 * scaffoldK;
    actor.rotation.z = actor.userData.baseRotation.z + Math.cos(index * 0.48) * 0.04 * scaffoldK;
  });

  (moduleState.stageActors.priming || []).forEach((actor, index) => {
    const direction = index % 2 === 0 ? -1 : 1;
    actor.position.y = actor.userData.basePosition.y - 0.12 * primingK;
    actor.rotation.z = actor.userData.baseRotation.z + direction * 0.12 * primingK;
    actor.scale.y = actor.userData.baseScale.y * (1 + 0.06 * primingK);
  });

  (moduleState.stageActors.fusion || []).forEach((actor, index) => {
    const spread = 1 + 0.08 * fusionK;
    actor.position.y = actor.userData.basePosition.y + 0.05 * fusionK;
    actor.scale.set(
      actor.userData.baseScale.x * spread,
      actor.userData.baseScale.y * (1 + 0.22 * fusionK),
      actor.userData.baseScale.z * spread
    );
    actor.rotation.y = actor.userData.baseRotation.y + (index - 1) * 0.02 * fusionK;
  });
}

function renderFrame() {
  const dt = clock.getDelta();
  updatePerformanceStats(dt);
  const wallTime = clock.getElapsedTime();
  if (state.activePhase !== 'nanocolumn' && state.phasePlaying) {
    state.phaseTime += dt * state.animationSpeed;
  }
  const time = state.activePhase === 'nanocolumn' ? wallTime * state.animationSpeed : state.phaseTime;
  updateCamera();

  state.wobblers.forEach((item) => {
    item.mesh.position.y = item.baseY + Math.sin(time * 1.3 + item.phase) * item.amp;
  });

  if (state.activePhase === 'nanocolumn' || state.phasePlaying) {
    state.phaseAnimations.forEach((animate) => {
      animate(time, dt);
    });
  }

  updateDidacticPlayback(dt * 1000);

  if (state.firing && state.activePhase === 'nanocolumn') updateImpulse(dt * state.animationSpeed);
  const selected = state.sandboxMoveMode.objectId
    ? state.phaseObjectRegistry[state.sandboxMoveMode.objectId]
    : null;
  if (state.selectedObjectOutline) {
    if (selected) {
      state.selectedObjectOutline.setFromObject(selected);
    } else {
      clearSelectedObjectOutline();
      clearSelectedPivot();
    }
  }
  if (state.selectedPivot && selected) {
    const world = new THREE.Vector3();
    selected.getWorldPosition(world);
    state.selectedPivot.position.copy(world);
    state.selectedPivot.scale.setScalar(clamp(orbit.radius * 0.055, 0.55, 2.3));
    state.selectedPivot.visible = isObjectVisible(state.sandboxMoveMode.objectId);
    const centerMaterial = state.selectedPivot.userData?.materials?.center;
    if (centerMaterial?.color && typeof centerMaterial.color.setHex === 'function') {
      const locked = isObjectLocked(state.sandboxMoveMode.objectId);
      centerMaterial.color.setHex(locked ? 0xffd166 : 0xffffff);
      centerMaterial.opacity = locked ? 0.98 : 0.94;
    }
  } else if (state.selectedPivot) {
    state.selectedPivot.visible = false;
  }
  renderer.render(scene, camera);
}

function updatePerformanceStats(dt) {
  if (!Number.isFinite(dt) || dt <= 0) return;
  const fps = 1 / dt;
  fpsSamples.push(fps);
  if (fpsSamples.length > FPS_SAMPLE_WINDOW) {
    fpsSamples.shift();
  }

  const sum = fpsSamples.reduce((acc, value) => acc + value, 0);
  const avg = fpsSamples.length ? sum / fpsSamples.length : fps;
  const min = fpsSamples.length ? Math.min(...fpsSamples) : fps;
  const max = fpsSamples.length ? Math.max(...fpsSamples) : fps;

  state.performance.fpsNow = fps;
  state.performance.fpsAvg = avg;
  state.performance.fpsMin = min;
  state.performance.fpsMax = max;
  state.performance.frameTimeMs = dt * 1000;
  state.performance.sampleSize = fpsSamples.length;
}

function updateImpulse(dt) {
  state.fireTime += dt;

  state.modules.forEach((moduleState) => {
    const t = state.fireTime - moduleState.phaseShift;
    if (t < 0) return;

    animateStageActors(moduleState, t);

    const calciumRise = amount(t, BIOLOGICAL_STAGES.calciumRise[0], BIOLOGICAL_STAGES.calciumRise[1], 'out');
    const calciumFall = amount(t, BIOLOGICAL_STAGES.calciumFall[0], BIOLOGICAL_STAGES.calciumFall[1]);
    const calciumIntensity = t < BIOLOGICAL_STAGES.calciumFall[0]
      ? 2.8 * calciumRise
      : 2.8 * (1 - calciumFall);
    moduleState.calciumLights.forEach((light) => {
      light.intensity = Math.max(0, calciumIntensity);
    });

    if (moduleState.vesicle) {
      const dockingK = amount(t, BIOLOGICAL_STAGES.docking[0], BIOLOGICAL_STAGES.docking[1]);
      const fusionK = peakAmount(t, BIOLOGICAL_STAGES.fusion[0], 1.04, BIOLOGICAL_STAGES.fusion[1]);
      const homeY = moduleState.vesicle.userData.home.y;
      const dockY = moduleState.vesicle.userData.dockY;
      moduleState.vesicle.position.y = THREE.MathUtils.lerp(homeY, dockY, dockingK);
      moduleState.vesicle.scale.set(
        1 + 0.04 * dockingK + 0.08 * fusionK,
        1 - 0.08 * dockingK - 0.14 * fusionK,
        1 + 0.04 * dockingK + 0.08 * fusionK
      );

      const coatVisibility = Math.max(0.12, 1 - dockingK * 0.82 - fusionK * 0.3);
      moduleState.vesicle.traverse((object3d) => {
        if (!object3d.userData?.interruptedDuringMobilization) return;
        object3d.visible = coatVisibility > 0.18;
        object3d.traverse((child) => {
          if (!child.material || typeof child.material.opacity !== 'number') return;
          child.material.transparent = true;
          child.material.opacity = Math.min(1, coatVisibility);
        });
      });
    }

    const releaseK = amount(t, BIOLOGICAL_STAGES.release[0], BIOLOGICAL_STAGES.release[1]);
    if (releaseK > 0) {
      moduleState.ntParticles.forEach((particle, index) => {
        particle.position.x = particle.userData.home.x + Math.sin(index * 1.15) * 1.8 * releaseK;
        particle.position.y = particle.userData.home.y - 6.2 * Math.pow(releaseK, 0.92);
        particle.position.z = particle.userData.home.z + Math.cos(index * 1.22) * 0.7 * releaseK;
      });
    }

    if (t > BIOLOGICAL_STAGES.receptors[0] && t < BIOLOGICAL_STAGES.receptors[1]) {
      const k = easeOut((t - BIOLOGICAL_STAGES.receptors[0]) / (BIOLOGICAL_STAGES.receptors[1] - BIOLOGICAL_STAGES.receptors[0]));
      moduleState.receptorLights.forEach((light) => {
        light.intensity = 2.4 * k;
      });
      moduleState.receptorGroups.forEach((receptor, index) => {
        const pulse = 1 + Math.sin((k + index * 0.2) * Math.PI) * 0.05;
        receptor.scale.set(pulse, pulse, pulse);
      });
    } else if (t >= BIOLOGICAL_STAGES.receptorDecay[0] && t < BIOLOGICAL_STAGES.receptorDecay[1]) {
      const k = (t - BIOLOGICAL_STAGES.receptorDecay[0]) / (BIOLOGICAL_STAGES.receptorDecay[1] - BIOLOGICAL_STAGES.receptorDecay[0]);
      moduleState.receptorLights.forEach((light) => {
        light.intensity = 2.4 * (1 - k);
      });
      moduleState.receptorGroups.forEach((receptor) => {
        receptor.scale.set(1, 1, 1);
      });
    }
  });

  if (state.fireTime > 3.7) {
    resetScene();
  }
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
}

function applyEmbeddedLayout() {
  if (!isEmbeddedMode) return;
  dom.sidebar.style.display = 'none';
  dom.sidebarToggle.style.display = 'none';
}

function canPostToSandboxHost() {
  return window.parent && window.parent !== window;
}

function getSandboxLayerItems() {
  return state.activeLayerItems.map((item) => {
    const manifestEntry = getElementManifestEntry(item.key);
    return {
      key: item.key,
      label: item.label,
      color: item.color,
      category: detectLayerCategory(item),
      clinicalName: manifestEntry?.clinicalName || item.label,
      tags: Array.isArray(manifestEntry?.tags) ? manifestEntry.tags : [],
      aliases: Array.isArray(manifestEntry?.layerKeys) ? manifestEntry.layerKeys : [item.key],
      elementId: manifestEntry?.id || null,
      elementFile: manifestEntry?.file || null,
      searchable: manifestEntry?.searchable !== false,
      visible: isLayerVisible(item.key),
      offset: getLayerOffset(item.key)
    };
  });
}

function getSandboxObjectOffsets() {
  const offsets = state.objectOffsetsByPhase[state.activePhase] || {};
  const normalized = {};
  Object.entries(offsets).forEach(([id, offset]) => {
    const x = Number(offset?.x || 0);
    const y = Number(offset?.y || 0);
    const z = Number(offset?.z || 0);
    if (Math.abs(x) < 0.0001 && Math.abs(y) < 0.0001 && Math.abs(z) < 0.0001) return;
    normalized[id] = { x, y, z };
  });
  return normalized;
}

function getSandboxObjectRotations() {
  const rotations = state.objectRotationsByPhase[state.activePhase] || {};
  const normalized = {};
  Object.entries(rotations).forEach(([id, rotation]) => {
    const x = Number(rotation?.x || 0);
    const y = Number(rotation?.y || 0);
    const z = Number(rotation?.z || 0);
    if (Math.abs(x) < 0.0001 && Math.abs(y) < 0.0001 && Math.abs(z) < 0.0001) return;
    normalized[id] = { x, y, z };
  });
  return normalized;
}

function getSandboxObjectScales() {
  const scales = state.objectScalesByPhase[state.activePhase] || {};
  const normalized = {};
  Object.entries(scales).forEach(([id, scale]) => {
    const x = Number(scale?.x || 1);
    const y = Number(scale?.y || 1);
    const z = Number(scale?.z || 1);
    if (Math.abs(x - 1) < 0.0001 && Math.abs(y - 1) < 0.0001 && Math.abs(z - 1) < 0.0001) return;
    normalized[id] = { x, y, z };
  });
  return normalized;
}

function getSandboxObjectStates() {
  const states = {};
  Object.keys(state.phaseObjectRegistry).forEach((id) => {
    const visible = isObjectVisible(id);
    const locked = isObjectLocked(id);
    if (visible === true && locked === false) return;
    states[id] = { visible, locked };
  });
  return states;
}

function getSandboxObjects() {
  return Object.entries(state.phaseObjectRegistry).map(([id, object3d]) => ({
    id,
    label: object3d.userData?.sandboxDisplayName || object3d.userData?.layerKey || id,
    layerKey: object3d.userData?.layerKey || null,
    assetId: object3d.userData?.sandboxAssetId || `legacy:${object3d.userData?.sandboxSourceObjectId || id}`,
    sourceObjectId: object3d.userData?.sandboxSourceObjectId || id,
    synthetic: object3d.userData?.sandboxSynthetic === true,
    visible: isObjectVisible(id),
    locked: isObjectLocked(id),
    offset: getObjectOffset(id),
    rotation: getObjectRotation(id),
    scale: getObjectScale(id)
  }));
}

function getSandboxSelectedObject() {
  const objectId = state.sandboxMoveMode.objectId;
  if (!objectId) return null;
  const object3d = state.phaseObjectRegistry[objectId];
  if (!object3d) return null;

  return {
    id: objectId,
    label: object3d.userData?.sandboxDisplayName || object3d.userData?.layerKey || objectId,
    layerKey: object3d.userData?.layerKey || null,
    assetId: object3d.userData?.sandboxAssetId || `legacy:${object3d.userData?.sandboxSourceObjectId || objectId}`,
    sourceObjectId: object3d.userData?.sandboxSourceObjectId || objectId,
    visible: isObjectVisible(objectId),
    locked: isObjectLocked(objectId),
    offset: getObjectOffset(objectId),
    rotation: getObjectRotation(objectId),
    scale: getObjectScale(objectId)
  };
}

function getDidacticSnapshot() {
  return {
    clips: state.didactic.clips.map((clip) => ({
      ...clip,
      steps: Array.isArray(clip.steps) ? clip.steps.map((step) => ({ ...step })) : [],
      tracks: Array.isArray(clip.tracks) ? clip.tracks.map((track) => ({ ...track })) : []
    })),
    activeClipId: state.didactic.activeClipId,
    playback: {
      ...state.didactic.playback
    }
  };
}

function getSandboxSnapshot() {
  const selectedObject = getSandboxSelectedObject();
  return {
    phaseKey: state.activePhase,
    viewMode: state.viewMode,
    vesicleModel: state.vesicleModel,
    showLabels: state.showLabels,
    layers: getSandboxLayerItems(),
    objects: getSandboxObjects(),
    objectOffsets: getSandboxObjectOffsets(),
    objectRotations: getSandboxObjectRotations(),
    objectScales: getSandboxObjectScales(),
    objectStates: getSandboxObjectStates(),
    phases: PHASE_ITEMS.map((item) => ({
      key: item.key,
      label: item.label,
      group: item.group
    })),
    dragMode: {
      enabled: state.sandboxMoveMode.enabled,
      mode: state.sandboxMoveMode.mode || 'layer',
      layerKey: state.sandboxMoveMode.layerKey,
      objectId: selectedObject?.id || null
    },
    precision: {
      ...state.transformPrecision,
      isolationActive: state.sandboxIsolation.active
    },
    sceneHydration: {
      warnings: Array.isArray(state.sceneHydrationReport?.warnings)
        ? [...state.sceneHydrationReport.warnings]
        : [],
      appliedCount: Number(state.sceneHydrationReport?.appliedCount || 0),
      skippedCount: Number(state.sceneHydrationReport?.skippedCount || 0),
      timestamp: Number(state.sceneHydrationReport?.timestamp || 0)
    },
    didactic: getDidacticSnapshot(),
    selectedObject,
    performance: {
      fpsNow: Number(state.performance.fpsNow || 0),
      fpsAvg: Number(state.performance.fpsAvg || 0),
      fpsMin: Number(state.performance.fpsMin || 0),
      fpsMax: Number(state.performance.fpsMax || 0),
      frameTimeMs: Number(state.performance.frameTimeMs || 0),
      sampleSize: Number(state.performance.sampleSize || 0)
    },
    timestamp: Date.now()
  };
}

function postSandboxMessage(type, payload = {}) {
  if (!canPostToSandboxHost()) return;
  window.parent.postMessage({
    channel: SANDBOX_CHANNEL,
    type,
    payload
  }, '*');
}

function sendSandboxResponse(requestId, ok, result = null, error = null) {
  if (!canPostToSandboxHost()) return;
  window.parent.postMessage({
    channel: SANDBOX_CHANNEL,
    type: 'response',
    requestId,
    ok,
    result,
    error
  }, '*');
}

function queueSandboxSnapshot(reason = 'sync') {
  if (!sandboxBridgeReady) return;
  sandboxSnapshotReason = reason;
  if (sandboxSnapshotQueued) return;

  sandboxSnapshotQueued = true;
  queueMicrotask(() => {
    sandboxSnapshotQueued = false;
    postSandboxMessage('snapshot', {
      reason: sandboxSnapshotReason,
      snapshot: getSandboxSnapshot()
    });
  });
}

function applySandboxComposition(payload = {}) {
  if (payload.phaseKey && phaseKeys.has(payload.phaseKey) && payload.phaseKey !== state.activePhase) {
    loadPhase(payload.phaseKey);
  }

  if ((payload.vesicleModel === 'schematic' || payload.vesicleModel === 'molecular') && payload.vesicleModel !== state.vesicleModel) {
    setVesicleModel(payload.vesicleModel);
  }

  if (payload.showLabels === false && payload.showLabels !== state.showLabels) {
    setShowLabels(false);
  }

  if (payload.viewMode && ['full', 'cut', 'both'].includes(payload.viewMode) && payload.viewMode !== state.viewMode) {
    applyView(payload.viewMode);
  }

  if (payload.layerVisibility && typeof payload.layerVisibility === 'object') {
    Object.entries(payload.layerVisibility).forEach(([key, visible]) => {
      if (typeof visible !== 'boolean') return;
      if (!state.phaseLayerRegistry[key]) return;
      setLayerVisibility(key, visible);
    });
  }

  if (payload.layerOffsets && typeof payload.layerOffsets === 'object') {
    Object.entries(payload.layerOffsets).forEach(([key, offset]) => {
      if (!state.phaseLayerRegistry[key]) return;
      if (!offset || typeof offset !== 'object') return;
      setLayerOffset(key, offset, { sync: false });
    });
    applyPhaseLayerVisibility();
  }

  if (payload.objectOffsets && typeof payload.objectOffsets === 'object') {
    Object.entries(payload.objectOffsets).forEach(([objectId, offset]) => {
      if (!state.phaseObjectRegistry[objectId]) return;
      if (!offset || typeof offset !== 'object') return;
      setObjectOffset(objectId, offset, { sync: false, ignoreLock: true, applyPrecision: false });
    });
    syncToggleAllButton();
    updateStatusCard();
  }

  if (payload.objectRotations && typeof payload.objectRotations === 'object') {
    Object.entries(payload.objectRotations).forEach(([objectId, rotation]) => {
      if (!state.phaseObjectRegistry[objectId]) return;
      if (!rotation || typeof rotation !== 'object') return;
      setObjectRotation(objectId, rotation, { sync: false, ignoreLock: true, applyPrecision: false });
    });
    syncToggleAllButton();
    updateStatusCard();
  }

  if (payload.objectScales && typeof payload.objectScales === 'object') {
    Object.entries(payload.objectScales).forEach(([objectId, scale]) => {
      if (!state.phaseObjectRegistry[objectId]) return;
      if (!scale || typeof scale !== 'object') return;
      setObjectScale(objectId, scale, { sync: false, ignoreLock: true });
    });
    syncToggleAllButton();
    updateStatusCard();
  }

  if (payload.objectStates && typeof payload.objectStates === 'object') {
    Object.entries(payload.objectStates).forEach(([objectId, objectState]) => {
      if (!state.phaseObjectRegistry[objectId]) return;
      if (!objectState || typeof objectState !== 'object') return;
      if (typeof objectState.visible === 'boolean') {
        setObjectVisible(objectId, objectState.visible, { sync: false });
      }
      if (typeof objectState.locked === 'boolean') {
        setObjectLocked(objectId, objectState.locked, { sync: false });
      }
    });
    syncToggleAllButton();
    updateStatusCard();
  }

  if (payload.precision && typeof payload.precision === 'object') {
    setTransformPrecision(payload.precision);
  }

  if (payload.selectedObjectId !== undefined) {
    setSelectedSandboxObject(payload.selectedObjectId, 'composition-selected-object');
  }
}

function normalizeCaptureSize(value, fallback) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return clamp(Math.round(numeric), 128, 4096);
}

function normalizeCaptureScale(value, fallback = 1) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return clamp(numeric, 0.5, 2);
}

function normalizeCapturePixelRatio(value, fallback = 1) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return fallback;
  return clamp(numeric, 0.5, 3);
}

function captureViewPng(payload = {}) {
  if (!renderer || !scene || !camera) {
    throw new Error('Motor de render no disponible para exportar PNG.');
  }

  const width = normalizeCaptureSize(payload.width, 1920);
  const height = normalizeCaptureSize(payload.height, 1080);
  const transparent = payload.transparent === true;
  const preserveViewAppearance = payload.preserveViewAppearance !== false;
  const captureScale = normalizeCaptureScale(payload.captureScale, 1);
  const requestedPixelRatio = normalizeCapturePixelRatio(payload.pixelRatio, 1);
  const exportPixelRatio = normalizeCapturePixelRatio(requestedPixelRatio * captureScale, 1);

  const previousAspect = camera.aspect;
  const previousBackground = scene.background;
  const previousFog = scene.fog;
  const previousRenderTarget = renderer.getRenderTarget();
  const previousXrEnabled = renderer.xr ? renderer.xr.enabled : false;
  const previousPixelRatio = typeof renderer.getPixelRatio === 'function' ? renderer.getPixelRatio() : 1;
  const previousSize = renderer.getSize(new THREE.Vector2());
  const previousAutoClear = renderer.autoClear;
  const previousClearColor = typeof renderer.getClearColor === 'function'
    ? renderer.getClearColor(new THREE.Color()).clone()
    : null;
  const previousClearAlpha = typeof renderer.getClearAlpha === 'function'
    ? renderer.getClearAlpha()
    : 1;

  try {
    if (renderer.xr) {
      renderer.xr.enabled = false;
    }

    renderer.setRenderTarget(null);
    renderer.autoClear = true;
    renderer.setPixelRatio(exportPixelRatio);
    renderer.setSize(width, height, false);

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    if (transparent) {
      scene.background = null;
      if (!preserveViewAppearance) {
        scene.fog = null;
      }
      if (typeof renderer.setClearAlpha === 'function') {
        renderer.setClearAlpha(0);
      }
    } else if (typeof renderer.setClearAlpha === 'function') {
      renderer.setClearAlpha(1);
    }

    renderer.clear(true, true, true);
    renderer.render(scene, camera);

    const dataUrl = renderer.domElement.toDataURL('image/png');
    if (typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/png;base64,')) {
      throw new Error('No se pudo capturar el visor 3D como PNG.');
    }

    const outputWidth = Math.max(1, Math.round(width * exportPixelRatio));
    const outputHeight = Math.max(1, Math.round(height * exportPixelRatio));

    return {
      dataUrl,
      width: outputWidth,
      height: outputHeight,
      transparent
    };
  } finally {
    scene.background = previousBackground;
    scene.fog = previousFog;
    camera.aspect = previousAspect;
    camera.updateProjectionMatrix();
    renderer.setRenderTarget(previousRenderTarget || null);
    renderer.setPixelRatio(previousPixelRatio);
    renderer.setSize(previousSize.x, previousSize.y, false);
    renderer.autoClear = previousAutoClear;
    if (previousClearColor && typeof renderer.setClearColor === 'function') {
      renderer.setClearColor(previousClearColor, previousClearAlpha);
    } else if (typeof renderer.setClearAlpha === 'function') {
      renderer.setClearAlpha(previousClearAlpha);
    }
    if (renderer.xr) {
      renderer.xr.enabled = previousXrEnabled;
    }
    renderer.clear(true, true, true);
    renderer.render(scene, camera);
  }
}

function runSandboxCommand(command, payload) {
  if (command === 'getSnapshot') {
    return getSandboxSnapshot();
  }

  if (command === 'captureViewPng') {
    return captureViewPng(payload || {});
  }

  if (command === 'loadPhase') {
    if (!phaseKeys.has(payload?.phaseKey)) {
      throw new Error('Fase invalida.');
    }
    loadPhase(payload.phaseKey);
    return getSandboxSnapshot();
  }

  if (command === 'setViewMode') {
    if (!['full', 'cut', 'both'].includes(payload?.viewMode)) {
      throw new Error('Vista invalida.');
    }
    applyView(payload.viewMode);
    return getSandboxSnapshot();
  }

  if (command === 'setLayerVisibility') {
    if (typeof payload?.key !== 'string' || typeof payload?.visible !== 'boolean') {
      throw new Error('Datos invalidos para capa.');
    }
    if (!setLayerVisibility(payload.key, payload.visible)) {
      throw new Error('La capa no esta disponible en esta fase.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'setAllLayersVisibility') {
    if (typeof payload?.visible !== 'boolean') {
      throw new Error('Datos invalidos para visibilidad global.');
    }
    setAllLayersVisible(payload.visible);
    return getSandboxSnapshot();
  }

  if (command === 'setShowLabels') {
    if (typeof payload?.visible !== 'boolean') {
      throw new Error('Datos invalidos para etiquetas.');
    }
    setShowLabels(payload.visible);
    return getSandboxSnapshot();
  }

  if (command === 'setVesicleModel') {
    if (!['schematic', 'molecular'].includes(payload?.model)) {
      throw new Error('Modelo de vesicula invalido.');
    }
    setVesicleModel(payload.model);
    return getSandboxSnapshot();
  }

  if (command === 'setLayerOffset') {
    if (typeof payload?.key !== 'string' || !payload?.offset || typeof payload.offset !== 'object') {
      throw new Error('Datos invalidos para mover capa.');
    }
    if (!setLayerOffset(payload.key, payload.offset)) {
      throw new Error('La capa no esta disponible en esta fase.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'nudgeLayerOffset') {
    if (typeof payload?.key !== 'string' || !payload?.delta || typeof payload.delta !== 'object') {
      throw new Error('Datos invalidos para ajuste de capa.');
    }
    if (!nudgeLayerOffset(payload.key, payload.delta)) {
      throw new Error('La capa no esta disponible en esta fase.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'resetLayerOffset') {
    if (typeof payload?.key !== 'string') {
      throw new Error('Capa invalida.');
    }
    if (!resetLayerOffset(payload.key)) {
      throw new Error('La capa no esta disponible en esta fase.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'resetAllLayerOffsets') {
    resetAllLayerOffsets();
    return getSandboxSnapshot();
  }

  if (command === 'setObjectOffset') {
    if (typeof payload?.id !== 'string' || !payload?.offset || typeof payload.offset !== 'object') {
      throw new Error('Datos invalidos para mover molecula.');
    }
    if (!setObjectOffset(payload.id, payload.offset)) {
      throw new Error(buildObjectCommandFailureMessage(payload.id, 'moverla'));
    }
    return getSandboxSnapshot();
  }

  if (command === 'setObjectRotation') {
    if (typeof payload?.id !== 'string' || !payload?.rotation || typeof payload.rotation !== 'object') {
      throw new Error('Datos invalidos para rotar molecula.');
    }
    if (!setObjectRotation(payload.id, payload.rotation)) {
      throw new Error(buildObjectCommandFailureMessage(payload.id, 'rotarla'));
    }
    return getSandboxSnapshot();
  }

  if (command === 'setObjectScale') {
    if (typeof payload?.id !== 'string' || !payload?.scale || typeof payload.scale !== 'object') {
      throw new Error('Datos invalidos para escalar molecula.');
    }
    if (!setObjectScale(payload.id, payload.scale)) {
      throw new Error(buildObjectCommandFailureMessage(payload.id, 'escalarla'));
    }
    return getSandboxSnapshot();
  }

  if (command === 'setObjectTransform') {
    if (typeof payload?.id !== 'string' || !payload?.transform || typeof payload.transform !== 'object') {
      throw new Error('Datos invalidos para transformar molecula.');
    }
    if (!setObjectTransform(payload.id, payload.transform)) {
      throw new Error(buildObjectCommandFailureMessage(payload.id, 'transformarla'));
    }
    return getSandboxSnapshot();
  }

  if (command === 'nudgeObjectOffset') {
    if (typeof payload?.id !== 'string' || !payload?.delta || typeof payload.delta !== 'object') {
      throw new Error('Datos invalidos para ajuste de molecula.');
    }
    if (!nudgeObjectOffset(payload.id, payload.delta)) {
      throw new Error(buildObjectCommandFailureMessage(payload.id, 'moverla'));
    }
    return getSandboxSnapshot();
  }

  if (command === 'nudgeObjectRotation') {
    if (typeof payload?.id !== 'string' || !payload?.delta || typeof payload.delta !== 'object') {
      throw new Error('Datos invalidos para ajuste de rotacion.');
    }
    if (!nudgeObjectRotation(payload.id, payload.delta)) {
      throw new Error(buildObjectCommandFailureMessage(payload.id, 'rotarla'));
    }
    return getSandboxSnapshot();
  }

  if (command === 'nudgeObjectScale') {
    if (typeof payload?.id !== 'string' || !payload?.delta || typeof payload.delta !== 'object') {
      throw new Error('Datos invalidos para ajuste de escala.');
    }
    if (!nudgeObjectScale(payload.id, payload.delta)) {
      throw new Error(buildObjectCommandFailureMessage(payload.id, 'escalarla'));
    }
    return getSandboxSnapshot();
  }

  if (command === 'resetObjectOffset') {
    if (typeof payload?.id !== 'string') {
      throw new Error('Molecula invalida.');
    }
    if (!resetObjectOffset(payload.id)) {
      throw new Error(buildObjectCommandFailureMessage(payload.id, 'reiniciar su posicion'));
    }
    return getSandboxSnapshot();
  }

  if (command === 'resetObjectRotation') {
    if (typeof payload?.id !== 'string') {
      throw new Error('Molecula invalida.');
    }
    if (!resetObjectRotation(payload.id)) {
      throw new Error(buildObjectCommandFailureMessage(payload.id, 'reiniciar su rotacion'));
    }
    return getSandboxSnapshot();
  }

  if (command === 'resetObjectScale') {
    if (typeof payload?.id !== 'string') {
      throw new Error('Molecula invalida.');
    }
    if (!resetObjectScale(payload.id)) {
      throw new Error(buildObjectCommandFailureMessage(payload.id, 'reiniciar su escala'));
    }
    return getSandboxSnapshot();
  }

  if (command === 'resetObjectTransform') {
    if (typeof payload?.id !== 'string') {
      throw new Error('Molecula invalida.');
    }
    if (!resetObjectTransform(payload.id)) {
      throw new Error('La molecula no esta disponible en esta fase.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'resetAllObjectOffsets') {
    resetAllObjectOffsets();
    return getSandboxSnapshot();
  }

  if (command === 'resetAllObjectRotations') {
    resetAllObjectRotations();
    return getSandboxSnapshot();
  }

  if (command === 'resetAllObjectScales') {
    resetAllObjectScales();
    return getSandboxSnapshot();
  }

  if (command === 'setObjectVisible') {
    if (typeof payload?.id !== 'string' || typeof payload?.visible !== 'boolean') {
      throw new Error('Datos invalidos de visibilidad para molecula.');
    }
    if (!setObjectVisible(payload.id, payload.visible)) {
      throw new Error('La molecula no esta disponible en esta fase.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'setObjectLocked') {
    if (typeof payload?.id !== 'string' || typeof payload?.locked !== 'boolean') {
      throw new Error('Datos invalidos de lock para molecula.');
    }
    if (!setObjectLocked(payload.id, payload.locked)) {
      throw new Error('La molecula no esta disponible en esta fase.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'setTransformPrecision') {
    setTransformPrecision(payload || {});
    return getSandboxSnapshot();
  }

  if (command === 'setDidacticClips') {
    const clips = Array.isArray(payload?.clips) ? payload.clips : [];
    const activeClipId = typeof payload?.activeClipId === 'string' ? payload.activeClipId : null;
    setDidacticClips(clips, activeClipId);
    return getSandboxSnapshot();
  }

  if (command === 'setActiveClip') {
    const clipId = typeof payload?.clipId === 'string' ? payload.clipId : '';
    const clip = getDidacticClipById(clipId);
    if (!clip) {
      throw new Error('Clip didactico no encontrado.');
    }
    state.didactic.activeClipId = clip.clipId;
    state.didactic.playback.clipId = clip.clipId;
    state.didactic.playback.currentStepIndex = 0;
    state.didactic.playback.currentTimeMs = 0;
    applyDidacticStep(clip, 0, { immediate: true });
    queueSandboxSnapshot('didactic-active-clip');
    return getSandboxSnapshot();
  }

  if (command === 'playClip') {
    const clipId = typeof payload?.clipId === 'string' ? payload.clipId : null;
    if (!playDidacticClip(clipId)) {
      throw new Error('No hay clip didactico para reproducir.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'pauseClip') {
    pauseDidacticClip();
    return getSandboxSnapshot();
  }

  if (command === 'stopClip') {
    stopDidacticClip();
    return getSandboxSnapshot();
  }

  if (command === 'goToStep') {
    const clipId = typeof payload?.clipId === 'string' ? payload.clipId : null;
    const stepIndex = Number(payload?.stepIndex);
    if (!Number.isFinite(stepIndex)) {
      throw new Error('stepIndex invalido.');
    }
    if (!goToDidacticStep(clipId, stepIndex)) {
      throw new Error('No se pudo ir al paso solicitado.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'scrubTimeline') {
    const clipId = typeof payload?.clipId === 'string' ? payload.clipId : null;
    const timeMs = Number(payload?.timeMs);
    if (!Number.isFinite(timeMs)) {
      throw new Error('timeMs invalido.');
    }
    if (!scrubDidacticTimeline(clipId, timeMs)) {
      throw new Error('No se pudo ajustar timeline.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'duplicateSelectedObject') {
    const duplicateId = duplicateSelectedObject(payload || {});
    if (!duplicateId) {
      throw new Error('No hay molecula seleccionada para duplicar.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'isolateSelectedObject') {
    if (!isolateSelectedObject()) {
      throw new Error('No hay molecula seleccionada para aislar.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'hideNonSelectedObjects') {
    if (!hideNonSelectedObjects()) {
      throw new Error('No hay molecula seleccionada.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'restoreIsolation') {
    if (!restoreIsolatedVisibility()) {
      throw new Error('No hay visibilidad previa para restaurar.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'setDragMode') {
    const enabled = Boolean(payload?.enabled);
    const layerKey = typeof payload?.key === 'string' ? payload.key : null;
    const mode = payload?.mode === 'object' ? 'object' : 'layer';
    if (mode === 'layer' && enabled && layerKey && !state.phaseLayerRegistry[layerKey]) {
      throw new Error('La capa seleccionada no existe en esta fase.');
    }
    state.sandboxMoveMode.enabled = enabled;
    state.sandboxMoveMode.mode = mode;
    state.sandboxMoveMode.layerKey = enabled && mode === 'layer' ? layerKey : null;
    if (!enabled) {
      setSelectedSandboxObject(null, 'drag-mode-disabled');
    } else if (mode === 'layer') {
      setSelectedSandboxObject(null, 'drag-mode-layer');
    } else if (state.sandboxMoveMode.objectId && !state.phaseObjectRegistry[state.sandboxMoveMode.objectId]) {
      setSelectedSandboxObject(null, 'drag-mode-invalid-object');
    }
    queueSandboxSnapshot('drag-mode');
    return getSandboxSnapshot();
  }

  if (command === 'clearObjectSelection') {
    setSelectedSandboxObject(null, 'object-clear');
    return getSandboxSnapshot();
  }

  if (command === 'focusSelectedObject') {
    if (!centerSelectedObject()) {
      throw new Error('No hay molecula seleccionada para centrar.');
    }
    orbit.radius = clamp(orbit.radius, 6, 42);
    return getSandboxSnapshot();
  }

  if (command === 'frameSelectedObject') {
    if (!frameSelectedObject()) {
      throw new Error('No hay molecula seleccionada para encuadrar.');
    }
    return getSandboxSnapshot();
  }

  if (command === 'hydrateSceneInstances') {
    hydrateSceneInstances(
      Array.isArray(payload?.instances) ? payload.instances : [],
      {
        selectedInstanceId: typeof payload?.selectedInstanceId === 'string'
          ? payload.selectedInstanceId
          : ''
      }
    );
    return getSandboxSnapshot();
  }

  if (command === 'applyComposition') {
    applySandboxComposition(payload);
    return getSandboxSnapshot();
  }

  throw new Error('Comando no soportado.');
}

function onSandboxMessage(event) {
  if (event.source !== window.parent) return;
  const data = event.data;
  if (!data || data.channel !== SANDBOX_CHANNEL || data.type !== 'command') return;

  try {
    const result = runSandboxCommand(data.command, data.payload);
    sendSandboxResponse(data.requestId, true, result, null);
  } catch (error) {
    sendSandboxResponse(data.requestId, false, null, error?.message || 'Error en comando sandbox.');
  }
}

function setupSandboxBridge() {
  if (sandboxBridgeReady) return;
  sandboxBridgeReady = true;
  window.addEventListener('message', onSandboxMessage);
  postSandboxMessage('ready', { snapshot: getSandboxSnapshot() });
}

function showError(message) {
  dom.error.style.display = 'block';
  dom.error.textContent = message;
  queueSandboxSnapshot('error');
}

function clearError() {
  dom.error.style.display = 'none';
  dom.error.textContent = '';
}


