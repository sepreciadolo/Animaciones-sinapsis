import { SCENE_COLORS, PROPORTIONS } from '../core/constants.js';

const VESICLE_V2_0_CLINICAL_GRADE = {
  id: 'vesicle_v2_0_clinical_grade',
  structural_topology: {
    external_features: {
      total_protein_surface_coverage: 0.22,
      synaptotagmin_c2_extension_nm: [8, 12],
      synapsin_coat: 'partial_meshwork',
      v_atpase_protrusion_nm: { height: 15, width: 10 }
    },
    bilayer_physics: {
      lipid_asymmetry: {
        outer_leaflet: 'PC + Cholesterol enriched',
        inner_leaflet: 'PE + PS enriched (negative)'
      },
      bending_modulus: 'high',
      pore_kinetics: {
        initial_fusion_pore_diameter_nm: [1, 2]
      }
    }
  },
  molecular_stoichiometry_advanced: {
    snare_machinery: {
      synaptobrevin_vamp2_helices: 70
    },
    calcium_sensing: {
      synaptotagmin_1_binding_sites_per_monomer: 5,
      cooperativity_index_n: [4, 5]
    },
    scaffolding: {
      synaptophysin_monomers: 32,
      organization: 'hexameric_rosettes'
    }
  },
  luminal_cargo_dynamics: {
    state_of_matter: 'condensed_polyelectrolyte_gel',
    glutamate_count: [2000, 2500],
    atp_ratio_per_glutamate: [0.2, 0.25],
    pH_gradient: { vesicle: 5.5, cytosol: 7.4 },
    internal_buffer: 'chromogranin_like'
  },
  visual_rendering_guide: {
    shading: 'bumpy_cobblestone',
    color_map: {
      vatpase: 0xa8b5c7,
      synaptotagmin: 0x5dff73,
      synaptobrevin: 0xdf4242,
      lumen_core: 0xe58f35
    },
    spatial_distribution: 'random_non_overlapping'
  }
};

const VESICLE_PROTEIN_COLORS = {
  vatpase: VESICLE_V2_0_CLINICAL_GRADE.visual_rendering_guide.color_map.vatpase,
  synaptotagmin: VESICLE_V2_0_CLINICAL_GRADE.visual_rendering_guide.color_map.synaptotagmin,
  synaptobrevin: VESICLE_V2_0_CLINICAL_GRADE.visual_rendering_guide.color_map.synaptobrevin,
  vti1a: 0x6ba064,
  clc3: 0x5ea8d8,
  synaptophysin: 0xc88a44,
  snap25: 0xe05c5c,
  sv2: 0x7a6fd6,
  vglut: 0x4ec6a5,
  rab: 0x8f68dc,
  munc18: 0xba95d8,
  otherTransporter: 0x6392ce,
  vamp4: 0xd17a72,
  snap29: 0xde5c5c,
  scamp: 0xd5a08d,
  syntaxin: 0xd4a197,
  csp: 0xbd9dd5,
  synapsin: 0xcfb0ea,
  gtpase: 0x9678ce
};

const DENSE_PROTEIN_LAYOUT = [
  { key: 'vatpase', label: 'V-ATPase', family: 'vatpase', layer: 'transporters', theta: 0.32, phi: 0.98, color: VESICLE_PROTEIN_COLORS.vatpase, scale: 1.12, roll: 0.2 },
  { key: 'synaptotagmin', label: 'Synaptotagmin', family: 'sensor', layer: 'fusion', theta: 0.98, phi: 0.78, color: VESICLE_PROTEIN_COLORS.synaptotagmin, scale: 1.0, roll: -0.24 },
  { key: 'synaptobrevin', label: 'Synaptobrevin', family: 'coilShort', layer: 'fusion', theta: 1.42, phi: 1.1, color: VESICLE_PROTEIN_COLORS.synaptobrevin, scale: 0.86, roll: 0.22 },
  { key: 'vti1a', label: 'Vti1a', family: 'transporter', layer: 'fusion', theta: 1.86, phi: 0.92, color: VESICLE_PROTEIN_COLORS.vti1a, scale: 0.74, roll: -0.34 },
  { key: 'clc3', label: 'ClC3', family: 'oligomer', layer: 'transporters', theta: 2.42, phi: 1.12, color: VESICLE_PROTEIN_COLORS.clc3, scale: 0.8, roll: 0.18 },
  { key: 'synaptophysin', label: 'Synaptophysin', family: 'oligomer', layer: 'transporters', theta: 2.9, phi: 1.44, color: VESICLE_PROTEIN_COLORS.synaptophysin, scale: 0.8, roll: -0.18 },
  { key: 'snap25', label: 'SNAP25', family: 'coilShort', layer: 'fusion', theta: 3.52, phi: 0.96, color: VESICLE_PROTEIN_COLORS.snap25, scale: 0.82, roll: 0.34 },
  { key: 'sv2', label: 'SV2', family: 'transporter', layer: 'transporters', theta: 4.1, phi: 1.26, color: VESICLE_PROTEIN_COLORS.sv2, scale: 0.88, roll: -0.2 },
  { key: 'vglut', label: 'VGLUT', family: 'transporter', layer: 'transporters', theta: 4.72, phi: 1.02, color: VESICLE_PROTEIN_COLORS.vglut, scale: 0.88, roll: 0.12 },
  { key: 'rab', label: 'Rab', family: 'peripheral', layer: 'regulators', theta: 5.18, phi: 1.58, color: VESICLE_PROTEIN_COLORS.rab, scale: 0.66, roll: 0.08 },
  { key: 'munc18', label: 'Munc18', family: 'peripheral', layer: 'regulators', theta: 5.78, phi: 1.1, color: VESICLE_PROTEIN_COLORS.munc18, scale: 0.72, roll: -0.26 },
  { key: 'otherTransporter', label: 'Transporter', family: 'transporter', layer: 'transporters', theta: 0.7, phi: 1.82, color: VESICLE_PROTEIN_COLORS.otherTransporter, scale: 0.76, roll: 0.28 }
];

const DETAILED_PROTEIN_LAYOUT = [
  ...DENSE_PROTEIN_LAYOUT,
  { key: 'vamp4', label: 'VAMP4', family: 'coilShort', layer: 'fusion', theta: 0.16, phi: 1.62, color: VESICLE_PROTEIN_COLORS.vamp4, scale: 0.72, roll: -0.22 },
  { key: 'snap29', label: 'SNAP29', family: 'coilShort', layer: 'fusion', theta: 1.2, phi: 1.86, color: VESICLE_PROTEIN_COLORS.snap29, scale: 0.7, roll: 0.3 },
  { key: 'scamp', label: 'SCAMP', family: 'transporter', layer: 'transporters', theta: 2.08, phi: 1.78, color: VESICLE_PROTEIN_COLORS.scamp, scale: 0.72, roll: -0.12 },
  { key: 'syntaxin', label: 'Syntaxin', family: 'coilShort', layer: 'fusion', theta: 2.96, phi: 1.88, color: VESICLE_PROTEIN_COLORS.syntaxin, scale: 0.74, roll: 0.22 },
  { key: 'csp', label: 'CSP', family: 'peripheral', layer: 'regulators', theta: 3.88, phi: 1.76, color: VESICLE_PROTEIN_COLORS.csp, scale: 0.62, roll: -0.18 },
  { key: 'synapsin', label: 'Synapsin', family: 'tether', layer: 'regulators', theta: 4.48, phi: 1.74, color: VESICLE_PROTEIN_COLORS.synapsin, scale: 0.86, roll: 0.3 },
  { key: 'gtpase', label: 'GTPase', family: 'peripheral', layer: 'regulators', theta: 5.44, phi: 1.94, color: VESICLE_PROTEIN_COLORS.gtpase, scale: 0.64, roll: -0.12 }
];

const OUTER_HEAD_PALETTE = [0xefe8d0, 0xe7dfc4, 0xf2ecd8];
const INNER_HEAD_PALETTE = [0xb2bbcd, 0xa7b5d4, 0xb19fca];
const TAIL_PALETTE = [0x5b665d, 0x665f51, 0x515a67];
const MEMBRANE_DOMAIN_COLORS = [0xa8bc7a, 0x76adbb, 0xcca978, 0x9a90da];
const GLUTAMATE_PROXY_COLORS = [0xf0be5f, 0xf4c770, 0xe8b252];
const ATP_PROXY_COLORS = [0x80d3f1, 0x6fc5e8];
const CARGO_MATRIX_COLORS = [0xe58f35, 0xcf7d2b, 0xf0b15e];
const STOICHIOMETRIC_COUNTS = {
  molecular: {
    vatpase: 1,
    vglut: 10,
    synaptobrevin: 44,
    synaptotagmin: 16,
    synaptophysin: 20,
    rab: 8,
    sv2: 3,
    synapsin: 4
  },
  detailed: {
    vatpase: 2,
    vglut: 12,
    synaptobrevin: VESICLE_V2_0_CLINICAL_GRADE.molecular_stoichiometry_advanced.snare_machinery.synaptobrevin_vamp2_helices,
    synaptotagmin: 20,
    synaptophysin: VESICLE_V2_0_CLINICAL_GRADE.molecular_stoichiometry_advanced.scaffolding.synaptophysin_monomers,
    rab: 12,
    sv2: 4,
    synapsin: 8
  }
};

function createDistortedSphereGeometry(THREE, radius, widthSegments, heightSegments, distortion = 0.12) {
  const geometry = new THREE.SphereGeometry(radius, widthSegments, heightSegments);
  const position = geometry.attributes.position;

  for (let index = 0; index < position.count; index += 1) {
    const x = position.getX(index);
    const y = position.getY(index);
    const z = position.getZ(index);
    const length = Math.max(0.0001, Math.sqrt(x * x + y * y + z * z));
    const nx = x / length;
    const ny = y / length;
    const nz = z / length;
    const wave = 1
      + distortion * 0.18 * Math.sin(nx * 6.2 + ny * 4.4)
      + distortion * 0.12 * Math.cos(nz * 7.1 - ny * 3.9)
      + distortion * 0.08 * Math.sin((nx + nz) * 5.6 + ny * 2.2);
    position.setXYZ(index, nx * radius * wave, ny * radius * wave, nz * radius * wave);
  }

  geometry.computeVertexNormals();
  return geometry;
}

function radialWarp(normal, index) {
  return 1
    + 0.028 * Math.sin(normal.x * 6.4 + normal.y * 3.6 + index * 0.35)
    + 0.02 * Math.cos(normal.z * 7.2 - normal.x * 2.8 + index * 0.21);
}

