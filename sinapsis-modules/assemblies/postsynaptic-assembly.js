import { POSTSYNAPTIC_LAYOUT } from '../data/layout.js';
import { SCENE_COLORS } from '../core/constants.js';
import { compressDepth } from '../core/helpers.js';
import { createAMPAR } from '../elements/ampar.js';
import { createNMDAR } from '../elements/nmdar.js';
import { createLRRTM2 } from '../elements/lrrtm2.js';
import { createPsd95Chain } from '../elements/psd95.js';
import { createGKAP } from '../elements/gkap.js';
import { createSHANK } from '../elements/shank.js';

export function buildPostsynapticAssembly(context) {
  const { THREE, mode, group, moduleState, lowerY, renderKit } = context;
  const postsyn = new THREE.Group();
  postsyn.position.y = lowerY - 0.02;
  group.add(postsyn);

  const psdMaterial = renderKit.standardMaterial(SCENE_COLORS.psd95, 0.18, 0.02);
  const gkapMaterial = renderKit.standardMaterial(SCENE_COLORS.gkap, 0.22, 0.02);

  POSTSYNAPTIC_LAYOUT.receptors.forEach((entry) => {
    const receptor = entry.kind === 'nmdar'
      ? createNMDAR({ THREE, geometries: context.geometries, renderKit, mode })
      : createAMPAR({ THREE, geometries: context.geometries, renderKit, mode });
    receptor.position.set(entry.x, 0, compressDepth(mode, entry.z, 0.24));
    postsyn.add(receptor);
    moduleState.registerLayer(entry.kind, receptor);
    moduleState.receptorGroups.push(receptor);

    if (entry.lrrtm2) {
      const lrrtm2 = createLRRTM2({ THREE, geometries: context.geometries, renderKit, mode });
      lrrtm2.position.set(
        entry.x + entry.lrrtm2.x,
        0.18,
        compressDepth(mode, entry.z + entry.lrrtm2.z, 0.24)
      );
      lrrtm2.rotation.y = entry.lrrtm2.yaw;
      postsyn.add(lrrtm2);
      moduleState.registerLayer('lrrtm2', lrrtm2);
    }

    const color = entry.kind === 'nmdar' ? SCENE_COLORS.nmdar : SCENE_COLORS.ampar;
    const glow = new THREE.PointLight(color, 0, 4.4, 2);
    glow.position.set(entry.x, -0.54, compressDepth(mode, entry.z, 0.24));
    postsyn.add(glow);
    moduleState.registerLayer(entry.kind, glow);
    moduleState.receptorLights.push(glow);
  });

  POSTSYNAPTIC_LAYOUT.scaffoldColumns.forEach((column) => {
    column.chainOffsets.forEach((offset, index) => {
      const chain = createPsd95Chain({
        THREE,
        geometries: context.geometries,
        renderKit,
        mode,
        count: column.count - (index === 0 || index === column.chainOffsets.length - 1 ? 1 : 0),
        phase: column.phase + index * 0.38,
        spacing: 0.26
      });
      chain.position.set(column.x + offset, -0.22, compressDepth(mode, column.z + offset * 0.16, 0.24));
      postsyn.add(chain);
      moduleState.registerLayer('psd95', chain);
    });

    const neck = new THREE.Mesh(context.geometries.cylinder10, psdMaterial);
    neck.scale.set(0.05, 0.34, mode === 'cut' ? 0.04 : 0.06);
    neck.position.set(column.x, -1.02, compressDepth(mode, column.z, 0.24));
    postsyn.add(neck);
    moduleState.registerLayer('psd95', neck);

    const gkap = createGKAP({ renderKit, mode });
    gkap.position.set(column.x, column.gkapY, compressDepth(mode, column.z, 0.24));
    postsyn.add(gkap);
    moduleState.registerLayer('gkap', gkap);

    const gkapToShank = new THREE.Mesh(context.geometries.cylinder8, gkapMaterial);
    gkapToShank.scale.set(0.05, 0.34, mode === 'cut' ? 0.04 : 0.06);
    gkapToShank.position.set(column.x - 0.04, column.gkapY - 0.38, compressDepth(mode, column.z, 0.24));
    gkapToShank.rotation.z = -0.24;
    postsyn.add(gkapToShank);
    moduleState.registerLayer('gkap', gkapToShank);

    const shank = createSHANK({ THREE, geometries: context.geometries, renderKit, mode });
    shank.position.set(column.x - 0.48, column.shankY, compressDepth(mode, column.shankZ, 0.24));
    shank.rotation.z = column.shankRz;
    postsyn.add(shank);
    moduleState.registerLayer('shank', shank);
  });

  POSTSYNAPTIC_LAYOUT.peripheralChains.forEach((chainSpec) => {
    const chain = createPsd95Chain({
      THREE,
      geometries: context.geometries,
      renderKit,
      mode,
      count: chainSpec.count,
      phase: chainSpec.phase,
      spacing: 0.28
    });
    chain.position.set(chainSpec.x, -0.18, compressDepth(mode, chainSpec.z, 0.24));
    postsyn.add(chain);
    moduleState.registerLayer('psd95', chain);

    const foot = createGKAP({ renderKit, mode });
    foot.position.set(chainSpec.x, -1.72, compressDepth(mode, chainSpec.z, 0.24));
    foot.scale.multiplyScalar(0.84);
    postsyn.add(foot);
    moduleState.registerLayer('gkap', foot);
  });

  return postsyn;
}
