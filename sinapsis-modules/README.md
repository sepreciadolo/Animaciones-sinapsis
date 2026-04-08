# Sinapsis Modules

Convenciones del proyecto:

- `core/`: constantes, helpers, geometrias base y utilidades de render.
- `data/`: layout declarativo y proporciones reutilizables.
- `elements/`: un archivo por molecula o elemento visual.
- `assemblies/`: ensamblajes biologicos que combinan elementos.
- `future-phases/`: biblioteca paralela de escenas futuras, independiente de la UI actual.
- `main.js`: cableado de escena, UI, camara y animacion.
- `index.js`: punto de entrada para importar todo desde otros proyectos.
- `Sinapsis Simulacion.html`: shell visual que monta `main.js` y la interfaz lateral.

Convenciones de nombres:

- Archivos en `kebab-case` ASCII.
- Funciones constructoras con prefijo `create...` para elementos.
- Funciones constructoras con prefijo `build...` para ensamblajes.
- `mode` usa solo `cut` o `full`.
- Posiciones repetibles viven en `data/layout.js`, no dentro del HTML.
- Nuevas fases reutilizables viven en `future-phases/` y no deben montarse en la UI principal sin una llamada explicita.
- Capas visibles de la nanocolumna se definen en `core/constants.js` mediante `UI_LAYER_ITEMS`.
- Las fases disponibles de la UI se declaran en `core/constants.js` mediante `PHASE_ITEMS`.
- Los limites presinapticos, hendidura y postsinapsis viven en `elements/regions.js` y permanecen invisibles por defecto.

Reutilizacion:

- Puedes importar una molecula puntual desde `elements/`.
- Puedes importar ensamblajes completos desde `assemblies/`.
- Puedes importar paneles futuros desde `future-phases/assemblies/`.
- Puedes importar todo desde `sinapsis-modules/index.js`.

Elementos presinapticos reutilizables:

- `piccolo.js`
- `elks.js`
- `liprin-alpha.js`
- `rim-bp.js`
- `lar.js`
- `fusion-machinery.js`

Biblioteca de fases futuras:

- `future-phases/elements/*`
- `buildEndocytosisPanel`
- `buildActiveZoneCyclePanel`
- `buildActiveZoneArchitecturePanel`
- `buildPresynapticPipelinePanel`
- `buildLLPSClusterPanel`
- `buildCleftVariantsPanel`
- `buildPostsynapticExtendedPanel`
- `buildPostsynapticMechanismsPanel`
- `buildPostsynapticDensityPanel`

Notas de mantenimiento:

- La UI principal ya puede cargar las fases futuras desde la barra lateral.
- Si una nueva molecula necesita boton de visibilidad en la nanocolumna, debe registrarse en `UI_LAYER_ITEMS` y en el ensamblaje correspondiente con `moduleState.registerLayer(...)`.
