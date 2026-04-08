import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createEndocyticBud({ THREE, renderKit, radius = 1.7, neckRadius = 0.28, neckLength = 0.8, depthScale = 0.94, detached = false }) {
  const group = new THREE.Group();
  const membraneMaterial = renderKit.standardMaterial(FUTURE_PHASE_COLORS.membraneRim, 0.24, 0.02, { side: THREE.DoubleSide });
  const coreMaterial = renderKit.standardMaterial(FUTURE_PHASE_COLORS.membraneCore, 0.42, 0.02, { side: THREE.DoubleSide });

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 28, 20, 0, Math.PI * 2, 0.08, Math.PI * 0.84),
    membraneMaterial
  );
  shell.scale.z = depthScale;
  shell.position.y = -radius * 0.22;
  group.add(shell);

  const lumen = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.82, 20, 16, 0, Math.PI * 2, 0.08, Math.PI * 0.84),
    new THREE.MeshStandardMaterial({ color: FUTURE_PHASE_COLORS.membraneCore, roughness: 0.5, metalness: 0.01, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
  );
  lumen.scale.z = depthScale * 0.92;
  lumen.position.y = -radius * 0.28;
  group.add(lumen);

  if (!detached) {
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 18), membraneMaterial);
    neck.scale.set(neckRadius, neckLength, neckRadius * depthScale);
    neck.position.y = radius * 0.56;
    group.add(neck);

    const neckRing = new THREE.Mesh(new THREE.TorusGeometry(neckRadius * 1.08, 0.045, 10, 24), coreMaterial);
    neckRing.rotation.x = Math.PI * 0.5;
    neckRing.position.y = radius * 0.92;
    neckRing.scale.z = depthScale;
    group.add(neckRing);
  }

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.88, 0.08, 10, 38), coreMaterial);
  rim.rotation.x = Math.PI * 0.5;
  rim.position.y = radius * 0.6;
  rim.scale.z = depthScale;
  group.add(rim);

  const crown = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.62, 0.05, 10, 24), membraneMaterial);
  crown.rotation.x = Math.PI * 0.5;
  crown.position.y = radius * 0.18;
  crown.scale.z = depthScale * 0.96;
  group.add(crown);

  return group;
}
