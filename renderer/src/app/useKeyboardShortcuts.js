import { useCallback, useEffect, useRef } from 'react';

export const APPLICATION_SHORTCUTS = [
  { combo: 'Ctrl/Cmd+N', label: 'Nuevo proyecto' },
  { combo: 'Ctrl/Cmd+O', label: 'Abrir proyecto' },
  { combo: 'Ctrl/Cmd+S', label: 'Guardar proyecto' },
  { combo: 'Ctrl/Cmd+Shift+S', label: 'Guardar como...' },
  { combo: 'Ctrl/Cmd+E', label: 'Exportar PNG' }
];

export const VIEWPORT_SHORTCUTS = [
  { combo: 'W', label: 'Modo mover' },
  { combo: 'E', label: 'Modo rotar' },
  { combo: 'F', label: 'Encuadrar selección' },
  { combo: 'Q', label: 'Detener mover/rotar' },
  { combo: 'Esc', label: 'Limpiar selección' },
  { combo: 'Ctrl/Cmd+D', label: 'Duplicar selección' },
  { combo: 'I', label: 'Aislar selección' },
  { combo: 'L', label: 'Bloquear / desbloquear selección' }
];

function normalizeKey(rawKey) {
  const value = String(rawKey || '').toLowerCase();
  if (value === 'esc') return 'escape';
  if (value === ' ') return 'space';
  return value;
}

function isTypingTarget(target) {
  if (!target || typeof target !== 'object') return false;
  const element = target.nodeType === Node.ELEMENT_NODE ? target : target.parentElement;
  if (!element) return false;
  if (element.closest?.('[contenteditable="true"]')) return true;
  const tagName = String(element.tagName || '').toUpperCase();
  return tagName === 'INPUT' || tagName === 'TEXTAREA' || tagName === 'SELECT';
}

function toShortcutPayload(raw = {}) {
  return {
    key: normalizeKey(raw.key),
    ctrlKey: Boolean(raw.ctrlKey),
    metaKey: Boolean(raw.metaKey),
    shiftKey: Boolean(raw.shiftKey),
    altKey: Boolean(raw.altKey),
    repeat: Boolean(raw.repeat)
  };
}

function runViewportShortcut(payload, handlers) {
  if (!payload || payload.repeat) return false;

  const hasCommand = payload.ctrlKey || payload.metaKey;
  const key = payload.key;

  if (hasCommand && key === 'd') {
    handlers.onDuplicateSelection?.();
    return true;
  }

  if (hasCommand || payload.altKey) {
    return false;
  }

  if (key === 'w') {
    handlers.onMoveTool?.();
    return true;
  }
  if (key === 'e') {
    handlers.onRotateTool?.();
    return true;
  }
  if (key === 'f') {
    handlers.onFrameSelection?.();
    return true;
  }
  if (key === 'q') {
    handlers.onStopTool?.();
    return true;
  }
  if (key === 'escape') {
    handlers.onClearSelection?.();
    return true;
  }
  if (key === 'i') {
    handlers.onIsolateSelection?.();
    return true;
  }
  if (key === 'l') {
    handlers.onToggleFreeze?.();
    return true;
  }
  return false;
}

export function useKeyboardShortcuts({
  enabled = true,
  sandboxChannel = 'sinapsis-sandbox',
  handlers = {}
}) {
  const handlersRef = useRef(handlers);

  useEffect(() => {
    handlersRef.current = handlers;
  }, [handlers]);

  const dispatchShortcut = useCallback((rawPayload) => {
    const payload = toShortcutPayload(rawPayload);
    return runViewportShortcut(payload, handlersRef.current || {});
  }, []);

  useEffect(() => {
    if (!enabled) return undefined;

    function onKeyDown(event) {
      if (isTypingTarget(event.target)) return;
      const handled = dispatchShortcut(event);
      if (!handled) return;
      event.preventDefault();
      event.stopPropagation();
    }

    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [enabled, dispatchShortcut]);

  useEffect(() => {
    if (!enabled) return undefined;

    function onMessage(event) {
      const data = event?.data;
      if (!data || data.channel !== sandboxChannel || data.type !== 'shortcut') return;
      dispatchShortcut(data.payload || {});
    }

    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
    };
  }, [enabled, sandboxChannel, dispatchShortcut]);
}
