# Checklist manual firmable por fase (MVP)

Usa esta plantilla para cerrar el gate manual en cada corrida.

## Encabezado de corrida

- Fecha:
- Operador:
- Equipo / GPU:
- Version app:
- Build hash / rama:
- Comentarios generales:

## Escala de resultado

- `PASS`: cumple sin incidencias.
- `PASS*`: cumple con observacion menor.
- `FAIL`: bloqueante o desviacion funcional.
- `N/A`: no aplica para la fase.

## Verificaciones globales (una vez por corrida)

| ID | Verificacion | Resultado | Evidencia | Observaciones |
| --- | --- | --- | --- | --- |
| G-01 | Inicia app y carga escena sin error visible |  |  |  |
| G-02 | Navegacion de camara (`rueda`, `Shift+arrastrar`) |  |  |  |
| G-03 | Atajos `W/E/Q/F` responden correctamente |  |  |  |
| G-04 | Undo/Redo (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Y`) |  |  |  |
| G-05 | Guardar/abrir JSON por dialogo nativo (manual) |  |  |  |

## Verificaciones por fase

Completa una tabla por cada fase listada.

### Fase: Nanocolumna (`nanocolumn`)

| ID | Verificacion | Resultado | Evidencia | Observaciones |
| --- | --- | --- | --- | --- |
| N-01 | Carga fase sin error |  |  |  |
| N-02 | Cambio de vista (`Completa`, `Coronal`, `Ambas`) |  |  |  |
| N-03 | Mover molecula individual (W + arrastre) |  |  |  |
| N-04 | Rotar molecula individual (E + clic derecho) |  |  |  |
| N-05 | Ajuste eje Z (`Ctrl + rueda`) |  |  |  |
| N-06 | Filtros biblioteca clinica (categoria/tags) |  |  |  |

### Fase: Vesicula HD (`vesicle-detail`)

| ID | Verificacion | Resultado | Evidencia | Observaciones |
| --- | --- | --- | --- | --- |
| V-01 | Carga fase sin error |  |  |  |
| V-02 | Vista `Ambas` deshabilitada/comportamiento esperado |  |  |  |
| V-03 | Mover molecula individual |  |  |  |
| V-04 | Rotar molecula individual |  |  |  |
| V-05 | Colisiones/solapamientos visualmente aceptables |  |  |  |
| V-06 | Fluidez visual aceptable para inspeccion |  |  |  |

### Fase: Reabsorcion (`endocytosis`)

| ID | Verificacion | Resultado | Evidencia | Observaciones |
| --- | --- | --- | --- | --- |
| R-01 | Carga fase sin error |  |  |  |
| R-02 | Mover/rotar moleculas funciona |  |  |  |
| R-03 | Encender/apagar capas funciona |  |  |  |
| R-04 | Presets/composiciones aplican correctamente |  |  |  |

### Fase: Zona activa I (`active-zone-cycle`)

| ID | Verificacion | Resultado | Evidencia | Observaciones |
| --- | --- | --- | --- | --- |
| ZA1-01 | Carga fase sin error |  |  |  |
| ZA1-02 | Mover/rotar moleculas funciona |  |  |  |
| ZA1-03 | Encender/apagar capas funciona |  |  |  |
| ZA1-04 | Presets/composiciones aplican correctamente |  |  |  |

### Fase: Zona activa II (`active-zone-architecture`)

| ID | Verificacion | Resultado | Evidencia | Observaciones |
| --- | --- | --- | --- | --- |
| ZA2-01 | Carga fase sin error |  |  |  |
| ZA2-02 | Mover/rotar moleculas funciona |  |  |  |
| ZA2-03 | Encender/apagar capas funciona |  |  |  |
| ZA2-04 | Presets/composiciones aplican correctamente |  |  |  |

### Fase: LLPS (`llps-cluster`)

| ID | Verificacion | Resultado | Evidencia | Observaciones |
| --- | --- | --- | --- | --- |
| L-01 | Carga fase sin error |  |  |  |
| L-02 | Mover/rotar moleculas funciona |  |  |  |
| L-03 | Encender/apagar capas funciona |  |  |  |
| L-04 | Presets/composiciones aplican correctamente |  |  |  |

### Fase: Hendidura (`cleft-variants`)

| ID | Verificacion | Resultado | Evidencia | Observaciones |
| --- | --- | --- | --- | --- |
| H-01 | Carga fase sin error |  |  |  |
| H-02 | Mover/rotar moleculas funciona |  |  |  |
| H-03 | Encender/apagar capas funciona |  |  |  |
| H-04 | Presets/composiciones aplican correctamente |  |  |  |

### Fase: Mec. post (`postsynaptic-mechanisms`)

| ID | Verificacion | Resultado | Evidencia | Observaciones |
| --- | --- | --- | --- | --- |
| MP-01 | Carga fase sin error |  |  |  |
| MP-02 | Mover/rotar moleculas funciona |  |  |  |
| MP-03 | Encender/apagar capas funciona |  |  |  |
| MP-04 | Presets/composiciones aplican correctamente |  |  |  |

### Fase: ePSD/iPSD (`postsynaptic-density`)

| ID | Verificacion | Resultado | Evidencia | Observaciones |
| --- | --- | --- | --- | --- |
| PD-01 | Carga fase sin error |  |  |  |
| PD-02 | Mover/rotar moleculas funciona |  |  |  |
| PD-03 | Encender/apagar capas funciona |  |  |  |
| PD-04 | Presets/composiciones aplican correctamente |  |  |  |

## Cierre y firma

- Incidencias bloqueantes abiertas (IDs):
- Decision de corrida: `GO` / `GO con observaciones` / `NO GO`

Firmas:

- Operador QA:
- Responsable producto/clinico:
- Fecha de aprobacion:
