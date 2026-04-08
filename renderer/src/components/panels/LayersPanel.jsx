function LayersPanel(props) {
  const {
    isReady,
    visibleLayers,
    layers,
    allVisible,
    invertLayerVisibility,
    runCommand,
    layerVisibilityFilter,
    setLayerVisibilityFilter,
    categoryFilter,
    setCategoryFilter,
    completeCategoryOrder,
    categoryLabels,
    categoryCounts,
    visibleCounts,
    filteredLayers,
    searchLayerText,
    setSearchLayerText,
    groupedLayers,
    toggleCategory,
    expandedCategories,
    layerTooltip,
    dragModeScope,
    setDragModeScope,
    selectedObject,
    activePositionLayer,
    positionLayerKey,
    setPositionLayerKey,
    dragModeEnabled,
    toggleDragMode,
    movedObjectsCount,
    precisionSettings,
    activeTargetOffset,
    changeCurrentAxis,
    canEditCurrentTarget,
    nudgeCurrentTarget,
    activeTargetRotation,
    toDegrees,
    changeCurrentRotationAxis,
    nudgeCurrentRotation,
    toRadians,
    resetCurrentTargetOffset,
    resetAllOffsets,
    animationPanel
  } = props;

  return (
    <section className="panel-block">
      <div className="block-head">
        <h2>Capas</h2>
        <span>{visibleLayers} / {layers.length}</span>
      </div>
      <div className="button-grid three">
        <button type="button" disabled={!isReady} onClick={() => runCommand('setAllLayersVisibility', { visible: true }, '', { trackHistory: true })}>
          Prender todas
        </button>
        <button type="button" disabled={!isReady} onClick={() => runCommand('setAllLayersVisibility', { visible: false }, '', { trackHistory: true })}>
          Apagar todas
        </button>
        <button type="button" disabled={!isReady} onClick={invertLayerVisibility}>
          Invertir
        </button>
      </div>
      <details className="panel-fold">
        <summary>Visibilidad y biblioteca de capas</summary>
        <div className="folded-body">
          <div className="field-row">
            <label>Visibilidad</label>
            <div className="segmented-control">
              <button type="button" className={layerVisibilityFilter === 'all' ? 'active' : ''} onClick={() => setLayerVisibilityFilter('all')}>
                Todas
              </button>
              <button type="button" className={layerVisibilityFilter === 'visible' ? 'active' : ''} onClick={() => setLayerVisibilityFilter('visible')}>
                Visibles
              </button>
              <button type="button" className={layerVisibilityFilter === 'hidden' ? 'active' : ''} onClick={() => setLayerVisibilityFilter('hidden')}>
                Ocultas
              </button>
            </div>
          </div>
          <div className="field-row">
            <label htmlFor="category-filter-select">Categoría</label>
            <select
              id="category-filter-select"
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value)}
            >
              <option value="all">Todas ({layers.length})</option>
              {completeCategoryOrder.map((category) => {
                const count = categoryCounts[category] || 0;
                if (!count) return null;
                const visible = visibleCounts[category] || 0;
                return (
                  <option key={category} value={category}>
                    {(categoryLabels[category] || category)} ({visible}/{count})
                  </option>
                );
              })}
            </select>
          </div>
          <input
            type="text"
            value={searchLayerText}
            onChange={(event) => setSearchLayerText(event.target.value)}
            placeholder="Buscar capa..."
          />
          <div className="layer-list">
            {completeCategoryOrder.map((category) => {
              const items = groupedLayers[category] || [];
              if (!items.length) return null;
              const expanded = expandedCategories[category] !== false;

              return (
                <section key={category} className="category-group">
                  <button type="button" className="category-head" onClick={() => toggleCategory(category)}>
                    <span>{categoryLabels[category] || category}</span>
                    <span>{expanded ? 'Ocultar' : 'Mostrar'} ({items.length})</span>
                  </button>
                  {expanded ? (
                    <div className="category-items">
                      {items.map((layer) => (
                        <button
                          key={layer.key}
                          type="button"
                          disabled={!isReady}
                          className={`layer-item ${layer.visible ? 'active' : ''}`}
                          title={layerTooltip(layer)}
                          onClick={() => runCommand('setLayerVisibility', { key: layer.key, visible: !layer.visible }, '', { trackHistory: true })}
                        >
                          <span className="swatch" style={{ background: layer.color }} />
                          <span className="layer-label">{layer.label}</span>
                          <span className="layer-key">{layer.key}</span>
                        </button>
                      ))}
                    </div>
                  ) : null}
                </section>
              );
            })}
            {filteredLayers.length === 0 ? <p className="empty-list">No hay capas para ese filtro.</p> : null}
          </div>
        </div>
      </details>

      <details className="panel-fold">
        <summary>Transformación (mover / rotar)</summary>
        <section className="position-builder folded-body">
          <div className="block-head">
            <h2>Posición libre</h2>
            <span>{dragModeScope === 'object' ? selectedObject?.label || 'Selecciona en escena' : activePositionLayer?.label || '---'}</span>
          </div>
          <div className="segmented-control two">
            <button
              type="button"
              className={dragModeScope === 'layer' ? 'active' : ''}
              onClick={() => setDragModeScope('layer')}
            >
              Capa completa
            </button>
            <button
              type="button"
              className={dragModeScope === 'object' ? 'active' : ''}
              onClick={() => setDragModeScope('object')}
            >
              Molécula individual
            </button>
          </div>
          <div className="field-row">
            <label htmlFor="position-layer-select">
              {dragModeScope === 'layer' ? 'Capa a mover' : 'Capa base (opcional)'}
            </label>
            <select
              id="position-layer-select"
              value={positionLayerKey}
              onChange={(event) => setPositionLayerKey(event.target.value)}
              disabled={!isReady || layers.length === 0}
            >
              {layers.map((layer) => (
                <option key={layer.key} value={layer.key}>
                  {layer.label}
                </option>
              ))}
            </select>
          </div>
          <button
            type="button"
            disabled={!isReady || (dragModeScope === 'layer' && !positionLayerKey)}
            className={dragModeEnabled ? 'active' : ''}
            onClick={toggleDragMode}
          >
            {dragModeEnabled ? 'Detener arrastre en escena' : 'Arrastrar en escena'}
          </button>

          {dragModeScope === 'object' ? (
            <p className="hint">
              Objeto seleccionado:
              {' '}
              {selectedObject?.label || 'ninguno'}
            </p>
          ) : null}
          <p className="hint">
            Organización actual:
            {' '}
            {movedObjectsCount}
            {' '}
            molécula(s) movida(s) de forma individual.
          </p>

          <div className="axis-grid">
            <label>
              X
              <input
                type="range"
                min="-14"
                max="14"
                step={Number(precisionSettings.positionStep || 0.25)}
                value={Number(activeTargetOffset?.x || 0)}
                onChange={(event) => changeCurrentAxis('x', event.target.value)}
                disabled={!canEditCurrentTarget}
              />
            </label>
            <label>
              Y
              <input
                type="range"
                min="-14"
                max="14"
                step={Number(precisionSettings.positionStep || 0.25)}
                value={Number(activeTargetOffset?.y || 0)}
                onChange={(event) => changeCurrentAxis('y', event.target.value)}
                disabled={!canEditCurrentTarget}
              />
            </label>
            <label>
              Z
              <input
                type="range"
                min="-14"
                max="14"
                step={Number(precisionSettings.positionStep || 0.25)}
                value={Number(activeTargetOffset?.z || 0)}
                onChange={(event) => changeCurrentAxis('z', event.target.value)}
                disabled={!canEditCurrentTarget}
              />
            </label>
          </div>

          <div className="offset-readout">
            X {Number(activeTargetOffset?.x || 0).toFixed(2)}
            {' '}
            | Y {Number(activeTargetOffset?.y || 0).toFixed(2)}
            {' '}
            | Z {Number(activeTargetOffset?.z || 0).toFixed(2)}
          </div>

          <div className="button-grid three">
            <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentTarget({ x: -Number(precisionSettings.positionStep || 0.25) })}>
              X -
            </button>
            <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentTarget({ y: Number(precisionSettings.positionStep || 0.25) })}>
              Y +
            </button>
            <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentTarget({ z: Number(precisionSettings.positionStep || 0.25) })}>
              Z +
            </button>
            <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentTarget({ x: Number(precisionSettings.positionStep || 0.25) })}>
              X +
            </button>
            <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentTarget({ y: -Number(precisionSettings.positionStep || 0.25) })}>
              Y -
            </button>
            <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentTarget({ z: -Number(precisionSettings.positionStep || 0.25) })}>
              Z -
            </button>
          </div>

          {dragModeScope === 'object' ? (
            <>
              <div className="block-head">
                <h2>Rotación individual</h2>
                <span>grados</span>
              </div>
              <div className="axis-grid">
                <label>
                  RX
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    step={Number(precisionSettings.rotationStepDeg || 15)}
                    value={toDegrees(activeTargetRotation.x)}
                    onChange={(event) => changeCurrentRotationAxis('x', event.target.value)}
                    disabled={!canEditCurrentTarget}
                  />
                </label>
                <label>
                  RY
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    step={Number(precisionSettings.rotationStepDeg || 15)}
                    value={toDegrees(activeTargetRotation.y)}
                    onChange={(event) => changeCurrentRotationAxis('y', event.target.value)}
                    disabled={!canEditCurrentTarget}
                  />
                </label>
                <label>
                  RZ
                  <input
                    type="range"
                    min="-180"
                    max="180"
                    step={Number(precisionSettings.rotationStepDeg || 15)}
                    value={toDegrees(activeTargetRotation.z)}
                    onChange={(event) => changeCurrentRotationAxis('z', event.target.value)}
                    disabled={!canEditCurrentTarget}
                  />
                </label>
              </div>
              <div className="offset-readout">
                RX {toDegrees(activeTargetRotation.x).toFixed(1)}°
                {' '}
                | RY {toDegrees(activeTargetRotation.y).toFixed(1)}°
                {' '}
                | RZ {toDegrees(activeTargetRotation.z).toFixed(1)}°
              </div>
              <div className="button-grid three">
                <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentRotation({ x: -toRadians(Number(precisionSettings.rotationStepDeg || 15)) })}>
                  RX -
                </button>
                <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentRotation({ y: toRadians(Number(precisionSettings.rotationStepDeg || 15)) })}>
                  RY +
                </button>
                <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentRotation({ z: toRadians(Number(precisionSettings.rotationStepDeg || 15)) })}>
                  RZ +
                </button>
                <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentRotation({ x: toRadians(Number(precisionSettings.rotationStepDeg || 15)) })}>
                  RX +
                </button>
                <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentRotation({ y: -toRadians(Number(precisionSettings.rotationStepDeg || 15)) })}>
                  RY -
                </button>
                <button type="button" disabled={!canEditCurrentTarget} onClick={() => nudgeCurrentRotation({ z: -toRadians(Number(precisionSettings.rotationStepDeg || 15)) })}>
                  RZ -
                </button>
              </div>
            </>
          ) : null}

          <div className="button-grid two">
            <button type="button" disabled={!canEditCurrentTarget} onClick={resetCurrentTargetOffset}>
              Restablecer actual
            </button>
            <button type="button" disabled={!isReady} onClick={resetAllOffsets}>
              Restablecer todo
            </button>
          </div>
          <p className="hint">Tip: clic derecho + arrastrar rota la molécula seleccionada. Ctrl + clic derecho rota rápido sin cambiar de modo.</p>
          <p className="hint">Para edición fina usa Propiedades (panel derecho).</p>
        </section>
      </details>

      {animationPanel}

      <p className="hint">
        Estado global:
        {' '}
        {allVisible ? 'Todas visibles' : 'Visibilidad personalizada'}
      </p>
    </section>
  );
}

export default LayersPanel;
