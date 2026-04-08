@echo off
setlocal
cd /d "%~dp0.."

echo [Sinapsis 3D] Verificando Ollama...

where ollama >nul 2>&1
if errorlevel 1 (
  echo.
  echo ERROR: Ollama no esta instalado o no esta en PATH.
  echo Intento: ejecutar "ollama --version".
  echo Siguiente paso: instala Ollama desde https://ollama.com/download
  echo.
  pause
  exit /b 1
)

for /f "tokens=*" %%v in ('ollama --version 2^>nul') do set OLLAMA_VERSION=%%v
if not defined OLLAMA_VERSION set OLLAMA_VERSION=version desconocida
echo OK: %OLLAMA_VERSION%

ollama list >nul 2>&1
if errorlevel 1 (
  echo.
  echo AVISO: Ollama esta instalado, pero el servicio no responde.
  echo Siguiente paso: abre Ollama o ejecuta "ollama serve" en otra terminal.
  echo.
  pause
  exit /b 2
)

echo Servicio disponible. Modelos instalados:
ollama list
echo.
echo Verificacion completada.
echo.
pause
exit /b 0

