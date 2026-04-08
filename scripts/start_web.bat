@echo off
setlocal
cd /d "%~dp0.."

echo [Sinapsis 3D] Iniciando modo web (Vite)...
echo Se abrira el navegador en: http://127.0.0.1:5173

where npm >nul 2>&1
if errorlevel 1 (
  echo.
  echo ERROR: No se encontro NPM.
  echo Intento: ejecutar "npm run dev:renderer".
  echo Siguiente paso: instala Node.js 20+ y ejecuta "npm install".
  echo.
  pause
  exit /b 1
)

start "" "http://127.0.0.1:5173"
call npm run dev:renderer
if errorlevel 1 (
  echo.
  echo ERROR: No se pudo iniciar el modo web.
  echo Siguiente paso: ejecuta "npm install" y verifica que el puerto 5173 este libre.
  echo.
  pause
  exit /b 1
)

echo.
echo Modo web finalizado.
echo.
pause
exit /b 0

