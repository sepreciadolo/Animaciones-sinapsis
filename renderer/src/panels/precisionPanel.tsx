import React from 'react';

function toDisplay(value: unknown, digits = 2) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return '0.00';
  return numeric.toFixed(digits);
}

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface PrecisionPanelProps {
  isReady: boolean;
  selectedObjectLabel: string;
  selectedObjectId: string;
  canEditTarget: boolean;
  isSelectedLocked: boolean;
  hasIsolationSnapshot: boolean;
  precisionState: {
    snapEnabled: boolean;
    rotationSnapEnabled: boolean;
    positionStep: number;
    rotationStepDeg: number;
    axisLocks: { x: boolean; y: boolean; z: boolean };
  };
  offset: Vec3;
  rotationDeg: Vec3;
  scale: Vec3;
  onToggleSnap: () => void;
  onToggleRotationSnap: () => void;
  onPositionStepChange: (next: number) => void;
  onRotationStepChange: (next: number) => void;
  onToggleAxisLock: (axis: 'x' | 'y' | 'z') => void;
  onDuplicate: () => void;
  onToggleFreeze: () => void;
  onIsolate: () => void;
  onHideOthers: () => void;
  onRestoreVisibility: () => void;
  onCenter: () => void;
  onFrame: () => void;
  onReset: () => void;
  onChangePositionAxis: (axis: 'x' | 'y' | 'z', next: number) => void;
  onChangeRotationAxisDeg: (axis: 'x' | 'y' | 'z', next: number) => void;
  onChangeScaleAxis: (axis: 'x' | 'y' | 'z', next: number) => void;
}

