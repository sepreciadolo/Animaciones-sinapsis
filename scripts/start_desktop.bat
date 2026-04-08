@echo off
setlocal
cd /d "%~dp0.."

echo [Sinapsis 3D] Inicio rapido de escritorio...

if exist "Sinapsis3D.exe" (
  echo Intento: abrir ejecutable local "Sinapsis3D.exe".
  start "" "Sinapsis3D.exe"
  if errorlevel 1 (
    echo.
    echo ERROR: No se pudo abrir "Sinapsis3D.exe".
    echo Siguiente paso: usa scripts\open_app.bat como alternativa.
    echo.
    pause
    exit /b 1
  )
  echo Ejecutable abierto.
  exit /b 0
)

echo No se encontro ejecutable local. Se intentara abrir desde codigo fuente...
call "%~dp0open_app.bat"
exit /b %errorlevel%

