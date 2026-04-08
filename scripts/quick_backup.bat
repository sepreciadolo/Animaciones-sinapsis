@echo off

echo [Sinapsis 3D] Creando respaldo rapido del proyecto...

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ErrorActionPreference='Stop';" ^
  "$root=(Resolve-Path '%~dp0..').Path;" ^
  "$stamp=Get-Date -Format 'yyyyMMdd_HHmmss';" ^
  "$target=Join-Path $root ('backups\\quick\\'+$stamp);" ^
  "New-Item -ItemType Directory -Path $target -Force | Out-Null;" ^
  "$dirs=@('domain','electron','engine','renderer','scripts','docs','sinapsis-modules','vendor');" ^
  "foreach($d in $dirs){$src=Join-Path $root $d; if(Test-Path $src){Copy-Item -LiteralPath $src -Destination (Join-Path $target $d) -Recurse -Force;}};" ^
  "$files=@('package.json','package-lock.json','README.md','project.json','index.html','Sinapsis Simulación.html','CAPACIDADES_LIMITACIONES_SINAPSIS3D.txt');" ^
  "foreach($f in $files){$src=Join-Path $root $f; if(Test-Path $src){Copy-Item -LiteralPath $src -Destination $target -Force;}};" ^
  "Write-Host ('Backup completado en: '+$target);"

if errorlevel 1 (
  echo.
  echo ERROR: El backup rapido fallo.
  echo Intento: copiar carpetas y archivos principales del proyecto.
  echo Siguiente paso: revisa permisos de escritura y espacio disponible.
  echo.
  pause
)

echo.
echo Backup completado correctamente.
echo.
pause
