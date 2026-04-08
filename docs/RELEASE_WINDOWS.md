# Release local Windows - Sinapsis 3D Desktop

## 1. Preparacion

```powershell
npm install
npm run build:renderer
```

## 2. QA minimo antes de release

```powershell
npm run qa:smoke
npm run qa:ipc
npm run qa:benchmark
```

Si alguno falla, no publiques build.

## 3. Generar artefactos

Release completo (recomendado):

```powershell
npm run dist:release
```

Este comando limpia `dist/` y genera:
- portable
- instalador NSIS

Portable:

```powershell
npm run dist:portable
```

Instalador NSIS:

```powershell
npm run dist:installer
```

## 4. Salida esperada

Carpeta: `dist/`

Ejemplos:
- `Sinapsis-3D-Desktop-1.1.0-Portable-x64.exe`
- `Sinapsis-3D-Desktop-1.1.0-Setup-x64.exe`

## 5. Metadata actual

- Nombre de producto: `Sinapsis 3D Desktop`
- Version: `1.1.0`
- Icono: `electron/icon.ico`
- AppId: `com.sinapsis.desktop`
- Instalador NSIS: selector de ruta habilitado, acceso directo de escritorio y menu inicio

## 6. Notas

- No hay updater automatico en esta fase.
- El build esta orientado a distribucion local/manual.
- Para release final, valida icono, manual, onboarding y demo en una corrida real.
