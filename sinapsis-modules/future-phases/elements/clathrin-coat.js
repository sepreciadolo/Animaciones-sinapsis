import { FUTURE_PHASE_COLORS } from '../data/future-tokens.js';

function createArcPoints(THREE, radius, yTop, yBottom, angle, depthScale) {
  const points = [];
  for (let i = 0; i <= 14; i += 1) {
    const t = i / 14;
    const y = yTop + (yBottom - yTop) * t;
    const r = Math.sin((1 - t) * Math.PI * 0.5) * radius;
    points.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r * depthScale));
  }
  return points;
}

function createRingPoints(THREE, radius, y, depthScale) {
  const points = [];
  for (let i = 0; i <= 24; i += 1) {
    const angle = (i / 24) * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius * depthScale));
  }
  return points;
}

export function createClathrinCoat({ THREE, renderKit, radius = 1.8, depthScale = 0.9 }) {
  const group = new THREE.Group();
  const levels = [0.18, -0.52, -1.18];
  levels.forEach((y, index) => {
    const ring = renderKit.createTube(FUTURE_PHASE_COLORS.clathrin, createRingPoints(THREE, radius * (1 - index * 0.18), y, depthScale), 0.06, 44);
    group.add(ring);
  });

  [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3].forEach((angle, index) => {
    const arch = renderKit.createTube(
      FUTURE_PHASE_COLORS.clathrin,
      createArcPoints(THREE, radius * 0.94, 0.18, -1.56 + Math.sin(index) * 0.08, angle, depthScale),
      0.055,
      26
    );
    group.add(arch);
  });

  [0, Math.PI / 3, (2 * Math.PI) / 3, Math.PI, (4 * Math.PI) / 3, (5 * Math.PI) / 3].forEach((angle) => {
    const strut = renderKit.createTube(
      FUTURE_PHASE_COLORS.clathrin,
      [
        new THREE.Vector3(Math.cos(angle) * radius * 0.76, -0.46, Math.sin(angle) * radius * 0.76 * depthScale),
        new THREE.Vector3(0, -0.82, 0),
        new THREE.Vector3(Math.cos(angle + Math.PI / 6) * radius * 0.58, -1.18, Math.sin(angle + Math.PI / 6) * radius * 0.58 * depthScale)
      ],
      0.03,
      16
    );
    group.add(strut);
  });

  return group;
}