function setInstanceTransform(dummy, mesh, index, position, quaternion, scale) {
  dummy.position.copy(position);
  dummy.quaternion.copy(quaternion);
  dummy.scale.copy(scale);
  dummy.updateMatrix();
  mesh.setMatrixAt(index, dummy.matrix);
}

function setInstanceColor(mesh, index, color) {
  mesh.setColorAt(index, new mesh.material.color.constructor(color));
}

function registerPart(root, key, object3d) {
  if (!root.userData.parts) {
    root.userData.parts = {
      membrane: [],
      transporters: [],
      fusion: [],
      regulators: [],
      cargo: []
    };
  }
  root.userData.parts[key].push(object3d);
}

function registerMotor(root, motor) {
  if (!root.userData.motors) {
    root.userData.motors = [];
  }
  root.userData.motors.push(motor);
}

function normalizeTheta(theta) {
  const twoPi = Math.PI * 2;
  return ((theta % twoPi) + twoPi) % twoPi;
}

function clampPhi(phi) {
  return Math.max(0.18, Math.min(Math.PI - 0.18, phi));
}

function hashString(text) {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function seededUnit(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return x - Math.floor(x);
}

function angularDistance(thetaA, phiA, thetaB, phiB) {
  const cosDistance = (
    Math.sin(phiA) * Math.sin(phiB) * Math.cos(thetaA - thetaB)
    + Math.cos(phiA) * Math.cos(phiB)
  );
  return Math.acos(Math.max(-1, Math.min(1, cosDistance)));
}

function minAngularSeparationForKey(key) {
  const separations = {
    vatpase: 0.62,
    synaptophysin: 0.34,
    synaptotagmin: 0.3,
    sv2: 0.3,
    synapsin: 0.3,
    vglut: 0.2,
    synaptobrevin: 0.18,
    rab: 0.2
  };
  return separations[key] || 0.2;
}

function canPlaceProtein(candidate, placedProteins, minSeparation) {
  for (let index = 0; index < placedProteins.length; index += 1) {
    const existing = placedProteins[index];
    const threshold = Math.max(minSeparation, existing.minSeparation) * 1.02;
    const distance = angularDistance(candidate.theta, candidate.phi, existing.theta, existing.phi);
    if (distance < threshold) {
      return false;
    }
  }
  return true;
}

function minDistanceToPlacedProteins(candidate, placedProteins) {
  if (!placedProteins.length) return Number.POSITIVE_INFINITY;
  let minDistance = Number.POSITIVE_INFINITY;
  for (let index = 0; index < placedProteins.length; index += 1) {
    const existing = placedProteins[index];
    const distance = angularDistance(candidate.theta, candidate.phi, existing.theta, existing.phi);
    if (distance < minDistance) {
      minDistance = distance;
    }
  }
  return minDistance;
}

function pickSpherePosition({
  key,
  variant,
  index,
  attempt,
  groupIndex = 0,
  center = null,
  slot = 0
}) {
  const keySeed = hashString(`${variant}:${key}`) * 0.0001;
  const baseSeed = keySeed + index * 1.237 + attempt * 2.713 + groupIndex * 0.913;
  let theta = normalizeTheta(seededUnit(baseSeed + 0.91) * Math.PI * 2);
  let phi = Math.acos(1 - 2 * seededUnit(baseSeed + 1.83));

  if (key === 'vatpase') {
    theta = normalizeTheta(theta + Math.sin(baseSeed * 1.7) * 0.22);
    phi = clampPhi(0.78 + seededUnit(baseSeed + 2.2) * 0.78);
  } else if (key === 'synaptotagmin') {
    phi = clampPhi(0.64 + seededUnit(baseSeed + 2.6) * 1.12);
  } else if (key === 'synapsin') {
    phi = clampPhi(1.22 + seededUnit(baseSeed + 3.1) * 0.86);
  } else if (key === 'synaptobrevin') {
    phi = clampPhi(0.3 + seededUnit(baseSeed + 3.8) * (Math.PI - 0.6));
  } else {
    phi = clampPhi(phi);
  }

  if (center) {
    const localAngle = ((slot % 6) / 6) * Math.PI * 2;
    const radialSpread = 0.2 + (slot >= 6 ? 0.06 : 0);
    theta = normalizeTheta(center.theta + Math.cos(localAngle) * radialSpread / Math.max(0.24, Math.sin(center.phi)));
    phi = clampPhi(center.phi + Math.sin(localAngle) * radialSpread * 0.72);
  }

  return { theta, phi };
}

function countRepresentedProteins(layout, key) {
  return layout.filter((spec) => spec.key === key).length;
}

function getProteinTemplate(key) {
  return DETAILED_PROTEIN_LAYOUT.find((spec) => spec.key === key)
    || DENSE_PROTEIN_LAYOUT.find((spec) => spec.key === key);
}

function getPopulationBlueprints(variant) {
  const counts = STOICHIOMETRIC_COUNTS[variant] || STOICHIOMETRIC_COUNTS.molecular;
  const layout = variant === 'detailed' ? DETAILED_PROTEIN_LAYOUT : DENSE_PROTEIN_LAYOUT;

  return [
    {
      key: 'vatpase',
      family: 'vatpase',
      layer: 'transporters',
      color: VESICLE_PROTEIN_COLORS.vatpase,
      label: 'V-ATPase',
      scaleMin: 0.88,
      scaleMax: 1.02
    },
    {
      key: 'vglut',
      family: 'transporter',
      layer: 'transporters',
      color: VESICLE_PROTEIN_COLORS.vglut,
      label: 'VGLUT',
      scaleMin: 0.4,
      scaleMax: 0.56
    },
    {
      key: 'synaptobrevin',
      family: 'coilShort',
      layer: 'fusion',
      color: VESICLE_PROTEIN_COLORS.synaptobrevin,
      label: 'Synaptobrevin',
      scaleMin: 0.3,
      scaleMax: 0.46
    },
    {
      key: 'synaptotagmin',
      family: 'sensor',
      layer: 'fusion',
      color: VESICLE_PROTEIN_COLORS.synaptotagmin,
      label: 'Synaptotagmin',
      scaleMin: 0.52,
      scaleMax: 0.68
    },
    {
      key: 'synaptophysin',
      family: 'oligomer',
      layer: 'transporters',
      color: VESICLE_PROTEIN_COLORS.synaptophysin,
      label: 'Synaptophysin',
      scaleMin: 0.42,
      scaleMax: 0.54
    },
    {
      key: 'rab',
      family: 'peripheral',
      layer: 'regulators',
      color: VESICLE_PROTEIN_COLORS.rab,
      label: 'Rab3',
      scaleMin: 0.3,
      scaleMax: 0.4
    },
    {
      key: 'sv2',
      family: 'transporter',
      layer: 'transporters',
      color: VESICLE_PROTEIN_COLORS.sv2,
      label: 'SV2',
      scaleMin: 0.48,
      scaleMax: 0.68
    },
    {
      key: 'synapsin',
      family: 'tether',
      layer: 'regulators',
      color: VESICLE_PROTEIN_COLORS.synapsin,
      label: 'Synapsin',
      scaleMin: 0.44,
      scaleMax: 0.62
    }
  ].map((blueprint) => ({
    ...blueprint,
    count: Math.max(0, (counts[blueprint.key] || 0) - countRepresentedProteins(layout, blueprint.key))
  })).filter((blueprint) => blueprint.count > 0);
}

function createBilayerSphere({ THREE, geometries, renderKit, radius, count = 48 }) {
  const group = new THREE.Group();
  const outerRadius = radius * 0.965;
  const innerRadius = radius * 0.785;
  const outerHeadRadius = radius * 0.074;
  const innerHeadRadius = radius * 0.062;
  const tailRadius = radius * 0.017;
  const tailLength = outerRadius - innerRadius;

  const outerHeads = new THREE.InstancedMesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(0xe0e4ea, 0.42, 0.0),
    count
  );
  const innerHeads = new THREE.InstancedMesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(0xd4d7dd, 0.46, 0.0),
    count
  );
  const tails = new THREE.InstancedMesh(
    geometries.cylinder10,
    renderKit.standardMaterial(0x4c535d, 0.68, 0.0),
    count
  );

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);
  const normal = new THREE.Vector3();
  const gold = Math.PI * (3 - Math.sqrt(5));

  for (let index = 0; index < count; index += 1) {
    const y = 1 - ((index + 0.5) / count) * 2;
    const ringRadius = Math.sqrt(Math.max(0.0001, 1 - y * y));
    const theta = gold * index;
    normal.set(Math.cos(theta) * ringRadius, y, Math.sin(theta) * ringRadius).normalize();
    const warp = radialWarp(normal, index);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(up, normal);
    const outerCenter = normal.clone().multiplyScalar(outerRadius * warp);
    const innerCenter = normal.clone().multiplyScalar(innerRadius * warp);
    const tailCenter = normal.clone().multiplyScalar(((outerRadius + innerRadius) * 0.5) * warp);

    setInstanceTransform(
      dummy,
      outerHeads,
      index,
      outerCenter,
      new THREE.Quaternion(),
      new THREE.Vector3(outerHeadRadius * 1.18, outerHeadRadius, outerHeadRadius * 0.94)
    );
    setInstanceColor(outerHeads, index, OUTER_HEAD_PALETTE[index % OUTER_HEAD_PALETTE.length]);
    setInstanceTransform(
      dummy,
      innerHeads,
      index,
      innerCenter,
      new THREE.Quaternion(),
      new THREE.Vector3(innerHeadRadius * 1.12, innerHeadRadius, innerHeadRadius * 0.9)
    );
    setInstanceColor(innerHeads, index, INNER_HEAD_PALETTE[(index + 1) % INNER_HEAD_PALETTE.length]);
    setInstanceTransform(
      dummy,
      tails,
      index,
      tailCenter,
      quaternion,
      new THREE.Vector3(tailRadius, tailLength * 0.56, tailRadius * 0.78)
    );
    setInstanceColor(tails, index, TAIL_PALETTE[(index + 2) % TAIL_PALETTE.length]);
  }

  [outerHeads, innerHeads, tails].forEach((mesh) => {
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
  });

  group.add(tails, outerHeads, innerHeads);
  return { group, outerRadius, innerRadius };
}

