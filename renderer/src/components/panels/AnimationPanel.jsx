function AnimationPanel(props) {
  const {
    activeDidacticClip,
    didacticClips,
    didacticStepIndex,
    didacticSteps,
    didacticDurationMs,
    didacticTimeMs,
    didacticPlayback,
    selectDidacticClip,
    playDidacticClip,
    pauseDidacticClip,
    stopDidacticClip,
    goToDidacticStep,
    scrubDidacticTimeline
  } = props;
  const statusLabel = didacticPlayback?.status === 'playing'
    ? 'reproduciendo'
    : didacticPlayback?.status === 'paused'
      ? 'pausado'
      : 'en espera';
  const activeStep = didacticSteps[didacticStepIndex] || null;

  return (
    <details className="panel-fold">
      <summary>Animación didáctica</summary>
      <section className="folded-body">
        <div className="field-row">
          <label htmlFor="didactic-clip-select">Clip</label>
          <select
            id="didactic-clip-select"
            value={activeDidacticClip?.clipId || ''}
            onChange={(event) => selectDidacticClip(event.target.value)}
            disabled={!didacticClips.length}
          >
            {didacticClips.map((clip) => (
              <option key={clip.clipId} value={clip.clipId}>
                {clip.name}
              </option>
            ))}
            {didacticClips.length === 0 ? <option value="">Sin clips</option> : null}
          </select>
        </div>
        <div className="button-grid three">
          <button type="button" onClick={playDidacticClip} disabled={!activeDidacticClip}>
            Reproducir
          </button>
          <button type="button" onClick={pauseDidacticClip} disabled={!activeDidacticClip}>
            Pausa
          </button>
          <button type="button" onClick={stopDidacticClip} disabled={!activeDidacticClip}>
            Detener
          </button>
        </div>
        <div className="button-grid two">
          <button
            type="button"
            onClick={() => goToDidacticStep(Math.max(didacticStepIndex - 1, 0))}
            disabled={!activeDidacticClip || didacticSteps.length === 0}
          >
            Paso anterior
          </button>
          <button
            type="button"
            onClick={() => goToDidacticStep(Math.min(didacticStepIndex + 1, didacticSteps.length - 1))}
            disabled={!activeDidacticClip || didacticSteps.length === 0}
          >
            Paso siguiente
          </button>
        </div>
        <label>
          Progreso
          <input
            type="range"
            min="0"
            max={Math.max(didacticDurationMs, 0)}
            step="50"
            value={didacticTimeMs}
            onChange={(event) => scrubDidacticTimeline(Number(event.target.value))}
            disabled={!activeDidacticClip}
          />
        </label>
        <p className="hint">
          Estado:
           {' '}
          {statusLabel}
          {' '}
          | Paso {didacticSteps.length ? didacticStepIndex + 1 : 0}/{didacticSteps.length || 0}
        </p>
        {activeStep?.note ? <p className="hint">{activeStep.note}</p> : null}
        <div className="saved-list">
          {didacticSteps.map((step, index) => (
            <button
              key={step.stepId}
              type="button"
              className={index === didacticStepIndex ? 'active' : ''}
              onClick={() => goToDidacticStep(index)}
            >
              {index + 1}. {step.title}
            </button>
          ))}
          {didacticSteps.length === 0 ? <p className="empty-list">No hay pasos definidos.</p> : null}
        </div>
      </section>
    </details>
  );
}

export default AnimationPanel;
