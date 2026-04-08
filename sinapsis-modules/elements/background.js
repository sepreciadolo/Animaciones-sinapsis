import { SCENE_COLORS } from '../core/constants.js';

export function createSceneAtmosphere({ THREE, renderKit }) {
  const group = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 110),
    new THREE.MeshPhongMaterial({ color: SCENE_COLORS.cytBottom, transparent: true, opacity: 0.11, shininess: 6, depthWrite: false })
  );
  floor.rotation.x = -Math.PI * 0.5;
  floor.position.set(0, -17.5, -12);
  group.add(floor);

  const haze = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 44),
    renderKit.basicMaterial(SCENE_COLORS.haze, { transparent: true, opacity: 0.045, depthWrite: false })
  );
  haze.position.set(0, -4.5, -28);
  group.add(haze);

  return group;
}