function createBilayerRim({ THREE, geometries, renderKit, radius, count = 36 }) {
  const group = new THREE.Group();
  const outerRadius = radius * 0.905;
  const innerRadius = radius * 0.735;
  const headScale = radius * 0.12;
  const tailLength = outerRadius - innerRadius;

  const outerHeads = new THREE.InstancedMesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(0xe4e7ec, 0.42, 0.0),
    count
  );
  const innerHeads = new THREE.InstancedMesh(
    geometries.sphereSmall,
    renderKit.standardMaterial(0xd6d9df, 0.48, 0.0),
    count
  );
  const tails = new THREE.InstancedMesh(
    geometries.cylinder10,
    renderKit.standardMaterial(0x4f5660, 0.7, 0.0),
    count
  );

  const dummy = new THREE.Object3D();
  const up = new THREE.Vector3(0, 1, 0);

  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const radial = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0);
    const warp = 1 + 0.02 * Math.sin(angle * 4 + index * 0.18) + 0.012 * Math.cos(angle * 7 - index * 0.1);
    const quaternion = new THREE.Quaternion().setFromUnitVectors(up, radial);
    setInstanceTransform(
      dummy,
      outerHeads,
      index,
      radial.clone().multiplyScalar(outerRadius * warp),
      new THREE.Quaternion(),
      new THREE.Vector3(headScale * 1.05, headScale, headScale * 0.72)
    );
    setInstanceColor(outerHeads, index, OUTER_HEAD_PALETTE[index % OUTER_HEAD_PALETTE.length]);
    setInstanceTransform(
      dummy,
      innerHeads,
      index,
      radial.clone().multiplyScalar(innerRadius * warp),
      new THREE.Quaternion(),
      new THREE.Vector3(headScale * 0.92, headScale * 0.88, headScale * 0.62)
    );
    setInstanceColor(innerHeads, index, INNER_HEAD_PALETTE[(index + 1) % INNER_HEAD_PALETTE.length]);
    setInstanceTransform(
      dummy,
      tails,
      index,
      radial.clone().multiplyScalar(((outerRadius + innerRadius) * 0.5) * warp),
      quaternion,
      new THREE.Vector3(radius * 0.026, tailLength * 0.52, radius * 0.02)
    );
    setInstanceColor(tails, index, TAIL_PALETTE[(index + 2) % TAIL_PALETTE.length]);
  }

  outerHeads.instanceMatrix.needsUpdate = true;
  innerHeads.instanceMatrix.needsUpdate = true;
  tails.instanceMatrix.needsUpdate = true;
  if (outerHeads.instanceColor) outerHeads.instanceColor.needsUpdate = true;
  if (innerHeads.instanceColor) innerHeads.instanceColor.needsUpdate = true;
  if (tails.instanceColor) tails.instanceColor.needsUpdate = true;

  group.add(tails, outerHeads, innerHeads);
  return group;
}

function createPeripheralBlob({ THREE, geometries, renderKit, color, scale = 0.8 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.44, 0.0);

  const core = new THREE.Mesh(geometries.sphereSmall, material);
  core.scale.set(scale * 0.42, scale * 0.34, scale * 0.38);
  core.position.y = scale * 0.2;
  group.add(core);

  [-0.18, 0.18].forEach((x, index) => {
    const node = new THREE.Mesh(geometries.sphereSmall, material);
    node.scale.set(scale * 0.18, scale * 0.16, scale * 0.16);
    node.position.set(x * scale, scale * (index === 0 ? 0.34 : 0.28), (index === 0 ? 0.08 : -0.08) * scale);
    group.add(node);
  });

  const stalk = new THREE.Mesh(geometries.cylinder10, material);
  stalk.scale.set(scale * 0.09, scale * 0.16, scale * 0.09);
  stalk.position.y = -scale * 0.06;
  group.add(stalk);

  return group;
}

function createTransporterProtein({ THREE, geometries, renderKit, color, scale = 0.8 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.34, 0.0);

  [-0.12, 0.0, 0.12].forEach((x, index) => {
    const helix = new THREE.Mesh(geometries.cylinder10, material);
    helix.scale.set(scale * 0.12, scale * 0.46, scale * 0.12);
    helix.position.set(x * scale, 0, (index - 1) * scale * 0.06);
    group.add(helix);
  });

  const crown = new THREE.Mesh(geometries.sphereSmall, material);
  crown.scale.set(scale * 0.48, scale * 0.34, scale * 0.4);
  crown.position.y = scale * 0.42;
  group.add(crown);

  const lumenStub = new THREE.Mesh(geometries.sphereSmall, material);
  lumenStub.scale.set(scale * 0.22, scale * 0.16, scale * 0.2);
  lumenStub.position.y = -scale * 0.38;
  group.add(lumenStub);

  return group;
}

function createOligomerProtein({ THREE, geometries, renderKit, color, scale = 0.8 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.36, 0.0);

  [-0.18, 0.0, 0.18].forEach((x) => {
    const barrel = new THREE.Mesh(geometries.cylinder10, material);
    barrel.scale.set(scale * 0.14, scale * 0.4, scale * 0.14);
    barrel.position.set(x * scale, 0.02, 0);
    group.add(barrel);
  });

  const cap = new THREE.Mesh(geometries.sphereSmall, material);
  cap.scale.set(scale * 0.44, scale * 0.26, scale * 0.34);
  cap.position.y = scale * 0.38;
  group.add(cap);

  return group;
}

function createSensorProtein({ THREE, geometries, renderKit, color, scale = 0.9 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.32, 0.0);

  const anchor = new THREE.Mesh(geometries.cylinder10, material);
  anchor.scale.set(scale * 0.1, scale * 0.4, scale * 0.1);
  group.add(anchor);

  const armLeft = new THREE.Mesh(geometries.sphereSmall, material);
  armLeft.scale.set(scale * 0.28, scale * 0.22, scale * 0.24);
  armLeft.position.set(-scale * 0.16, scale * 0.54, scale * 0.08);
  group.add(armLeft);

  const armRight = new THREE.Mesh(geometries.sphereSmall, material);
  armRight.scale.set(scale * 0.28, scale * 0.22, scale * 0.24);
  armRight.position.set(scale * 0.16, scale * 0.6, -scale * 0.08);
  group.add(armRight);

  const tip = new THREE.Mesh(geometries.sphereSmall, material);
  tip.scale.set(scale * 0.18, scale * 0.14, scale * 0.16);
  tip.position.y = scale * 0.78;
  group.add(tip);

  return group;
}

function createCoilProtein({ THREE, renderKit, color, scale = 0.8, short = false }) {
  const amplitude = short ? scale * 0.16 : scale * 0.22;
  const height = short ? scale * 0.72 : scale * 1.18;
  const points = [
    new THREE.Vector3(0, -scale * 0.1, 0),
    new THREE.Vector3(-amplitude, height * 0.24, amplitude * 0.28),
    new THREE.Vector3(amplitude * 0.56, height * 0.52, -amplitude * 0.26),
    new THREE.Vector3(-amplitude * 0.42, height * 0.8, amplitude * 0.12),
    new THREE.Vector3(amplitude * 0.22, height, 0)
  ];
  const tube = renderKit.createTube(color, points, short ? scale * 0.05 : scale * 0.055, 22);
  return tube;
}

function createVATPase({ THREE, geometries, renderKit, color, scale = 1.0 }) {
  const group = new THREE.Group();
  const material = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.24,
    metalness: 0.58,
    clearcoat: 0.4,
    clearcoatRoughness: 0.2
  });
  const rotor = new THREE.Group();

  const body = new THREE.Mesh(geometries.sphereMedium, material);
  body.scale.set(scale * 0.56, scale * 0.38, scale * 0.5);
  body.position.y = scale * 0.52;
  group.add(body);

  [-0.24, 0.0, 0.24].forEach((x, index) => {
    const lobe = new THREE.Mesh(geometries.sphereSmall, material);
    lobe.scale.set(scale * 0.24, scale * 0.2, scale * 0.19);
    lobe.position.set(x * scale, scale * (0.7 + index * 0.02), (index - 1) * scale * 0.08);
    rotor.add(lobe);
  });

  for (let index = 0; index < 6; index += 1) {
    const blade = new THREE.Mesh(geometries.cylinder10, material);
    blade.scale.set(scale * 0.048, scale * 0.19, scale * 0.032);
    blade.position.set(Math.cos((index / 6) * Math.PI * 2) * scale * 0.13, scale * 0.74, Math.sin((index / 6) * Math.PI * 2) * scale * 0.13);
    blade.rotation.z = Math.PI * 0.5;
    blade.rotation.y = (index / 6) * Math.PI * 2;
    rotor.add(blade);
  }

  const hub = new THREE.Mesh(geometries.sphereSmall, material);
  hub.scale.set(scale * 0.16, scale * 0.14, scale * 0.14);
  hub.position.y = scale * 0.76;
  rotor.add(hub);
  group.add(rotor);

  const stalk = new THREE.Mesh(geometries.cylinder10, material);
  stalk.scale.set(scale * 0.11, scale * 0.42, scale * 0.11);
  stalk.position.y = scale * 0.12;
  group.add(stalk);

  const base = new THREE.Mesh(geometries.sphereSmall, material);
  base.scale.set(scale * 0.26, scale * 0.18, scale * 0.22);
  base.position.y = -scale * 0.16;
  group.add(base);

  group.userData.rotor = rotor;
  group.userData.vATPaseFootprint = {
    heightNm: VESICLE_V2_0_CLINICAL_GRADE.structural_topology.external_features.v_atpase_protrusion_nm.height,
    widthNm: VESICLE_V2_0_CLINICAL_GRADE.structural_topology.external_features.v_atpase_protrusion_nm.width
  };
  return group;
}

function createVGLUTProtein({ THREE, geometries, renderKit, color, scale = 0.7 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.28, 0.0);
  for (let index = 0; index < 10; index += 1) {
    const angle = (index / 10) * Math.PI * 2;
    const helix = new THREE.Mesh(geometries.cylinder10, material);
    helix.scale.set(scale * 0.048, scale * (index % 2 === 0 ? 0.42 : 0.36), scale * 0.046);
    helix.position.set(Math.cos(angle) * scale * 0.22, 0, Math.sin(angle) * scale * 0.18);
    group.add(helix);
  }

  const cap = new THREE.Mesh(geometries.sphereSmall, material);
  cap.scale.set(scale * 0.34, scale * 0.2, scale * 0.28);
  cap.position.y = scale * 0.38;
  group.add(cap);

  const shoulder = new THREE.Mesh(geometries.sphereSmall, material);
  shoulder.scale.set(scale * 0.18, scale * 0.12, scale * 0.16);
  shoulder.position.set(scale * 0.14, scale * 0.12, -scale * 0.04);
  group.add(shoulder);

  const lumenStub = new THREE.Mesh(geometries.sphereSmall, material);
  lumenStub.scale.set(scale * 0.14, scale * 0.1, scale * 0.12);
  lumenStub.position.y = -scale * 0.36;
  group.add(lumenStub);

  return group;
}

