# Mini manual de usuario (MVP)

Sinapsis 3D Studio - flujo rapido para crear, manipular, guardar y exportar.

## 1) Abrir la aplicacion

En modo desarrollo:

```powershell
npm install
npm run dev
```

En app desktop:

```powershell
npm run start
```

## 2) Flujo de trabajo recomendado

1. Elegir fase y vista desde pestana `Escena`.
2. Encender/apagar componentes desde `Capas`.
3. Refinar con `Composiciones`:
   - texto natural ("solo receptores y adhesion"),
   - drag and drop de moleculas,
   - biblioteca clinica (filtros por categoria/tags).
4. Manipular moleculas en escena:
   - mover,
   - rotar,
   - ajustar Z.
5. Guardar resultado:
   - local (en navegador interno),
   - o archivo `.json`.
6. Reabrir/exportar composicion cuando lo necesites.

## 3) Controles de camara y escena

- `Rueda`: zoom.
- `Shift + arrastrar`: pan de camara.
- `Esc`: limpiar seleccion.
- `F`: alternar modo Focus/Panel.

## 4) Atajos de transformacion

- `W`: activar mover molecula.
- `E`: activar rotar molecula.
- `Q`: desactivar transformacion.
- `Ctrl + rueda`: mover en eje Z.
- `Ctrl/Cmd + Z`: deshacer.
- `Ctrl/Cmd + Y` (o `Cmd+Shift+Z`): rehacer.

## 5) Crear composiciones sin JSON

Ruta A (por texto):

1. Ir a `Composiciones > Componer por texto`.
2. Escribir una instruccion corta.
3. Presionar `Aplicar descripcion`.

Ejemplos:

- `solo receptores y adhesion, vista coronal`
- `mostrar todo, vesicula densa`
- `solo presinapsis, mover 2 unidades a la derecha`

Ruta B (drag and drop):

1. Ir a `Composiciones > Biblioteca visual`.
2. Arrastrar moleculas entre `Disponibles` y `En escena`.
3. Ajustar posicion/rotacion en `Transform`.

Ruta C (biblioteca clinica):

1. Ir a `Composiciones > Biblioteca clinica`.
2. Buscar por nombre clinico o tags.
3. Filtrar por categoria o visibilidad.
4. Usar `Mostrar/Ocultar` por molecula.

## 6) Guardar y exportar

Guardar local:

- Boton `Guardar local` (queda en almacenamiento local del sandbox).

Guardar archivo:

- Boton `Guardar a archivo` y elegir ruta `.json`.

Abrir archivo:

- Boton `Abrir archivo` y seleccionar `.json`.

## 7) Buenas practicas

- Trabaja con nombres de composicion claros (ej: `solo-receptores-coronal`).
- Guarda checkpoints intermedios antes de cambios grandes.
- Si vas a presentar, usa `Focus` para reducir ruido visual.
- En `Vesicula HD`, prioriza vista `Completa` para mejor legibilidad.

## 8) Solucion rapida de problemas

- "No responde el motor 3D":
  - espera resincronizacion automatica,
  - si persiste, recarga la app.
- "No puedo mover/rotar":
  - verifica que haya molecula seleccionada,
  - activa `W` o `E`,
  - usa `Q` y vuelve a activar.
- "No encuentro una molecula":
  - usa `Biblioteca clinica` y busca por tag.
