# Sinapsis 3D Desktop

Aplicacion de escritorio para visualizacion y construccion didactica de escenas sinapticas en 3D.
Stack actual: **Electron + React/Vite + Three.js (motor legado)**.

## Estado actual

- Proyecto formal (`ProjectFile`) y escena formal (`SceneDocument`) con compatibilidad legacy.
- Abrir/guardar manual, autosave, recovery y recientes.
- Exportacion PNG normal y transparente con mejor fidelidad visual.
- Miniaturas de proyecto y biblioteca de moleculas reutilizable.
- Insercion de moleculas desde biblioteca materializada en visor 3D.
- Panel de propiedades, barra de estado, precision y atajos.
- Manual integrado + descargable.
- Onboarding de primer uso y demo didactica abrible.

## Estado beta v1 (alcance y limites)

### Esta beta hace bien

- Flujo didactico completo de escritorio: proyecto -> escena -> biblioteca -> exportacion.
- Recuperacion de trabajo y recientes para reducir perdida de avance.
- Demo y manual integrados para ensenar la app sin depender de documentacion externa.
- Build Windows reproducible (portable + instalador).

### Limites actuales (no prometer todavia)

- No es un editor molecular cientifico completo.
- No incluye cloud sync, multiusuario ni updater automatico.
- No incluye timeline/animacion avanzada profesional ni exportacion de video.
- Puede mostrar warnings de cache/GPU en consola Electron segun entorno Windows.

### Uso recomendado

- Docencia, demostracion y composicion visual local de escenas sinapticas.
- Beta tecnica para validacion con usuarios internos antes de release mas amplia.

## Requisitos

- Node.js 20 o superior
- Windows x64 para build distribuible

## Ejecucion local

```powershell
npm install
npm start
```

## Desarrollo

```powershell
npm run dev
```

## QA

```powershell
npm run build:renderer
npm run qa:smoke
npm run qa:ipc
npm run qa:benchmark
```

## Build distribuible (Windows)

Release completo (portable + instalador):

```powershell
npm run dist:release
```

Portable:

```powershell
npm run dist:portable
```

Instalador NSIS:

```powershell
npm run dist:installer
```

Script historico (portable):

```powershell
npm run dist
```

Los artefactos se generan en `dist/`.

## Documentacion

- Manual integrado: menu **Ayuda > Manual de uso**
- Manual descargable: menu **Ayuda > Descargar manual**
- Onboarding: menu **Ayuda > Primer uso**
- Demo didactica: menu **Archivo > Abrir demo didactica** (o **Ayuda > Abrir demo didactica**)
- QA MVP: `docs/QA_MVP_GATE.md`
- Checklist manual: `docs/QA_CHECKLIST_MANUAL_FASES.md`
- Checklist QA beta: `docs/BETA_QA_CHECKLIST.md`
- Notas beta: `docs/BETA_RELEASE_NOTES.md`
- Checklist release beta: `docs/BETA_RELEASE_CHECKLIST.md`

## Estructura principal

- `electron/` main, preload e IPC
- `renderer/` shell de escritorio y paneles React
- `domain/` modelos de proyecto, escena, assets y animacion
- `engine/` precision/comandos de escena
- `sinapsis-modules/` motor 3D legado