function createSynaptobrevinProtein({ THREE, geometries, renderKit, color, scale = 0.6 }) {
  const group = new THREE.Group();
  const anchorMaterial = renderKit.standardMaterial(color, 0.24, 0.0);

  const anchor = new THREE.Mesh(geometries.cylinder10, anchorMaterial);
  anchor.scale.set(scale * 0.045, scale * 0.2, scale * 0.04);
  anchor.position.y = -scale * 0.08;
  group.add(anchor);

  const hairPrimary = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.92, short: false });
  hairPrimary.position.y = scale * 0.08;
  hairPrimary.rotation.z = 0.22;
  group.add(hairPrimary);

  const hairSecondary = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.52, short: true });
  hairSecondary.position.set(scale * 0.06, scale * 0.24, scale * 0.02);
  hairSecondary.rotation.z = -0.18;
  group.add(hairSecondary);

  const tip = new THREE.Mesh(geometries.sphereSmall, anchorMaterial);
  tip.scale.set(scale * 0.1, scale * 0.08, scale * 0.08);
  tip.position.set(scale * 0.06, scale * 0.78, 0);
  group.add(tip);

  return group;
}

function createSynaptotagminProtein({ THREE, geometries, renderKit, color, scale = 0.82 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.28, 0.0);
  const caSiteMaterial = renderKit.standardMaterial(0xa4f79f, 0.2, 0.0, {
    transparent: true,
    opacity: 0.84
  });

  const stalk = new THREE.Mesh(geometries.cylinder10, material);
  stalk.scale.set(scale * 0.06, scale * 0.58, scale * 0.06);
  group.add(stalk);

  const linker = new THREE.Mesh(geometries.cylinder10, material);
  linker.scale.set(scale * 0.04, scale * 0.2, scale * 0.04);
  linker.position.set(scale * 0.02, scale * 0.44, 0);
  linker.rotation.z = -0.22;
  group.add(linker);

  const c2a = new THREE.Mesh(geometries.sphereSmall, material);
  c2a.scale.set(scale * 0.28, scale * 0.2, scale * 0.22);
  c2a.position.set(-scale * 0.2, scale * 0.74, scale * 0.1);
  group.add(c2a);

  const c2b = new THREE.Mesh(geometries.sphereSmall, material);
  c2b.scale.set(scale * 0.28, scale * 0.22, scale * 0.24);
  c2b.position.set(scale * 0.2, scale * 0.96, -scale * 0.1);
  group.add(c2b);

  const tip = new THREE.Mesh(geometries.sphereSmall, material);
  tip.scale.set(scale * 0.14, scale * 0.11, scale * 0.11);
  tip.position.set(scale * 0.08, scale * 1.16, -scale * 0.02);
  group.add(tip);

  const caSites = [
    [-0.18, 0.82, 0.12],
    [0.2, 0.92, -0.14],
    [0.28, 1.02, 0.02],
    [-0.02, 1.08, -0.12],
    [0.08, 0.96, 0.15]
  ];
  caSites.forEach(([x, y, z]) => {
    const site = new THREE.Mesh(geometries.sphereSmall, caSiteMaterial);
    site.scale.set(scale * 0.07, scale * 0.06, scale * 0.06);
    site.position.set(scale * x, scale * y, scale * z);
    group.add(site);
  });
  group.userData.calciumBindingSites = VESICLE_V2_0_CLINICAL_GRADE.molecular_stoichiometry_advanced.calcium_sensing.synaptotagmin_1_binding_sites_per_monomer;

  return group;
}

function createSynaptophysinProtein({ THREE, geometries, renderKit, color, scale = 0.72 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.26, 0.0);

  for (let index = 0; index < 6; index += 1) {
    const angle = (index / 6) * Math.PI * 2;
    const helix = new THREE.Mesh(geometries.cylinder10, material);
    helix.scale.set(scale * 0.058, scale * 0.38, scale * 0.058);
    helix.position.set(Math.cos(angle) * scale * 0.22, 0, Math.sin(angle) * scale * 0.18);
    group.add(helix);
  }

  const core = new THREE.Mesh(geometries.cylinder10, material);
  core.scale.set(scale * 0.11, scale * 0.28, scale * 0.11);
  group.add(core);

  const dome = new THREE.Mesh(geometries.sphereSmall, material);
  dome.scale.set(scale * 0.34, scale * 0.2, scale * 0.24);
  dome.position.y = scale * 0.34;
  group.add(dome);

  const base = new THREE.Mesh(geometries.sphereSmall, material);
  base.scale.set(scale * 0.24, scale * 0.14, scale * 0.2);
  base.position.y = -scale * 0.22;
  group.add(base);

  return group;
}

function createSV2Protein({ THREE, geometries, renderKit, color, scale = 0.92 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.28, 0.0);

  [-0.12, 0.12].forEach((x) => {
    const core = new THREE.Mesh(geometries.cylinder10, material);
    core.scale.set(scale * 0.1, scale * 0.42, scale * 0.08);
    core.position.set(x * scale * 2.2, 0, 0);
    group.add(core);
  });

  const ecto = new THREE.Mesh(geometries.sphereMedium, material);
  ecto.scale.set(scale * 0.34, scale * 0.22, scale * 0.24);
  ecto.position.y = scale * 0.34;
  group.add(ecto);

  const shoulderLeft = new THREE.Mesh(geometries.sphereSmall, material);
  shoulderLeft.scale.set(scale * 0.16, scale * 0.14, scale * 0.12);
  shoulderLeft.position.set(-scale * 0.22, scale * 0.18, 0);
  group.add(shoulderLeft);

  const shoulderRight = shoulderLeft.clone();
  shoulderRight.position.x = scale * 0.22;
  group.add(shoulderRight);

  return group;
}

function createRabProtein({ THREE, geometries, renderKit, color, scale = 0.48 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.22, 0.0);

  const blob = new THREE.Mesh(geometries.sphereSmall, material);
  blob.scale.set(scale * 0.48, scale * 0.38, scale * 0.4);
  blob.position.y = scale * 0.18;
  group.add(blob);

  const lobe = new THREE.Mesh(geometries.sphereSmall, material);
  lobe.scale.set(scale * 0.2, scale * 0.16, scale * 0.16);
  lobe.position.set(scale * 0.18, scale * 0.28, -scale * 0.08);
  group.add(lobe);

  const anchor = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.42, short: true });
  anchor.position.y = -scale * 0.08;
  anchor.rotation.z = 0.26;
  group.add(anchor);

  const prenyl = new THREE.Mesh(geometries.cylinder10, material);
  prenyl.scale.set(scale * 0.04, scale * 0.12, scale * 0.03);
  prenyl.position.set(-scale * 0.06, -scale * 0.24, 0);
  prenyl.rotation.z = 0.32;
  group.add(prenyl);

  return group;
}

function createFlexibleTetherProtein({ THREE, geometries, renderKit, color, scale = 0.8 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.34, 0.0);

  const anchor = new THREE.Mesh(geometries.sphereSmall, material);
  anchor.scale.set(scale * 0.18, scale * 0.16, scale * 0.16);
  anchor.position.y = -scale * 0.12;
  group.add(anchor);

  const tether = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.78, short: false });
  tether.position.y = scale * 0.04;
  tether.rotation.z = 0.22;
  group.add(tether);

  const tip = new THREE.Mesh(geometries.sphereSmall, material);
  tip.scale.set(scale * 0.16, scale * 0.12, scale * 0.12);
  tip.position.set(scale * 0.12, scale * 0.64, 0);
  group.add(tip);

  return group;
}

function createVti1aProtein({ THREE, geometries, renderKit, color, scale = 0.72 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.28, 0.0);

  const anchor = new THREE.Mesh(geometries.cylinder10, material);
  anchor.scale.set(scale * 0.05, scale * 0.2, scale * 0.05);
  anchor.position.y = -scale * 0.08;
  group.add(anchor);

  const helix = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.7, short: true });
  helix.position.y = scale * 0.06;
  helix.rotation.z = -0.24;
  group.add(helix);

  const qaLobe = new THREE.Mesh(geometries.sphereSmall, material);
  qaLobe.scale.set(scale * 0.18, scale * 0.12, scale * 0.14);
  qaLobe.position.set(-scale * 0.08, scale * 0.38, scale * 0.04);
  group.add(qaLobe);

  return group;
}

function createClC3Protein({ THREE, geometries, renderKit, color, scale = 0.78 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.3, 0.0);

  [-1, 1].forEach((direction) => {
    const barrel = new THREE.Mesh(geometries.cylinder10, material);
    barrel.scale.set(scale * 0.09, scale * 0.4, scale * 0.08);
    barrel.position.set(direction * scale * 0.14, 0, 0);
    group.add(barrel);

    const shoulder = new THREE.Mesh(geometries.sphereSmall, material);
    shoulder.scale.set(scale * 0.18, scale * 0.14, scale * 0.12);
    shoulder.position.set(direction * scale * 0.14, scale * 0.26, direction * scale * 0.04);
    group.add(shoulder);
  });

  const bridge = new THREE.Mesh(geometries.cylinder10, material);
  bridge.scale.set(scale * 0.05, scale * 0.16, scale * 0.05);
  bridge.rotation.z = Math.PI * 0.5;
  bridge.position.y = scale * 0.08;
  group.add(bridge);

  const cap = new THREE.Mesh(geometries.sphereSmall, material);
  cap.scale.set(scale * 0.28, scale * 0.16, scale * 0.18);
  cap.position.y = scale * 0.4;
  group.add(cap);

  return group;
}

function createSNAP25Protein({ THREE, geometries, renderKit, color, scale = 0.72 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.24, 0.0);

  const linker = new THREE.Mesh(geometries.sphereSmall, material);
  linker.scale.set(scale * 0.16, scale * 0.1, scale * 0.12);
  linker.position.y = -scale * 0.02;
  group.add(linker);

  const strandA = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.62, short: true });
  strandA.position.set(-scale * 0.04, scale * 0.02, 0);
  strandA.rotation.z = 0.18;
  group.add(strandA);

  const strandB = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.58, short: true });
  strandB.position.set(scale * 0.06, scale * 0.08, scale * 0.02);
  strandB.rotation.z = -0.22;
  group.add(strandB);

  return group;
}

function createVAMP4Protein({ THREE, geometries, renderKit, color, scale = 0.66 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.24, 0.0);

  const anchor = new THREE.Mesh(geometries.cylinder10, material);
  anchor.scale.set(scale * 0.045, scale * 0.18, scale * 0.04);
  anchor.position.y = -scale * 0.08;
  group.add(anchor);

  const snare = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.56, short: true });
  snare.position.y = scale * 0.08;
  snare.rotation.z = 0.28;
  group.add(snare);

  const loop = new THREE.Mesh(geometries.sphereSmall, material);
  loop.scale.set(scale * 0.14, scale * 0.1, scale * 0.1);
  loop.position.set(-scale * 0.08, scale * 0.28, scale * 0.04);
  group.add(loop);

  return group;
}

