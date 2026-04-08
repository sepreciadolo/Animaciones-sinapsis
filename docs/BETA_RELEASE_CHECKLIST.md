# Checklist de release beta - Sinapsis 3D

Usar esta lista para cerrar una release beta local reproducible.

## 1) Versionado y metadata

- [ ] Confirmar `package.json` version (ej. `1.1.0`)
- [ ] Confirmar `productName` coherente (`Sinapsis 3D Desktop`)
- [ ] Confirmar icono (`electron/icon.ico`)
- [ ] Confirmar `appId` (`com.sinapsis.desktop`)

## 2) Calidad tecnica minima

- [ ] `npm run build:renderer`
- [ ] `npm run qa:smoke`
- [ ] `npm run qa:ipc`
- [ ] `npm run qa:benchmark`
- [ ] Verificar reportes en `qa-artifacts/`

## 3) QA manual beta (producto)

- [ ] Ejecutar `docs/BETA_QA_CHECKLIST.md`
- [ ] Validar flujo punta a punta completo
- [ ] Confirmar atajos visibles y ayuda rapida coherentes
- [ ] Confirmar demo, manual y onboarding accesibles

## 4) Build distribuible

- [ ] `npm run dist:release`
- [ ] Verificar portable: `dist/Sinapsis-3D-Desktop-<version>-Portable-x64.exe`
- [ ] Verificar instalador: `dist/Sinapsis-3D-Desktop-<version>-Setup-x64.exe`
- [ ] Abrir ejecutable en maquina limpia (si aplica)

## 5) Documentacion beta

- [ ] Revisar `docs/BETA_RELEASE_NOTES.md`
- [ ] Revisar `docs/RELEASE_WINDOWS.md`
- [ ] Revisar estado beta en `README.md`
- [ ] Confirmar limitaciones conocidas documentadas

## 6) Cierre

- [ ] Decision final: GO beta / NO-GO beta
- [ ] Si NO-GO: registrar bloqueantes y plan corto de correccion
