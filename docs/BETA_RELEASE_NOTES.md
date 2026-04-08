# Notas de version - Sinapsis 3D v1.1.0-beta

Fecha: 2026-03-31

## Resumen

Esta beta cierra el flujo principal de trabajo didactico en escritorio:

- crear/abrir/guardar proyecto
- recuperar trabajo (autosave + recovery)
- construir y reutilizar biblioteca de moleculas
- manipular seleccion en visor 3D con propiedades y herramientas base
- exportar PNG normal y transparente
- usar onboarding, manual y demo didactica
- generar build Windows portable e instalador

## Novedades principales

- Proyecto formal (`ProjectFile`) y escena formal (`SceneDocument`) con compatibilidad legacy.
- Recovery y proyectos recientes desde almacenamiento de usuario.
- Exportacion PNG con mejora de fidelidad visual y modo transparente.
- Miniaturas de proyecto y de biblioteca.
- Biblioteca de moleculas usable: crear desde seleccion, editar metadata, duplicar variante, insertar e insertar/enfocar.
- Shell de escritorio con menu nativo, toolbar, propiedades y barra de estado.
- Atajos de teclado funcionales y ayuda rapida alineada.
- Manual integrado/descargable y onboarding de primer uso.
- Demo didactica abrible desde Archivo/Ayuda/boton visible.

## Cambios visibles de UX

- Lenguaje de interfaz mas claro para usuario final.
- Panel izquierdo simplificado por navegacion.
- Feedback mas consistente para guardado, recovery, exportacion y errores del visor.

## Limitaciones conocidas (honestas)

- Esta beta es para uso didactico/local; no es editor molecular cientifico completo.
- No hay sincronizacion cloud, multiusuario ni updater automatico.
- No hay exportacion de video ni timeline profesional avanzada.
- En algunos entornos Windows aparecen warnings de cache/GPU en consola Electron; los checks automaticos pueden seguir en PASS.
- Algunos textos heredados pueden requerir ajuste fino adicional de acentos/encoding en una pasada de hardening final.

## Alcance que entra en v1 beta

- Flujo completo de proyecto + escena + biblioteca + exportacion + demo + manual.
- Build distribuible de Windows (portable + instalador NSIS).

## Fuera de alcance para v1 beta

- Simulacion biofisica avanzada.
- Importadores cientificos complejos externos.
- Timeline avanzada de animacion y blending.
- Colaboracion en tiempo real.
