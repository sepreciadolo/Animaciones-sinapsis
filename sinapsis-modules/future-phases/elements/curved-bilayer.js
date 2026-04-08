import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

function setInstance(dummy, mesh, index, position, quaternion, scale) {
  dummy.position.copy(position);
  dummy.quaternion.copy(quaternion);
  dummy.scale.copy(scale);
  dummy.updateMatrix();
  mesh.setMatrixAt(index, dummy.matrix);
}

export function createCurvedBilayer({
  THREE,
  geometries,
  renderKit,
  points,
  rows = 3,
  rowSpacing = 0.22,
  thickness = 0.42,
  headRadius = 0.12,
  innerHeadRadius = 0.108,
  tailRadius = 0.03,
  headDepth = 0.16,
  innerHeadDepth = 0.13,
  tailDepth = 0.05,
  samplesPerUnit = 5.5,
  closed = false,
  centerTint = 0xd7dde5,
  centerOpacity = 0.22
}) {
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)),
    closed,
    'catmullrom',
    0.45
  );
  const sampleCount = Math.max(18, Math.round(curve.getLength() * samplesPerUnit));
  const instanceCount = sampleCount * rows;
  const group = new THREE.Group();
  const centerRowIndex = Math.floor((rows - 1) * 0.5);
  const outerCenterLine = [];
  const innerCenterLine = [];

  const outerHeads = new THREE.InstancedMesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(FUTURE_PHASE_COLORS.membraneRim, 0.34, 0.0),
    instanceCount
  );
  const innerHeads = new THREE.InstancedMesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(0xcfd5dd, 0.42, 0.0),
    instanceCount
  );
  const tails = new THREE.InstancedMesh(
    geometries.cylinder10,
    renderKit.standardMaterial(FUTURE_PHASE_COLORS.membraneCore, 0.7, 0.0),
    instanceCount
  );

  const centerTube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(24, sampleCount), thickness * 0.16, 12, closed),
    new THREE.MeshPhysicalMaterial({
      color: centerTint,
      roughness: 0.54,
      metalness: 0.0,
      transparent: true,
      opacity: centerOpacity,
      clearcoat: 0.04
    })
  );
  const midPlaneGlow = new THREE.Mesh(
    new THREE.TubeGeometry(curve, Math.max(24, sampleCount), thickness * 0.22, 12, closed),
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf0f6,
      roughness: 0.34,
      metalness: 0.0,
      transparent: true,
      opacity: centerOpacity * 0.42,
      depthWrite: false
    })
  );

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const baseNormal = new THREE.Vector3();
  const tangent = new THREE.Vector3();
  let instanceIndex = 0;

  for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex += 1) {
    const t = sampleCount === 1 ? 0 : sampleIndex / (sampleCount - 1);
    const point = curve.getPointAt(t);
    tangent.copy(curve.getTangentAt(Math.min(0.999, t + 0.0001))).normalize();
    baseNormal.set(-tangent.y, tangent.x, 0);
    if (baseNormal.lengthSq() < 0.0001) {
      baseNormal.set(0, 1, 0);
    }
    baseNormal.normalize();

    for (let row = 0; row < rows; row += 1) {
      const rowOffset = (row - (rows - 1) * 0.5) * rowSpacing;
      const pointWithDepth = point.clone();
      pointWithDepth.z += rowOffset;

      const wave = 1 + 0.04 * Math.sin(sampleIndex * 0.38 + row * 0.62) + 0.02 * Math.cos(sampleIndex * 0.53 - row * 0.4);
      const outerPosition = pointWithDepth.clone().add(baseNormal.clone().multiplyScalar((thickness * 0.5) * wave));
      const innerPosition = pointWithDepth.clone().add(baseNormal.clone().multiplyScalar((-thickness * 0.5) * wave));
      const tailDirection = innerPosition.clone().sub(outerPosition).normalize();
      const tailQuaternion = new THREE.Quaternion().setFromUnitVectors(up, tailDirection);
      const tailCenter = outerPosition.clone().lerp(innerPosition, 0.5);

      if (row === centerRowIndex) {
        outerCenterLine.push(outerPosition.clone());
        innerCenterLine.push(innerPosition.clone());
      }

      setInstance(
        dummy,
        outerHeads,
        instanceIndex,
        outerPosition,
        new THREE.Quaternion(),
        new THREE.Vector3(headRadius * 1.04, headRadius, headDepth)
      );
      setInstance(
        dummy,
        innerHeads,
        instanceIndex,
        innerPosition,
        new THREE.Quaternion(),
        new THREE.Vector3(innerHeadRadius * 1.02, innerHeadRadius, innerHeadDepth)
      );
      setInstance(
        dummy,
        tails,
        instanceIndex,
        tailCenter,
        tailQuaternion,
        new THREE.Vector3(tailRadius, thickness * 0.52, tailDepth)
      );

      instanceIndex += 1;
    }
  }

  [outerHeads, innerHeads, tails].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });

  centerTube.castShadow = true;
  centerTube.receiveShadow = true;
  midPlaneGlow.receiveShadow = true;

  let outerRibbon = null;
  let innerRibbon = null;
  if (outerCenterLine.length > 3 && innerCenterLine.length > 3) {
    const outerCurve = new THREE.CatmullRomCurve3(outerCenterLine, closed, 'catmullrom', 0.45);
    const innerCurve = new THREE.CatmullRomCurve3(innerCenterLine, closed, 'catmullrom', 0.45);

    outerRibbon = new THREE.Mesh(
      new THREE.TubeGeometry(outerCurve, Math.max(18, sampleCount - 2), Math.max(0.016, headRadius * 0.24), 10, closed),
      new THREE.MeshPhysicalMaterial({
        color: FUTURE_PHASE_COLORS.membraneRim,
        roughness: 0.28,
        metalness: 0.0,
        transparent: true,
        opacity: 0.34,
        clearcoat: 0.08
      })
    );
    innerRibbon = new THREE.Mesh(
      new THREE.TubeGeometry(innerCurve, Math.max(18, sampleCount - 2), Math.max(0.012, innerHeadRadius * 0.2), 10, closed),
      new THREE.MeshPhysicalMaterial({
        color: 0xe8edf4,
        roughness: 0.32,
        metalness: 0.0,
        transparent: true,
        opacity: 0.22,
        clearcoat: 0.04
      })
    );
    outerRibbon.castShadow = true;
    outerRibbon.receiveShadow = true;
    innerRibbon.receiveShadow = true;
  }

  group.add(midPlaneGlow, centerTube, tails, outerHeads, innerHeads);
  if (outerRibbon && innerRibbon) {
    group.add(outerRibbon, innerRibbon);
  }
  group.userData.curve = curve;
  return group;
}

export function createProfileFill({
  THREE,
  points,
  ceilingY,
  color = 0xdde4ea,
  opacity = 0.46,
  z = -0.26
}) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], ceilingY);
  points.forEach(([x, y]) => shape.lineTo(x, y));
  shape.lineTo(points[points.length - 1][0], ceilingY);
  shape.closePath();

  const mesh = new THREE.Mesh(
    new THREE.ShapeGeometry(shape, 40),
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.4,
      metalness: 0.0,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  mesh.position.z = z;
  return mesh;
}
