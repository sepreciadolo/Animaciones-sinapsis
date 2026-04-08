@echo off
setlocal
cd /d "%~dp0.."

echo [Sinapsis 3D] Abriendo aplicacion de escritorio (modo desarrollo)...

where npm >nul 2>&1
if errorlevel 1 (
  echo.
  echo ERROR: No se encontro NPM en este equipo.
  echo Intento: ejecutar "npm run start".
  echo Siguiente paso: instala Node.js 20+ y reabre este script.
  echo.
  pause
  exit /b 1
)

if not exist "package.json" (
  echo.
  echo ERROR: No se encontro package.json en la carpeta del proyecto.
  echo Intento: ejecutar la app desde codigo fuente.
  echo Siguiente paso: verifica que abriste el script dentro del proyecto correcto.
  echo.
  pause
  exit /b 1
)

call npm run start
if errorlevel 1 (
  echo.
  echo ERROR: La app no pudo iniciar con "npm run start".
  echo Siguiente paso: ejecuta "npm install" y luego intenta de nuevo.
  echo.
  pause
  exit /b 1
)

echo.
echo La aplicacion se cerro correctamente.
echo.
pause
exit /b 0

