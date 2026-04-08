import { MODULE_DIMENSIONS } from '../data/layout.js';
import { SCENE_COLORS, UI_LAYER_ITEMS } from '../core/constants.js';
import { createMembrane } from '../elements/membrane.js';
import { createModuleGuides } from '../elements/guides.js';
import { createCompartmentRegions } from '../elements/regions.js';
import { buildPresynapticAssembly } from './presynaptic-assembly.js';
import { buildPostsynapticAssembly } from './postsynaptic-assembly.js';
import { buildAdhesionAssembly } from './adhesion-assembly.js';

export function buildSynapseModule(context) {
  const { THREE, root, renderKit, mode, x, label, showGuides = false, showLabels = true, phaseShift = 0, wobblers = [], layerVisibility = {} } = context;
  const group = new THREE.Group();
  group.position.x = x;
  root.add(group);

  const layers = Object.fromEntries(UI_LAYER_ITEMS.map((item) => [item.key, []]));
  const registerLayer = (key, object3d) => {
    if (!layers[key]) layers[key] = [];
    layers[key].push(object3d);
    object3d.visible = layerVisibility[key] !== false;
    return object3d;
  };

  const stageActors = {
    priming: [],
    fusion: [],
    scaffold: []
  };

  const registerStageActor = (key, object3d) => {
    if (!stageActors[key]) stageActors[key] = [];
    object3d.userData.basePosition = object3d.position.clone();
    object3d.userData.baseScale = object3d.scale.clone();
    object3d.userData.baseRotation = new THREE.Euler(object3d.rotation.x, object3d.rotation.y, object3d.rotation.z);
    stageActors[key].push(object3d);
    return object3d;
  };

  const moduleState = {
    mode,
    phaseShift,
    group,
    layers,
    registerLayer,
    stageActors,
    registerStageActor,
    compartments: null,
    vesicle: null,
    ntParticles: [],
    calciumLights: [],
    receptorLights: [],
    receptorGroups: [],
    label: null,
    guides: null
  };

  const width = MODULE_DIMENSIONS.width;
  const depth = MODULE_DIMENSIONS.depth;
  const upperY = MODULE_DIMENSIONS.upperY;
  const lowerY = MODULE_DIMENSIONS.lowerY;

  const labelSprite = renderKit.createLabelSprite(label, mode === 'cut' ? SCENE_COLORS.labelCut : SCENE_COLORS.labelFull, 8.8);
  labelSprite.position.set(0, 9.8, 0);
  labelSprite.visible = showLabels;
  group.add(labelSprite);
  moduleState.label = labelSprite;

  const regions = createCompartmentRegions({ THREE, renderKit, mode, width, depth, upperY, lowerY });
  group.add(regions.group);
  moduleState.compartments = regions.regions;

  const upperMembrane = createMembrane({ THREE, geometries: context.geometries, renderKit, mode, y: upperY, width, depth, upper: true });
  const lowerMembrane = createMembrane({ THREE, geometries: context.geometries, renderKit, mode, y: lowerY, width, depth, upper: false });
  group.add(upperMembrane, lowerMembrane);
  registerLayer('membranes', upperMembrane);
  registerLayer('membranes', lowerMembrane);

  const guides = createModuleGuides({ THREE, mode, width, depth });
  guides.visible = showGuides;
  group.add(guides);
  moduleState.guides = guides;

  const assemblyContext = {
    ...context,
    group,
    moduleState,
    upperY,
    lowerY,
    wobblers
  };

  buildPresynapticAssembly(assemblyContext);
  buildPostsynapticAssembly(assemblyContext);
  buildAdhesionAssembly(assemblyContext);

  return moduleState;
}