export function PrecisionPanel(props: PrecisionPanelProps) {
  const hasSelection = Boolean(props.selectedObjectId);
  const canEditSelection = props.canEditTarget && hasSelection && !props.isSelectedLocked;

  return (
    <details className="panel-fold">
      <summary>Precision</summary>
      <section className="folded-body">
        <div className="block-head">
          <h2>Herramientas finas</h2>
          <span>{hasSelection ? props.selectedObjectLabel : 'Selecciona una molecula'}</span>
        </div>

        <div className="button-grid two">
          <button type="button" className={props.precisionState.snapEnabled ? 'active' : ''} onClick={props.onToggleSnap} disabled={!props.isReady}>
            Snap posicion
          </button>
          <button type="button" className={props.precisionState.rotationSnapEnabled ? 'active' : ''} onClick={props.onToggleRotationSnap} disabled={!props.isReady}>
            Snap rotacion
          </button>
        </div>

        <div className="button-grid two">
          <label>
            Paso posicion
            <input
              type="number"
              min="0.01"
              step="0.01"
              value={Number(props.precisionState.positionStep || 0.25)}
              onChange={(event) => props.onPositionStepChange(Number(event.target.value))}
              disabled={!props.isReady}
            />
          </label>
          <label>
            Paso rotacion (deg)
            <input
              type="number"
              min="1"
              step="1"
              value={Number(props.precisionState.rotationStepDeg || 15)}
              onChange={(event) => props.onRotationStepChange(Number(event.target.value))}
              disabled={!props.isReady}
            />
          </label>
        </div>

        <div className="segmented-control three">
          <button type="button" className={props.precisionState.axisLocks.x ? 'active' : ''} onClick={() => props.onToggleAxisLock('x')} disabled={!props.isReady}>
            Lock X
          </button>
          <button type="button" className={props.precisionState.axisLocks.y ? 'active' : ''} onClick={() => props.onToggleAxisLock('y')} disabled={!props.isReady}>
            Lock Y
          </button>
          <button type="button" className={props.precisionState.axisLocks.z ? 'active' : ''} onClick={() => props.onToggleAxisLock('z')} disabled={!props.isReady}>
            Lock Z
          </button>
        </div>

        <div className="button-grid two">
          <button type="button" onClick={props.onDuplicate} disabled={!hasSelection}>
            Duplicar
          </button>
          <button type="button" className={props.isSelectedLocked ? 'active' : ''} onClick={props.onToggleFreeze} disabled={!hasSelection}>
            {props.isSelectedLocked ? 'Desbloquear' : 'Freeze'}
          </button>
        </div>

        <div className="button-grid two">
          <button type="button" onClick={props.onIsolate} disabled={!hasSelection}>
            Aislar
          </button>
          <button type="button" onClick={props.onHideOthers} disabled={!hasSelection}>
            Ocultar no seleccionados
          </button>
          <button type="button" onClick={props.onRestoreVisibility} disabled={!props.hasIsolationSnapshot}>
            Restaurar visibilidad
          </button>
          <button type="button" onClick={props.onReset} disabled={!hasSelection}>
            Reset instancia
          </button>
        </div>

        <div className="button-grid two">
          <button type="button" onClick={props.onCenter} disabled={!hasSelection}>
            Centrar seleccion
          </button>
          <button type="button" onClick={props.onFrame} disabled={!hasSelection}>
            Encuadrar seleccion
          </button>
        </div>

        <div className="axis-grid">
          <label>
            Pos X
            <input
              type="number"
              step={Number(props.precisionState.positionStep || 0.25)}
              value={toDisplay(props.offset.x)}
              onChange={(event) => props.onChangePositionAxis('x', Number(event.target.value))}
              disabled={!canEditSelection}
            />
          </label>
          <label>
            Pos Y
            <input
              type="number"
              step={Number(props.precisionState.positionStep || 0.25)}
              value={toDisplay(props.offset.y)}
              onChange={(event) => props.onChangePositionAxis('y', Number(event.target.value))}
              disabled={!canEditSelection}
            />
          </label>
          <label>
            Pos Z
            <input
              type="number"
              step={Number(props.precisionState.positionStep || 0.25)}
              value={toDisplay(props.offset.z)}
              onChange={(event) => props.onChangePositionAxis('z', Number(event.target.value))}
              disabled={!canEditSelection}
            />
          </label>
        </div>

        <div className="axis-grid">
          <label>
            Rot X (deg)
            <input
              type="number"
              step={Number(props.precisionState.rotationStepDeg || 15)}
              value={toDisplay(props.rotationDeg.x, 1)}
              onChange={(event) => props.onChangeRotationAxisDeg('x', Number(event.target.value))}
              disabled={!canEditSelection}
            />
          </label>
          <label>
            Rot Y (deg)
            <input
              type="number"
              step={Number(props.precisionState.rotationStepDeg || 15)}
              value={toDisplay(props.rotationDeg.y, 1)}
              onChange={(event) => props.onChangeRotationAxisDeg('y', Number(event.target.value))}
              disabled={!canEditSelection}
            />
          </label>
          <label>
            Rot Z (deg)
            <input
              type="number"
              step={Number(props.precisionState.rotationStepDeg || 15)}
              value={toDisplay(props.rotationDeg.z, 1)}
              onChange={(event) => props.onChangeRotationAxisDeg('z', Number(event.target.value))}
              disabled={!canEditSelection}
            />
          </label>
        </div>

        <div className="axis-grid">
          <label>
            Escala X
            <input
              type="number"
              min="0.05"
              step="0.05"
              value={toDisplay(props.scale.x)}
              onChange={(event) => props.onChangeScaleAxis('x', Number(event.target.value))}
              disabled={!canEditSelection}
            />
          </label>
          <label>
            Escala Y
            <input
              type="number"
              min="0.05"
              step="0.05"
              value={toDisplay(props.scale.y)}
              onChange={(event) => props.onChangeScaleAxis('y', Number(event.target.value))}
              disabled={!canEditSelection}
            />
          </label>
          <label>
            Escala Z
            <input
              type="number"
              min="0.05"
              step="0.05"
              value={toDisplay(props.scale.z)}
              onChange={(event) => props.onChangeScaleAxis('z', Number(event.target.value))}
              disabled={!canEditSelection}
            />
          </label>
        </div>
      </section>
    </details>
  );
}
