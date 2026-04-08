import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';

export function createMembrane({ THREE, geometries, renderKit, mode, y, width, depth, upper }) {
  const group = new THREE.Group();
  group.position.y = y;

  const zStep = mode === 'cut' ? depth + 1 : 0.54;
  const points = [];
  let rowIndex = 0;

  for (let pz = -depth * 0.5; pz <= depth * 0.5; pz += zStep) {
    const stagger = mode === 'cut' ? 0 : (rowIndex % 2) * 0.22;
    for (let px = -width * 0.5; px <= width * 0.5; px += 0.44) {
      points.push([px + stagger, compressDepth(mode, pz, 0.12)]);
    }
    rowIndex += 1;
  }

  const headMaterial = renderKit.standardMaterial(SCENE_COLORS.membraneHead, 0.28, 0.01, {
    side: mode === 'cut' ? THREE.DoubleSide : THREE.FrontSide
  });
  const tailMaterial = renderKit.standardMaterial(SCENE_COLORS.membraneTail, 0.62, 0.02, {
    side: mode === 'cut' ? THREE.DoubleSide : THREE.FrontSide
  });

  const outerHeads = new THREE.InstancedMesh(geometries.sphereSmall, headMaterial, points.length);
  const innerHeads = new THREE.InstancedMesh(geometries.sphereSmall, headMaterial, points.length);
  const tailA = new THREE.InstancedMesh(geometries.cylinder8, tailMaterial, points.length);
  const tailB = new THREE.InstancedMesh(geometries.cylinder8, tailMaterial, points.length);
  const dummy = new THREE.Object3D();
  const outerPalette = [SCENE_COLORS.membraneHead, 0xd8e3ef, 0xcfddec];
  const innerPalette = [0xc0cddd, 0xbac7d8, 0xc7d2e0];
  const tailPalette = [SCENE_COLORS.membraneTail, 0x617487, 0x536677];

  const outerY = upper ? 0.34 : -0.34;
  const innerY = upper ? 0.04 : -0.04;
  const tailY = (outerY + innerY) * 0.5;
  const headDepth = mode === 'cut' ? 0.11 : 0.18;
  const tailDepth = mode === 'cut' ? 0.028 : 0.045;

  points.forEach(([px, pz], index) => {
    dummy.rotation.set(0, 0, 0);
    dummy.position.set(px, outerY, pz);
    dummy.scale.set(0.16, 0.16, headDepth);
    dummy.updateMatrix();
    outerHeads.setMatrixAt(index, dummy.matrix);
    outerHeads.setColorAt(index, new THREE.Color(outerPalette[index % outerPalette.length]));

    dummy.position.set(px, innerY, pz);
    dummy.scale.set(0.14, 0.14, mode === 'cut' ? 0.1 : 0.16);
    dummy.updateMatrix();
    innerHeads.setMatrixAt(index, dummy.matrix);
    innerHeads.setColorAt(index, new THREE.Color(innerPalette[(index + 1) % innerPalette.length]));

    dummy.position.set(px - 0.05, tailY, pz);
    dummy.scale.set(0.03, 0.32, tailDepth);
    dummy.rotation.set(0, 0, 0.015);
    dummy.updateMatrix();
    tailA.setMatrixAt(index, dummy.matrix);
    tailA.setColorAt(index, new THREE.Color(tailPalette[index % tailPalette.length]));

    dummy.position.set(px + 0.05, tailY, pz);
    dummy.scale.set(0.03, 0.32, tailDepth);
    dummy.rotation.set(0, 0, -0.015);
    dummy.updateMatrix();
    tailB.setMatrixAt(index, dummy.matrix);
    tailB.setColorAt(index, new THREE.Color(tailPalette[(index + 1) % tailPalette.length]));
  });

  [outerHeads, innerHeads, tailA, tailB].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
  });

  group.add(outerHeads, innerHeads, tailA, tailB);
  return group;
}