function createSNAP29Protein({ THREE, geometries, renderKit, color, scale = 0.68 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.24, 0.0);

  [-0.08, 0.08].forEach((x, index) => {
    const helix = new THREE.Mesh(geometries.cylinder10, material);
    helix.scale.set(scale * 0.04, scale * (index === 0 ? 0.24 : 0.28), scale * 0.04);
    helix.position.set(x * scale * 2.8, scale * 0.12, 0);
    group.add(helix);
  });

  const center = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.48, short: true });
  center.rotation.z = -0.16;
  group.add(center);

  const cap = new THREE.Mesh(geometries.sphereSmall, material);
  cap.scale.set(scale * 0.14, scale * 0.1, scale * 0.1);
  cap.position.y = scale * 0.34;
  group.add(cap);

  return group;
}

function createSCAMPProtein({ THREE, geometries, renderKit, color, scale = 0.74 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.28, 0.0);

  [
    [-0.1, -0.08],
    [0.1, -0.08],
    [-0.1, 0.08],
    [0.1, 0.08]
  ].forEach(([x, z], index) => {
    const helix = new THREE.Mesh(geometries.cylinder10, material);
    helix.scale.set(scale * 0.05, scale * (index < 2 ? 0.34 : 0.3), scale * 0.05);
    helix.position.set(x * scale * 3.1, 0, z * scale * 2.8);
    group.add(helix);
  });

  const loop = new THREE.Mesh(geometries.sphereSmall, material);
  loop.scale.set(scale * 0.24, scale * 0.14, scale * 0.18);
  loop.position.y = scale * 0.34;
  group.add(loop);

  const base = new THREE.Mesh(geometries.sphereSmall, material);
  base.scale.set(scale * 0.18, scale * 0.12, scale * 0.14);
  base.position.y = -scale * 0.24;
  group.add(base);

  return group;
}

function createSyntaxinProtein({ THREE, geometries, renderKit, color, scale = 0.74 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.24, 0.0);

  const anchor = new THREE.Mesh(geometries.cylinder10, material);
  anchor.scale.set(scale * 0.05, scale * 0.2, scale * 0.05);
  anchor.position.y = -scale * 0.08;
  group.add(anchor);

  const snare = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.58, short: true });
  snare.position.y = scale * 0.08;
  snare.rotation.z = 0.18;
  group.add(snare);

  const habc = new THREE.Mesh(geometries.sphereSmall, material);
  habc.scale.set(scale * 0.2, scale * 0.14, scale * 0.16);
  habc.position.set(-scale * 0.1, scale * 0.28, scale * 0.04);
  group.add(habc);

  return group;
}

function createCSPProtein({ THREE, geometries, renderKit, color, scale = 0.6 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.24, 0.0);

  const head = new THREE.Mesh(geometries.sphereSmall, material);
  head.scale.set(scale * 0.26, scale * 0.2, scale * 0.22);
  head.position.y = scale * 0.24;
  group.add(head);

  const stalk = new THREE.Mesh(geometries.cylinder10, material);
  stalk.scale.set(scale * 0.05, scale * 0.18, scale * 0.05);
  group.add(stalk);

  for (let index = 0; index < 4; index += 1) {
    const bead = new THREE.Mesh(geometries.sphereSmall, material);
    bead.scale.setScalar(scale * 0.06);
    bead.position.set((index - 1.5) * scale * 0.1, -scale * 0.16, (index % 2 === 0 ? -1 : 1) * scale * 0.03);
    group.add(bead);
  }

  return group;
}

function createMunc18Protein({ THREE, geometries, renderKit, color, scale = 0.72 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.3, 0.0);

  const lobeA = new THREE.Mesh(geometries.sphereSmall, material);
  lobeA.scale.set(scale * 0.28, scale * 0.22, scale * 0.18);
  lobeA.position.set(-scale * 0.12, scale * 0.12, 0);
  group.add(lobeA);

  const lobeB = new THREE.Mesh(geometries.sphereSmall, material);
  lobeB.scale.set(scale * 0.24, scale * 0.2, scale * 0.18);
  lobeB.position.set(scale * 0.12, scale * 0.28, 0);
  group.add(lobeB);

  const bridge = new THREE.Mesh(geometries.cylinder10, material);
  bridge.scale.set(scale * 0.06, scale * 0.2, scale * 0.05);
  bridge.rotation.z = -0.42;
  bridge.position.set(0, scale * 0.18, 0);
  group.add(bridge);

  const base = new THREE.Mesh(geometries.sphereSmall, material);
  base.scale.set(scale * 0.18, scale * 0.12, scale * 0.14);
  base.position.y = -scale * 0.06;
  group.add(base);

  return group;
}

function createGTPaseProtein({ THREE, geometries, renderKit, color, scale = 0.48 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.24, 0.0);

  const core = new THREE.Mesh(geometries.sphereSmall, material);
  core.scale.set(scale * 0.4, scale * 0.34, scale * 0.36);
  core.position.y = scale * 0.12;
  group.add(core);

  for (let index = 0; index < 3; index += 1) {
    const node = new THREE.Mesh(geometries.sphereSmall, material);
    node.scale.setScalar(scale * 0.12);
    node.position.set(Math.cos((index / 3) * Math.PI * 2) * scale * 0.16, scale * 0.22, Math.sin((index / 3) * Math.PI * 2) * scale * 0.12);
    group.add(node);
  }

  const tail = createCoilProtein({ THREE, renderKit, color, scale: scale * 0.34, short: true });
  tail.position.y = -scale * 0.06;
  tail.rotation.z = -0.18;
  group.add(tail);

  return group;
}

function createSynapsinProtein({ THREE, geometries, renderKit, color, scale = 0.92 }) {
  const group = new THREE.Group();
  const material = renderKit.standardMaterial(color, 0.3, 0.0);

  const anchor = new THREE.Mesh(geometries.sphereSmall, material);
  anchor.scale.set(scale * 0.16, scale * 0.14, scale * 0.14);
  anchor.position.y = -scale * 0.08;
  group.add(anchor);

  const filament = renderKit.createTube(color, [
    new THREE.Vector3(0, 0.02 * scale, 0),
    new THREE.Vector3(-0.18 * scale, 0.34 * scale, 0.06 * scale),
    new THREE.Vector3(0.08 * scale, 0.78 * scale, -0.04 * scale),
    new THREE.Vector3(0.32 * scale, 1.18 * scale, 0.08 * scale),
    new THREE.Vector3(0.48 * scale, 1.54 * scale, 0.14 * scale)
  ], scale * 0.05, 24);
  filament.rotation.z = 0.12;
  filament.position.y = scale * 0.16;
  group.add(filament);

  const branch = renderKit.createTube(color, [
    new THREE.Vector3(0.06 * scale, 0.28 * scale, 0.02 * scale),
    new THREE.Vector3(0.28 * scale, 0.62 * scale, 0.08 * scale),
    new THREE.Vector3(0.58 * scale, 1.04 * scale, 0.16 * scale)
  ], scale * 0.04, 20);
  group.add(branch);

  const branchBack = renderKit.createTube(color, [
    new THREE.Vector3(-0.04 * scale, 0.22 * scale, -0.02 * scale),
    new THREE.Vector3(-0.22 * scale, 0.68 * scale, -0.1 * scale),
    new THREE.Vector3(-0.12 * scale, 1.14 * scale, -0.18 * scale)
  ], scale * 0.034, 18);
  group.add(branchBack);

  const tip = new THREE.Mesh(geometries.sphereSmall, material);
  tip.scale.set(scale * 0.14, scale * 0.12, scale * 0.12);
  tip.position.set(scale * 0.5, scale * 1.62, scale * 0.14);
  group.add(tip);

  const tipBack = new THREE.Mesh(geometries.sphereSmall, material);
  tipBack.scale.set(scale * 0.12, scale * 0.1, scale * 0.1);
  tipBack.position.set(-scale * 0.12, scale * 1.18, -scale * 0.18);
  group.add(tipBack);

  return group;
}

