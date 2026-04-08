import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';
import { createSyntaxin1 } from './syntaxin1.js';
import { createSNAP25 } from './snap25.js';
import { createSynaptobrevin } from './synaptobrevin.js';

export function createSNAREBundle({ THREE, geometries, renderKit, tightness = 0.5 }) {
  const group = new THREE.Group();

  const syntaxin = createSyntaxin1({ THREE, geometries, renderKit });
  const snap25 = createSNAP25({ THREE, renderKit });
  const synaptobrevin = createSynaptobrevin({ THREE, geometries, renderKit });

  syntaxin.scale.setScalar(1 + tightness * 0.04);
  snap25.scale.setScalar(1 + tightness * 0.08);
  synaptobrevin.position.x = 0.18 - tightness * 0.18;
  synaptobrevin.position.z = 0.1 - tightness * 0.1;
  synaptobrevin.rotation.y = tightness * 0.7;

  const zipper = renderKit.createTube(FUTURE_PHASE_COLORS.snap25, [
    new THREE.Vector3(-0.08, -0.62, -0.04),
    new THREE.Vector3(-0.02, -0.12, 0.06),
    new THREE.Vector3(0.04, 0.42, -0.04),
    new THREE.Vector3(0.02, 0.96 + tightness * 0.24, 0.02)
  ], 0.034 + tightness * 0.008, 22);

  const clamp = renderKit.createEllipsoid(FUTURE_PHASE_COLORS.synaptotagmin1, {
    x: 0.16,
    y: 0.08,
    z: 0.12
  }, 0.2, 0.02);
  clamp.position.set(0.02, -0.76 + tightness * 0.04, 0);

  const crown = new THREE.Mesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(FUTURE_PHASE_COLORS.syntaxin1, 0.2, 0.02)
  );
  crown.scale.set(0.12, 0.1, 0.12);
  crown.position.set(0.02, 1.04 + tightness * 0.16, 0);

  group.add(syntaxin, snap25, synaptobrevin, zipper, clamp, crown);
  return group;
}
