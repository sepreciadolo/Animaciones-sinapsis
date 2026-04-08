# Checklist QA Manual Beta (punta a punta)

Fecha de corrida base: 2026-03-31 / 2026-04-01  
Version objetivo: 1.1.0 (beta)

## 1) Validacion automatica ejecutada

| Check | Comando | Estado | Evidencia |
| --- | --- | --- | --- |
| Build renderer | `npm run build:renderer` | PASS | Build Vite exitoso |
| Smoke Electron | `npm run qa:smoke` | PASS | `SINAPSIS_SMOKETEST_READY` |
| IPC roundtrip | `npm run qa:ipc` | PASS | `samePayload: true` |
| Benchmark base | `npm run qa:benchmark` | PASS | JSON en `qa-artifacts/fps-baseline-*.json` |

Nota: aparecen warnings de cache/GPU en Electron del entorno local, pero los checks terminan en PASS.

## 2) Flujo beta de punta a punta (manual)

Completar esta tabla antes de declarar release beta.

| Paso | Resultado esperado | Estado | Notas |
| --- | --- | --- | --- |
| Abrir app | Inicia sin bloqueo y muestra visor 3D | PENDIENTE |  |
| Onboarding | Se abre desde Ayuda > Primer uso | PENDIENTE |  |
| Nuevo proyecto | Crea borrador limpio sin ruta | PENDIENTE |  |
| Guardar | Guarda en ruta actual si existe | PENDIENTE |  |
| Guardar como | Permite elegir nueva ruta | PENDIENTE |  |
| Cerrar y reabrir | Reabre proyecto sin perder datos | PENDIENTE |  |
| Recovery | Ofrece restaurar si hay autosave mas nuevo | PENDIENTE |  |
| Abrir proyecto | Carga ProjectFile actual | PENDIENTE |  |
| Importar legacy | Convierte JSON legacy sin crash | PENDIENTE |  |
| Seleccion | Selecciona molecula en visor 3D | PENDIENTE |  |
| Mover/Rotar | W/E o botones funcionan | PENDIENTE |  |
| Propiedades | Edita transform/visible/locked | PENDIENTE |  |
| Crear molecula reusable | Guardar seleccion en biblioteca | PENDIENTE |  |
| Editar molecula reusable | Cambia nombre/categoria/tags | PENDIENTE |  |
| Insertar molecula reusable | Se materializa en visor 3D | PENDIENTE |  |
| Exportar PNG | Imagen fiel de vista actual | PENDIENTE |  |
| Exportar PNG transparente | PNG sin fondo y sin romper vista | PENDIENTE |  |
| Manual | Abre desde Ayuda > Manual de uso | PENDIENTE |  |
| Descargar manual | Guarda .md/.html | PENDIENTE |  |
| Abrir demo | Abre desde Archivo/Ayuda/boton | PENDIENTE |  |
| Pasos demo | Play/stop/anterior/siguiente operan | PENDIENTE |  |

## 3) Consistencia UX a validar en beta

| Item | Estado | Notas |
| --- | --- | --- |
| Textos en espanol claro | PENDIENTE | Sin terminos internos innecesarios |
| Atajos mostrados vs reales | PENDIENTE | No deben activarse en inputs |
| Menu y toolbar coherentes | PENDIENTE | Sin acciones duplicadas confusas |
| Estados vacios | PENDIENTE | Mensajes breves y claros |
| Feedback de error/ok | PENDIENTE | Guardado, export, recovery, motor 3D |

## 4) Hallazgos de esta corrida

- Ajuste aplicado: al abrir demo ahora se activa la pestaña `Escena` (antes quedaba en estado menos claro).
- Ajuste aplicado: ayuda rapida ahora muestra ruta dual para demo (`Archivo` y `Ayuda`).
- Sin fallos bloqueantes detectados en checks automaticos.

## 5) Criterio de pase beta

GO beta si:

1. Todos los checks automaticos quedan en PASS.
2. Flujo manual punta a punta queda PASS sin bloqueantes.
3. Cualquier issue no bloqueante queda documentado en notas de release.

