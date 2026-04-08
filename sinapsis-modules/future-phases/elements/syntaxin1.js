import { FUTURE_PHASE_COLORS, FUTURE_PHASE_SCALES } from '../data/future-tokens.js';

export function createSyntaxin1({ THREE, geometries, renderKit }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.syntaxin1, 0.34, 0.02);

  const stalk = renderKit.createTube(FUTURE_PHASE_COLORS.syntaxin1, [
    new THREE.Vector3(0, -0.92, 0),
    new THREE.Vector3(0.04, -0.32, 0.04),
    new THREE.Vector3(-0.02, 0.38, -0.04),
    new THREE.Vector3(0, FUTURE_PHASE_SCALES.snareLength * 0.5, 0)
  ], 0.09, 24);
  group.add(stalk);

  const anchor = new THREE.Mesh(geometries.cylinder10, material);
  anchor.scale.set(0.08, 0.34, 0.08);
  anchor.position.y = -1.1;
  group.add(anchor);

  const habc = new THREE.Mesh(geometries.sphereSmall, material);
  habc.scale.set(0.16, 0.12, 0.14);
  habc.position.set(-0.08, 0.22, 0.04);
  group.add(habc);

  const habcMate = new THREE.Mesh(geometries.sphereSmall, material);
  habcMate.scale.set(0.1, 0.12, 0.1);
  habcMate.position.set(0.1, 0.04, -0.02);
  group.add(habcMate);

  const neck = new THREE.Mesh(geometries.sphereSmall, material);
  neck.scale.set(0.08, 0.08, 0.08);
  neck.position.set(0.0, -0.38, 0.02);
  group.add(neck);

  return group;
}
