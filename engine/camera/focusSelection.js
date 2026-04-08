export function centerCameraOnSelection(cameraState, worldPoint, options = {}) {
  if (!cameraState?.target || !worldPoint) return false;
  cameraState.target.copy(worldPoint);
  if (Number.isFinite(options.minRadius) || Number.isFinite(options.maxRadius)) {
    const minRadius = Number.isFinite(options.minRadius) ? Number(options.minRadius) : 4;
    const maxRadius = Number.isFinite(options.maxRadius) ? Number(options.maxRadius) : 42;
    cameraState.radius = Math.min(maxRadius, Math.max(minRadius, Number(cameraState.radius || 14)));
  }
  return true;
}

export function frameSelectionBounds(THREE, cameraState, object3d, options = {}) {
  if (!THREE || !cameraState?.target || !object3d) return false;
  const box = new THREE.Box3().setFromObject(object3d);
  if (box.isEmpty()) return false;

  const center = new THREE.Vector3();
  const size = new THREE.Vector3();
  box.getCenter(center);
  box.getSize(size);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const fovDeg = Number(cameraState.fovDeg || 36);
  const fovRad = THREE.MathUtils.degToRad(fovDeg);
  const fitDistance = (maxDim * 0.75) / Math.tan(fovRad / 2);
  const padding = Number.isFinite(options.paddingMultiplier) ? Number(options.paddingMultiplier) : 1.35;

  cameraState.target.copy(center);
  cameraState.radius = Math.min(
    Number.isFinite(options.maxRadius) ? Number(options.maxRadius) : 84,
    Math.max(
      Number.isFinite(options.minRadius) ? Number(options.minRadius) : 3,
      fitDistance * padding
    )
  );

  return true;
}
