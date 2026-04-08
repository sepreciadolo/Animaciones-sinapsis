import { useEffect, useRef, useState } from 'react';

const DEFAULT_DEBOUNCE_MS = 2800;

export function useProjectAutosave({
  enabled,
  desktopApi,
  projectPath,
  projectFile,
  isDirty,
  debounceMs = DEFAULT_DEBOUNCE_MS
}) {
  const timerRef = useRef(0);
  const inFlightRef = useRef(false);
  const latestRef = useRef({
    projectPath: '',
    projectFile: null
  });

  const [lastSavedAt, setLastSavedAt] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  useEffect(() => {
    latestRef.current = {
      projectPath,
      projectFile
    };
  }, [projectPath, projectFile]);

  useEffect(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = 0;
    }

    if (!enabled || !isDirty || !projectPath || !projectFile || !desktopApi?.autosaveProjectRecovery) {
      return undefined;
    }

    timerRef.current = window.setTimeout(async () => {
      if (inFlightRef.current) {
        return;
      }

      const payload = latestRef.current;
      if (!payload.projectPath || !payload.projectFile) return;

      inFlightRef.current = true;
      try {
        const response = await desktopApi.autosaveProjectRecovery({
          projectPath: payload.projectPath,
          projectFile: payload.projectFile
        });
        if (response?.savedAt) {
          setLastSavedAt(response.savedAt);
        } else {
          setLastSavedAt(new Date().toISOString());
        }
        setErrorMessage('');
      } catch (error) {
        setErrorMessage(error?.message || 'Fallo autosave.');
      } finally {
        inFlightRef.current = false;
      }
    }, debounceMs);

    return () => {
      if (timerRef.current) {
        window.clearTimeout(timerRef.current);
        timerRef.current = 0;
      }
    };
  }, [enabled, isDirty, projectPath, projectFile, desktopApi, debounceMs]);

  return {
    lastSavedAt,
    errorMessage
  };
}
