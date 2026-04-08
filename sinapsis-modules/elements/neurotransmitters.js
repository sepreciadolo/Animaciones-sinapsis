import { SCENE_COLORS, PROPORTIONS } from '../core/constants.js';
import { randomPointInCoronalDisk, randomPointInSphere } from '../core/helpers.js';

export function createNeurotransmitterCloud({ THREE, geometries, renderKit, mode, count = 24 }) {
  const group = new THREE.Group();
  const particles = [];
  const radius = PROPORTIONS.vesicle * PROPORTIONS.unit * 0.34;
  const palette = [SCENE_COLORS.glutamate, 0x82e6ff, 0x53cfff];

  for (let index = 0; index < count; index += 1) {
    const particle = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.basicMaterial(palette[index % palette.length])
    );
    particle.scale.set(0.11, 0.09, mode === 'cut' ? 0.05 : 0.09);
    particle.position.copy(mode === 'cut' ? randomPointInCoronalDisk(radius) : randomPointInSphere(radius));
    particle.userData.home = particle.position.clone();
    particle.castShadow = false;

    const satellite = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.basicMaterial(palette[(index + 1) % palette.length], { transparent: true, opacity: 0.82 })
    );
    satellite.scale.set(0.05, 0.04, mode === 'cut' ? 0.03 : 0.04);
    satellite.position.set(0.08, 0.02, index % 2 === 0 ? -0.03 : 0.03);
    particle.add(satellite);

    const satelliteB = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.basicMaterial(palette[(index + 2) % palette.length], { transparent: true, opacity: 0.72 })
    );
    satelliteB.scale.set(0.04, 0.035, mode === 'cut' ? 0.025 : 0.035);
    satelliteB.position.set(-0.06, -0.02, index % 2 === 0 ? 0.03 : -0.03);
    particle.add(satelliteB);

    group.add(particle);
    particles.push(particle);
  }

  return { group, particles };
}
