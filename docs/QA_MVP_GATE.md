# QA funcional + rendimiento (MVP gate)

Fecha de corrida: 2026-03-27
Proyecto: Sinapsis 3D Desktop MVP

## 1) Criterios de salida (gate)

Para considerar MVP "listo para uso", se valida:

1. Arranque estable en desktop (`qa:smoke`).
2. Carga de todas las fases sin error de motor 3D.
3. Persistencia por IPC (guardar/abrir composiciones `.json`).
4. Baseline de rendimiento por fase (FPS) con evidencia reproducible.
5. Flujo de usuario final documentado.

## 2) Evidencia automatizada ejecutada

Comandos ejecutados:

```powershell
npm run build:renderer
npm run qa:smoke
npm run qa:benchmark
npm run qa:ipc
```

Resultado:

- `build:renderer`: PASS
- `qa:smoke`: PASS (`SINAPSIS_SMOKETEST_READY`)
- `qa:benchmark`: PASS (reporte generado en `qa-artifacts/fps-baseline-latest.json`)
- `qa:ipc`: PASS (reporte generado en `qa-artifacts/ipc-roundtrip-latest.json`)

Nota:
- Durante `qa:smoke` y `qa:benchmark` aparecieron mensajes de cache GPU en Windows (`Gpu Cache Creation failed: -2`). No bloquearon carga ni benchmark.

## 3) Baseline FPS por fase (escenas cargadas)

Fuente: `qa-artifacts/fps-baseline-latest.json`
Modo: benchmark automatizado Electron (8 muestras por fase)

| Fase | FPS promedio | FPS min | FPS max | Frame ms promedio |
| --- | ---: | ---: | ---: | ---: |
| nanocolumn | 147.48 | 147.05 | 148.13 | 7.60 |
| vesicle-detail | 144.65 | 144.38 | 144.93 | 6.91 |
| endocytosis | 147.39 | 145.68 | 149.50 | 6.71 |
| active-zone-cycle | 147.39 | 146.67 | 148.26 | 6.31 |
| active-zone-architecture | 144.77 | 144.48 | 145.38 | 6.88 |
| llps-cluster | 147.03 | 145.47 | 148.68 | 7.50 |
| cleft-variants | 147.54 | 145.57 | 149.62 | 6.60 |
| postsynaptic-mechanisms | 144.95 | 144.55 | 145.66 | 7.36 |
| postsynaptic-density | 144.86 | 144.63 | 145.79 | 6.82 |

Interpretacion:
- El baseline de esta maquina queda por encima de 144 FPS en todas las fases medidas.
- Se observa variabilidad moderada esperable entre fases por carga de escena.

## 4) Matriz funcional por fase

Leyenda:
- `AUTO PASS`: validado por flujo automatizado
- `MANUAL`: requiere verificacion interactiva en UI

| Fase | Carga de fase | Snapshot/sync sandbox | Manipulacion (mover/rotar) | Capas y filtros | Estado |
| --- | --- | --- | --- | --- | --- |
| Nanocolumna | AUTO PASS | AUTO PASS | MANUAL | MANUAL | Condicional |
| Vesicula HD | AUTO PASS | AUTO PASS | MANUAL | MANUAL | Condicional |
| Reabsorcion | AUTO PASS | AUTO PASS | MANUAL | MANUAL | Condicional |
| Zona activa I | AUTO PASS | AUTO PASS | MANUAL | MANUAL | Condicional |
| Zona activa II | AUTO PASS | AUTO PASS | MANUAL | MANUAL | Condicional |
| LLPS | AUTO PASS | AUTO PASS | MANUAL | MANUAL | Condicional |
| Hendidura | AUTO PASS | AUTO PASS | MANUAL | MANUAL | Condicional |
| Mec. post | AUTO PASS | AUTO PASS | MANUAL | MANUAL | Condicional |
| ePSD/iPSD | AUTO PASS | AUTO PASS | MANUAL | MANUAL | Condicional |

Checks manuales obligatorios por fase:

1. Seleccionar molecula individual y confirmar mover (`W`) + rotar (`E`) + salir (`Q`).
2. Validar desplazamiento suave siguiendo cursor.
3. Confirmar `Ctrl + rueda` (eje Z) y `Esc` para limpiar seleccion.
4. Verificar filtros de biblioteca (`categoria`, `visibilidad`, `busqueda por tags`).

## 5) Pruebas de persistencia IPC

Estado actual:
- API IPC disponible: `sandbox:save-composition`, `sandbox:open-composition`
- Expuesta en preload como `window.sinapsisDesktop.saveCompositionFile/openCompositionFile`
- Modo QA automatizado: `SINAPSIS_IPC_TEST=1` (roundtrip sin dialogo)

Casos de prueba:

1. Guardar composicion a archivo JSON y validar que el archivo exista.
2. Abrir JSON guardado y verificar que la escena aplicada coincide.
3. Cancelar dialogo de guardar/abrir y verificar retorno `{ canceled: true }`.
4. Intentar abrir JSON invalido y verificar manejo de error en UI.
5. Guardar composicion con nombre con caracteres invalidos y validar sanitizacion.

Resultado:
- Roundtrip automatizado (write/read/compare): PASS.
- Integridad de payload (`samePayload`): PASS.
- Validacion interactiva de dialogos nativos: PENDIENTE (opcional de usabilidad).

## 6) Decision de gate MVP

Estado: **GO tecnico condicional**

Condiciones para GO final:

1. Firmar checklist manual de manipulacion por fase (ver `docs/QA_CHECKLIST_MANUAL_FASES.md` y `qa-artifacts/manual-phase-checklist-latest.md`).
2. Repetir benchmark en maquina objetivo final (hardware de distribucion).

## 7) Reproducibilidad

Archivos y scripts relevantes:

- `qa-artifacts/fps-baseline-latest.json`
- `qa-artifacts/ipc-roundtrip-latest.json`
- `qa-artifacts/manual-phase-checklist-latest.md`
- `docs/QA_CHECKLIST_MANUAL_FASES.md`
- `electron/main.cjs` (modos `SINAPSIS_SMOKETEST`, `SINAPSIS_BENCHMARK`, `SINAPSIS_IPC_TEST`)
- `sinapsis-modules/main.js` (telemetria de performance en snapshot)
- `package.json` (`qa:smoke`, `qa:benchmark`)
