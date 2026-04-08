import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

export function createDynaminCollar({
  THREE,
  renderKit,
  radius = 0.34,
  height = 0.54,
  turns = 2.2,
  pitch = 0.12
}) {
  const group = new THREE.Group();
  const points = [];
  const segments = 40;

  for (let index = 0; index <= segments; index += 1) {
    const t = index / segments;
    const angle = t * Math.PI * 2 * turns;
    points.push(new THREE.Vector3(
      Math.cos(angle) * radius,
      height * 0.5 - t * height + Math.sin(angle * 0.5) * pitch,
      Math.sin(angle) * radius * 0.84
    ));
  }

  const helix = renderKit.createTube(FUTURE_PHASE_COLORS.endocyticProtein, points, 0.04, 54);
  group.add(helix);

  for (let index = 4; index < points.length; index += 6) {
    const node = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 10),
      renderKit.standardMaterial(FUTURE_PHASE_COLORS.endocyticProtein, 0.24, 0.02)
    );
    node.scale.set(0.08, 0.06, 0.08);
    node.position.copy(points[index]);
    group.add(node);
  }

  const ringTop = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.026, 10, 28),
    renderKit.standardMaterial(FUTURE_PHASE_COLORS.endocyticProtein, 0.26, 0.02)
  );
  ringTop.rotation.x = Math.PI * 0.5;
  ringTop.position.y = height * 0.3;
  group.add(ringTop);

  const ringBottom = ringTop.clone();
  ringBottom.position.y = -height * 0.3;
  group.add(ringBottom);

  return group;
}
