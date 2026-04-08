function StatusBar(props) {
  const {
    statusBarVisible,
    projectPathText,
    projectNameText,
    projectDirty,
    saveStateText,
    autosaveText,
    selectedObject,
    selectedObjectText,
    selectedObjectTypeText,
    activeModeText,
    precisionSettings,
    warningStatusText,
    primaryWarning
  } = props;

  if (!statusBarVisible) return null;

  return (
    <footer className="desktop-statusbar" aria-live="polite">
      <span className="status-chip" title={projectPathText}>Proyecto: <strong>{projectNameText}</strong></span>
      <span className={`status-chip ${projectDirty ? 'dirty' : 'ok'}`}>Estado: <strong>{saveStateText}</strong></span>
      <span className="status-chip">{autosaveText}</span>
      <span className={`status-chip ${selectedObject?.id ? 'selected' : ''}`}>Seleccion: <strong>{selectedObjectText}</strong></span>
      <span className="status-chip">Tipo: <strong>{selectedObjectTypeText}</strong></span>
      <span className="status-chip">Modo: <strong>{activeModeText}</strong></span>
      <span className="status-chip">Snap: <strong>{precisionSettings.snapEnabled ? 'Activo' : 'Inactivo'}</strong></span>
      {warningStatusText ? (
        <span className="status-chip warning" title={primaryWarning}>Aviso: <strong>{warningStatusText}</strong></span>
      ) : null}
    </footer>
  );
}

export default StatusBar;
