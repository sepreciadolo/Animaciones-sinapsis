function ExportPanel(props) {
  const {
    isReady,
    exportPresetId,
    setExportPresetId,
    exportPresets,
    exportSceneAsPng,
    currentProjectPath,
    projectDirty,
    autosaveState,
    sceneWarnings,
    setSceneWarnings
  } = props;

  return (
    <>
      <h3 className="section-title">Exportación</h3>
      <div className="field-row">
        <label htmlFor="export-preset">Preset de exportación</label>
        <select
          id="export-preset"
          value={exportPresetId}
          onChange={(event) => setExportPresetId(event.target.value)}
        >
          {exportPresets.map((preset) => (
            <option key={preset.id} value={preset.id}>
              {preset.name}
            </option>
          ))}
          {exportPresets.length === 0 ? <option value="clase-limpia">Clase limpia</option> : null}
        </select>
      </div>
      <div className="button-grid two">
        <button type="button" disabled={!isReady} onClick={() => exportSceneAsPng(false)}>
          Exportar PNG
        </button>
        <button type="button" disabled={!isReady} onClick={() => exportSceneAsPng(true)}>
          PNG transparente
        </button>
      </div>
      <p className="hint">
        Proyecto actual:
        {' '}
        {currentProjectPath || 'sin ruta (guarda para activar autosave/recuperación)'}
      </p>
      <p className="hint">
        Estado:
        {' '}
        {projectDirty ? 'Cambios sin guardar manualmente.' : 'Sin cambios pendientes.'}
        {' '}
        {autosaveState.lastSavedAt
          ? `Autosave: ${new Date(autosaveState.lastSavedAt).toLocaleTimeString('es-CO')}`
          : 'Autosave: sin snapshots recientes.'}
      </p>
      {sceneWarnings.length ? (
        <section className="panel-block warning-block">
          <div className="block-head">
            <h2>Avisos de escena</h2>
            <span>{sceneWarnings.length}</span>
          </div>
          <div className="saved-list">
            {sceneWarnings.map((warning, index) => (
              <p key={`${warning}-${index}`} className="hint">{warning}</p>
            ))}
          </div>
          <button type="button" onClick={() => setSceneWarnings([])}>
            Limpiar avisos
          </button>
        </section>
      ) : null}
    </>
  );
}

export default ExportPanel;