function createProteinBody({ THREE, geometries, renderKit, spec }) {
  if (spec.key === 'vglut') {
    return createVGLUTProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'vti1a') {
    return createVti1aProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'clc3') {
    return createClC3Protein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'synaptobrevin') {
    return createSynaptobrevinProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'synaptotagmin') {
    return createSynaptotagminProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'snap25') {
    return createSNAP25Protein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'vamp4') {
    return createVAMP4Protein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'snap29') {
    return createSNAP29Protein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'synaptophysin') {
    return createSynaptophysinProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'scamp') {
    return createSCAMPProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'syntaxin') {
    return createSyntaxinProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'sv2') {
    return createSV2Protein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'rab') {
    return createRabProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'gtpase') {
    return createGTPaseProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'csp') {
    return createCSPProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'munc18') {
    return createMunc18Protein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  if (spec.key === 'synapsin') {
    return createSynapsinProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
  switch (spec.family) {
    case 'vatpase':
      return createVATPase({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
    case 'sensor':
      return createSensorProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
    case 'coil':
      return createCoilProtein({ THREE, renderKit, color: spec.color, scale: spec.scale, short: false });
    case 'coilShort':
      return createCoilProtein({ THREE, renderKit, color: spec.color, scale: spec.scale, short: true });
    case 'oligomer':
      return createOligomerProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
    case 'peripheral':
      return createPeripheralBlob({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
    case 'tether':
      return createFlexibleTetherProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
    case 'transporter':
    default:
      return createTransporterProtein({ THREE, geometries, renderKit, color: spec.color, scale: spec.scale });
  }
}

function positionProteinOnSphere({ THREE, spec, protein, membraneOuter, membraneInner }) {
  const membraneMid = (membraneOuter + membraneInner) * 0.5;
  const normal = new THREE.Vector3(
    Math.sin(spec.phi) * Math.cos(spec.theta),
    Math.cos(spec.phi),
    Math.sin(spec.phi) * Math.sin(spec.theta)
  ).normalize();
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), normal);
  const outwardOffset = {
    vatpase: membraneOuter * 0.1,
    sensor: membraneOuter * 0.18,
    coil: membraneOuter * 0.14,
    coilShort: membraneOuter * 0.1,
    peripheral: membraneOuter * 0.18,
    transporter: membraneOuter * 0.02,
    oligomer: membraneOuter * 0.04
  }[spec.family] ?? membraneOuter * 0.04;
  const keyedOffset = {
    synaptobrevin: membraneOuter * 0.2,
    synaptotagmin: membraneOuter * 0.24,
    vglut: membraneOuter * 0.02,
    synaptophysin: membraneOuter * 0.04,
    sv2: membraneOuter * 0.06,
    rab: membraneOuter * 0.2,
    synapsin: membraneOuter * 0.2
  }[spec.key];
  const anchorRadius = spec.family === 'transporter' || spec.family === 'oligomer'
    ? membraneMid + (keyedOffset ?? outwardOffset)
    : membraneOuter + (keyedOffset ?? outwardOffset);

  protein.position.copy(normal.multiplyScalar(anchorRadius));
  protein.quaternion.copy(quaternion);
  protein.rotation.z += spec.roll || 0;
  protein.userData.anchor = protein.position.clone();
  protein.userData.proteinKey = spec.key;
  protein.userData.proteinLabel = spec.label;
  protein.userData.proteinLayer = spec.layer;
  return protein;
}

function addDenseProteinSet({
  THREE,
  geometries,
  renderKit,
  root,
  hostGroup,
  membraneOuter,
  membraneInner,
  variant,
  placedProteins = []
}) {
  const proteinSpecs = variant === 'detailed' ? DETAILED_PROTEIN_LAYOUT : DENSE_PROTEIN_LAYOUT;
  const proteinRefs = root.userData.proteinRefs || {};
  const protectedKeys = new Set((getPopulationBlueprints(variant) || []).map((item) => item.key));

  proteinSpecs.forEach((spec, index) => {
    if (protectedKeys.has(spec.key)) {
      return;
    }
    const minSeparation = minAngularSeparationForKey(spec.key);
    let chosen = null;
    let bestCandidate = null;
    let bestDistance = -1;

    for (let attempt = 0; attempt < 42; attempt += 1) {
      const sampled = pickSpherePosition({
        key: spec.key,
        variant,
        index,
        attempt
      });
      const sampledDistance = minDistanceToPlacedProteins(sampled, placedProteins);
      if (sampledDistance > bestDistance) {
        bestCandidate = sampled;
        bestDistance = sampledDistance;
      }
      if (canPlaceProtein(sampled, placedProteins, minSeparation)) {
        chosen = sampled;
        break;
      }
    }

    const finalPose = chosen || bestCandidate || { theta: normalizeTheta(spec.theta), phi: clampPhi(spec.phi) };
    placedProteins.push({
      theta: finalPose.theta,
      phi: finalPose.phi,
      minSeparation
    });

    const posedSpec = {
      ...spec,
      theta: finalPose.theta,
      phi: finalPose.phi,
      roll: (spec.roll || 0) + Math.sin((index + 1) * 1.31) * 0.18
    };
    const protein = createProteinBody({ THREE, geometries, renderKit, spec: posedSpec });
    positionProteinOnSphere({ THREE, spec: posedSpec, protein, membraneOuter, membraneInner });
    hostGroup.add(protein);
    registerPart(root, posedSpec.layer, protein);
    if (!proteinRefs[posedSpec.key]) {
      proteinRefs[posedSpec.key] = protein;
    }
    if (protein.userData.rotor) {
      registerMotor(root, protein.userData.rotor);
    }
  });

  root.userData.proteinRefs = proteinRefs;
  return placedProteins;
}

function addStoichiometricProteinSet({
  THREE,
  geometries,
  renderKit,
  root,
  hostGroup,
  membraneOuter,
  membraneInner,
  variant,
  placedProteins = []
}) {
  const blueprints = getPopulationBlueprints(variant);
  const proteinRefs = root.userData.proteinRefs || {};
  const total = blueprints.reduce((sum, blueprint) => sum + blueprint.count, 0);
  if (!total) return placedProteins;
  let globalIndex = placedProteins.length;

  const synaptophysinBlueprint = blueprints.find((item) => item.key === 'synaptophysin');
  const rosetteCount = Math.max(1, Math.ceil((synaptophysinBlueprint?.count || 0) / 6));
  const rosetteCenters = [];
  for (let rosetteIndex = 0; rosetteIndex < rosetteCount; rosetteIndex += 1) {
    let center = null;
    let fallbackCenter = null;
    let bestCenterDistance = -1;
    for (let attempt = 0; attempt < 36; attempt += 1) {
      const candidate = pickSpherePosition({
        key: 'synaptophysin-rosette',
        variant,
        index: rosetteIndex,
        attempt,
        groupIndex: rosetteIndex
      });
      const rosettePlaced = rosetteCenters.map((item) => ({ ...item, minSeparation: 0.64 }));
      const rosetteDistance = minDistanceToPlacedProteins(candidate, rosettePlaced);
      if (rosetteDistance > bestCenterDistance) {
        fallbackCenter = candidate;
        bestCenterDistance = rosetteDistance;
      }
      if (canPlaceProtein(candidate, rosettePlaced, 0.64)) {
        center = candidate;
        break;
      }
    }
    rosetteCenters.push(center || fallbackCenter || pickSpherePosition({
      key: 'synaptophysin-rosette',
      variant,
      index: rosetteIndex,
      attempt: 99
    }));
  }

  blueprints.forEach((blueprint, blueprintIndex) => {
    for (let countIndex = 0; countIndex < blueprint.count; countIndex += 1) {
      const sequenceIndex = globalIndex + 1;
      const scaleMix = ((countIndex * 5 + blueprintIndex * 3) % 11) / 10;
      const scale = blueprint.scaleMin + (blueprint.scaleMax - blueprint.scaleMin) * scaleMix;
      const minSeparation = minAngularSeparationForKey(blueprint.key);
      let chosen = null;
      let bestCandidate = null;
      let bestDistance = -1;

      for (let attempt = 0; attempt < 90; attempt += 1) {
        const rosetteCenter = blueprint.key === 'synaptophysin'
          ? rosetteCenters[Math.floor(countIndex / 6) % rosetteCenters.length]
          : null;
        const candidate = pickSpherePosition({
          key: blueprint.key,
          variant,
          index: sequenceIndex,
          attempt,
          groupIndex: blueprintIndex,
          center: rosetteCenter,
          slot: countIndex
        });
        const candidateDistance = minDistanceToPlacedProteins(candidate, placedProteins);
        if (candidateDistance > bestDistance) {
          bestCandidate = candidate;
          bestDistance = candidateDistance;
        }
        if (canPlaceProtein(candidate, placedProteins, minSeparation)) {
          chosen = candidate;
          break;
        }
      }

      const finalPose = chosen || bestCandidate || pickSpherePosition({
        key: blueprint.key,
        variant,
        index: sequenceIndex,
        attempt: 101,
        groupIndex: blueprintIndex
      });
      placedProteins.push({
        theta: finalPose.theta,
        phi: finalPose.phi,
        minSeparation
      });

      const spec = {
        key: blueprint.key,
        label: blueprint.label,
        family: blueprint.family,
        layer: blueprint.layer,
        theta: finalPose.theta,
        phi: finalPose.phi,
        color: blueprint.color,
        scale,
        roll: Math.sin(sequenceIndex * 0.84 + blueprintIndex) * 0.32
      };

      const protein = createProteinBody({ THREE, geometries, renderKit, spec });
      positionProteinOnSphere({ THREE, spec, protein, membraneOuter, membraneInner });
      hostGroup.add(protein);
      registerPart(root, blueprint.layer, protein);
      if (!proteinRefs[spec.key]) {
        proteinRefs[spec.key] = protein;
      }
      if (protein.userData.rotor) {
        registerMotor(root, protein.userData.rotor);
      }
      globalIndex += 1;
    }
  });

  root.userData.proteinRefs = proteinRefs;
  return placedProteins;
}

function addCutProteinMarkers({ THREE, geometries, renderKit, root, group, variant, radius }) {
  const proteinSpecs = variant === 'detailed' ? DETAILED_PROTEIN_LAYOUT.slice(0, 10) : DENSE_PROTEIN_LAYOUT.slice(0, 7);
  proteinSpecs.forEach((spec, index) => {
    const marker = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(spec.color, 0.36, 0.0)
    );
    marker.scale.set(spec.scale * 0.12, spec.scale * 0.1, spec.scale * 0.06);
    marker.position.set(
      Math.cos(index * 0.86) * radius * 0.78,
      Math.sin(index * 0.86) * radius * 0.68,
      0.04
    );
    group.add(marker);
    registerPart(root, spec.layer, marker);
  });
}

function createCargoCloud({ THREE, geometries, renderKit, radius, count = 18, cut = false }) {
  const group = new THREE.Group();
  const glutamateToAtp = 4.5;
  const atpPeriod = Math.max(2, Math.round(glutamateToAtp + 1));

  const core = new THREE.Mesh(
    geometries.sphereMedium,
    new THREE.MeshPhysicalMaterial({
      color: VESICLE_V2_0_CLINICAL_GRADE.visual_rendering_guide.color_map.lumen_core,
      roughness: 0.52,
      metalness: 0.0,
      transparent: true,
      opacity: cut ? 0.52 : 0.4,
      depthWrite: false,
      emissive: 0x8f4614,
      emissiveIntensity: cut ? 0.26 : 0.34
    })
  );
  core.scale.set(radius * (cut ? 0.28 : 0.24), radius * (cut ? 0.24 : 0.2), radius * 0.24);
  core.position.set(cut ? -radius * 0.08 : 0, cut ? radius * 0.06 : 0, cut ? -0.04 : 0);
  group.add(core);

  for (let index = 0; index < count; index += 1) {
    const isATP = index % atpPeriod === 0;
    const palette = isATP ? ATP_PROXY_COLORS : GLUTAMATE_PROXY_COLORS;
    const particle = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(palette[index % palette.length], 0.3, 0.0, {
        transparent: true,
        opacity: cut ? 0.74 : 0.66
      })
    );
    particle.scale.setScalar((cut ? 0.03 : 0.022) + (index % 4) * (cut ? 0.009 : 0.007));
    if (cut) {
      particle.position.set(
        Math.sin(index * 0.82) * radius * 0.36,
        Math.cos(index * 1.06) * radius * 0.28,
        -0.04 - (index % 3) * 0.014
      );
    } else {
      const a = index * 2.399963229728653;
      const y = 1 - ((index + 0.5) / count) * 2;
      const ring = Math.sqrt(Math.max(0.0001, 1 - y * y));
      const r = radius * (0.18 + ((index * 13) % 9) / 18);
      particle.position.set(Math.cos(a) * ring * r, y * r * 0.88, Math.sin(a) * ring * r);
    }
    group.add(particle);
  }

  return group;
}

function createCargoGranules({ THREE, geometries, renderKit, radius, count = 18, cut = false, detailed = false }) {
  const group = new THREE.Group();
  const atpPeriod = 5;

  for (let index = 0; index < count; index += 1) {
    const isATP = index % atpPeriod === 0;
    const colorSet = isATP ? ATP_PROXY_COLORS : CARGO_MATRIX_COLORS;
    const granule = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(colorSet[(index + 1) % colorSet.length], 0.34, 0.0, {
        transparent: true,
        opacity: cut ? 0.86 : 0.76
      })
    );
    const scale = (detailed ? 0.026 : 0.02) + (index % 5) * (detailed ? 0.008 : 0.006);
    granule.scale.setScalar(scale);

    if (cut) {
      const angle = index * 0.72;
      const ring = 0.18 + (index % 6) * 0.08;
      granule.position.set(
        Math.cos(angle) * radius * ring * 0.72,
        Math.sin(angle * 1.12) * radius * ring * 0.52,
        -0.08 - (index % 4) * 0.018
      );
    } else {
      const theta = index * 2.399963229728653;
      const y = 1 - ((index + 0.5) / count) * 2;
      const ringRadius = Math.sqrt(Math.max(0.0001, 1 - y * y));
      const localRadius = radius * (0.16 + ((index * 7) % 11) / (detailed ? 14 : 18));
      granule.position.set(
        Math.cos(theta) * ringRadius * localRadius,
        y * localRadius * 0.84,
        Math.sin(theta) * ringRadius * localRadius
      );
    }

    group.add(granule);
  }

  return group;
}

function createCargoFibers({ THREE, renderKit, radius, variant = 'molecular', cut = false }) {
  const group = new THREE.Group();
  const specs = variant === 'detailed'
    ? [
        { color: 0xc96959, seed: 0.0, size: 0.058 },
        { color: 0x58a9a1, seed: 0.9, size: 0.052 },
        { color: 0x9e7fd6, seed: 1.7, size: 0.054 },
        { color: 0xa0bb5c, seed: 2.5, size: 0.05 }
      ]
    : [
        { color: 0xc96959, seed: 0.0, size: 0.052 },
        { color: 0x58a9a1, seed: 1.2, size: 0.048 },
        { color: 0x9e7fd6, seed: 2.1, size: 0.05 }
      ];

  specs.forEach((spec, index) => {
    const span = cut ? radius * 0.4 : radius * 0.34;
    const points = [
      new THREE.Vector3(-span * 0.76 + index * radius * 0.06, -radius * 0.1 + index * radius * 0.04, cut ? 0.0 : -radius * 0.1),
      new THREE.Vector3(-span * 0.26, radius * 0.14 + Math.sin(spec.seed) * radius * 0.08, cut ? 0.0 : radius * 0.08),
      new THREE.Vector3(span * 0.18, -radius * 0.08 + Math.cos(spec.seed) * radius * 0.06, cut ? 0.0 : -radius * 0.06),
      new THREE.Vector3(span * 0.66, radius * 0.18 - index * radius * 0.04, cut ? 0.0 : radius * 0.1)
    ];
    const fiber = renderKit.createTube(spec.color, points, spec.size, 20);
    if (cut) {
      fiber.scale.z = 0.34;
      fiber.position.z = -0.06 - index * 0.012;
    }
    group.add(fiber);
  });

  return group;
}

function createMembraneDomains({ THREE, geometries, renderKit, radius, count = 7, cut = false }) {
  const group = new THREE.Group();
  const up = new THREE.Vector3(0, 1, 0);

  for (let index = 0; index < count; index += 1) {
    const color = MEMBRANE_DOMAIN_COLORS[index % MEMBRANE_DOMAIN_COLORS.length];
    const patch = new THREE.Mesh(
      geometries.sphereSmall,
      renderKit.standardMaterial(color, 0.24, 0.0, {
        transparent: true,
        opacity: cut ? 0.72 : 0.56,
        depthWrite: false
      })
    );

    if (cut) {
      patch.scale.set(radius * 0.11, radius * 0.07, radius * 0.028);
      patch.position.set(
        Math.sin(index * 0.92) * radius * 0.58,
        Math.cos(index * 1.1) * radius * 0.42,
        0.02
      );
    } else {
      const theta = index * 0.94 + 0.38;
      const phi = 0.76 + (index % 5) * 0.44;
      const normal = new THREE.Vector3(
        Math.sin(phi) * Math.cos(theta),
        Math.cos(phi),
        Math.sin(phi) * Math.sin(theta)
      ).normalize();
      patch.scale.set(radius * 0.12, radius * 0.08, radius * 0.05);
      patch.position.copy(normal.clone().multiplyScalar(radius * 0.9));
      patch.quaternion.copy(new THREE.Quaternion().setFromUnitVectors(up, normal));
    }

    group.add(patch);
  }

  return group;
}

function createSynapsinCoatMesh({ THREE, renderKit, radius, cut = false }) {
  const group = new THREE.Group();
  const color = VESICLE_PROTEIN_COLORS.synapsin;
  const strandCount = cut ? 5 : 8;
  group.userData.interruptedDuringMobilization = true;

  for (let index = 0; index < strandCount; index += 1) {
    const seed = index * 0.72 + (cut ? 0.3 : 0);
    const baseY = cut ? -radius * 0.04 : radius * (0.16 + Math.sin(seed) * 0.07);
    const span = cut ? radius * 0.42 : radius * 0.48;
    const points = [
      new THREE.Vector3(-span * 0.92, baseY + radius * 0.04, cut ? -0.06 : -radius * 0.18),
      new THREE.Vector3(-span * 0.3, baseY + radius * (0.2 + Math.sin(seed * 1.7) * 0.08), cut ? -0.04 : radius * 0.02),
      new THREE.Vector3(span * 0.24, baseY + radius * (0.14 + Math.cos(seed * 1.3) * 0.08), cut ? -0.02 : -radius * 0.04),
      new THREE.Vector3(span * 0.9, baseY + radius * (0.22 + Math.sin(seed * 1.1) * 0.06), cut ? 0.0 : radius * 0.12)
    ];
    const strand = renderKit.createTube(color, points, radius * (cut ? 0.014 : 0.011), 20);
    strand.rotation.z = cut ? 0 : Math.sin(seed * 0.6) * 0.16;
    group.add(strand);
  }

  return group;
}

function createInitialFusionPoreMarker({ THREE, geometries, renderKit, radius, cut = false }) {
  const group = new THREE.Group();
  const poreNm = VESICLE_V2_0_CLINICAL_GRADE.structural_topology.bilayer_physics.pore_kinetics.initial_fusion_pore_diameter_nm;
  const poreDiameterNm = (poreNm[0] + poreNm[1]) * 0.5;
  const poreRadius = radius * (poreDiameterNm / 40);
  const poreMaterial = renderKit.standardMaterial(0xf1973e, 0.24, 0.0, {
    transparent: true,
    opacity: 0.9
  });

  const pore = new THREE.Mesh(geometries.cylinder10, poreMaterial);
  pore.scale.set(poreRadius, cut ? radius * 0.05 : radius * 0.08, poreRadius);
  pore.position.set(0, -radius * 0.9, cut ? 0.0 : 0.02);
  group.add(pore);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(poreRadius * 1.7, poreRadius * 0.34, 10, 22),
    renderKit.standardMaterial(0xf2b86c, 0.26, 0.0, {
      transparent: true,
      opacity: 0.75
    })
  );
  ring.rotation.x = Math.PI * 0.5;
  ring.position.copy(pore.position);
  ring.position.y += cut ? radius * 0.04 : radius * 0.02;
  group.add(ring);

  group.userData.fusionPoreDiameterNm = poreDiameterNm;
  return group;
}

