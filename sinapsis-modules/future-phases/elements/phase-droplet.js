import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createPhaseDroplet({ THREE, radius = 1.6, color = FUTURE_PHASE_COLORS.llpsDroplet, opacity = 0.28, scale = [1, 1, 1] }) {
  const group = new THREE.Group();
  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 24, 22),
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.16,
      metalness: 0,
      transparent: true,
      opacity,
      transmission: 0.18,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22
    })
  );
  shell.scale.set(scale[0], scale[1], scale[2]);
  group.add(shell);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.82, 18, 16),
    new THREE.MeshStandardMaterial({ color, roughness: 0.2, metalness: 0, transparent: true, opacity: Math.min(opacity + 0.14, 0.66) })
  );
  core.scale.set(scale[0] * 0.92, scale[1] * 0.9, scale[2] * 0.92);
  group.add(core);

  [
    { x: -radius * 0.24, y: radius * 0.16, z: radius * 0.12, s: 0.18 },
    { x: radius * 0.18, y: -radius * 0.08, z: -radius * 0.14, s: 0.14 },
    { x: radius * 0.02, y: radius * 0.3, z: -radius * 0.08, s: 0.1 }
  ].forEach((spec, index) => {
    const seed = new THREE.Mesh(
      new THREE.SphereGeometry(radius * spec.s, 14, 12),
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.18,
        metalness: 0,
        transparent: true,
        opacity: Math.min(0.24 + opacity * 0.6 + index * 0.04, 0.54),
        depthWrite: false
      })
    );
    seed.position.set(spec.x, spec.y, spec.z);
    seed.scale.set(scale[0] * 0.94, scale[1] * 0.9, scale[2] * 0.94);
    group.add(seed);
  });

  return group;
}
