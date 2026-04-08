import { FUTURE_PHASE_COLORS, FUTURE_PHASE_SCALES } from '../data/future-tokens.js';
import { createMembrane } from '../../elements/membrane.js';

export function createPhaseScene({ THREE, id, x = 0, y = 0, z = 0 }) {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.userData.phase = id;

  const layers = {};
  const layerItems = [];
  const knownLayers = new Set();
  const animations = [];
  let viewGroups = null;
  let viewModeHandler = null;

  return {
    group,
    layers,
    layerItems,
    animations,
    get viewGroups() {
      return viewGroups;
    },
    get onViewModeChange() {
      return viewModeHandler;
    },
    registerLayer(key, label, color, object3d) {
      if (!layers[key]) layers[key] = [];
      layers[key].push(object3d);
      if (!knownLayers.has(key)) {
        layerItems.push({ key, label, color });
        knownLayers.add(key);
      }
      object3d.userData.layer = key;
      return object3d;
    },
    addAnimation(callback) {
      animations.push(callback);
      return callback;
    },
    defineViews(groups) {
      viewGroups = groups;
      return groups;
    },
    setViewMode(handler) {
      viewModeHandler = handler;
      return handler;
    }
  };
}

export function addPanelLabel({ THREE, renderKit, group, text, x, y, z = 0, width = 4.8, color = FUTURE_PHASE_COLORS.label }) {
  const label = renderKit.createLabelSprite(text, color, width);
  label.position.set(x, y, z);
  group.add(label);
  return label;
}

export function createMembraneStrip({ THREE, geometries, renderKit, width = FUTURE_PHASE_SCALES.membraneWidth, depth = FUTURE_PHASE_SCALES.membraneDepth, y = 0, upper = true }) {
  const holder = new THREE.Group();
  holder.position.y = y;
  holder.add(createMembrane({ THREE, geometries, renderKit, mode: 'full', y: 0, width, depth, upper }));
  return holder;
}

export function createSoftBackdrop({ THREE, width = 34, height = 16, color = 0xf3f6fb, opacity = 0.22 }) {
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
  );
  plane.position.z = -2.4;
  return plane;
}

export function createFocusHalo({ THREE, width = 4.8, height = 3.6, color = 0xe5edf8, opacity = 0.14, z = -1.0 }) {
  const halo = new THREE.Mesh(
    new THREE.SphereGeometry(1, 28, 20),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
  );
  halo.scale.set(width * 0.5, height * 0.5, 0.16);
  halo.position.z = z;
  return halo;
}

export function createGroundBand({ THREE, width = 8.0, height = 2.0, color = 0xebf0f7, opacity = 0.1, z = -1.2 }) {
  const band = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })
  );
  band.position.z = z;
  return band;
}