function createMolecularCutVesicle({ THREE, geometries, renderKit, radius, variant = 'molecular' }) {
  const group = new THREE.Group();
  group.userData.parts = {
    membrane: [],
    transporters: [],
    fusion: [],
    regulators: [],
    cargo: []
  };
  group.userData.motors = [];

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 40, 28, Math.PI, Math.PI),
    new THREE.MeshPhysicalMaterial({
      color: 0xc2c58f,
      roughness: 0.26,
      metalness: 0.0,
      transparent: true,
      opacity: 0.66,
      side: THREE.FrontSide,
      clearcoat: 0.3
    })
  );
  shell.scale.set(1.04, 0.96, 1.0);
  shell.castShadow = true;
  shell.receiveShadow = true;
  group.add(shell);
  registerPart(group, 'membrane', shell);

  const innerLumen = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.62, 42),
    renderKit.standardMaterial(0xf2d1a2, 0.42, 0.0, {
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  innerLumen.position.z = -0.06;
  group.add(innerLumen);
  registerPart(group, 'cargo', innerLumen);

  const denseCore = new THREE.Mesh(
    new THREE.CircleGeometry(radius * (variant === 'detailed' ? 0.34 : 0.28), 36),
    renderKit.standardMaterial(0xd56b42, 0.54, 0.0, {
      transparent: true,
      opacity: variant === 'detailed' ? 0.72 : 0.64,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  denseCore.position.set(-radius * 0.08, radius * 0.06, -0.08);
  group.add(denseCore);
  registerPart(group, 'cargo', denseCore);

  const rimShadow = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.72, radius * 0.93, 56),
    renderKit.standardMaterial(0x58564b, 0.62, 0.0, {
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
      side: THREE.DoubleSide
    })
  );
  rimShadow.position.z = 0.02;
  group.add(rimShadow);
  registerPart(group, 'membrane', rimShadow);

  const rim = createBilayerRim({ THREE, geometries, renderKit, radius, count: variant === 'detailed' ? 50 : 36 });
  group.add(rim);
  registerPart(group, 'membrane', rim);

  const domains = createMembraneDomains({ THREE, geometries, renderKit, radius, count: variant === 'detailed' ? 10 : 7, cut: true });
  group.add(domains);
  registerPart(group, 'membrane', domains);

  const synapsinCoat = createSynapsinCoatMesh({
    THREE,
    renderKit,
    radius,
    cut: true
  });
  group.add(synapsinCoat);
  registerPart(group, 'regulators', synapsinCoat);

  const cargoCloud = createCargoCloud({
    THREE,
    geometries,
    renderKit,
    radius,
    count: variant === 'detailed' ? 34 : 22,
    cut: true
  });
  group.add(cargoCloud);
  registerPart(group, 'cargo', cargoCloud);

  const cargoGranules = createCargoGranules({
    THREE,
    geometries,
    renderKit,
    radius,
    count: variant === 'detailed' ? 26 : 16,
    cut: true,
    detailed: variant === 'detailed'
  });
  group.add(cargoGranules);
  registerPart(group, 'cargo', cargoGranules);

  const cargoFibers = createCargoFibers({ THREE, renderKit, radius, variant, cut: true });
  group.add(cargoFibers);
  registerPart(group, 'cargo', cargoFibers);

  const initialPore = createInitialFusionPoreMarker({
    THREE,
    geometries,
    renderKit,
    radius,
    cut: true
  });
  group.add(initialPore);
  registerPart(group, 'fusion', initialPore);

  addCutProteinMarkers({ THREE, geometries, renderKit, root: group, group, variant, radius });
  return group;
}

function createSchematicCutVesicle({ THREE, geometries, renderKit, radius }) {
  const group = new THREE.Group();

  const shell = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 30, 22, Math.PI, Math.PI),
    new THREE.MeshPhysicalMaterial({
      color: 0xc7ca97,
      roughness: 0.28,
      metalness: 0.0,
      transparent: true,
      opacity: 0.62,
      side: THREE.FrontSide,
      clearcoat: 0.2
    })
  );
  shell.scale.set(1.04, 0.96, 1.0);
  group.add(shell);

  const fill = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.64, 42),
    renderKit.standardMaterial(0xf1d6ac, 0.48, 0.0, {
      transparent: true,
      opacity: 0.48,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  fill.position.z = -0.1;
  group.add(fill);

  const denseCore = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.24, 28),
    renderKit.standardMaterial(0xd56b42, 0.58, 0.0, {
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  denseCore.position.set(-radius * 0.08, radius * 0.05, -0.12);
  group.add(denseCore);

  const rim = createBilayerRim({ THREE, geometries, renderKit, radius, count: 52 });
  group.add(rim);

  const cargoCloud = createCargoCloud({
    THREE,
    geometries,
    renderKit,
    radius,
    count: 16,
    cut: true
  });
  group.add(cargoCloud);

  const cargoGranules = createCargoGranules({
    THREE,
    geometries,
    renderKit,
    radius,
    count: 12,
    cut: true,
    detailed: false
  });
  group.add(cargoGranules);

  return group;
}

function createBiomolecularFullVesicle({ THREE, geometries, renderKit, radius, variant }) {
  const group = new THREE.Group();
  group.userData.parts = {
    membrane: [],
    transporters: [],
    fusion: [],
    regulators: [],
    cargo: []
  };
  group.userData.motors = [];

  const bilayer = createBilayerSphere({
    THREE,
    geometries,
    renderKit,
    radius,
    count: variant === 'detailed' ? 210 : 124
  });

  const membraneBody = new THREE.Mesh(
    createDistortedSphereGeometry(THREE, radius * 0.84, variant === 'detailed' ? 34 : 28, variant === 'detailed' ? 24 : 20, 0.09),
    new THREE.MeshPhysicalMaterial({
      color: 0xb3b779,
      roughness: 0.5,
      metalness: 0.0,
      transparent: true,
      opacity: variant === 'detailed' ? 0.86 : 0.8,
      clearcoat: 0.12,
      clearcoatRoughness: 0.36
    })
  );
  membraneBody.scale.set(1.02, 0.98, 1.0);
  group.add(membraneBody);
  registerPart(group, 'membrane', membraneBody);

  const outerFilm = new THREE.Mesh(
    createDistortedSphereGeometry(THREE, radius * 0.92, variant === 'detailed' ? 42 : 34, variant === 'detailed' ? 30 : 26, 0.14),
    new THREE.MeshPhysicalMaterial({
      color: 0xb2b67b,
      roughness: 0.44,
      metalness: 0.0,
      transparent: true,
      opacity: variant === 'detailed' ? 0.76 : 0.68,
      clearcoat: 0.24,
      clearcoatRoughness: 0.3
    })
  );
  outerFilm.scale.set(1.04, 0.98, 1.02);
  group.add(outerFilm);
  registerPart(group, 'membrane', outerFilm);

  const lumen = new THREE.Mesh(
    createDistortedSphereGeometry(THREE, radius * 0.72, variant === 'detailed' ? 34 : 28, variant === 'detailed' ? 26 : 22, 0.06),
    new THREE.MeshPhysicalMaterial({
      color: 0xd9903f,
      roughness: 0.68,
      metalness: 0.0,
      transparent: true,
      opacity: variant === 'detailed' ? 0.2 : 0.14,
      emissive: 0x7a3b11,
      emissiveIntensity: variant === 'detailed' ? 0.28 : 0.2
    })
  );
  lumen.scale.set(0.98, 0.92, 0.97);
  group.add(lumen);
  registerPart(group, 'cargo', lumen);

  group.add(bilayer.group);
  registerPart(group, 'membrane', bilayer.group);

  const membraneDomains = createMembraneDomains({
    THREE,
    geometries,
    renderKit,
    radius,
    count: variant === 'detailed' ? 12 : 8,
    cut: false
  });
  group.add(membraneDomains);
  registerPart(group, 'membrane', membraneDomains);

  const synapsinCoat = createSynapsinCoatMesh({
    THREE,
    renderKit,
    radius,
    cut: false
  });
  group.add(synapsinCoat);
  registerPart(group, 'regulators', synapsinCoat);

  const cargoCloud = createCargoCloud({
    THREE,
    geometries,
    renderKit,
    radius,
    count: variant === 'detailed' ? 54 : 34,
    cut: false
  });
  group.add(cargoCloud);
  registerPart(group, 'cargo', cargoCloud);

  const cargoGranules = createCargoGranules({
    THREE,
    geometries,
    renderKit,
    radius,
    count: variant === 'detailed' ? 56 : 30,
    cut: false,
    detailed: variant === 'detailed'
  });
  group.add(cargoGranules);
  registerPart(group, 'cargo', cargoGranules);

  const denseCore = new THREE.Mesh(
    createDistortedSphereGeometry(THREE, radius * (variant === 'detailed' ? 0.26 : 0.22), 24, 18, 0.1),
    new THREE.MeshPhysicalMaterial({
      color: 0xea9439,
      roughness: 0.58,
      metalness: 0.0,
      transparent: true,
      opacity: variant === 'detailed' ? 0.5 : 0.34,
      emissive: 0xa64f16,
      emissiveIntensity: variant === 'detailed' ? 0.38 : 0.28
    })
  );
  denseCore.position.set(-radius * 0.08, radius * 0.04, radius * 0.02);
  group.add(denseCore);
  registerPart(group, 'cargo', denseCore);

  const initialPore = createInitialFusionPoreMarker({
    THREE,
    geometries,
    renderKit,
    radius,
    cut: false
  });
  group.add(initialPore);
  registerPart(group, 'fusion', initialPore);

  const cargoFibers = createCargoFibers({ THREE, renderKit, radius, variant, cut: false });
  group.add(cargoFibers);
  registerPart(group, 'cargo', cargoFibers);

  const proteinHost = new THREE.Group();
  group.add(proteinHost);
  const placedProteins = [];
  addDenseProteinSet({
    THREE,
    geometries,
    renderKit,
    root: group,
    hostGroup: proteinHost,
    membraneOuter: bilayer.outerRadius,
    membraneInner: bilayer.innerRadius,
    variant,
    placedProteins
  });
  addStoichiometricProteinSet({
    THREE,
    geometries,
    renderKit,
    root: group,
    hostGroup: proteinHost,
    membraneOuter: bilayer.outerRadius,
    membraneInner: bilayer.innerRadius,
    variant,
    placedProteins
  });

  return group;
}

function createSchematicFullVesicle({ THREE, geometries, renderKit, radius }) {
  const group = new THREE.Group();

  const bilayer = createBilayerSphere({
    THREE,
    geometries,
    renderKit,
    radius,
    count: 96
  });
  group.add(bilayer.group);

  const shell = new THREE.Mesh(
    createDistortedSphereGeometry(THREE, radius * 0.88, 24, 18, 0.05),
    new THREE.MeshPhysicalMaterial({
      color: 0xb7bc84,
      roughness: 0.34,
      metalness: 0.0,
      transparent: true,
      opacity: 0.3,
      clearcoat: 0.18
    })
  );
  group.add(shell);

  const innerLumen = new THREE.Mesh(
    createDistortedSphereGeometry(THREE, radius * 0.68, 20, 16, 0.04),
    new THREE.MeshPhysicalMaterial({
      color: 0xefcfa4,
      roughness: 0.6,
      metalness: 0.0,
      transparent: true,
      opacity: 0.4
    })
  );
  group.add(innerLumen);

  const denseCore = new THREE.Mesh(
    createDistortedSphereGeometry(THREE, radius * 0.18, 16, 12, 0.06),
    new THREE.MeshPhysicalMaterial({
      color: 0xd48a59,
      roughness: 0.66,
      metalness: 0.0,
      transparent: true,
      opacity: 0.52
    })
  );
  denseCore.position.set(-radius * 0.08, radius * 0.05, 0.02);
  group.add(denseCore);

  const cargoCloud = createCargoCloud({
    THREE,
    geometries,
    renderKit,
    radius,
    count: 18,
    cut: false
  });
  group.add(cargoCloud);

  const cargoGranules = createCargoGranules({
    THREE,
    geometries,
    renderKit,
    radius,
    count: 18,
    cut: false,
    detailed: false
  });
  group.add(cargoGranules);

  return group;
}

export function createVesicle({ THREE, geometries, renderKit, mode, variant = 'schematic' }) {
  const group = new THREE.Group();
  const radius = PROPORTIONS.vesicle * PROPORTIONS.unit * 0.5;

  const vesicleBody = mode === 'cut'
    ? (variant === 'molecular' || variant === 'detailed'
      ? createMolecularCutVesicle({ THREE, geometries, renderKit, radius, variant })
      : createSchematicCutVesicle({ THREE, geometries, renderKit, radius }))
    : (variant === 'molecular' || variant === 'detailed'
      ? createBiomolecularFullVesicle({ THREE, geometries, renderKit, radius, variant })
      : createSchematicFullVesicle({ THREE, geometries, renderKit, radius }));

  group.add(vesicleBody);
  group.userData.radius = radius;
  group.userData.variant = variant;
  group.userData.mode = mode;
  group.userData.parts = vesicleBody.userData.parts || null;
  group.userData.proteinRefs = vesicleBody.userData.proteinRefs || {};
  group.userData.motors = vesicleBody.userData.motors || [];
  group.userData.profile = VESICLE_V2_0_CLINICAL_GRADE;
  group.userData.profileMetrics = {
    targetProteinSurfaceCoverage: VESICLE_V2_0_CLINICAL_GRADE.structural_topology.external_features.total_protein_surface_coverage,
    poreDiameterNm: VESICLE_V2_0_CLINICAL_GRADE.structural_topology.bilayer_physics.pore_kinetics.initial_fusion_pore_diameter_nm,
    luminalPH: VESICLE_V2_0_CLINICAL_GRADE.luminal_cargo_dynamics.pH_gradient.vesicle,
    cytosolicPH: VESICLE_V2_0_CLINICAL_GRADE.luminal_cargo_dynamics.pH_gradient.cytosol
  };
  return group;
}
