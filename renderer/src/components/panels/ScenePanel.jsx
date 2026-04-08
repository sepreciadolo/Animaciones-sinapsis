function ScenePanel(props) {
  const {
    isReady,
    snapshot,
    presetDefinitions,
    applyPreset,
    runCommand
  } = props;

  const hasPresets = Array.isArray(presetDefinitions) && presetDefinitions.length > 0;

  return (
    <>
      <section className="panel-block">
        <h2>Escena</h2>
        <div className="field-row">
          <label htmlFor="phase-select">Fase</label>
          <select
            id="phase-select"
            value={snapshot?.phaseKey || ''}
            onChange={(event) =>
              runCommand('loadPhase', { phaseKey: event.target.value }, 'Fase aplicada.', { trackHistory: true })
            }
            disabled={!isReady}
          >
            {(snapshot?.phases || []).map((phase) => (
              <option key={phase.key} value={phase.key}>
                {phase.group} / {phase.label}
              </option>
            ))}
          </select>
        </div>

        <div className="button-grid three">
          <button
            type="button"
            disabled={!isReady}
            className={snapshot?.viewMode === 'full' ? 'active' : ''}
            onClick={() => runCommand('setViewMode', { viewMode: 'full' }, '', { trackHistory: true })}
          >
            Completa
          </button>
          <button
            type="button"
            disabled={!isReady}
            className={snapshot?.viewMode === 'cut' ? 'active' : ''}
            onClick={() => runCommand('setViewMode', { viewMode: 'cut' }, '', { trackHistory: true })}
          >
            Coronal
          </button>
          <button
            type="button"
            disabled={!isReady || snapshot?.phaseKey === 'vesicle-detail'}
            className={snapshot?.viewMode === 'both' ? 'active' : ''}
            onClick={() => runCommand('setViewMode', { viewMode: 'both' }, '', { trackHistory: true })}
          >
            Ambas
          </button>
        </div>

        <details className="panel-fold">
          <summary>Opciones de vesicula</summary>
          <div className="folded-body">
            <div className="button-grid two">
              <button
                type="button"
                disabled={!isReady}
                className={snapshot?.vesicleModel === 'schematic' ? 'active' : ''}
                onClick={() => runCommand('setVesicleModel', { model: 'schematic' }, '', { trackHistory: true })}
              >
                Vesicula esquema
              </button>
              <button
                type="button"
                disabled={!isReady}
                className={snapshot?.vesicleModel === 'molecular' ? 'active' : ''}
                onClick={() => runCommand('setVesicleModel', { model: 'molecular' }, '', { trackHistory: true })}
              >
                Vesicula densa
              </button>
            </div>
          </div>
        </details>
      </section>

      {hasPresets ? (
        <details className="panel-fold">
          <summary>Presets guiados (opcional)</summary>
          <section className="folded-body">
            <p className="hint">Fase actual: {snapshot?.phaseKey || '---'}</p>
            <div className="preset-list">
              {presetDefinitions.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  disabled={!isReady}
                  className="preset-item"
                  onClick={() => applyPreset(preset.id, preset.label)}
                >
                  <span className="preset-title">{preset.label}</span>
                  <span className="preset-desc">{preset.description}</span>
                </button>
              ))}
            </div>
          </section>
        </details>
      ) : null}
    </>
  );
}

export default ScenePanel;
