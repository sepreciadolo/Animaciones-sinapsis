export function createScaffoldStrand({ THREE, renderKit, color, points, radius = 0.07, segments = 26 }) {
  const vectors = points.map((point) => point instanceof THREE.Vector3 ? point : new THREE.Vector3(point[0], point[1], point[2]));
  const group = new THREE.Group();
  const strand = renderKit.createTube(color, vectors, radius, segments);
  group.add(strand);

  const companion = renderKit.createTube(
    color,
    vectors.map((point, index) => point.clone().add(new THREE.Vector3(0, 0.04 - index * 0.02, index % 2 === 0 ? 0.04 : -0.04))),
    radius * 0.46,
    Math.max(14, Math.round(segments * 0.82))
  );
  group.add(companion);
  return group;
}
