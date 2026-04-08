# Future Phases

Independent library of future synaptic phases that can be reused inside or outside the main viewer.

Structure:

- `data/`: reusable tokens and declarative layouts for future scenes.
- `elements/`: one file per new molecule, condensate, bridge or mechanism.
- `assemblies/`: independent biological panels that can be imported into another HTML or scene.

Available independent panels:

- `buildEndocytosisPanel`
- `buildActiveZoneCyclePanel`
- `buildActiveZoneArchitecturePanel`
- `buildPresynapticPipelinePanel`
- `buildLLPSClusterPanel`
- `buildCleftVariantsPanel`
- `buildPostsynapticExtendedPanel`
- `buildPostsynapticMechanismsPanel`
- `buildPostsynapticDensityPanel`

Suggested import pattern:

```js
import {
  buildEndocytosisPanel,
  buildActiveZoneCyclePanel,
  buildActiveZoneArchitecturePanel,
  buildPostsynapticMechanismsPanel
} from './sinapsis-modules/future-phases/index.js';
```

Current phase catalog:

- `endocytosis`: clathrin-mediated, kiss-and-run, ultrafast and bulk endocytosis.
- `active-zone-cycle`: bouton-level overview with transport, capture and anchoring.
- `active-zone-architecture`: schematic strip plus close-up molecular organization.
- `presynaptic-pipeline`: retained as a library panel, but no longer mounted in the main UI.
- `llps-cluster`: vesicle condensate and accessory droplets.
- `cleft-variants`: neuroligin, LRRTM2 and Cbln1/GluD1 bridges.
- `postsynaptic-extended`: legacy scaffold panel kept for reuse.
- `postsynaptic-mechanisms`: AMPAR/NMDAR, PSD95, GKAP, Shank, Homer and CaMKII layers.
- `postsynaptic-density`: ePSD/iPSD comparison with excitatory and inhibitory scaffold cues.

These panels reuse the same `THREE`, `geometries` and `renderKit` conventions as the current project.
