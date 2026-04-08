function SelectionInspector(props) {
  const {
    ui = {},
    selection = {},
    precision = {},
    actions = {}
  } = props;

  const {
    rightPanelVisible,
    setRightPanelVisible,
    isReady,
    helpMinimized,
    setHelpMinimized,
    inspectorLabelDraft,
    setInspectorLabelDraft
  } = ui;

  const {
    selectedObject,
    selectedObjectTypeText,
    selectedAssetHealth,
    canEditSelectedName,
    isolationActive
  } = selection;

  const {
    precisionSettings = {},
    applyPrecisionSettingsUpdate,
    toDegrees
  } = precision;

  const {
    clearObjectSelectionQuick,
    saveSelectedObjectLabelQuick,
    toggleSelectedObjectVisibilityQuick,
    toggleSelectedObjectLockQuick,
    duplicateSelectedObjectQuick,
    resetSelectedObjectTransform,
    isolateSelectedObjectQuick,
    hideNonSelectedQuick,
    restoreIsolationQuick,
    changeSelectedObjectAxis,
    changeSelectedObjectRotationAxis,
    changeSelectedObjectScaleAxis
  } = actions;

  if (!rightPanelVisible) return null;

  if (!selectedObject?.id) {
    return (
      <aside className="viewer-properties is-empty" aria-label="Propiedades de seleccion">
        <div className="viewer-help-head">
          <p className="viewer-help-title">Propiedades</p>
          <button
            type="button"
            className="viewer-help-toggle"
            onClick={() => setRightPanelVisible(false)}
          >
            Colapsar
          </button>
        </div>
        <div className="viewer-empty-state">
          <p className="viewer-help-title">Sin seleccion</p>
          <p className="viewer-help-tip">Selecciona una molecula para ver sus propiedades.</p>
        </div>
      </aside>
    );
  }

  const pivot = {
    x: Number(selectedObject?.offset?.x || 0),
    y: Number(selectedObject?.offset?.y || 0),
    z: Number(selectedObject?.offset?.z || 0)
  };

  return (
    <aside className="viewer-properties has-selection" aria-label="Propiedades de seleccion">
      <div className="viewer-help-head">
        <p className="viewer-help-title">Propiedades</p>
        <button type="button" className="viewer-help-toggle" onClick={() => setRightPanelVisible(false)}>
          Colapsar
        </button>
        <button type="button" className="viewer-help-toggle" onClick={() => setHelpMinimized((prev) => !prev)}>
          {helpMinimized ? 'Expandir' : 'Compactar'}
        </button>
        <button type="button" className="viewer-help-toggle" onClick={clearObjectSelectionQuick} disabled={!selectedObject?.id}>
          Limpiar
        </button>
      </div>

      <p className="viewer-help-state">
        Seleccion: <strong>{selectedObject?.label || 'Molecula'}</strong>
      </p>
      <p className="viewer-help-state">Tipo: {selectedObjectTypeText}</p>
      <p className="viewer-help-state">ID en biblioteca: {selectedObject?.assetId || 'N/A'}</p>
      {selectedAssetHealth ? (
        <p className={`viewer-help-state ${selectedAssetHealth.status === 'degraded' ? 'warning' : 'ok'}`}>
          Estado en biblioteca: {selectedAssetHealth.status === 'degraded' ? 'Degradado' : 'OK'}
          {selectedAssetHealth.status === 'degraded' && selectedAssetHealth.issues?.[0]
            ? ` (${selectedAssetHealth.issues[0]})`
            : ''}
        </p>
      ) : null}
      <p className="viewer-help-state">Visible: {selectedObject?.visible === false ? 'No' : 'Si'}</p>
      <p className="viewer-help-state">Bloqueada: {selectedObject?.locked ? 'Si' : 'No'}</p>
      <p className="viewer-help-state">
        Pivote/centro: {pivot.x.toFixed(2)}, {pivot.y.toFixed(2)}, {pivot.z.toFixed(2)}
      </p>

      {!helpMinimized ? (
        <>
          <div className="field-row">
            <label htmlFor="inspector-label">Nombre visible</label>
            <input
              id="inspector-label"
              type="text"
              value={inspectorLabelDraft}
              onChange={(event) => setInspectorLabelDraft(event.target.value)}
              disabled={!canEditSelectedName}
              placeholder={canEditSelectedName ? 'Nombre en biblioteca' : 'Editable en moleculas guardadas'}
            />
          </div>

          <div className="button-grid two compact">
            <button type="button" onClick={saveSelectedObjectLabelQuick} disabled={!canEditSelectedName}>
              Guardar nombre
            </button>
            <button type="button" onClick={toggleSelectedObjectVisibilityQuick} disabled={!isReady || !selectedObject?.id}>
              {selectedObject?.visible === false ? 'Mostrar' : 'Ocultar'}
            </button>
            <button type="button" onClick={toggleSelectedObjectLockQuick} disabled={!isReady || !selectedObject?.id}>
              {selectedObject?.locked ? 'Desbloquear' : 'Bloquear'}
            </button>
            <button type="button" onClick={duplicateSelectedObjectQuick} disabled={!isReady || !selectedObject?.id}>
              Duplicar
            </button>
            <button type="button" onClick={resetSelectedObjectTransform} disabled={!isReady || !selectedObject?.id}>
              Restablecer
            </button>
            <button type="button" onClick={isolateSelectedObjectQuick} disabled={!isReady || !selectedObject?.id}>
              Aislar
            </button>
            <button type="button" onClick={hideNonSelectedQuick} disabled={!isReady || !selectedObject?.id}>
              Ocultar resto
            </button>
            <button type="button" onClick={restoreIsolationQuick} disabled={!isReady || !isolationActive}>
              Restaurar visibilidad
            </button>
          </div>

          <div className="button-grid three compact">
            <button
              type="button"
              className={precisionSettings.snapEnabled ? 'active' : ''}
              onClick={() => applyPrecisionSettingsUpdate({ snapEnabled: !precisionSettings.snapEnabled })}
              disabled={!isReady}
            >
              Snap
            </button>
            <button
              type="button"
              className={precisionSettings.axisLocks?.x ? 'active' : ''}
              onClick={() => applyPrecisionSettingsUpdate({ axisLocks: { x: !precisionSettings.axisLocks?.x } })}
              disabled={!isReady}
            >
              Bloq X
            </button>
            <button
              type="button"
              className={precisionSettings.axisLocks?.y ? 'active' : ''}
              onClick={() => applyPrecisionSettingsUpdate({ axisLocks: { y: !precisionSettings.axisLocks?.y } })}
              disabled={!isReady}
            >
              Bloq Y
            </button>
            <button
              type="button"
              className={precisionSettings.axisLocks?.z ? 'active' : ''}
              onClick={() => applyPrecisionSettingsUpdate({ axisLocks: { z: !precisionSettings.axisLocks?.z } })}
              disabled={!isReady}
            >
              Bloq Z
            </button>
          </div>
        </>
      ) : null}

      <div className="property-grid">
        <label>
          Pos X
          <input
            type="number"
            step={Number(precisionSettings.positionStep || 0.25)}
            value={Number(selectedObject?.offset?.x || 0)}
            onChange={(event) => changeSelectedObjectAxis('x', event.target.value)}
            disabled={!isReady || !selectedObject?.id || selectedObject?.locked}
          />
        </label>
        <label>
          Pos Y
          <input
            type="number"
            step={Number(precisionSettings.positionStep || 0.25)}
            value={Number(selectedObject?.offset?.y || 0)}
            onChange={(event) => changeSelectedObjectAxis('y', event.target.value)}
            disabled={!isReady || !selectedObject?.id || selectedObject?.locked}
          />
        </label>
        <label>
          Pos Z
          <input
            type="number"
            step={Number(precisionSettings.positionStep || 0.25)}
            value={Number(selectedObject?.offset?.z || 0)}
            onChange={(event) => changeSelectedObjectAxis('z', event.target.value)}
            disabled={!isReady || !selectedObject?.id || selectedObject?.locked}
          />
        </label>
        <label>
          Rot X
          <input
            type="number"
            step={Number(precisionSettings.rotationStepDeg || 15)}
            value={toDegrees(Number(selectedObject?.rotation?.x || 0))}
            onChange={(event) => changeSelectedObjectRotationAxis('x', event.target.value)}
            disabled={!isReady || !selectedObject?.id || selectedObject?.locked}
          />
        </label>
        <label>
          Rot Y
          <input
            type="number"
            step={Number(precisionSettings.rotationStepDeg || 15)}
            value={toDegrees(Number(selectedObject?.rotation?.y || 0))}
            onChange={(event) => changeSelectedObjectRotationAxis('y', event.target.value)}
            disabled={!isReady || !selectedObject?.id || selectedObject?.locked}
          />
        </label>
        <label>
          Rot Z
          <input
            type="number"
            step={Number(precisionSettings.rotationStepDeg || 15)}
            value={toDegrees(Number(selectedObject?.rotation?.z || 0))}
            onChange={(event) => changeSelectedObjectRotationAxis('z', event.target.value)}
            disabled={!isReady || !selectedObject?.id || selectedObject?.locked}
          />
        </label>
        <label>
          Esc X
          <input
            type="number"
            step="0.05"
            value={Number(selectedObject?.scale?.x || 1)}
            onChange={(event) => changeSelectedObjectScaleAxis('x', event.target.value)}
            disabled={!isReady || !selectedObject?.id || selectedObject?.locked}
          />
        </label>
        <label>
          Esc Y
          <input
            type="number"
            step="0.05"
            value={Number(selectedObject?.scale?.y || 1)}
            onChange={(event) => changeSelectedObjectScaleAxis('y', event.target.value)}
            disabled={!isReady || !selectedObject?.id || selectedObject?.locked}
          />
        </label>
        <label>
          Esc Z
          <input
            type="number"
            step="0.05"
            value={Number(selectedObject?.scale?.z || 1)}
            onChange={(event) => changeSelectedObjectScaleAxis('z', event.target.value)}
            disabled={!isReady || !selectedObject?.id || selectedObject?.locked}
          />
        </label>
      </div>
    </aside>
  );
}

export default SelectionInspector;
