import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createSyntaxin1({ THREE, renderKit, mode }) {
  const group = new THREE.Group();

  const left = renderKit.createTube(SCENE_COLORS.syntaxin1, [
    new THREE.Vector3(-0.54, 0.0, 0),
    new THREE.Vector3(-0.22, 0.18, compressDepth(mode, -0.06, 0.18)),
    new THREE.Vector3(0.0, 0.06, 0)
  ], 0.05, 18);
  const right = renderKit.createTube(SCENE_COLORS.syntaxin1, [
    new THREE.Vector3(0.54, 0.0, 0),
    new THREE.Vector3(0.22, 0.18, compressDepth(mode, 0.06, 0.18)),
    new THREE.Vector3(0.0, 0.06, 0)
  ], 0.05, 18);
  const center = renderKit.createTube(SCENE_COLORS.syntaxin1, [
    new THREE.Vector3(0.0, -0.24, 0),
    new THREE.Vector3(0.02, 0.02, compressDepth(mode, 0.04, 0.18)),
    new THREE.Vector3(0.0, 0.34, 0)
  ], 0.036, 14);
  group.add(left, right, center);

  return group;
}

export function createFusionMachinery({ THREE, geometries, renderKit, mode }) {
  const group = new THREE.Group();
  const bridgeMaterial = renderKit.standardMaterial(SCENE_COLORS.fusionMachinery, 0.28, 0.03);

  const collar = new THREE.Mesh(geometries.box, bridgeMaterial);
  collar.scale.set(0.92, 0.12, mode === 'cut' ? 0.1 : 0.22);
  collar.position.set(0, 0.0, 0);
  group.add(collar);

  [-0.34, 0.34].forEach((x) => {
    const arm = new THREE.Mesh(geometries.cylinder10, bridgeMaterial);
    arm.scale.set(0.06, 0.22, mode === 'cut' ? 0.04 : 0.06);
    arm.position.set(x, 0.18, 0);
    arm.rotation.z = x < 0 ? 0.26 : -0.26;
    group.add(arm);
  });

  const bundle = renderKit.createTube(SCENE_COLORS.fusionMachinery, [
    new THREE.Vector3(-0.14, 0.22, compressDepth(mode, -0.06, 0.18)),
    new THREE.Vector3(-0.04, 0.44, compressDepth(mode, 0.02, 0.18)),
    new THREE.Vector3(0.06, 0.62, compressDepth(mode, -0.02, 0.18)),
    new THREE.Vector3(0.16, 0.82, compressDepth(mode, 0.04, 0.18))
  ], 0.042, 18);
  group.add(bundle);

  const clamp = new THREE.Mesh(geometries.sphereSmall, bridgeMaterial);
  clamp.scale.set(0.16, 0.12, mode === 'cut' ? 0.08 : 0.12);
  clamp.position.set(0, 0.28, 0);
  group.add(clamp);

  const syntaxin = createSyntaxin1({ THREE, renderKit, mode });
  syntaxin.position.y = -0.06;
  group.add(syntaxin);

  return group;
}
