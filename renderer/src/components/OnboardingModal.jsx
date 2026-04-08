import { useEffect, useState } from 'react';

function OnboardingModal({
  open,
  onStart,
  onClose,
  onOpenManual,
  onOpenDemo
}) {
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    if (open) {
      setDontShowAgain(false);
    }
  }, [open]);

  if (!open) return null;

  return (
    <section className="help-modal-backdrop" role="dialog" aria-modal="true">
      <article className="help-modal onboarding-modal">
        <div className="block-head">
          <h2>Bienvenido a Sinapsis 3D</h2>
          <button
            type="button"
            onClick={() => onClose?.({ dontShowAgain })}
          >
            Cerrar
          </button>
        </div>

        <div className="saved-list">
          <p className="hint"><strong>1.</strong> Crea o abre un proyecto desde Archivo rápido.</p>
          <p className="hint"><strong>2.</strong> Usa el visor 3D para seleccionar, mover y rotar.</p>
          <p className="hint"><strong>3.</strong> Inserta moléculas desde Biblioteca.</p>
          <p className="hint"><strong>4.</strong> Ajusta posición y escala en Propiedades.</p>
          <p className="hint"><strong>5.</strong> Exporta PNG cuando la vista quede como quieres.</p>
        </div>

        <label className="hint onboarding-toggle">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(event) => setDontShowAgain(event.target.checked)}
          />
          No volver a mostrar
        </label>

        <div className="button-grid two">
          <button type="button" onClick={onOpenManual}>
            Ver manual
          </button>
          <button type="button" onClick={onOpenDemo}>
            Abrir demo
          </button>
          <button
            type="button"
            className="wide"
            onClick={() => onStart?.({ dontShowAgain })}
          >
            Empezar
          </button>
        </div>
      </article>
    </section>
  );
}

export default OnboardingModal;
