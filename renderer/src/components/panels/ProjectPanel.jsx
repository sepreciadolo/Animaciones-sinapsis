function ProjectPanel(props) {
  const {
    isReady,
    createNewProject,
    openCompositionFromFile,
    saveCurrentProjectQuick,
    saveCurrentProjectAs,
    openDidacticDemo,
    compositionName,
    setCompositionName,
    saveCurrentComposition,
    runCommand,
    recentProjects,
    desktopApi,
    setNotice,
    refreshRecentProjects,
    sortedCompositions,
    normalizeCompositionPayload,
    deleteComposition,
    applyPromptComposition,
    compositionPrompt,
    setCompositionPrompt,
    promptSummary
  } = props;

  async function discardRecovery(projectPath) {
    try {
      await desktopApi?.discardRecoverySnapshot?.({ projectPath });
      setNotice(`Recuperación descartada: ${projectPath}`);
      await refreshRecentProjects();
    } catch (error) {
      setNotice(error.message || 'No se pudo descartar la recuperación.');
    }
  }

  async function applySavedComposition(name, composition) {
    try {
      const normalized = normalizeCompositionPayload(composition);
      await runCommand('applyComposition', normalized.composition, `Composición aplicada: ${name}`, { trackHistory: true });
      if (normalized.issues.length) {
        setNotice(`Composición "${name}" normalizada (${normalized.issues.length} ajuste(s)).`);
      }
    } catch (error) {
      setNotice(error.message || `No se pudo aplicar la composición "${name}".`);
    }
  }

  return (
    <>
      <section className="panel-block">
        <h2>Archivo rápido</h2>
        <div className="button-grid two">
          <button type="button" onClick={createNewProject}>
            Nuevo
          </button>
          <button type="button" onClick={openCompositionFromFile}>
            Abrir
          </button>
          <button type="button" disabled={!isReady} onClick={saveCurrentProjectQuick}>
            Guardar
          </button>
          <button type="button" disabled={!isReady} onClick={saveCurrentProjectAs}>
            Guardar como...
          </button>
          <button type="button" onClick={openDidacticDemo}>
            Abrir demo
          </button>
        </div>
      </section>
      <div className="field-row">
        <label htmlFor="composition-name">Nombre</label>
        <input
          id="composition-name"
          type="text"
          value={compositionName}
          onChange={(event) => setCompositionName(event.target.value)}
          placeholder="Ej: Solo receptores"
        />
      </div>
      <div className="button-grid two">
        <button type="button" disabled={!isReady} onClick={saveCurrentComposition}>
          Guardar local
        </button>
        <button type="button" disabled={!isReady} onClick={() => runCommand('setAllLayersVisibility', { visible: false }, 'Lienzo limpio.', { trackHistory: true })}>
          Limpiar lienzo
        </button>
      </div>

      <details className="panel-fold">
        <summary>Proyectos recientes</summary>
        <div className="saved-list folded-body">
          {recentProjects.map((item) => (
            <div key={item.projectPath} className="saved-item">
              {item.thumbnailDataUrl ? (
                <img className="recent-thumb" src={item.thumbnailDataUrl} alt="Miniatura del proyecto" />
              ) : (
                <div className="recent-thumb placeholder">Sin miniatura</div>
              )}
              <p title={item.projectPath}>{item.projectPath}</p>
              <div className="button-grid two">
                <button type="button" onClick={() => openCompositionFromFile(item.projectPath)}>
                  Abrir
                </button>
                <button type="button" onClick={() => discardRecovery(item.projectPath)}>
                  Descartar recuperación
                </button>
              </div>
            </div>
          ))}
          {recentProjects.length === 0 ? <p className="empty-list">Aún no hay proyectos recientes.</p> : null}
        </div>
      </details>

      <details className="panel-fold">
        <summary>Composiciones guardadas</summary>
        <div className="saved-list folded-body">
          {sortedCompositions.map(([name, composition]) => (
            <div key={name} className="saved-item">
              <p>{name}</p>
              <div className="button-grid two">
                <button type="button" disabled={!isReady} onClick={() => applySavedComposition(name, composition)}>
                  Cargar
                </button>
                <button type="button" onClick={() => deleteComposition(name)}>
                  Eliminar
                </button>
              </div>
            </div>
          ))}
          {sortedCompositions.length === 0 ? <p className="empty-list">Aún no hay composiciones guardadas.</p> : null}
        </div>
      </details>

      <details className="panel-fold">
        <summary>Componer por texto</summary>
        <div className="folded-body">
          <div className="field-row">
            <label htmlFor="composition-prompt">Describe lo que quieres</label>
            <textarea
              id="composition-prompt"
              value={compositionPrompt}
              onChange={(event) => setCompositionPrompt(event.target.value)}
              placeholder="Ej: solo receptores y adhesión, vista coronal."
              rows={4}
            />
          </div>
          <div className="button-grid two">
            <button type="button" disabled={!isReady} onClick={applyPromptComposition}>
              Aplicar descripción
            </button>
            <button type="button" onClick={() => setCompositionPrompt('')}>
              Limpiar texto
            </button>
          </div>
          {promptSummary ? <p className="hint">{promptSummary}</p> : null}
        </div>
      </details>
    </>
  );
}

export default ProjectPanel;
