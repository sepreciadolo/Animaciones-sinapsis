import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createFusionPore({ THREE, geometries, renderKit, openness = 0.5 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(FUTURE_PHASE_COLORS.fusionPore, 0.22, 0.02);

  const pore = new THREE.Mesh(geometries.cylinder10, material);
  pore.scale.set(0.08 + openness * 0.18, 0.32 + openness * 0.08, 0.08 + openness * 0.18);
  group.add(pore);

  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14 + openness * 0.18, 0.035, 10, 28), material);
  ring.rotation.x = Math.PI * 0.5;
  ring.position.y = 0.06;
  group.add(ring);

  const flareTop = new THREE.Mesh(geometries.sphereSmall, material);
  flareTop.scale.set(0.22 + openness * 0.2, 0.08 + openness * 0.06, 0.22 + openness * 0.2);
  flareTop.position.y = 0.24;
  group.add(flareTop);

  const flareBottom = new THREE.Mesh(geometries.sphereSmall, material);
  flareBottom.scale.set(0.18 + openness * 0.14, 0.06 + openness * 0.05, 0.18 + openness * 0.14);
  flareBottom.position.y = -0.18;
  group.add(flareBottom);

  return group;
}
