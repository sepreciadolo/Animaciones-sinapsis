import { useEffect, useRef, useState } from 'react';
import {
  COMPOSITIONS_STORAGE_KEY,
  LEGACY_COMPOSITIONS_STORAGE_KEY,
  buildCompositionFromSnapshot,
  validateAndNormalizeCompositionV2
} from './composition-schema';
import {
  createEmptyProject,
  createProjectFromLegacyComposition,
  deserializeProject,
  projectToLegacyComposition,
  serializeProject
} from '../../domain/project/projectSchema';
import { normalizePrecisionSettings } from '../../domain/commands/sceneCommands';
import {
  buildDefaultDidacticClips,
  buildDidacticDemoClip,
  findClipById
} from '../../domain/animation/animationService';
import { createAnimationClipDefinition } from '../../domain/animation/animationSchema';
import {
  APPLICATION_SHORTCUTS,
  VIEWPORT_SHORTCUTS,
  useKeyboardShortcuts
} from './app/useKeyboardShortcuts';
import { useProjectAutosave } from './app/useProjectAutosave';
import { useAssetLibrary } from './app/useAssetLibrary';
import { useAssetActions } from './app/useAssetActions';
import { normalizeAssetTags } from './app/assetUtils';
import userManualMarkdown from './content/manual-usuario.md?raw';
import AssetPanel from './components/AssetPanel';
import SelectionInspector from './components/SelectionInspector';
import StatusBar from './components/StatusBar';
import UserManualModal from './components/UserManualModal';
import OnboardingModal from './components/OnboardingModal';
import ProjectPanel from './components/panels/ProjectPanel';
import ScenePanel from './components/panels/ScenePanel';
import LayersPanel from './components/panels/LayersPanel';
import AnimationPanel from './components/panels/AnimationPanel';
import ExportPanel from './components/panels/ExportPanel';

const SANDBOX_CHANNEL = 'sinapsis-sandbox';
const COMPOSITIONS_KEY = COMPOSITIONS_STORAGE_KEY;
const LEGACY_COMPOSITIONS_KEY = LEGACY_COMPOSITIONS_STORAGE_KEY;
const UI_PREFS_KEY = 'sinapsis-sandbox-ui-v1';
const HISTORY_LIMIT = 80;
const COMMAND_TIMEOUT_MS = 18000;
const COMMAND_TIMEOUT_HEAVY_MS = 36000;
const ENGINE_READY_WAIT_MS = 7000;
const AUTOSAVE_DEBOUNCE_MS = 2800;
const APP_VERSION = '1.1.0';
const THUMBNAIL_CAPTURE_WIDTH = 520;
const THUMBNAIL_CAPTURE_HEIGHT = 320;
const ASSET_THUMBNAIL_WIDTH = 640;
const ASSET_THUMBNAIL_HEIGHT = 640;
const PRECISION_DEFAULTS = normalizePrecisionSettings(undefined);
const HEAVY_ENGINE_COMMANDS = new Set([
  'applyComposition',
  'hydrateSceneInstances',
  'setDidacticClips',
  'loadPhase',
  'captureViewPng'
]);
const SAFE_ENGINE_RETRY_COMMANDS = new Set([
  'getSnapshot',
  'captureViewPng',
  'focusSelectedObject',
  'frameSelectedObject',
  'clearObjectSelection',
  'setDragMode'
]);

const CATEGORY_LABELS = {
  base: 'Base estructural',
  vesicle: 'Vesicula y trafico',
  presynaptic: 'Presinapsis',
  receptors: 'Receptores',
  scaffolds: 'Andamiaje',
  adhesion: 'Adhesion',
  cell: 'Celula',
  other: 'Otros'
};

const CATEGORY_PROMPT_KEYWORDS = {
  base: ['base', 'membrana', 'estructura'],
  vesicle: ['vesicula', 'vesiculas', 'trafico'],
  presynaptic: ['presinapsis', 'presinaptico', 'presinaptica', 'presynaptic'],
  receptors: ['receptor', 'receptores', 'ampar', 'nmdar', 'metabotropico'],
  scaffolds: ['andamiaje', 'scaffold', 'psd', 'postsinaptico', 'postsinaptica'],
  adhesion: ['adhesion', 'transinaptico', 'cam', 'cadherina', 'neurexina', 'neuroligina'],
  cell: ['celula', 'citoplasma', 'nucleo']
};

const PRESET_DEFINITIONS = [
  {
    id: 'only-receptors',
    label: 'Solo receptores',
    description: 'AMPAR / NMDAR y relacionados.'
  },
  {
    id: 'adhesion-map',
    label: 'Adhesion',
    description: 'Componentes transinapticos de adhesion.'
  },
  {
    id: 'presynaptic-core',
    label: 'Presinapsis core',
    description: 'Vesicula + maquinaria presinaptica.'
  },
  {
    id: 'postsynaptic-scaffold',
    label: 'Andamiaje post',
    description: 'Receptores y andamios postsinapticos.'
  },
  {
    id: 'membrane-minimal',
    label: 'Solo membrana',
    description: 'Arquitectura base.'
  },
  {
    id: 'show-all',
    label: 'Mostrar todo',
    description: 'Todas las capas visibles.'
  }
];

function loadSavedCompositions() {
  try {
    const rawV2 = window.localStorage.getItem(COMPOSITIONS_KEY);
    const rawLegacy = window.localStorage.getItem(LEGACY_COMPOSITIONS_KEY);
    const sourceRaw = rawV2 || rawLegacy;
    if (!sourceRaw) return {};

    const parsed = JSON.parse(sourceRaw);
    if (!parsed || typeof parsed !== 'object') return {};

    const migrated = {};
    Object.entries(parsed).forEach(([name, composition]) => {
      const result = validateAndNormalizeCompositionV2(composition);
      if (!result.ok || !result.composition) return;
      migrated[name] = result.composition;
    });
    return migrated;
  } catch (error) {
    return {};
  }
}

function loadUiPreferences() {
  try {
    const raw = window.localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (error) {
    return {};
  }
}

function buildSandboxUrl(legacyUrl) {
  try {
    const parsed = new URL(legacyUrl);
    parsed.searchParams.set('embed', '1');
    return parsed.toString();
  } catch (error) {
    return legacyUrl;
  }
}

function snapshotToComposition(snapshot) {
  return buildCompositionFromSnapshot(snapshot);
}

function toDegrees(radians) {
  return Number(radians || 0) * (180 / Math.PI);
}

function toRadians(degrees) {
  return Number(degrees || 0) * (Math.PI / 180);
}

function getPathTail(input) {
  const text = String(input || '').trim();
  if (!text) return '';
  const chunks = text.split(/[\\/]/).filter(Boolean);
  return chunks.length ? chunks[chunks.length - 1] : text;
}

function buildPresetComposition(snapshot, presetId) {
  const composition = snapshotToComposition(snapshot);
  const layers = snapshot?.layers || [];
  const visibilityMap = Object.fromEntries(layers.map((layer) => [layer.key, false]));

  function markVisible(predicate) {
    layers.forEach((layer) => {
      if (predicate(layer)) {
        visibilityMap[layer.key] = true;
      }
    });
  }

  if (presetId === 'show-all') {
    layers.forEach((layer) => {
      visibilityMap[layer.key] = true;
    });
  } else if (presetId === 'only-receptors') {
    markVisible((layer) => layer.category === 'receptors');
  } else if (presetId === 'adhesion-map') {
    markVisible((layer) => layer.category === 'adhesion');
  } else if (presetId === 'presynaptic-core') {
    markVisible((layer) => ['vesicle', 'presynaptic'].includes(layer.category));
  } else if (presetId === 'postsynaptic-scaffold') {
    markVisible((layer) => ['scaffolds', 'receptors'].includes(layer.category));
  } else if (presetId === 'membrane-minimal') {
    markVisible((layer) => layer.category === 'base');
  }

  composition.layerVisibility = visibilityMap;
  return composition;
}

function areCompositionsEqual(left, right) {
  if (!left || !right) return false;
  return JSON.stringify(left) === JSON.stringify(right);
}

function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildManualHtmlForBrowser(markdown) {
  const body = escapeHtml(markdown);
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Manual de uso - Sinapsis 3D</title>
  <style>
    body { margin: 0; font-family: Segoe UI, Arial, sans-serif; background: #f5f7fb; color: #1d2430; }
    main { max-width: 980px; margin: 0 auto; padding: 24px; }
    h1 { margin: 0 0 12px; }
    p { color: #4f607a; }
    pre {
      margin: 0;
      background: white;
      border: 1px solid #d4dceb;
      border-radius: 10px;
      padding: 16px;
      white-space: pre-wrap;
      line-height: 1.45;
      font-size: 14px;
    }
  </style>
</head>
<body>
  <main>
    <h1>Manual de uso - Sinapsis 3D</h1>
    <p>Documento exportado desde Sinapsis 3D Desktop.</p>
    <pre>${body}</pre>
  </main>
</body>
</html>`;
}

function normalizedLayerSearchText(layer) {
  const values = [
    layer.label,
    layer.key,
    layer.clinicalName,
    layer.elementFile,
    ...(Array.isArray(layer.tags) ? layer.tags : []),
    ...(Array.isArray(layer.aliases) ? layer.aliases : [])
  ];

  return normalizeText(values.filter(Boolean).join(' '));
}

function layerPromptNames(layer) {
  const keyName = normalizeText(layer.key || '').replace(/[_-]+/g, ' ');
  const labelName = normalizeText(layer.label || '');
  const clinicalName = normalizeText(layer.clinicalName || '');
  const tagNames = (Array.isArray(layer.tags) ? layer.tags : []).map((tag) => normalizeText(tag));
  const aliases = (Array.isArray(layer.aliases) ? layer.aliases : [])
    .map((alias) => normalizeText(alias).replace(/[_-]+/g, ' '));

  return Array.from(new Set([labelName, keyName, clinicalName, ...tagNames, ...aliases].filter(Boolean)));
}

function layerTooltip(layer) {
  const parts = [];
  if (layer?.clinicalName) {
      parts.push(`Clínico: ${layer.clinicalName}`);
  }
  if (Array.isArray(layer?.tags) && layer.tags.length) {
    parts.push(`Tags: ${layer.tags.join(', ')}`);
  }
  return parts.join(' | ');
}

function buildCompositionFromPrompt(snapshot, promptText) {
  const normalizedPrompt = normalizeText(promptText);
  const layers = snapshot?.layers || [];
  const phases = snapshot?.phases || [];

  const composition = snapshotToComposition(snapshot);
  const visibilityMap = { ...composition.layerVisibility };
  const actions = [];

  const hasOnlyIntent = /\bsolo\b|\bsolamente\b|\bonly\b/.test(normalizedPrompt);
  const hideAllIntent = /\boculta(r)? todo\b|\bapaga(r)? todo\b|\bsin moleculas\b/.test(normalizedPrompt);
  const showAllIntent = /\bmostrar todo\b|\bver todo\b|\btodas las capas\b/.test(normalizedPrompt);

  if (hasOnlyIntent || hideAllIntent) {
    layers.forEach((layer) => {
      visibilityMap[layer.key] = false;
    });
    actions.push('reinicie visibilidad');
  }

  if (showAllIntent) {
    layers.forEach((layer) => {
      visibilityMap[layer.key] = true;
    });
    actions.push('mostre todas las capas');
  }

  let categoryMatches = 0;
  const matchedCategories = [];
  Object.entries(CATEGORY_PROMPT_KEYWORDS).forEach(([category, keywords]) => {
    const matchesCategory = keywords.some((keyword) => normalizedPrompt.includes(normalizeText(keyword)));
    if (!matchesCategory) return;
    layers.forEach((layer) => {
      if ((layer.category || 'other') === category) {
        visibilityMap[layer.key] = true;
      }
    });
    categoryMatches += 1;
    matchedCategories.push(category);
  });

  if (categoryMatches) {
    actions.push(`active ${categoryMatches} grupo(s)`);
  }

  let namedMatches = 0;
  const matchedLayerKeys = new Set();
  layers.forEach((layer) => {
    const names = layerPromptNames(layer);
    const exactMatch = names.some((name) => name.length > 2 && normalizedPrompt.includes(name));
    if (exactMatch) {
      visibilityMap[layer.key] = true;
      namedMatches += 1;
      matchedLayerKeys.add(layer.key);
    }
  });

  if (namedMatches) {
    actions.push(`active ${namedMatches} molécula(s)`);
  }

  if (/\bcoronal\b|\bcorte\b|\bcut\b/.test(normalizedPrompt)) {
    composition.viewMode = 'cut';
    actions.push('vista coronal');
  } else if (/\bambas\b|\bboth\b/.test(normalizedPrompt)) {
    composition.viewMode = 'both';
    actions.push('vista doble');
  } else if (/\bcompleta\b|\bfull\b|\bentera\b/.test(normalizedPrompt)) {
    composition.viewMode = 'full';
    actions.push('vista completa');
  }

  if (/\bdensa\b|\bmolecular\b/.test(normalizedPrompt)) {
    composition.vesicleModel = 'molecular';
    actions.push('vesicula densa');
  } else if (/\besquema\b|\bschematic\b|\bsimplificada\b/.test(normalizedPrompt)) {
    composition.vesicleModel = 'schematic';
    actions.push('vesicula esquema');
  }

  const moveStepMatch = normalizedPrompt.match(/(\d+(?:[.,]\d+)?)\s*(u|unidad|unidades|unit|units)?/);
  const moveStep = moveStepMatch ? Number(moveStepMatch[1].replace(',', '.')) : 1.2;
  const moveDelta = { x: 0, y: 0, z: 0 };
  if (/\bderecha\b|\bright\b/.test(normalizedPrompt)) moveDelta.x += moveStep;
  if (/\bizquierda\b|\bleft\b/.test(normalizedPrompt)) moveDelta.x -= moveStep;
  if (/\barriba\b|\bup\b/.test(normalizedPrompt)) moveDelta.y += moveStep;
  if (/\babajo\b|\bdown\b/.test(normalizedPrompt)) moveDelta.y -= moveStep;
  if (/\bfrente\b|\badelante\b|\bforward\b/.test(normalizedPrompt)) moveDelta.z += moveStep;
  if (/\batras\b|\bfondo\b|\bback\b/.test(normalizedPrompt)) moveDelta.z -= moveStep;

  const hasMoveDelta = Math.abs(moveDelta.x) > 0 || Math.abs(moveDelta.y) > 0 || Math.abs(moveDelta.z) > 0;
  if (hasMoveDelta) {
    const targetKeys = new Set(matchedLayerKeys);
    if (!targetKeys.size && matchedCategories.length) {
      layers.forEach((layer) => {
        if (matchedCategories.includes(layer.category || 'other')) {
          targetKeys.add(layer.key);
        }
      });
    }
    if (!targetKeys.size && /\btodas\b|\btodo\b|\ball\b/.test(normalizedPrompt)) {
      layers.forEach((layer) => targetKeys.add(layer.key));
    }

    targetKeys.forEach((key) => {
      const previous = composition.layerOffsets[key] || { x: 0, y: 0, z: 0 };
      composition.layerOffsets[key] = {
        x: previous.x + moveDelta.x,
        y: previous.y + moveDelta.y,
        z: previous.z + moveDelta.z
      };
    });

    if (targetKeys.size) {
      actions.push(`movi ${targetKeys.size} capa(s)`);
    }
  }

  for (const phase of phases) {
    const phaseName = normalizeText(phase.label || '');
    const phaseKey = normalizeText(phase.key || '').replace(/[_-]+/g, ' ');
    if ((phaseName.length > 3 && normalizedPrompt.includes(phaseName)) || (phaseKey.length > 3 && normalizedPrompt.includes(phaseKey))) {
      composition.phaseKey = phase.key;
      actions.push(`fase ${phase.label}`);
      break;
    }
  }

  composition.layerVisibility = visibilityMap;
  const summary = actions.length ? `Interprete tu texto y ${actions.join(', ')}.` : 'No detecte instrucciones concretas. Prueba con "solo receptores y adhesion, vista coronal".';

  return { composition, summary, hasActions: actions.length > 0 };
}

function App() {
  const searchParams = new URLSearchParams(window.location.search);
  const legacyUrl = searchParams.get('legacyUrl') || '';
  const iframeUrl = buildSandboxUrl(legacyUrl);
  const [initialUiPreferences] = useState(() => loadUiPreferences());

  const iframeRef = useRef(null);
  const requestsRef = useRef(new Map());
  const engineReadyWaitersRef = useRef(new Set());
  const lastFailedEngineActionRef = useRef(null);
  const timeoutStreakRef = useRef(0);
  const requestSeqRef = useRef(0);
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);

  const [snapshot, setSnapshot] = useState(null);
  const [connectionState, setConnectionState] = useState('connecting');
  const [activeTab, setActiveTab] = useState(() => {
    const raw = String(initialUiPreferences.activeTab || 'scene');
    if (raw === 'compositions') return 'project';
    if (raw === 'project' || raw === 'scene' || raw === 'layers' || raw === 'assets' || raw === 'export') {
      return raw;
    }
    return 'scene';
  });
  const [searchLayerText, setSearchLayerText] = useState('');
  const [layerVisibilityFilter, setLayerVisibilityFilter] = useState(initialUiPreferences.layerVisibilityFilter || 'all');
  const [categoryFilter, setCategoryFilter] = useState(initialUiPreferences.categoryFilter || 'all');
  const [librarySearchText, setLibrarySearchText] = useState(initialUiPreferences.librarySearchText || '');
  const [libraryCategoryFilter, setLibraryCategoryFilter] = useState(initialUiPreferences.libraryCategoryFilter || 'all');
  const [libraryVisibilityFilter, setLibraryVisibilityFilter] = useState(initialUiPreferences.libraryVisibilityFilter || 'all');
  const [helpMinimized, setHelpMinimized] = useState(Boolean(initialUiPreferences.helpMinimized));
  const [focusMode, setFocusMode] = useState(Boolean(initialUiPreferences.focusMode));
  const [rightPanelVisible, setRightPanelVisible] = useState(
    initialUiPreferences.rightPanelVisible === undefined ? true : Boolean(initialUiPreferences.rightPanelVisible)
  );
  const [statusBarVisible, setStatusBarVisible] = useState(
    initialUiPreferences.statusBarVisible === undefined ? true : Boolean(initialUiPreferences.statusBarVisible)
  );
  const [viewerTool, setViewerTool] = useState(initialUiPreferences.viewerTool || 'move');
  const [positionLayerKey, setPositionLayerKey] = useState('');
  const [dragModeEnabled, setDragModeEnabled] = useState(false);
  const [dragModeScope, setDragModeScope] = useState('layer');
  const [savedCompositions, setSavedCompositions] = useState(() => loadSavedCompositions());
  const [compositionName, setCompositionName] = useState('');
  const [compositionPrompt, setCompositionPrompt] = useState('');
  const [promptSummary, setPromptSummary] = useState('');
  const [draggedLayerKey, setDraggedLayerKey] = useState('');
  const [notice, setNotice] = useState('');
  const [assetFeedback, setAssetFeedback] = useState('');
  const [sceneWarnings, setSceneWarnings] = useState([]);
  const [expandedCategories, setExpandedCategories] = useState({});
  const [history, setHistory] = useState([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [currentProjectPath, setCurrentProjectPath] = useState('');
  const [currentProjectMeta, setCurrentProjectMeta] = useState(null);
  const [currentProjectDraft, setCurrentProjectDraft] = useState(null);
  const [projectDirty, setProjectDirty] = useState(false);
  const [recentProjects, setRecentProjects] = useState([]);
  const [exportPresets, setExportPresets] = useState([]);
  const [exportPresetId, setExportPresetId] = useState('clase-limpia');
  const [inspectorLabelDraft, setInspectorLabelDraft] = useState('');
  const [assetSceneInstances, setAssetSceneInstances] = useState([]);
  const [assetSceneIssueMap, setAssetSceneIssueMap] = useState({});
  const [assetSceneIssueByAssetId, setAssetSceneIssueByAssetId] = useState({});
  const [precisionSettings, setPrecisionSettings] = useState(PRECISION_DEFAULTS);
  const [didacticClips, setDidacticClips] = useState([]);
  const [didacticClipId, setDidacticClipId] = useState('');
  const [didacticPlayback, setDidacticPlayback] = useState({
    status: 'idle',
    clipId: '',
    currentTimeMs: 0,
    currentStepIndex: 0
  });
  const [recoveryPrompt, setRecoveryPrompt] = useState(null);
  const [helpDialogMode, setHelpDialogMode] = useState('');
  const [manualDownloadStatus, setManualDownloadStatus] = useState('');
  const [manualDownloadBusy, setManualDownloadBusy] = useState(false);
  const [engineIssue, setEngineIssue] = useState('');
  const [demoSession, setDemoSession] = useState(null);
  const [onboardingDismissed, setOnboardingDismissed] = useState(Boolean(initialUiPreferences.onboardingDismissed));
  const [onboardingVisible, setOnboardingVisible] = useState(!Boolean(initialUiPreferences.onboardingDismissed));
  const [appInfo, setAppInfo] = useState({
    appName: 'Sinapsis 3D Desktop',
    appVersion: APP_VERSION,
    stack: 'Electron + React/Vite + Three.js',
    stage: 'Herramienta didáctica / MVP en evolución'
  });

  const desktopApi = window.sinapsisDesktop;
  function publishAssetNotice(message) {
    const text = String(message || '').trim();
    if (!text) return;
    setAssetFeedback(text);
    setNotice(text);
  }

  function clearEngineIssue() {
    setEngineIssue('');
    timeoutStreakRef.current = 0;
    lastFailedEngineActionRef.current = null;
  }

  function resolveEngineReadyWaiters(error) {
    if (!engineReadyWaitersRef.current.size) return;
    engineReadyWaitersRef.current.forEach((waiter) => {
      window.clearTimeout(waiter.timeoutId);
      if (error) {
        waiter.reject(error);
      } else {
        waiter.resolve();
      }
    });
    engineReadyWaitersRef.current.clear();
  }

  function waitForEngineReady(timeoutMs = ENGINE_READY_WAIT_MS) {
    const frameWindow = iframeRef.current?.contentWindow;
    if (frameWindow && (connectionState === 'connected' || snapshot)) {
      return Promise.resolve();
    }

    return new Promise((resolve, reject) => {
      const waiter = {
        resolve: () => {
          engineReadyWaitersRef.current.delete(waiter);
          resolve();
        },
        reject: (error) => {
          engineReadyWaitersRef.current.delete(waiter);
          reject(error);
        },
        timeoutId: 0
      };
      waiter.timeoutId = window.setTimeout(() => {
        waiter.reject(new Error('El visor 3D sigue iniciando.'));
      }, Number(timeoutMs || ENGINE_READY_WAIT_MS));
      engineReadyWaitersRef.current.add(waiter);
    });
  }

  function getCommandTimeoutMs(command, customTimeoutMs) {
    if (Number.isFinite(customTimeoutMs) && customTimeoutMs > 0) {
      return Number(customTimeoutMs);
    }
    return HEAVY_ENGINE_COMMANDS.has(String(command || ''))
      ? COMMAND_TIMEOUT_HEAVY_MS
      : COMMAND_TIMEOUT_MS;
  }

  const {
    assetLibrary,
    upsertAssets,
    assetLibraryWarnings,
    assetSearchText,
    setAssetSearchText,
    assetCategoryFilter,
    setAssetCategoryFilter,
    selectedAssetId,
    setSelectedAssetId,
    selectedAsset,
    assetCategoryOptions,
    filteredAssets,
    assetEditorDisplayName,
    setAssetEditorDisplayName,
    assetEditorClinicalName,
    setAssetEditorClinicalName,
    assetEditorCategory,
    setAssetEditorCategory,
    assetEditorTags,
    setAssetEditorTags,
    refreshAssetLibrary,
    resolveAssetById,
    runAssetSearch
  } = useAssetLibrary({
    desktopApi,
    onNotice: (message) => publishAssetNotice(message)
  });
  const startupRecoveryCheckedRef = useRef(false);
  const didacticSignatureRef = useRef('');
  const menuActionHandlerRef = useRef(null);

  function buildProjectDraftFromSnapshot(nextSnapshot, options = {}) {
    if (!nextSnapshot) return null;

    const meta = {
      ...(currentProjectMeta || {}),
      ...(options.meta || {})
    };

    const fallbackName = compositionName.trim() || meta.name || `proyecto-${Date.now()}`;
    const projectFile = createProjectFromLegacyComposition(snapshotToComposition(nextSnapshot), {
      appVersion: APP_VERSION,
      name: fallbackName,
      description: typeof meta.description === 'string'
        ? meta.description
        : 'Proyecto generado desde Sandbox v2.'
    });

    const providedInstances = Array.isArray(options.assetInstances)
      ? options.assetInstances
      : assetSceneInstances;
    const snapshotObjectsList = Array.isArray(nextSnapshot?.objects)
      ? nextSnapshot.objects.filter((item) => item && typeof item === 'object' && item.id)
      : [];
    const snapshotObjectMap = new Map(snapshotObjectsList.map((item) => [String(item.id), item]));

    const normalizedAssetInstanceMap = new Map();
    providedInstances
      .filter((instance) => instance && typeof instance === 'object' && instance.assetId && instance.instanceId)
      .forEach((instance) => {
        const instanceId = String(instance.instanceId);
        const fromSnapshot = snapshotObjectMap.get(instanceId);
        normalizedAssetInstanceMap.set(instanceId, {
          instanceId,
          assetId: String(instance.assetId),
          layerId: typeof instance.layerId === 'string' && instance.layerId
            ? instance.layerId
            : (typeof fromSnapshot?.layerKey === 'string' && fromSnapshot.layerKey ? fromSnapshot.layerKey : null),
          visible: fromSnapshot ? fromSnapshot.visible !== false : instance.visible !== false,
          locked: fromSnapshot ? Boolean(fromSnapshot.locked) : Boolean(instance.locked),
          transform: {
            position: {
              x: fromSnapshot ? Number(fromSnapshot?.offset?.x || 0) : Number(instance?.transform?.position?.x || 0),
              y: fromSnapshot ? Number(fromSnapshot?.offset?.y || 0) : Number(instance?.transform?.position?.y || 0),
              z: fromSnapshot ? Number(fromSnapshot?.offset?.z || 0) : Number(instance?.transform?.position?.z || 0)
            },
            rotation: {
              x: fromSnapshot ? Number(fromSnapshot?.rotation?.x || 0) : Number(instance?.transform?.rotation?.x || 0),
              y: fromSnapshot ? Number(fromSnapshot?.rotation?.y || 0) : Number(instance?.transform?.rotation?.y || 0),
              z: fromSnapshot ? Number(fromSnapshot?.rotation?.z || 0) : Number(instance?.transform?.rotation?.z || 0)
            },
            scale: {
              x: fromSnapshot ? Number(fromSnapshot?.scale?.x || 1) : Number(instance?.transform?.scale?.x || 1),
              y: fromSnapshot ? Number(fromSnapshot?.scale?.y || 1) : Number(instance?.transform?.scale?.y || 1),
              z: fromSnapshot ? Number(fromSnapshot?.scale?.z || 1) : Number(instance?.transform?.scale?.z || 1)
            }
          }
        });
      });

    snapshotObjectsList.forEach((item) => {
      const snapshotAssetId = String(item?.assetId || '').trim();
      if (!snapshotAssetId || snapshotAssetId.startsWith('legacy:')) return;
      const instanceId = String(item.id);
      if (normalizedAssetInstanceMap.has(instanceId)) return;
      normalizedAssetInstanceMap.set(instanceId, {
        instanceId,
        assetId: snapshotAssetId,
        layerId: typeof item.layerKey === 'string' && item.layerKey ? item.layerKey : null,
        visible: item.visible !== false,
        locked: Boolean(item.locked),
        transform: {
          position: {
            x: Number(item?.offset?.x || 0),
            y: Number(item?.offset?.y || 0),
            z: Number(item?.offset?.z || 0)
          },
          rotation: {
            x: Number(item?.rotation?.x || 0),
            y: Number(item?.rotation?.y || 0),
            z: Number(item?.rotation?.z || 0)
          },
          scale: {
            x: Number(item?.scale?.x || 1),
            y: Number(item?.scale?.y || 1),
            z: Number(item?.scale?.z || 1)
          }
        }
      });
    });
    const normalizedAssetInstances = Array.from(normalizedAssetInstanceMap.values());
    const assetInstanceIds = new Set(normalizedAssetInstances.map((instance) => instance.instanceId));

    const snapshotObjects = snapshotObjectsList
      .filter((item) => !assetInstanceIds.has(String(item.id)))
      .map((item) => {
        const sourceObjectId = String(item.sourceObjectId || item.id);
        const explicitAssetId = String(item.assetId || '').trim();
        const legacyAssetId = explicitAssetId.startsWith('legacy:') ? explicitAssetId : `legacy:${sourceObjectId}`;
        return {
          instanceId: String(item.id),
          assetId: legacyAssetId,
          layerId: typeof item.layerKey === 'string' && item.layerKey ? item.layerKey : null,
          visible: item.visible !== false,
          locked: Boolean(item.locked),
          transform: {
            position: {
              x: Number(item?.offset?.x || 0),
              y: Number(item?.offset?.y || 0),
              z: Number(item?.offset?.z || 0)
            },
            rotation: {
              x: Number(item?.rotation?.x || 0),
              y: Number(item?.rotation?.y || 0),
              z: Number(item?.rotation?.z || 0)
            },
            scale: {
              x: Number(item?.scale?.x || 1),
              y: Number(item?.scale?.y || 1),
              z: Number(item?.scale?.z || 1)
            }
          }
        };
      });
    const legacyInstances = snapshotObjects.length
      ? snapshotObjects
      : (projectFile.scene.instances || []).filter((instance) =>
        String(instance.assetId || '').startsWith('legacy:')
      );
    projectFile.scene.instances = [...legacyInstances, ...normalizedAssetInstances];
    projectFile.scene.selection = {
      selectedLayerId: projectFile.scene?.selection?.selectedLayerId || null,
      selectedInstanceId: typeof nextSnapshot?.selectedObject?.id === 'string'
        ? nextSnapshot.selectedObject.id
        : (projectFile.scene?.selection?.selectedInstanceId || null)
    };

    const existingRefs = Array.isArray(currentProjectDraft?.assets)
      ? currentProjectDraft.assets
      : [];
    const instanceRefs = normalizedAssetInstances.map((instance) => {
      const asset = assetLibrary.find((entry) => entry.assetId === instance.assetId);
      return {
        assetId: instance.assetId,
        displayName: asset?.meta?.displayName || instance.assetId
      };
    });

    const mergedRefMap = new Map();
    [...existingRefs, ...instanceRefs].forEach((item) => {
      if (!item?.assetId) return;
      mergedRefMap.set(item.assetId, {
        assetId: String(item.assetId),
        displayName: String(item.displayName || item.assetId)
      });
    });
    projectFile.assets = Array.from(mergedRefMap.values());
    projectFile.animations = (Array.isArray(didacticClips) ? didacticClips : [])
      .map((clip) => createAnimationClipDefinition(clip));

    if (meta.id) projectFile.project.id = meta.id;
    if (meta.createdAt) projectFile.project.createdAt = meta.createdAt;
    if (meta.updatedAt) projectFile.project.updatedAt = meta.updatedAt;
    if (meta.name) projectFile.project.name = meta.name;
    if (typeof meta.description === 'string') {
      projectFile.project.description = meta.description;
    }
    return projectFile;
  }

  function applyLoadedProjectMetadata(projectFile, projectPath = '') {
    if (!projectFile?.project) return;
    setDemoSession(null);
    setCurrentProjectMeta(projectFile.project);
    setCurrentProjectPath(projectPath || '');
    setCurrentProjectDraft(projectFile);
    const instances = Array.isArray(projectFile?.scene?.instances)
      ? projectFile.scene.instances.filter((instance) => !String(instance?.assetId || '').startsWith('legacy:'))
      : [];
    setAssetSceneInstances(instances);
    const clips = Array.isArray(projectFile?.animations)
      ? projectFile.animations.map((clip) => createAnimationClipDefinition(clip))
      : [];
    didacticSignatureRef.current = clips.map((clip) => `${clip.clipId}:${Array.isArray(clip.steps) ? clip.steps.length : 0}`).join('|');
    setDidacticClips(clips);
    setDidacticClipId(clips[0]?.clipId || '');
    if (projectFile.project.name) {
      setCompositionName(projectFile.project.name);
    }
  }

  async function refreshRecentProjects() {
    if (!desktopApi?.listRecentProjects) return;
    try {
      const result = await desktopApi.listRecentProjects();
      const items = Array.isArray(result?.items) ? result.items : [];
      setRecentProjects(items);
    } catch (error) {
      setNotice(error.message || 'No se pudo leer la lista de recientes.');
    }
  }

  async function refreshExportPresets() {
    if (!desktopApi?.getExportPresets) return;
    try {
      const result = await desktopApi.getExportPresets();
      const presets = Array.isArray(result?.presets) ? result.presets : [];
      setExportPresets(presets);
      if (presets.length && !presets.some((preset) => preset.id === exportPresetId)) {
        setExportPresetId(presets[0].id);
      }
    } catch (error) {
      setNotice(error.message || 'No se pudo cargar presets de exportación.');
    }
  }

  async function buildHydratableSceneInstances(instances = []) {
    const normalizedInstances = Array.isArray(instances) ? instances : [];
    const warnings = [];
    const issueMap = {};
    const issueByAssetId = {};
    const cache = new Map(
      (Array.isArray(assetLibrary) ? assetLibrary : [])
        .filter((item) => item && item.assetId)
        .map((item) => [item.assetId, item])
    );
    const loadedAssets = [];
    const hydratable = [];

    for (const entry of normalizedInstances) {
      if (!entry || typeof entry !== 'object') continue;
      const instanceId = String(entry.instanceId || '').trim();
      const assetId = String(entry.assetId || '').trim();
      if (!instanceId || !assetId) continue;

      const hydrated = {
        instanceId,
        assetId,
        layerId: typeof entry.layerId === 'string' && entry.layerId ? entry.layerId : null,
        visible: entry.visible !== false,
        locked: Boolean(entry.locked),
        transform: {
          position: {
            x: Number(entry?.transform?.position?.x || 0),
            y: Number(entry?.transform?.position?.y || 0),
            z: Number(entry?.transform?.position?.z || 0)
          },
          rotation: {
            x: Number(entry?.transform?.rotation?.x || 0),
            y: Number(entry?.transform?.rotation?.y || 0),
            z: Number(entry?.transform?.rotation?.z || 0)
          },
          scale: {
            x: Number(entry?.transform?.scale?.x || 1),
            y: Number(entry?.transform?.scale?.y || 1),
            z: Number(entry?.transform?.scale?.z || 1)
          }
        }
      };

      if (assetId.startsWith('legacy:')) {
        hydrated.sourceObjectId = assetId.slice('legacy:'.length).trim() || instanceId;
        hydrated.displayName = hydrated.sourceObjectId;
        hydratable.push(hydrated);
        continue;
      }

      let asset = cache.get(assetId) || null;
      if (!asset && desktopApi?.loadAssetLibraryEntry) {
        try {
          const loaded = await desktopApi.loadAssetLibraryEntry({ assetId, includeThumbnailDataUrl: false });
          if (loaded?.ok && loaded.asset) {
            asset = loaded.asset;
            cache.set(assetId, asset);
            loadedAssets.push(asset);
          }
        } catch (error) {
          asset = null;
        }
      }

      if (!asset) {
      const issueText = `Molécula faltante en biblioteca: ${assetId}.`;
        warnings.push(issueText);
        issueMap[instanceId] = issueText;
        issueByAssetId[assetId] = issueText;
        hydratable.push(hydrated);
        continue;
      }

      const sourceObjectId = String(asset?.source?.objectId || '').trim();
      const sourcePhaseKey = String(asset?.source?.phaseKey || '').trim();
      const displayName = String(asset?.meta?.displayName || assetId).trim();

      hydrated.displayName = displayName;
      hydrated.sourceObjectId = sourceObjectId || null;
      hydrated.sourcePhaseKey = sourcePhaseKey || null;
      hydrated.sourceLayerKey = String(asset?.source?.layerKey || '').trim() || null;
      const health = asset?.assetHealth;
      if (health?.status === 'degraded') {
        const healthIssue = Array.isArray(health.issues) && health.issues[0]
          ? String(health.issues[0])
              : 'Molécula degradada en biblioteca.';
            const issueText = `Molécula degradada (${assetId}): ${healthIssue}`;
        warnings.push(issueText);
        issueMap[instanceId] = issueText;
        issueByAssetId[assetId] = issueText;
      }

      if (!sourceObjectId) {
          const issueText = `Molécula de biblioteca sin objeto base: ${assetId}.`;
        warnings.push(issueText);
        issueMap[instanceId] = issueText;
        issueByAssetId[assetId] = issueText;
      }

      hydratable.push(hydrated);
    }

    if (loadedAssets.length) {
      upsertAssets(loadedAssets);
    }

    return {
      instances: hydratable,
      warnings,
      issueMap,
      issueByAssetId
    };
  }

  async function hydrateSceneInstancesInViewport(instances = [], options = {}) {
    const payload = await buildHydratableSceneInstances(instances);
    const result = await runCommand(
      'hydrateSceneInstances',
      {
        instances: payload.instances,
        selectedInstanceId: typeof options.selectedInstanceId === 'string' ? options.selectedInstanceId : ''
      },
      '',
      { trackHistory: false, markProjectDirty: false }
    );

    const engineWarnings = Array.isArray(result?.sceneHydration?.warnings)
      ? result.sceneHydration.warnings
      : [];
    const mergedWarnings = Array.from(
      new Set([...payload.warnings, ...engineWarnings].map((item) => String(item || '').trim()).filter(Boolean))
    );
    setSceneWarnings(mergedWarnings.slice(0, 10));
    setAssetSceneIssueMap(payload.issueMap || {});
    setAssetSceneIssueByAssetId(payload.issueByAssetId || {});
    return {
      result,
      warnings: mergedWarnings
    };
  }

  const autosaveState = useProjectAutosave({
    enabled: Boolean(desktopApi?.autosaveProjectRecovery),
    desktopApi,
    projectPath: currentProjectPath,
    projectFile: currentProjectDraft,
    isDirty: projectDirty,
    debounceMs: AUTOSAVE_DEBOUNCE_MS
  });

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => {
    historyIndexRef.current = historyIndex;
  }, [historyIndex]);

  useEffect(() => {
    try {
      window.localStorage.setItem(COMPOSITIONS_KEY, JSON.stringify(savedCompositions));
      window.localStorage.removeItem(LEGACY_COMPOSITIONS_KEY);
    } catch (error) {
      setNotice('No se pudo guardar en almacenamiento local.');
    }
  }, [savedCompositions]);

  useEffect(() => {
    try {
      window.localStorage.setItem(UI_PREFS_KEY, JSON.stringify({
        activeTab,
        layerVisibilityFilter,
        categoryFilter,
        librarySearchText,
        libraryCategoryFilter,
        libraryVisibilityFilter,
        helpMinimized,
        focusMode,
        rightPanelVisible,
        statusBarVisible,
        viewerTool,
        onboardingDismissed
      }));
    } catch (error) {
      setNotice('No se pudo guardar la preferencia de interfaz.');
    }
  }, [
    activeTab,
    layerVisibilityFilter,
    categoryFilter,
    librarySearchText,
    libraryCategoryFilter,
    libraryVisibilityFilter,
    helpMinimized,
    focusMode,
    rightPanelVisible,
    statusBarVisible,
    viewerTool,
    onboardingDismissed
  ]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeoutId = window.setTimeout(() => setNotice(''), 4200);
    return () => window.clearTimeout(timeoutId);
  }, [notice]);

  useEffect(() => {
    refreshRecentProjects();
    refreshExportPresets();
    refreshAssetLibrary();
  }, []);

  useEffect(() => {
    if (!desktopApi?.getAppInfo) return;
    desktopApi.getAppInfo()
      .then((info) => {
        if (!info || typeof info !== 'object') return;
        setAppInfo({
          appName: String(info.appName || 'Sinapsis 3D Desktop'),
          appVersion: String(info.appVersion || APP_VERSION),
          stack: String(info.stack || 'Electron + React/Vite + Three.js'),
        stage: String(info.stage || 'Herramienta didáctica / MVP en evolución')
        });
      })
      .catch(() => {});
  }, [desktopApi]);

  useEffect(() => {
    if (!autosaveState.errorMessage) return;
      setNotice(`Autosave: ${autosaveState.errorMessage}`);
  }, [autosaveState.errorMessage]);

  useEffect(() => {
    if (!snapshot?.layers?.length) return;
    const categories = Array.from(new Set(snapshot.layers.map((layer) => layer.category || 'other')));
    setExpandedCategories((prev) => {
      const next = { ...prev };
      categories.forEach((category) => {
        if (next[category] === undefined) {
          next[category] = true;
        }
      });
      return next;
    });
  }, [snapshot]);

  useEffect(() => {
    const layers = snapshot?.layers || [];
    if (!layers.length) return;
    if (!positionLayerKey || !layers.some((layer) => layer.key === positionLayerKey)) {
      setPositionLayerKey(layers[0].key);
    }
  }, [snapshot, positionLayerKey]);

  useEffect(() => {
    setDragModeEnabled(Boolean(snapshot?.dragMode?.enabled));
  }, [snapshot?.dragMode?.enabled]);

  useEffect(() => {
    setDragModeScope(snapshot?.dragMode?.mode === 'object' ? 'object' : 'layer');
  }, [snapshot?.dragMode?.mode]);

  useEffect(() => {
    if (!snapshot?.precision) return;
    setPrecisionSettings(normalizePrecisionSettings(snapshot.precision));
  }, [snapshot?.precision]);

  useEffect(() => {
    const payload = snapshot?.didactic;
    if (!payload) return;
    const rawClips = Array.isArray(payload.clips) ? payload.clips : [];
    const signature = rawClips.map((clip) => `${clip?.clipId || ''}:${Array.isArray(clip?.steps) ? clip.steps.length : 0}`).join('|');
    if (signature !== didacticSignatureRef.current) {
      didacticSignatureRef.current = signature;
      const clips = rawClips.map((clip) => createAnimationClipDefinition(clip));
      setDidacticClips(clips);
      if (clips.length) {
        const playbackClipId = String(payload?.playback?.clipId || '');
        setDidacticClipId((prev) => {
          if (playbackClipId && clips.some((clip) => clip.clipId === playbackClipId)) return playbackClipId;
          if (prev && clips.some((clip) => clip.clipId === prev)) return prev;
          return clips[0].clipId;
        });
      } else {
        setDidacticClipId('');
      }
    }

    const playback = payload?.playback || {};
    setDidacticPlayback({
      status: typeof playback.status === 'string' ? playback.status : 'idle',
      clipId: String(playback.clipId || ''),
      currentTimeMs: Number(playback.currentTimeMs || 0),
      currentStepIndex: Number(playback.currentStepIndex || 0)
    });
  }, [snapshot?.didactic]);

  useEffect(() => {
    if (!snapshot) return;
    const hasEngineClips = Array.isArray(snapshot?.didactic?.clips) && snapshot.didactic.clips.length > 0;
    if (hasEngineClips) return;
    const defaults = buildDefaultDidacticClips(snapshot);
    if (!defaults.length) return;
    syncDidacticClips(defaults, { clipId: defaults[0].clipId }).catch(() => {});
  }, [snapshot?.phaseKey, snapshot?.didactic?.clips]);

  useEffect(() => {
    if (!dragModeEnabled) return;
    if (dragModeScope === 'layer' && !positionLayerKey) return;
    sendCommand('setDragMode', {
      enabled: true,
      mode: dragModeScope,
      key: dragModeScope === 'layer' ? positionLayerKey : null
    }).catch(() => {});
  }, [dragModeEnabled, dragModeScope, positionLayerKey]);

  useEffect(() => {
    if (!snapshot || historyRef.current.length > 0) return;
    const baseComposition = snapshotToComposition(snapshot);
    setHistory([baseComposition]);
    setHistoryIndex(0);
  }, [snapshot]);

  useEffect(() => {
    if (startupRecoveryCheckedRef.current) return;
    if (connectionState !== 'connected' || !snapshot) return;
    startupRecoveryCheckedRef.current = true;
    if (!desktopApi?.getStartupRecoveryCandidate) return;

    (async () => {
      try {
        const candidate = await desktopApi.getStartupRecoveryCandidate();
        if (!candidate?.available || !candidate?.projectFile || !candidate?.projectPath) {
          return;
        }

        setRecoveryPrompt({
          source: 'startup',
          projectPath: candidate.projectPath,
          savedAt: candidate.savedAt,
          recoveryProjectFile: candidate.projectFile,
          openFilePath: candidate.projectPath,
          openFilePayload: ''
        });
      setNotice('Se encontró recuperación al iniciar. Elige Restaurar o Descartar.');
        return;

        const shouldRestore = window.confirm(
          `Hay una recuperación pendiente para:\n${candidate.projectPath}\n\nGuardado más reciente: ${candidate.savedAt}\n\n¿Restaurar ahora?`
        );

        if (!shouldRestore) {
          await desktopApi.discardRecoverySnapshot({ projectPath: candidate.projectPath });
      setNotice('Recuperación descartada al iniciar.');
          await refreshRecentProjects();
          return;
        }

        await applyProjectPayload(candidate.projectFile, candidate.projectPath, {
          fromRecovery: true,
              sourceLabel: 'Recuperación restaurada al iniciar.'
        });
        await refreshRecentProjects();
      } catch (error) {
      setNotice(error.message || 'No se pudo revisar la recuperación al iniciar.');
      }
    })();
  }, [connectionState, snapshot]);

  useEffect(() => {
    function onMessage(event) {
      const data = event.data;
      if (!data || data.channel !== SANDBOX_CHANNEL) return;

      if (data.type === 'ready') {
        if (data.payload?.snapshot) {
          setSnapshot(data.payload.snapshot);
        }
        setConnectionState('connected');
        clearEngineIssue();
        resolveEngineReadyWaiters();
        return;
      }

      if (data.type === 'snapshot') {
        if (data.payload?.snapshot) {
          setSnapshot(data.payload.snapshot);
        }
        setConnectionState('connected');
        clearEngineIssue();
        resolveEngineReadyWaiters();
        return;
      }

      if (data.type !== 'response' || !data.requestId) {
        return;
      }

      const pending = requestsRef.current.get(data.requestId);
      if (!pending) return;

      window.clearTimeout(pending.timeoutId);
      requestsRef.current.delete(data.requestId);

      if (data.ok) {
        pending.resolve(data.result);
      } else {
        pending.reject(new Error(data.error || 'La escena rechazo la operacion.'));
      }
    }

    window.addEventListener('message', onMessage);
    return () => {
      window.removeEventListener('message', onMessage);
      requestsRef.current.forEach((pending) => {
        window.clearTimeout(pending.timeoutId);
        pending.reject(new Error('La sesion del sandbox se reinicio.'));
      });
      requestsRef.current.clear();
      resolveEngineReadyWaiters(new Error('La sesion del visor 3D se reinicio.'));
    };
  }, []);

  menuActionHandlerRef.current = async (action) => {
    await handleDesktopMenuAction(action);
  };

  useEffect(() => {
    if (!desktopApi?.onDesktopMenuAction) return undefined;
    const unsubscribe = desktopApi.onDesktopMenuAction((payload) => {
      const action = typeof payload === 'string' ? payload : payload?.action;
      Promise.resolve(menuActionHandlerRef.current?.(action))
        .catch((error) => {
      setNotice(error?.message || 'No se pudo ejecutar la acción del menú.');
        });
    });
    return () => {
      if (typeof unsubscribe === 'function') {
        unsubscribe();
      }
    };
  }, [desktopApi]);

  useKeyboardShortcuts({
    enabled: true,
    sandboxChannel: SANDBOX_CHANNEL,
    handlers: {
      onMoveTool: activateObjectDragQuick,
      onRotateTool: activateRotateQuick,
      onFrameSelection: frameSelectedObjectQuick,
      onStopTool: disableDragQuick,
      onClearSelection: () => {
        clearObjectSelectionQuick();
        disableDragQuick();
      },
      onDuplicateSelection: duplicateSelectedObjectQuick,
      onIsolateSelection: isolateSelectedObjectQuick,
      onToggleFreeze: toggleSelectedObjectLockQuick
    }
  });

  function pushCompositionToHistory(nextComposition) {
    const currentHistory = historyRef.current;
    const currentIndex = historyIndexRef.current;
    const currentComposition = currentIndex >= 0 ? currentHistory[currentIndex] : null;

    if (currentComposition && areCompositionsEqual(currentComposition, nextComposition)) {
      return;
    }

    let nextHistory = currentHistory.slice(0, currentIndex + 1);
    nextHistory.push(nextComposition);

    if (nextHistory.length > HISTORY_LIMIT) {
      nextHistory = nextHistory.slice(nextHistory.length - HISTORY_LIMIT);
    }

    const nextIndex = nextHistory.length - 1;
    setHistory(nextHistory);
    setHistoryIndex(nextIndex);
  }

  function recordHistoryTransition(beforeComposition, afterComposition) {
    if (!afterComposition) return;

    if (!historyRef.current.length) {
      if (beforeComposition && !areCompositionsEqual(beforeComposition, afterComposition)) {
        setHistory([beforeComposition, afterComposition]);
        setHistoryIndex(1);
        return;
      }

      setHistory([afterComposition]);
      setHistoryIndex(0);
      return;
    }

    pushCompositionToHistory(afterComposition);
  }

  async function sendCommand(command, payload = {}, options = {}) {
    const ensureReady = options.ensureReady !== false;
    if (ensureReady) {
      try {
        await waitForEngineReady(options.readyTimeoutMs);
      } catch (error) {
        setConnectionState('connecting');
      }
    }

    return new Promise((resolve, reject) => {
      const frameWindow = iframeRef.current?.contentWindow;
      if (!frameWindow) {
          reject(new Error('El visor 3D aún no está listo.'));
        return;
      }

      requestSeqRef.current += 1;
      const requestId = `sandbox-${Date.now()}-${requestSeqRef.current}`;
      const commandTimeoutMs = getCommandTimeoutMs(command, options.timeoutMs);
      const timeoutId = window.setTimeout(() => {
        requestsRef.current.delete(requestId);
        reject(new Error(`No se pudo conectar con el visor 3D (${command}).`));
      }, commandTimeoutMs);

      requestsRef.current.set(requestId, { resolve, reject, timeoutId });
      frameWindow.postMessage({
        channel: SANDBOX_CHANNEL,
        type: 'command',
        command,
        payload,
        requestId
      }, '*');
    });
  }

  async function captureEnginePng(options = {}) {
    const result = await sendCommand('captureViewPng', options);
    if (!result || typeof result !== 'object' || typeof result.dataUrl !== 'string') {
      throw new Error('El motor 3D no devolvio un PNG valido.');
    }
    return result;
  }

  function getActiveExportPreset() {
    if (!Array.isArray(exportPresets) || !exportPresets.length) {
      return {
        id: 'clase-limpia',
        width: 1920,
        height: 1080,
        transparent: false
      };
    }
    return exportPresets.find((preset) => preset.id === exportPresetId) || exportPresets[0];
  }

  async function exportSceneAsPng(transparent = false) {
    if (!desktopApi?.exportCurrentViewPng || !desktopApi?.exportTransparentViewPng) {
      setNotice('Exportar PNG solo está disponible en la app de escritorio.');
      return;
    }

    const preset = getActiveExportPreset();
    const captureOptions = {
      width: Number(preset.width || 1920),
      height: Number(preset.height || 1080),
      transparent: transparent || Boolean(preset.transparent),
      preserveViewAppearance: preset.preserveViewAppearance !== false,
      useCurrentCamera: preset.useCurrentCamera !== false,
      pixelRatio: Number(preset.pixelRatio || 1),
      captureScale: Number(preset.captureScale || 1)
    };

    try {
      const capture = await captureEnginePng(captureOptions);
      const fileBaseName = (compositionName.trim() || currentProjectMeta?.name || 'sinapsis')
        .replace(/\s+/g, '-')
        .toLowerCase();

      const exportPayload = {
        presetId: preset.id,
        defaultName: `${fileBaseName}-${capture.transparent ? 'transparente' : 'vista'}`,
        pngDataUrl: capture.dataUrl,
        width: capture.width,
        height: capture.height,
        transparent: capture.transparent
      };

      const result = capture.transparent
        ? await desktopApi.exportTransparentViewPng(exportPayload)
        : await desktopApi.exportCurrentViewPng(exportPayload);

      if (result?.canceled) return;
      setNotice(`PNG exportado: ${result.filePath}`);
    } catch (error) {
      setNotice(error.message || 'No se pudo exportar PNG.');
    }
  }

  async function runCommand(command, payload, successMessage = '', options = {}) {
    const trackHistory = options.trackHistory === true;
    const shouldMarkDirty = options.markProjectDirty === true || (options.markProjectDirty !== false && trackHistory);
    const beforeComposition = trackHistory && snapshot ? snapshotToComposition(snapshot) : null;
    const retryAttempt = Number(options._retryAttempt || 0);

    try {
      const result = await sendCommand(command, payload);
      if (result && typeof result === 'object') {
        setSnapshot(result);
        clearEngineIssue();
        if (trackHistory) {
          recordHistoryTransition(beforeComposition, snapshotToComposition(result));
        }
        if (shouldMarkDirty) {
          const nextProjectDraft = buildProjectDraftFromSnapshot(result);
          if (nextProjectDraft) {
            setCurrentProjectDraft(nextProjectDraft);
            const nextAssetInstances = Array.isArray(nextProjectDraft?.scene?.instances)
              ? nextProjectDraft.scene.instances.filter((instance) => !String(instance?.assetId || '').startsWith('legacy:'))
              : [];
            setAssetSceneInstances(nextAssetInstances);
          }
          setProjectDirty(true);
        }
      }
      if (successMessage) {
        setNotice(successMessage);
      }
      return result;
    } catch (error) {
      const message = error.message || 'No se pudo completar la acción.';
      const isEngineTimeout = message.includes('No se pudo conectar con el visor 3D') || message.includes('Tiempo de espera agotado');
      if (isEngineTimeout) {
        setConnectionState('connecting');
        timeoutStreakRef.current += 1;
        setEngineIssue('No se pudo conectar con el visor 3D. Reintentar.');
        lastFailedEngineActionRef.current = {
          command,
          payload,
          successMessage,
          options: {
            trackHistory,
            markProjectDirty: options.markProjectDirty,
            _retryAttempt: retryAttempt + 1
          }
        };
        try {
          const synced = await sendCommand('getSnapshot', {}, {
            ensureReady: false,
            timeoutMs: Math.max(COMMAND_TIMEOUT_MS, 15000)
          });
          if (synced && typeof synced === 'object') {
            setSnapshot(synced);
            setConnectionState('connected');
            clearEngineIssue();
            if (retryAttempt < 1 && SAFE_ENGINE_RETRY_COMMANDS.has(String(command || ''))) {
              return runCommand(command, payload, successMessage, {
                ...options,
                _retryAttempt: retryAttempt + 1
              });
            }
          }
        } catch (syncError) {
          setEngineIssue(syncError?.message || 'No se pudo reconectar con el visor 3D.');
        }
      } else {
        setNotice(message);
      }
      return null;
    }
  }

  async function retryLastEngineAction() {
    const pending = lastFailedEngineActionRef.current;
    if (!pending?.command) {
      setConnectionState('connecting');
      try {
        const synced = await sendCommand('getSnapshot', {}, {
          ensureReady: false,
          timeoutMs: Math.max(COMMAND_TIMEOUT_MS, 15000)
        });
        if (synced && typeof synced === 'object') {
          setSnapshot(synced);
          setConnectionState('connected');
          clearEngineIssue();
      setNotice('Conexión con el visor 3D restablecida.');
          return;
        }
      } catch (error) {
        setEngineIssue(error?.message || 'No se pudo reconectar con el visor 3D.');
      }
      return;
    }

    await runCommand(
      pending.command,
      pending.payload,
      pending.successMessage || '',
      pending.options || {}
    );
  }

  function normalizeCompositionPayload(rawComposition) {
    const result = validateAndNormalizeCompositionV2(rawComposition, { snapshot });
    if (!result.ok || !result.composition) {
      throw new Error('La composición es inválida y no se puede aplicar.');
    }
    return result;
  }

  async function applyProjectPayload(projectPayload, filePath, options = {}) {
    const normalizedProject = deserializeProject(projectPayload || '{}', { appVersion: APP_VERSION });
    if (!normalizedProject.ok || !normalizedProject.project) {
      throw new Error(normalizedProject.issues[0] || 'No se pudo abrir el proyecto.');
    }

    const legacyComposition = projectToLegacyComposition(normalizedProject.project);
    const normalizedComposition = normalizeCompositionPayload(legacyComposition);

    await runCommand(
      'applyComposition',
      normalizedComposition.composition,
      options.sourceLabel || `Proyecto aplicado desde archivo: ${filePath}`,
      { trackHistory: true, markProjectDirty: false }
    );

    const sceneInstances = Array.isArray(normalizedProject.project?.scene?.instances)
      ? normalizedProject.project.scene.instances
      : [];
    const sceneSelectionId = typeof normalizedProject.project?.scene?.selection?.selectedInstanceId === 'string'
      ? normalizedProject.project.scene.selection.selectedInstanceId
      : '';
    const hydration = await hydrateSceneInstancesInViewport(sceneInstances, {
      selectedInstanceId: sceneSelectionId
    });

    const projectAnimations = Array.isArray(normalizedProject.project?.animations)
      ? normalizedProject.project.animations.map((clip) => createAnimationClipDefinition(clip))
      : [];
    await runCommand(
      'setDidacticClips',
      { clips: projectAnimations },
      '',
      { trackHistory: false, markProjectDirty: false }
    );

    applyLoadedProjectMetadata(normalizedProject.project, filePath);

    const importedFromLegacy = normalizedProject.source === 'legacy-composition';
    if (options.fromRecovery || importedFromLegacy) {
      setProjectDirty(true);
    } else {
      setProjectDirty(false);
    }

    const migrationIssues = [...normalizedProject.issues, ...normalizedComposition.issues];
    const hydrationWarnings = Array.isArray(hydration?.warnings) ? hydration.warnings : [];
    if (migrationIssues.length || hydrationWarnings.length) {
      setNotice(`Proyecto abierto con ${migrationIssues.length + hydrationWarnings.length} ajuste(s) de compatibilidad.`);
    }
  }

  async function applyHistoryIndex(targetIndex) {
    const targetComposition = historyRef.current[targetIndex];
    if (!targetComposition) return;

    let normalized;
    try {
      normalized = normalizeCompositionPayload(targetComposition).composition;
    } catch (error) {
      setNotice(error.message || 'No se pudo aplicar el historial.');
      return;
    }

    const result = await runCommand(
      'applyComposition',
      normalized,
      '',
      { trackHistory: false }
    );

    if (result) {
      setHistoryIndex(targetIndex);
      setNotice(`Historial ${targetIndex + 1} / ${historyRef.current.length}`);
    }
  }

  function handleUndo() {
    if (historyIndexRef.current <= 0) return;
    applyHistoryIndex(historyIndexRef.current - 1);
  }

  function handleRedo() {
    if (historyIndexRef.current >= historyRef.current.length - 1) return;
    applyHistoryIndex(historyIndexRef.current + 1);
  }

  async function onFrameLoad() {
    setConnectionState('connecting');
    try {
      const result = await sendCommand('getSnapshot', {});
      if (result && typeof result === 'object') {
        setSnapshot(result);
      }
      setConnectionState('connected');
      clearEngineIssue();
      resolveEngineReadyWaiters();
    } catch (error) {
      setNotice(error.message || 'No se pudo sincronizar el estado inicial.');
      setEngineIssue('No se pudo conectar con el visor 3D. Reintentar.');
    }
  }

  function saveCurrentComposition() {
    if (!snapshot) {
      setNotice('Aún no hay datos del visor.');
      return;
    }

    const trimmed = compositionName.trim();
  const fallbackName = `Composición ${new Date().toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit'
    })}`;
    const name = trimmed || fallbackName;

    setSavedCompositions((prev) => ({
      ...prev,
      [name]: snapshotToComposition(snapshot)
    }));
    setCompositionName(name);
      setNotice(`Composición guardada: ${name}`);
  }

  function deleteComposition(name) {
    setSavedCompositions((prev) => {
      const next = { ...prev };
      delete next[name];
      return next;
    });
      setNotice(`Composición eliminada: ${name}`);
  }

  async function saveCompositionToFile(options = {}) {
    if (!snapshot) {
      setNotice('Aún no hay proyecto para guardar.');
      return;
    }

    if (!desktopApi?.saveCompositionFile) {
      setNotice('Guardar en archivo solo está disponible en la app de escritorio.');
      return;
    }

    const forcePrompt = options.forcePrompt === true;
    const baseName = compositionName.trim() || currentProjectMeta?.name || `composicion-${Date.now()}`;
    const projectFile = buildProjectDraftFromSnapshot(snapshot, {
      meta: {
        ...(currentProjectMeta || {}),
        name: baseName
      }
    });
    if (!projectFile) {
      setNotice('No se pudo construir el proyecto para guardar.');
      return;
    }
    const content = serializeProject(projectFile);

    try {
      let thumbnailDataUrl = '';
      try {
        const thumbnailCapture = await captureEnginePng({
          width: THUMBNAIL_CAPTURE_WIDTH,
          height: THUMBNAIL_CAPTURE_HEIGHT,
          transparent: false
        });
        thumbnailDataUrl = thumbnailCapture.dataUrl || '';
      } catch (captureError) {
        thumbnailDataUrl = '';
      }

      const result = await desktopApi.saveCompositionFile({
        defaultName: baseName,
        filePath: !forcePrompt && currentProjectPath ? currentProjectPath : '',
        content,
        projectFile,
        thumbnailDataUrl
      });
      if (result?.canceled) return;
      const savedProject = deserializeProject(content, { appVersion: APP_VERSION });
      if (savedProject.ok && savedProject.project) {
        applyLoadedProjectMetadata(savedProject.project, result.filePath);
      } else if (projectFile) {
        applyLoadedProjectMetadata(projectFile, result.filePath);
      }
      setProjectDirty(false);
      if (demoSession) {
        setDemoSession(null);
      }
      await refreshRecentProjects();
      setNotice(`Proyecto guardado: ${result.filePath}`);
    } catch (error) {
      setNotice(error.message || 'No se pudo guardar el archivo.');
    }
  }

  async function saveCurrentProjectQuick() {
    await saveCompositionToFile({ forcePrompt: false });
  }

  async function saveCurrentProjectAs() {
    await saveCompositionToFile({ forcePrompt: true });
  }

  async function openCompositionFromFile(targetPath = '') {
    if (!desktopApi?.openCompositionFile) {
      setNotice('Abrir archivo solo está disponible en la app de escritorio.');
      return;
    }

    try {
      const requestedPath = typeof targetPath === 'string' ? targetPath : '';
      const result = await desktopApi.openCompositionFile(
        requestedPath ? { filePath: requestedPath } : undefined
      );
      if (result?.canceled) return;

      const openFilePayload = result.content || '{}';
      const hasRecovery = Boolean(result?.recovery?.available && result?.recovery?.projectFile);
      if (hasRecovery) {
        setRecoveryPrompt({
          source: 'open-file',
          projectPath: result.filePath,
          savedAt: result?.recovery?.savedAt || '',
          recoveryProjectFile: result.recovery.projectFile,
          openFilePath: result.filePath,
          openFilePayload
        });
      setNotice('Se encontró recuperación disponible. Elige Restaurar o Descartar.');
        return;
      }

      await applyProjectPayload(openFilePayload, result.filePath, {
        fromRecovery: false,
        sourceLabel: `Proyecto aplicado desde archivo: ${result.filePath}`
      });
      await refreshRecentProjects();
    } catch (error) {
      setNotice(error.message || 'No se pudo abrir el archivo.');
    }
  }

  async function createNewProject(options = {}) {
    if (projectDirty && !options.skipConfirm) {
      const shouldContinue = window.confirm('Hay cambios sin guardar. ¿Crear un proyecto nuevo de todas formas?');
      if (!shouldContinue) return;
    }

    try {
      let synced = await runCommand('loadPhase', { phaseKey: 'nanocolumn' }, '', {
        trackHistory: false,
        markProjectDirty: false
      });
      if (synced?.viewMode !== 'full') {
        synced = await runCommand('setViewMode', { viewMode: 'full' }, '', {
          trackHistory: false,
          markProjectDirty: false
        }) || synced;
      }
      await runCommand('setAllLayersVisibility', { visible: true }, '', {
        trackHistory: false,
        markProjectDirty: false
      });
      await runCommand('resetAllLayerOffsets', {}, '', { trackHistory: false, markProjectDirty: false });
      await runCommand('resetAllObjectOffsets', {}, '', { trackHistory: false, markProjectDirty: false });
      await runCommand('resetAllObjectRotations', {}, '', { trackHistory: false, markProjectDirty: false });
      await runCommand('resetAllObjectScales', {}, '', { trackHistory: false, markProjectDirty: false });
      await runCommand('clearObjectSelection', {}, '', { trackHistory: false, markProjectDirty: false });
      await runCommand('setDragMode', { enabled: false, mode: 'layer', key: null }, '', {
        trackHistory: false,
        markProjectDirty: false
      });

      const stamp = new Date().toLocaleString('es-CO', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
      }).replace(/[^\d]/g, '');
      const projectName = String(options.name || `nuevo-proyecto-${stamp}`);
      const emptyProject = createEmptyProject({
        appVersion: APP_VERSION,
        name: projectName,
        description: typeof options.description === 'string' ? options.description : 'Proyecto nuevo.'
      });

      setCurrentProjectPath('');
      setCurrentProjectMeta(emptyProject.project);
      setCurrentProjectDraft(emptyProject);
      setCompositionName(projectName);
      setAssetSceneInstances([]);
      setSceneWarnings([]);
      setAssetSceneIssueMap({});
      setAssetSceneIssueByAssetId({});
      setProjectDirty(false);
      setHistory([]);
      setHistoryIndex(-1);
      setRecoveryPrompt(null);
      setDemoSession(options.isDemo
        ? {
          openedAt: new Date().toISOString(),
          message: String(options.demoMessage || 'Estás en una demo de ejemplo. Usa "Guardar como..." para crear tu versión.')
        }
        : null);
      setNotice(String(options.notice || 'Nuevo proyecto creado. Guarda para asignar ruta de archivo.'));
    } catch (error) {
      setNotice(error.message || 'No se pudo crear un proyecto nuevo.');
    }
  }

  async function openDidacticDemo() {
    if (projectDirty) {
      const shouldContinue = window.confirm('Hay cambios sin guardar. ¿Abrir la demo de todas formas?');
      if (!shouldContinue) return;
    }
    try {
      const stamp = new Date().toISOString().slice(0, 10);
      await createNewProject({
        skipConfirm: true,
        name: `demo-didactica-${stamp}`,
        description: 'Escena demo para primer uso.',
        notice: 'Escena base de demo creada.',
        isDemo: true,
        demoMessage: 'Demo abierta: escena de ejemplo segura. Usa "Guardar como..." para empezar tu proyecto propio.'
      });
      let preparedSnapshot = await runCommand('loadPhase', { phaseKey: 'nanocolumn' }, '', { trackHistory: false, markProjectDirty: false });
      preparedSnapshot = await runCommand('setViewMode', { viewMode: 'full' }, '', { trackHistory: false, markProjectDirty: false }) || preparedSnapshot;
      preparedSnapshot = await runCommand('setVesicleModel', { model: 'molecular' }, '', { trackHistory: false, markProjectDirty: false }) || preparedSnapshot;
      preparedSnapshot = await runCommand('setAllLayersVisibility', { visible: true }, '', { trackHistory: false, markProjectDirty: false }) || preparedSnapshot;

      const demoClip = buildDidacticDemoClip(preparedSnapshot || snapshot);
      let guidedStepsEnabled = true;
      try {
        await syncDidacticClips([demoClip], { clipId: demoClip.clipId });
        await goToDidacticStep(0);
        await stopDidacticClip();
      } catch (clipError) {
        guidedStepsEnabled = false;
      }

      setActiveTab('scene');
      if (guidedStepsEnabled) {
        setNotice('Demo didáctica lista. En Escena abre "Capas y precision > Animación didáctica" para seguir los pasos guiados.');
      } else {
        setNotice('Demo didáctica lista sin reproducción guiada automática. Puedes practicar manualmente con Biblioteca, Propiedades y Exportar PNG.');
      }
    } catch (error) {
      setNotice(error?.message || 'No se pudo abrir la demo didáctica.');
    }
  }

  async function restoreRecoveryPrompt() {
    if (!recoveryPrompt) return;
    try {
      await applyProjectPayload(recoveryPrompt.recoveryProjectFile, recoveryPrompt.projectPath, {
        fromRecovery: true,
              sourceLabel: 'Recuperación restaurada.'
      });
      setRecoveryPrompt(null);
      await refreshRecentProjects();
      setNotice('Recuperación restaurada.');
    } catch (error) {
      setNotice(error.message || 'No se pudo restaurar la recuperación.');
    }
  }

  async function discardRecoveryPrompt() {
    if (!recoveryPrompt) return;
    try {
      if (desktopApi?.discardRecoverySnapshot) {
        await desktopApi.discardRecoverySnapshot({ projectPath: recoveryPrompt.projectPath });
      }

      if (recoveryPrompt.source === 'open-file' && recoveryPrompt.openFilePayload && recoveryPrompt.openFilePath) {
        await applyProjectPayload(recoveryPrompt.openFilePayload, recoveryPrompt.openFilePath, {
          fromRecovery: false,
          sourceLabel: `Proyecto aplicado desde archivo: ${recoveryPrompt.openFilePath}`
        });
      }

      setRecoveryPrompt(null);
      await refreshRecentProjects();
      setNotice('Recuperación descartada.');
    } catch (error) {
      setNotice(error.message || 'No se pudo descartar la recuperación.');
    }
  }

  function rebuildProjectDraftWithAssetInstances(nextInstances, markDirty = true) {
    setAssetSceneInstances(nextInstances);
    if (!snapshot) return null;
    const nextDraft = buildProjectDraftFromSnapshot(snapshot, {
      assetInstances: nextInstances
    });
    if (nextDraft) {
      setCurrentProjectDraft(nextDraft);
      if (markDirty) {
        setProjectDirty(true);
      }
    }
    return nextDraft || null;
  }

  const {
    createAssetDraftFromSelection,
    saveAssetDraft,
    regenerateAssetDraftThumbnail,
    saveAssetMetadataEdits,
    duplicateAssetVariant,
    refreshAssetThumbnail,
    deleteAssetFromLibrary,
    exportAssetFromLibrary,
    importAssetIntoLibrary,
    insertAssetIntoScene,
    insertAssetIntoSceneAndFocus,
    removeAssetInstance
  } = useAssetActions({
    desktopApi,
    snapshot,
    getSelectedObjectInfo,
    getLayerByKey: (layerKey) => (snapshot?.layers || []).find((item) => item.key === layerKey) || null,
    captureEnginePng,
    assetThumbnailWidth: ASSET_THUMBNAIL_WIDTH,
    assetThumbnailHeight: ASSET_THUMBNAIL_HEIGHT,
    selectedAssetId,
    assetEditorDisplayName,
    assetEditorClinicalName,
    assetEditorCategory,
    assetEditorTags,
    assetSceneInstances,
    refreshAssetLibrary,
    setSelectedAssetId,
    rebuildProjectDraftWithAssetInstances,
    hydrateSceneInstancesInViewport,
    runCommand,
    onNotice: (message) => publishAssetNotice(message)
  });

  function focusAssetSearchQuick() {
    setActiveTab('assets');
    window.setTimeout(() => {
      const input = document.getElementById('asset-search');
      if (input && typeof input.focus === 'function') {
        input.focus();
      }
    }, 40);
      setNotice('Biblioteca de moléculas lista para búsqueda.');
  }

  function openAssetsPanelQuick() {
    setActiveTab('assets');
    focusAssetSearchQuick();
  }

  function openExportPanelQuick() {
    setActiveTab('export');
    window.setTimeout(() => {
      const select = document.getElementById('export-preset');
      if (select && typeof select.focus === 'function') {
        select.focus();
      }
    }, 40);
      setNotice('Panel de exportación listo.');
  }

  async function insertSelectedAssetQuick() {
    const selected = selectedAssetId
      ? assetLibrary.find((asset) => asset.assetId === selectedAssetId) || null
      : null;
    if (!selected) {
      setNotice('Selecciona una molécula de la biblioteca para insertarla.');
      return;
    }
    await insertAssetIntoScene(selected);
  }

  function toggleLeftPanelQuick() {
    setFocusMode((prev) => !prev);
  }

  function toggleRightPanelQuick() {
    setRightPanelVisible((prev) => !prev);
  }

  function toggleStatusBarQuick() {
    setStatusBarVisible((prev) => !prev);
  }

  function openHelpDialog(mode) {
    const nextMode = String(mode || '').trim();
    if (!nextMode) return;
    if (nextMode === 'manual') {
      setManualDownloadStatus('');
    }
    setHelpDialogMode(nextMode);
  }

  function closeHelpDialog() {
    setHelpDialogMode('');
  }

  function openOnboardingDialog() {
    setOnboardingVisible(true);
  }

  function closeOnboardingDialog(options = {}) {
    if (options?.dismissPermanently) {
      setOnboardingDismissed(true);
    }
    setOnboardingVisible(false);
  }

  async function downloadUserManual(format = 'md') {
    const normalizedFormat = String(format || 'md').toLowerCase() === 'html' ? 'html' : 'md';
    setManualDownloadBusy(true);
    try {
      if (desktopApi?.saveUserManualFile) {
        const saved = await desktopApi.saveUserManualFile({
          markdown: userManualMarkdown,
          format: normalizedFormat,
          defaultName: 'manual-usuario-sinapsis-3d',
          title: 'Manual de uso - Sinapsis 3D'
        });
        if (saved?.canceled) {
          setManualDownloadStatus('Guardado del manual cancelado.');
          return;
        }
        const filePath = String(saved?.filePath || '').trim();
        const message = filePath
          ? `Manual guardado en: ${filePath}`
          : 'Manual guardado correctamente.';
        setManualDownloadStatus(message);
        setNotice(message);
        return;
      }

      const content = normalizedFormat === 'html'
        ? buildManualHtmlForBrowser(userManualMarkdown)
        : userManualMarkdown;
      const mime = normalizedFormat === 'html'
        ? 'text/html;charset=utf-8'
        : 'text/markdown;charset=utf-8';
      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = normalizedFormat === 'html' ? 'manual-usuario-sinapsis-3d.html' : 'manual-usuario-sinapsis-3d.md';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setManualDownloadStatus('Manual descargado correctamente.');
    } catch (error) {
      const message = error?.message || 'No se pudo guardar el manual.';
      setManualDownloadStatus(message);
      setNotice(message);
    } finally {
      setManualDownloadBusy(false);
    }
  }

  function triggerShellAction(action) {
    Promise.resolve(handleDesktopMenuAction(action))
      .catch((error) => setNotice(error?.message || 'No se pudo ejecutar la acción solicitada.'));
  }

  async function handleDesktopMenuAction(action) {
    const normalized = String(action || '').trim();
    if (!normalized) return;

    if (normalized === 'file:new-project') {
      await createNewProject();
      return;
    }
    if (normalized === 'file:open-project') {
      await openCompositionFromFile();
      return;
    }
    if (normalized === 'file:save-project') {
      await saveCurrentProjectQuick();
      return;
    }
    if (normalized === 'file:save-project-as') {
      await saveCurrentProjectAs();
      return;
    }
    if (normalized === 'file:open-demo') {
      await openDidacticDemo();
      return;
    }
    if (normalized === 'file:export-png') {
      await exportSceneAsPng(false);
      return;
    }
    if (normalized === 'file:export-png-transparent') {
      await exportSceneAsPng(true);
      return;
    }
    if (normalized === 'file:exit') {
      window.close();
      return;
    }
    if (normalized === 'edit:duplicate-selection') {
      await duplicateSelectedObjectQuick();
      return;
    }
    if (normalized === 'edit:undo') {
      await handleUndo();
      return;
    }
    if (normalized === 'edit:redo') {
      await handleRedo();
      return;
    }
    if (normalized === 'edit:reset-instance') {
      await resetCurrentTargetOffset();
      return;
    }
    if (normalized === 'edit:toggle-freeze-selection') {
      await toggleSelectedObjectLockQuick();
      return;
    }
    if (normalized === 'edit:find-asset') {
      focusAssetSearchQuick();
      return;
    }
    if (normalized === 'view:center-selection') {
      await focusSelectedObjectQuick();
      return;
    }
    if (normalized === 'view:frame-selection') {
      await frameSelectedObjectQuick();
      return;
    }
    if (normalized === 'view:toggle-left-panel') {
      toggleLeftPanelQuick();
      return;
    }
    if (normalized === 'view:toggle-right-panel') {
      toggleRightPanelQuick();
      return;
    }
    if (normalized === 'view:toggle-status-bar') {
      toggleStatusBarQuick();
      return;
    }
    if (normalized === 'view:toggle-quick-help') {
      setHelpMinimized((prev) => !prev);
      return;
    }
    if (normalized === 'insert:open-assets-panel') {
      openAssetsPanelQuick();
      return;
    }
    if (normalized === 'insert:insert-selected-asset') {
      await insertSelectedAssetQuick();
      return;
    }
    if (normalized === 'tools:move') {
      await activateObjectDragQuick();
      return;
    }
    if (normalized === 'tools:rotate') {
      await activateRotateQuick();
      return;
    }
    if (normalized === 'tools:toggle-snap') {
      await applyPrecisionSettingsUpdate({ snapEnabled: !precisionSettings.snapEnabled });
      return;
    }
    if (normalized === 'help:quick') {
      openHelpDialog('quick');
      return;
    }
    if (normalized === 'help:manual') {
      openHelpDialog('manual');
      return;
    }
    if (normalized === 'help:onboarding') {
      openOnboardingDialog();
      return;
    }
    if (normalized === 'help:open-demo') {
      await openDidacticDemo();
      return;
    }
    if (normalized === 'help:download-manual') {
      await downloadUserManual('md');
      return;
    }
    if (normalized === 'help:shortcuts') {
      openHelpDialog('shortcuts');
      return;
    }
    if (normalized === 'help:about') {
      openHelpDialog('about');
    }
  }

  async function applyPreset(presetId, label) {
    if (!snapshot) return;
    const composition = buildPresetComposition(snapshot, presetId);
    await runCommand('applyComposition', composition, `Preset aplicado: ${label}`, { trackHistory: true });
  }

  async function invertLayerVisibility() {
    if (!snapshot) return;
    const composition = snapshotToComposition(snapshot);
    (snapshot.layers || []).forEach((layer) => {
      composition.layerVisibility[layer.key] = !layer.visible;
    });
    await runCommand('applyComposition', composition, 'Visibilidad invertida.', { trackHistory: true });
  }

  function toggleCategory(category) {
    setExpandedCategories((prev) => ({
      ...prev,
      [category]: !prev[category]
    }));
  }

  function getLayerOffsetFromSnapshot(key) {
    const layer = (snapshot?.layers || []).find((item) => item.key === key);
    return {
      x: Number(layer?.offset?.x || 0),
      y: Number(layer?.offset?.y || 0),
      z: Number(layer?.offset?.z || 0)
    };
  }

  function getSelectedObjectInfo() {
    const selected = snapshot?.selectedObject;
    if (!selected || !selected.id) {
      return null;
    }
    return selected;
  }

  function requireSelectedObject(actionLabel = 'usar esta acción') {
    const selected = getSelectedObjectInfo();
    if (!selected?.id) {
      setNotice(`No hay molécula seleccionada para ${actionLabel}.`);
      return null;
    }
    return selected;
  }

  function requireEditableSelectedObject(actionLabel = 'editarla') {
    const selected = requireSelectedObject(actionLabel);
    if (!selected) return null;
    if (selected.locked) {
      setNotice(`La molécula seleccionada está bloqueada (Freeze). Desbloquéala para ${actionLabel}.`);
      return null;
    }
    return selected;
  }

  async function setCurrentOffset(nextOffset) {
    const selectedObject = getSelectedObjectInfo();
    if (dragModeScope === 'object' && selectedObject?.id) {
      await runCommand('setObjectOffset', {
        id: selectedObject.id,
        offset: nextOffset
      }, '', { trackHistory: true });
      return;
    }

    if (!positionLayerKey) return;
    await runCommand('setLayerOffset', {
      key: positionLayerKey,
      offset: nextOffset
    }, '', { trackHistory: true });
  }

  async function setCurrentRotation(nextRotation) {
    const selectedObject = requireEditableSelectedObject('rotarla');
    if (!selectedObject?.id) return;
    await runCommand('setObjectRotation', {
      id: selectedObject.id,
      rotation: nextRotation
    }, '', { trackHistory: true });
  }

  async function setCurrentScale(nextScale) {
    const selectedObject = requireEditableSelectedObject('escalarla');
    if (!selectedObject?.id) return;
    await runCommand('setObjectScale', {
      id: selectedObject.id,
      scale: nextScale
    }, '', { trackHistory: true });
  }

  async function setSelectedObjectOffset(nextOffset) {
    const selectedObject = requireEditableSelectedObject('moverla');
    if (!selectedObject?.id) return;
    await runCommand('setObjectOffset', {
      id: selectedObject.id,
      offset: nextOffset
    }, '', { trackHistory: true });
  }

  async function changeSelectedObjectAxis(axis, value) {
    const selectedObject = requireEditableSelectedObject('moverla');
    if (!selectedObject?.id) return;
    const next = {
      x: Number(selectedObject?.offset?.x || 0),
      y: Number(selectedObject?.offset?.y || 0),
      z: Number(selectedObject?.offset?.z || 0),
      [axis]: Number(value)
    };
    await setSelectedObjectOffset(next);
  }

  async function changeSelectedObjectRotationAxis(axis, value) {
    const selectedObject = requireEditableSelectedObject('rotarla');
    if (!selectedObject?.id) return;
    const next = {
      x: Number(selectedObject?.rotation?.x || 0),
      y: Number(selectedObject?.rotation?.y || 0),
      z: Number(selectedObject?.rotation?.z || 0),
      [axis]: toRadians(Number(value))
    };
    await setCurrentRotation(next);
  }

  async function changeSelectedObjectScaleAxis(axis, value) {
    const selectedObject = requireEditableSelectedObject('escalarla');
    if (!selectedObject?.id) return;
    const next = {
      x: Number(selectedObject?.scale?.x || 1),
      y: Number(selectedObject?.scale?.y || 1),
      z: Number(selectedObject?.scale?.z || 1),
      [axis]: Number(value)
    };
    await setCurrentScale(next);
  }

  async function applyPrecisionSettingsUpdate(patch = {}) {
    const next = normalizePrecisionSettings({
      ...precisionSettings,
      ...patch,
      axisLocks: {
        ...precisionSettings.axisLocks,
        ...(patch.axisLocks || {})
      }
    });
    setPrecisionSettings(next);
    await runCommand('setTransformPrecision', next, '', {
      trackHistory: false,
      markProjectDirty: false
    });
  }

  async function changeCurrentAxis(axis, value) {
    const selectedObject = getSelectedObjectInfo();
    const current = dragModeScope === 'object' && selectedObject
      ? {
        x: Number(selectedObject?.offset?.x || 0),
        y: Number(selectedObject?.offset?.y || 0),
        z: Number(selectedObject?.offset?.z || 0)
      }
      : getLayerOffsetFromSnapshot(positionLayerKey);
    const next = { ...current, [axis]: Number(value) };
    await setCurrentOffset(next);
  }

  async function nudgeCurrentTarget(delta) {
    const selectedObject = getSelectedObjectInfo();
    if (dragModeScope === 'object' && selectedObject?.id) {
      await runCommand('nudgeObjectOffset', {
        id: selectedObject.id,
        delta
      }, '', { trackHistory: true });
      return;
    }

    if (!positionLayerKey) return;
    await runCommand('nudgeLayerOffset', {
      key: positionLayerKey,
      delta
    }, '', { trackHistory: true });
  }

  async function changeCurrentRotationAxis(axis, valueInDegrees) {
    const selectedObject = requireEditableSelectedObject('rotarla');
    if (!selectedObject?.id) return;
    const current = {
      x: Number(selectedObject?.rotation?.x || 0),
      y: Number(selectedObject?.rotation?.y || 0),
      z: Number(selectedObject?.rotation?.z || 0)
    };
    const next = { ...current, [axis]: toRadians(valueInDegrees) };
    await setCurrentRotation(next);
  }

  async function changeCurrentScaleAxis(axis, value) {
    const selectedObject = requireEditableSelectedObject('escalarla');
    if (!selectedObject?.id) return;
    const current = {
      x: Number(selectedObject?.scale?.x || 1),
      y: Number(selectedObject?.scale?.y || 1),
      z: Number(selectedObject?.scale?.z || 1)
    };
    const next = {
      ...current,
      [axis]: Number(value)
    };
    await setCurrentScale(next);
  }

  async function nudgeCurrentRotation(deltaInRadians) {
    const selectedObject = requireEditableSelectedObject('rotarla');
    if (!selectedObject?.id) return;
    await runCommand('nudgeObjectRotation', {
      id: selectedObject.id,
      delta: deltaInRadians
    }, '', { trackHistory: true });
  }

  async function resetSelectedObjectTransform() {
    const selectedObject = getSelectedObjectInfo();
    if (!selectedObject?.id) {
      setNotice('No hay molécula seleccionada para reiniciar.');
      return false;
    }
    const selectedAssetId = String(selectedObject?.assetId || '').trim();
    if (selectedAssetId && !selectedAssetId.startsWith('legacy:')) {
      const asset = await resolveAssetById(selectedAssetId);
      if (asset?.defaultTransform) {
        await runCommand('setObjectTransform', {
          id: selectedObject.id,
          transform: {
            position: {
              x: Number(asset?.defaultTransform?.position?.x || 0),
              y: Number(asset?.defaultTransform?.position?.y || 0),
              z: Number(asset?.defaultTransform?.position?.z || 0)
            },
            rotation: {
              x: Number(asset?.defaultTransform?.rotation?.x || 0),
              y: Number(asset?.defaultTransform?.rotation?.y || 0),
              z: Number(asset?.defaultTransform?.rotation?.z || 0)
            },
            scale: {
              x: Number(asset?.defaultTransform?.scale?.x || 1),
              y: Number(asset?.defaultTransform?.scale?.y || 1),
              z: Number(asset?.defaultTransform?.scale?.z || 1)
            }
          }
      }, 'Molécula reiniciada al transform por defecto de la biblioteca.', { trackHistory: true });
        return true;
      }
    }
      await runCommand('resetObjectTransform', { id: selectedObject.id }, 'Molécula reiniciada.', { trackHistory: true });
    return true;
  }

  async function resetCurrentTargetOffset() {
    const selectedObject = getSelectedObjectInfo();
    if (dragModeScope === 'object' && selectedObject?.id) {
      await resetSelectedObjectTransform();
      return;
    }

    if (!positionLayerKey) return;
      await runCommand('resetLayerOffset', { key: positionLayerKey }, 'Posición reiniciada.', { trackHistory: true });
  }

  async function resetAllOffsets() {
    if (dragModeScope === 'object') {
      await runCommand('resetAllObjectOffsets', {}, '', { trackHistory: true });
      await runCommand('resetAllObjectRotations', {}, 'Se reiniciaron todas las moléculas movidas.', { trackHistory: true });
      await runCommand('resetAllObjectScales', {}, '', { trackHistory: true });
      return;
    }

    await runCommand('resetAllLayerOffsets', {}, 'Todas las posiciones fueron reiniciadas.', { trackHistory: true });
  }

  async function toggleDragMode() {
    const enabled = !dragModeEnabled;
    const result = await runCommand('setDragMode', {
      enabled,
      mode: dragModeScope,
      key: enabled && dragModeScope === 'layer' ? positionLayerKey : null
    }, enabled ? 'Arrastre en escena activado.' : 'Arrastre en escena desactivado.', { trackHistory: false });

    if (result?.dragMode) {
      setDragModeEnabled(Boolean(result.dragMode.enabled));
      if (result.dragMode.enabled && dragModeScope === 'object') {
        setViewerTool('move');
      }
      if (!result.dragMode.enabled) {
        setViewerTool('none');
      }
    }
  }

  async function activateObjectDragQuick() {
    if (!isReady) return;
    const hasLockedXY = Boolean(precisionSettings?.axisLocks?.x) || Boolean(precisionSettings?.axisLocks?.y);
    if (hasLockedXY) {
      await applyPrecisionSettingsUpdate({
        axisLocks: {
          x: false,
          y: false
        }
      });
      setNotice('Se desbloquearon X/Y para permitir mover moléculas en el plano.');
    }
    const result = await runCommand(
      'setDragMode',
      {
        enabled: true,
        mode: 'object',
        key: null
      },
      'Movimiento individual activado.',
      { trackHistory: false }
    );

    if (result?.dragMode) {
      setDragModeScope('object');
      setDragModeEnabled(Boolean(result.dragMode.enabled));
      setViewerTool('move');
    }
  }

  async function activateRotateQuick() {
    await activateObjectDragQuick();
    setViewerTool('rotate');
      setNotice('Rotación lista: clic derecho + arrastrar.');
  }

  async function disableDragQuick() {
    if (!isReady) return;
    const result = await runCommand(
      'setDragMode',
      {
        enabled: false,
        mode: dragModeScope,
        key: null
      },
      'Movimiento en escena desactivado.',
      { trackHistory: false }
    );

    if (result?.dragMode) {
      setDragModeEnabled(Boolean(result.dragMode.enabled));
      setViewerTool('none');
    }
  }

  async function clearObjectSelectionQuick() {
    if (!isReady) return;
      await runCommand('clearObjectSelection', {}, 'Selección de molécula limpiada.', { trackHistory: false });
  }

  async function focusSelectedObjectQuick() {
    if (!isReady) return;
    await runCommand('focusSelectedObject', {}, '', { trackHistory: false });
  }

  async function frameSelectedObjectQuick() {
    if (!isReady) return;
    await runCommand('frameSelectedObject', {}, '', { trackHistory: false });
  }

  async function duplicateSelectedObjectQuick() {
    if (!isReady) return;
      await runCommand('duplicateSelectedObject', {}, 'Molécula duplicada.', { trackHistory: false, markProjectDirty: true });
  }

  async function toggleSelectedObjectLockQuick() {
    const selectedObject = requireSelectedObject('bloquear o desbloquear');
    if (!selectedObject?.id) return;
    await runCommand('setObjectLocked', {
      id: selectedObject.id,
      locked: !selectedObject?.locked
      }, selectedObject?.locked ? 'Molécula desbloqueada.' : 'Molécula bloqueada.', { trackHistory: false, markProjectDirty: true });
  }

  async function toggleSelectedObjectVisibilityQuick() {
    const selectedObject = requireSelectedObject('mostrar u ocultar');
    if (!selectedObject?.id) return;
    await runCommand('setObjectVisible', {
      id: selectedObject.id,
      visible: selectedObject?.visible === false
      }, selectedObject?.visible === false ? 'Molécula visible.' : 'Molécula oculta.', { trackHistory: false, markProjectDirty: true });
  }

  async function saveSelectedObjectLabelQuick() {
    const selectedObject = getSelectedObjectInfo();
    const nextLabel = inspectorLabelDraft.trim();
    if (!selectedObject?.id) {
      setNotice('No hay selección activa para renombrar.');
      return;
    }
    if (!nextLabel) {
      setNotice('El nombre no puede estar vacío.');
      return;
    }
    const assetId = String(selectedObject?.assetId || '').trim();
    if (!assetId || assetId.startsWith('legacy:')) {
      setNotice('El nombre editable aplica a moléculas guardadas en biblioteca.');
      return;
    }
    if (!desktopApi?.updateAssetLibraryEntry) {
      setNotice('No se pudo acceder a la biblioteca de moléculas.');
      return;
    }

    const asset = await resolveAssetById(assetId);
    if (!asset) {
      setNotice(`No se encontró la molécula ${assetId} en la biblioteca.`);
      return;
    }

    try {
      const result = await desktopApi.updateAssetLibraryEntry({
        assetId,
        patch: {
          meta: {
            displayName: nextLabel,
            clinicalName: asset?.meta?.clinicalName || nextLabel,
            category: asset?.meta?.category || 'other',
            tags: normalizeAssetTags(asset?.meta?.tags || [])
          }
        }
      });
      if (!result?.ok) {
        throw new Error('No se pudo actualizar el nombre en la biblioteca.');
      }
      await refreshAssetLibrary({ includeThumbnailDataUrl: false });
      const sceneInstances = Array.isArray(currentProjectDraft?.scene?.instances)
        ? currentProjectDraft.scene.instances
        : assetSceneInstances;
      await hydrateSceneInstancesInViewport(sceneInstances, {
        selectedInstanceId: selectedObject.id
      });
      setNotice('Nombre de molécula actualizado en la biblioteca.');
    } catch (error) {
      setNotice(error?.message || 'No se pudo guardar el nombre en la biblioteca.');
    }
  }

  async function isolateSelectedObjectQuick() {
    const selectedObject = requireSelectedObject('aislarla');
    if (!selectedObject?.id) return;
    await runCommand('isolateSelectedObject', {}, 'Aislamiento activado.', { trackHistory: false, markProjectDirty: true });
  }

  async function hideNonSelectedQuick() {
    const selectedObject = requireSelectedObject('ocultar las demas');
    if (!selectedObject?.id) return;
      await runCommand('hideNonSelectedObjects', {}, 'Objetos no seleccionados ocultos.', { trackHistory: false, markProjectDirty: true });
  }

  async function restoreIsolationQuick() {
    await runCommand('restoreIsolation', {}, 'Visibilidad restaurada.', { trackHistory: false, markProjectDirty: true });
  }

  async function syncDidacticClips(nextClips, options = {}) {
    const normalized = (Array.isArray(nextClips) ? nextClips : [])
      .map((clip) => createAnimationClipDefinition(clip));
    didacticSignatureRef.current = normalized.map((clip) => `${clip.clipId}:${Array.isArray(clip.steps) ? clip.steps.length : 0}`).join('|');
    setDidacticClips(normalized);
    if (!normalized.length) {
      setDidacticClipId('');
      return;
    }
    const preferredId = options.clipId || normalized[0].clipId;
    setDidacticClipId(preferredId);
    await runCommand('setDidacticClips', {
      clips: normalized,
      activeClipId: preferredId
    }, '', { trackHistory: false, markProjectDirty: false });
  }

  async function playDidacticClip() {
    if (!didacticClipId) return;
    await runCommand('playClip', { clipId: didacticClipId }, 'Reproduciendo clip didactico.', {
      trackHistory: false,
      markProjectDirty: false
    });
  }

  async function pauseDidacticClip() {
    await runCommand('pauseClip', {}, 'Clip en pausa.', {
      trackHistory: false,
      markProjectDirty: false
    });
  }

  async function stopDidacticClip() {
    await runCommand('stopClip', {}, 'Clip detenido.', {
      trackHistory: false,
      markProjectDirty: false
    });
  }

  async function goToDidacticStep(stepIndex) {
    if (!didacticClipId) return;
    await runCommand('goToStep', { clipId: didacticClipId, stepIndex }, '', {
      trackHistory: false,
      markProjectDirty: false
    });
  }

  async function scrubDidacticTimeline(timeMs) {
    if (!didacticClipId) return;
    await runCommand('scrubTimeline', { clipId: didacticClipId, timeMs }, '', {
      trackHistory: false,
      markProjectDirty: false
    });
  }

  async function selectDidacticClip(nextClipId) {
    setDidacticClipId(nextClipId);
    if (!nextClipId) return;
    await runCommand('setActiveClip', {
      clipId: nextClipId
    }, '', {
      trackHistory: false,
      markProjectDirty: false
    });
  }

  function toggleFocusMode() {
    setFocusMode((prev) => !prev);
  }

  async function applyPromptComposition() {
    if (!snapshot) {
      setNotice('Aún no hay datos del visor.');
      return;
    }

    if (!compositionPrompt.trim()) {
      setNotice('Escribe una descripción corta de lo que quieres mostrar.');
      return;
    }

    const interpretation = buildCompositionFromPrompt(snapshot, compositionPrompt);
    setPromptSummary(interpretation.summary);

    if (!interpretation.hasActions) {
      setNotice('No logré interpretar cambios concretos.');
      return;
    }

      await runCommand('applyComposition', interpretation.composition, 'Descripción aplicada.', { trackHistory: true });
  }

  function onLayerDragStart(event, key) {
    event.dataTransfer.setData('text/sinapsis-layer-key', key);
    event.dataTransfer.effectAllowed = 'move';
    setDraggedLayerKey(key);
  }

  function readDraggedLayerKey(event) {
    return event.dataTransfer.getData('text/sinapsis-layer-key') || draggedLayerKey;
  }

  function allowLayerDrop(event) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }

  async function dropLayerTo(event, visible) {
    event.preventDefault();
    const key = readDraggedLayerKey(event);
    setDraggedLayerKey('');
    if (!key) return;

    const targetLayer = (snapshot?.layers || []).find((layer) => layer.key === key);
    if (!targetLayer || targetLayer.visible === visible) return;

    await runCommand('setLayerVisibility', { key, visible }, '', { trackHistory: true });
  }

  const isReady = Boolean(snapshot);
  const layers = snapshot?.layers || [];
  const visibleLayers = layers.filter((layer) => layer.visible).length;
  const allVisible = layers.length > 0 && visibleLayers === layers.length;
  const hiddenLayers = layers.length - visibleLayers;
  const normalizedSearch = normalizeText(searchLayerText.trim());
  const categoryOrder = Object.keys(CATEGORY_LABELS);

  const filteredByMode = layers.filter((layer) => {
    if (layerVisibilityFilter === 'visible' && !layer.visible) return false;
    if (layerVisibilityFilter === 'hidden' && layer.visible) return false;
    if (categoryFilter !== 'all' && (layer.category || 'other') !== categoryFilter) return false;
    return true;
  });

  const filteredLayers = normalizedSearch
    ? filteredByMode.filter((layer) => normalizedLayerSearchText(layer).includes(normalizedSearch))
    : filteredByMode;

  const groupedLayers = {};
  filteredLayers.forEach((layer) => {
    const category = layer.category || 'other';
    if (!groupedLayers[category]) groupedLayers[category] = [];
    groupedLayers[category].push(layer);
  });

  const categoryCounts = {};
  layers.forEach((layer) => {
    const category = layer.category || 'other';
    categoryCounts[category] = (categoryCounts[category] || 0) + 1;
  });

  const visibleCounts = {};
  layers.forEach((layer) => {
    const category = layer.category || 'other';
    if (layer.visible) {
      visibleCounts[category] = (visibleCounts[category] || 0) + 1;
    }
  });

  const dynamicCategories = Object.keys(categoryCounts).filter((category) => !categoryOrder.includes(category)).sort();
  const completeCategoryOrder = [...categoryOrder, ...dynamicCategories];
  const searchableLayers = layers.filter((layer) => layer.searchable !== false);
  const normalizedLibrarySearch = normalizeText(librarySearchText.trim());
  const libraryCategoryCounts = {};
  searchableLayers.forEach((layer) => {
    const category = layer.category || 'other';
    libraryCategoryCounts[category] = (libraryCategoryCounts[category] || 0) + 1;
  });
  const libraryCategoryOrder = completeCategoryOrder.filter((category) => (libraryCategoryCounts[category] || 0) > 0);
  const libraryFilteredLayers = searchableLayers.filter((layer) => {
    if (libraryVisibilityFilter === 'visible' && !layer.visible) return false;
    if (libraryVisibilityFilter === 'hidden' && layer.visible) return false;
    if (libraryCategoryFilter !== 'all' && (layer.category || 'other') !== libraryCategoryFilter) return false;
    if (normalizedLibrarySearch && !normalizedLayerSearchText(layer).includes(normalizedLibrarySearch)) return false;
    return true;
  });

  const sortedByLabel = [...layers].sort((left, right) => left.label.localeCompare(right.label, 'es'));
  const visibleLayerCards = sortedByLabel.filter((layer) => layer.visible);
  const hiddenLayerCards = sortedByLabel.filter((layer) => !layer.visible);

  const sortedCompositions = Object.entries(savedCompositions).sort((a, b) => a[0].localeCompare(b[0], 'es'));
  const activeDidacticClip = findClipById(didacticClips, didacticClipId) || didacticClips[0] || null;
  const didacticSteps = Array.isArray(activeDidacticClip?.steps) ? activeDidacticClip.steps : [];
  const didacticStepIndex = Math.min(
    Math.max(Number(didacticPlayback?.currentStepIndex || 0), 0),
    Math.max(didacticSteps.length - 1, 0)
  );
  const didacticDurationMs = Number(activeDidacticClip?.durationMs || 0);
  const didacticTimeMs = Math.min(
    Math.max(Number(didacticPlayback?.currentTimeMs || 0), 0),
    Math.max(didacticDurationMs, 0)
  );
  const canUndo = historyIndex > 0;
  const canRedo = historyIndex >= 0 && historyIndex < history.length - 1;
  const activePositionLayer = layers.find((layer) => layer.key === positionLayerKey) || null;
  const selectedObject = snapshot?.selectedObject || null;
  const movedObjectIds = new Set([
    ...Object.keys(snapshot?.objectOffsets || {}),
    ...Object.keys(snapshot?.objectRotations || {}),
    ...Object.keys(snapshot?.objectScales || {})
  ]);
  const movedObjectsCount = movedObjectIds.size;
  const activeLayerOffset = activePositionLayer?.offset || { x: 0, y: 0, z: 0 };
  const activeTargetOffset = dragModeScope === 'object' && selectedObject?.id
    ? {
      x: Number(selectedObject?.offset?.x || 0),
      y: Number(selectedObject?.offset?.y || 0),
      z: Number(selectedObject?.offset?.z || 0)
    }
    : activeLayerOffset;
  const activeTargetRotation = dragModeScope === 'object' && selectedObject?.id
    ? {
      x: Number(selectedObject?.rotation?.x || 0),
      y: Number(selectedObject?.rotation?.y || 0),
      z: Number(selectedObject?.rotation?.z || 0)
    }
    : { x: 0, y: 0, z: 0 };
  const canEditCurrentTarget = dragModeScope === 'object'
    ? Boolean(isReady && selectedObject?.id && !selectedObject?.locked)
    : Boolean(isReady && positionLayerKey);
  const dragModeStateText = dragModeEnabled
    ? (dragModeScope === 'object' ? 'Individual' : 'Por capa')
    : 'Desactivado';
  const selectedObjectText = selectedObject?.label
    ? `${selectedObject.label}${selectedObject?.locked ? ' (bloqueada)' : ''}`
    : 'Ninguna';
  const canEditSelectedName = Boolean(
    selectedObject?.id
    && selectedObject?.assetId
    && !String(selectedObject.assetId).startsWith('legacy:')
  );
  const selectedObjectAssetId = String(selectedObject?.assetId || '').trim();
  const selectedAssetForInspector = (
    selectedObjectAssetId
    && !selectedObjectAssetId.startsWith('legacy:')
  )
    ? (assetLibrary.find((asset) => asset.assetId === selectedObjectAssetId) || null)
    : null;
  const selectedAssetHealth = selectedObjectAssetId && !selectedObjectAssetId.startsWith('legacy:')
    ? (
      selectedAssetForInspector?.assetHealth
      || (assetSceneIssueByAssetId[selectedObjectAssetId]
        ? { status: 'degraded', issues: [assetSceneIssueByAssetId[selectedObjectAssetId]] }
        : { status: 'ok', issues: [] })
    )
    : null;
  const selectedObjectTypeText = selectedObject?.assetId
    ? (String(selectedObject.assetId).startsWith('legacy:') ? 'Molécula base' : 'Molécula de biblioteca')
    : (selectedObject?.layerLabel ? `Molécula / ${selectedObject.layerLabel}` : 'Sin selección');
  const activeModeText = viewerTool === 'rotate'
    ? 'Rotar'
    : (viewerTool === 'move' ? 'Mover' : 'Sin modo');
  const autosaveText = autosaveState.lastSavedAt
    ? `Autosave ${new Date(autosaveState.lastSavedAt).toLocaleTimeString('es-CO')}`
    : 'Autosave sin snapshot';
  const projectPathText = currentProjectPath || 'Proyecto sin ruta';
  const projectNameText = String(currentProjectMeta?.name || '').trim() || getPathTail(currentProjectPath) || 'Proyecto sin nombre';
  const saveStateText = projectDirty ? 'Cambios pendientes' : 'Guardado';
  const primaryWarning = recoveryPrompt
    ? 'Recuperación pendiente: restaura o descarta.'
    : (engineIssue || sceneWarnings[0] || assetLibraryWarnings[0] || (demoSession?.message || ''));
  const warningStatusText = primaryWarning.length > 110 ? `${primaryWarning.slice(0, 107)}...` : primaryWarning;
  const isProjectTab = activeTab === 'project' || activeTab === 'export';
  const isSceneTab = activeTab === 'scene' || activeTab === 'layers';
  const isLibraryTab = activeTab === 'assets';
  const assetPanelState = {
    isReady,
    selectedObjectId: selectedObject?.id,
    assetFeedback,
    assetLibraryWarnings,
    assetSearchText,
    setAssetSearchText,
    assetCategoryFilter,
    setAssetCategoryFilter,
    assetCategoryOptions,
    filteredAssets
  };
  const assetPanelEditor = {
    selectedAsset,
    setSelectedAssetId,
    assetEditorDisplayName,
    setAssetEditorDisplayName,
    assetEditorClinicalName,
    setAssetEditorClinicalName,
    assetEditorCategory,
    setAssetEditorCategory,
    assetEditorTags,
    setAssetEditorTags
  };
  const assetPanelSceneState = {
    assetSceneInstances,
    assetSceneIssueMap,
    selectedAssetSceneIssue: selectedAssetId ? assetSceneIssueByAssetId[selectedAssetId] || '' : ''
  };
  const assetPanelActions = {
    onCreateAssetDraftFromSelection: createAssetDraftFromSelection,
    onSaveAssetDraft: saveAssetDraft,
    onRegenerateAssetDraftThumbnail: regenerateAssetDraftThumbnail,
    onRefreshLibrary: refreshAssetLibrary,
    onRunAssetSearch: runAssetSearch,
    onImportAsset: importAssetIntoLibrary,
    onInsertAsset: insertAssetIntoScene,
    onInsertAssetAndFocus: insertAssetIntoSceneAndFocus,
    onExportAsset: exportAssetFromLibrary,
    onEditMetadata: saveAssetMetadataEdits,
    onDuplicateAsset: duplicateAssetVariant,
    onRefreshThumbnail: refreshAssetThumbnail,
    onDeleteAsset: deleteAssetFromLibrary,
    onRemoveAssetInstance: removeAssetInstance
  };
  const inspectorUi = {
    rightPanelVisible,
    setRightPanelVisible,
    isReady,
    helpMinimized,
    setHelpMinimized,
    inspectorLabelDraft,
    setInspectorLabelDraft
  };
  const inspectorSelection = {
    selectedObject,
    selectedObjectTypeText,
    selectedAssetHealth,
    canEditSelectedName,
    isolationActive: Boolean(snapshot?.precision?.isolationActive)
  };
  const inspectorPrecision = {
    precisionSettings,
    applyPrecisionSettingsUpdate,
    toDegrees
  };
  const inspectorActions = {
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
  };

  useEffect(() => {
    setInspectorLabelDraft(selectedObject?.label || '');
  }, [selectedObject?.id, selectedObject?.label]);

  useEffect(() => {
    if (categoryFilter === 'all') return;
    const stillExists = layers.some((layer) => (layer.category || 'other') === categoryFilter);
    if (!stillExists) {
      setCategoryFilter('all');
    }
  }, [layers, categoryFilter]);

  useEffect(() => {
    if (libraryCategoryFilter === 'all') return;
    const stillExists = searchableLayers.some((layer) => (layer.category || 'other') === libraryCategoryFilter);
    if (!stillExists) {
      setLibraryCategoryFilter('all');
    }
  }, [searchableLayers, libraryCategoryFilter]);

  useEffect(() => {
    if (!didacticClips.length) {
      if (didacticClipId) {
        setDidacticClipId('');
      }
      return;
    }
    if (!didacticClipId || !didacticClips.some((clip) => clip.clipId === didacticClipId)) {
      setDidacticClipId(didacticClips[0].clipId);
    }
  }, [didacticClips, didacticClipId]);

  if (!legacyUrl) {
    return (
      <main className="fallback">
        <h1>Sinapsis 3D</h1>
        <p>No se encontró la URL del motor legado.</p>
      </main>
    );
  }

  return (
    <main className={`app-shell ${focusMode ? 'focus-mode' : ''}`}>
      <section className="desktop-toolbar" aria-label="Acciones rápidas">
        <button type="button" className="toolbar-primary" onClick={createNewProject}>Nuevo</button>
        <button type="button" className="toolbar-primary" onClick={openCompositionFromFile}>Abrir</button>
        <button type="button" className="toolbar-primary" onClick={saveCurrentProjectQuick} disabled={!isReady}>Guardar</button>
        <button type="button" className="toolbar-primary" onClick={() => exportSceneAsPng(false)} disabled={!isReady}>Exportar PNG</button>
        <button type="button" className="toolbar-primary" onClick={activateObjectDragQuick} disabled={!isReady}>Mover</button>
        <button type="button" className="toolbar-primary" onClick={activateRotateQuick} disabled={!isReady}>Rotar</button>
        <details className="toolbar-overflow">
          <summary>Más</summary>
          <div className="toolbar-overflow-menu">
            <button type="button" className="toolbar-secondary" onClick={handleUndo} disabled={!canUndo}>Deshacer</button>
            <button type="button" className="toolbar-secondary" onClick={handleRedo} disabled={!canRedo}>Rehacer</button>
            <button type="button" className="toolbar-secondary" onClick={focusSelectedObjectQuick} disabled={!isReady || !selectedObject?.id}>Centrar</button>
            <button type="button" className="toolbar-secondary" onClick={frameSelectedObjectQuick} disabled={!isReady || !selectedObject?.id}>Enfocar</button>
          </div>
        </details>
      </section>

      {(notice || engineIssue || demoSession) ? (
        <section className="app-notice-strip" aria-live="polite">
          {demoSession ? (
            <div className="notice notice-compact demo-session">
              <span>{demoSession.message}</span>
              <div className="notice-actions">
                <button type="button" className="notice-dismiss" onClick={saveCurrentProjectAs} disabled={!isReady}>
                  Guardar como...
                </button>
                <button type="button" className="notice-dismiss" onClick={() => setDemoSession(null)}>
                  Ocultar
                </button>
              </div>
            </div>
          ) : null}
          {engineIssue ? (
            <div className="notice notice-compact engine-issue">
              <span>{engineIssue}</span>
              <div className="notice-actions">
                <button type="button" className="notice-dismiss" onClick={retryLastEngineAction}>
                  Reintentar
                </button>
                <button type="button" className="notice-dismiss" onClick={() => setEngineIssue('')}>
                  Ocultar
                </button>
              </div>
            </div>
          ) : null}
          {notice ? (
            <div className="notice notice-compact">
              <span>{notice}</span>
              <button type="button" className="notice-dismiss" onClick={() => setNotice('')}>
                Cerrar
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className={`sandbox-app ${focusMode ? 'focus-mode' : ''}`}>
        <aside className="sandbox-panel">
          <header className="sandbox-header">
            <h1>Navegación</h1>
            <p className={`status-badge status-${connectionState}`}>
              {connectionState === 'connected' ? 'Visor 3D conectado' : 'Conectando visor 3D…'}
            </p>
            <div className="history-tools">
              <button type="button" onClick={() => openHelpDialog('quick')}>Ayuda</button>
              <button type="button" onClick={() => openHelpDialog('manual')}>Manual</button>
            </div>
          </header>

        {recoveryPrompt ? (
          <section className="panel-block recovery-banner">
            <h2>Recuperación disponible</h2>
            <p className="hint"><strong>Proyecto:</strong> {recoveryPrompt.projectPath}</p>
            <p className="hint">
              <strong>Fecha:</strong>
              {' '}
              {recoveryPrompt.savedAt
                ? new Date(recoveryPrompt.savedAt).toLocaleString('es-CO')
                : 'Sin fecha'}
            </p>
            <div className="button-grid two">
              <button type="button" onClick={restoreRecoveryPrompt}>
                Restaurar
              </button>
              <button type="button" onClick={discardRecoveryPrompt}>
                Descartar
              </button>
            </div>
          </section>
        ) : null}

        <nav className="tab-bar">
          <button type="button" className={isProjectTab ? 'active' : ''} onClick={() => setActiveTab('project')}>
            Proyecto
          </button>
          <button type="button" className={isSceneTab ? 'active' : ''} onClick={() => setActiveTab('scene')}>
            Escena
          </button>
          <button type="button" className={isLibraryTab ? 'active' : ''} onClick={() => setActiveTab('assets')}>
            Biblioteca
          </button>
        </nav>

        {isSceneTab ? (
          <ScenePanel
            isReady={isReady}
            snapshot={snapshot}
            presetDefinitions={PRESET_DEFINITIONS}
            applyPreset={applyPreset}
            runCommand={runCommand}
          />
        ) : null}

        {isSceneTab ? (
          <details className="panel-fold secondary-panel" open={activeTab === 'layers'}>
            <summary>Capas y precisión</summary>
            <div className="folded-body">
              <LayersPanel
                isReady={isReady}
                visibleLayers={visibleLayers}
                layers={layers}
                allVisible={allVisible}
                invertLayerVisibility={invertLayerVisibility}
                runCommand={runCommand}
                layerVisibilityFilter={layerVisibilityFilter}
                setLayerVisibilityFilter={setLayerVisibilityFilter}
                categoryFilter={categoryFilter}
                setCategoryFilter={setCategoryFilter}
                completeCategoryOrder={completeCategoryOrder}
                categoryLabels={CATEGORY_LABELS}
                categoryCounts={categoryCounts}
                visibleCounts={visibleCounts}
                filteredLayers={filteredLayers}
                searchLayerText={searchLayerText}
                setSearchLayerText={setSearchLayerText}
                groupedLayers={groupedLayers}
                toggleCategory={toggleCategory}
                expandedCategories={expandedCategories}
                layerTooltip={layerTooltip}
                dragModeScope={dragModeScope}
                setDragModeScope={setDragModeScope}
                selectedObject={selectedObject}
                activePositionLayer={activePositionLayer}
                positionLayerKey={positionLayerKey}
                setPositionLayerKey={setPositionLayerKey}
                dragModeEnabled={dragModeEnabled}
                toggleDragMode={toggleDragMode}
                movedObjectsCount={movedObjectsCount}
                precisionSettings={precisionSettings}
                activeTargetOffset={activeTargetOffset}
                changeCurrentAxis={changeCurrentAxis}
                canEditCurrentTarget={canEditCurrentTarget}
                nudgeCurrentTarget={nudgeCurrentTarget}
                activeTargetRotation={activeTargetRotation}
                toDegrees={toDegrees}
                changeCurrentRotationAxis={changeCurrentRotationAxis}
                nudgeCurrentRotation={nudgeCurrentRotation}
                toRadians={toRadians}
                resetCurrentTargetOffset={resetCurrentTargetOffset}
                resetAllOffsets={resetAllOffsets}
                animationPanel={(
                  <AnimationPanel
                    activeDidacticClip={activeDidacticClip}
                    didacticClips={didacticClips}
                    didacticStepIndex={didacticStepIndex}
                    didacticSteps={didacticSteps}
                    didacticDurationMs={didacticDurationMs}
                    didacticTimeMs={didacticTimeMs}
                    didacticPlayback={didacticPlayback}
                    selectDidacticClip={selectDidacticClip}
                    playDidacticClip={playDidacticClip}
                    pauseDidacticClip={pauseDidacticClip}
                    stopDidacticClip={stopDidacticClip}
                    goToDidacticStep={goToDidacticStep}
                    scrubDidacticTimeline={scrubDidacticTimeline}
                  />
                )}
              />
            </div>
          </details>
        ) : null}

        {(isProjectTab || isLibraryTab) ? (
          <section className="panel-block">
            <h2>
              {isProjectTab ? 'Proyecto' : null}
              {isLibraryTab ? 'Biblioteca de moléculas' : null}
            </h2>
            <p className="panel-intro">
              {isProjectTab ? 'Gestión de archivo, recientes y exportación.' : null}
              {isLibraryTab ? 'Biblioteca reutilizable para insertar moléculas.' : null}
            </p>
                        {isProjectTab ? (
              <ProjectPanel
                isReady={isReady}
                createNewProject={createNewProject}
                openCompositionFromFile={openCompositionFromFile}
                saveCurrentProjectQuick={saveCurrentProjectQuick}
                saveCurrentProjectAs={saveCurrentProjectAs}
                openDidacticDemo={openDidacticDemo}
                compositionName={compositionName}
                setCompositionName={setCompositionName}
                saveCurrentComposition={saveCurrentComposition}
                runCommand={runCommand}
                recentProjects={recentProjects}
                desktopApi={desktopApi}
                setNotice={setNotice}
                refreshRecentProjects={refreshRecentProjects}
                sortedCompositions={sortedCompositions}
                normalizeCompositionPayload={normalizeCompositionPayload}
                deleteComposition={deleteComposition}
                applyPromptComposition={applyPromptComposition}
                compositionPrompt={compositionPrompt}
                setCompositionPrompt={setCompositionPrompt}
                promptSummary={promptSummary}
              />
            ) : null}
            {isProjectTab ? (
              <details className="panel-fold secondary-panel" open={activeTab === 'export'}>
                <summary>Exportación</summary>
                <div className="folded-body">
                  <ExportPanel
                    isReady={isReady}
                    exportPresetId={exportPresetId}
                    setExportPresetId={setExportPresetId}
                    exportPresets={exportPresets}
                    exportSceneAsPng={exportSceneAsPng}
                    currentProjectPath={currentProjectPath}
                    projectDirty={projectDirty}
                    autosaveState={autosaveState}
                    sceneWarnings={sceneWarnings}
                    setSceneWarnings={setSceneWarnings}
                  />
                </div>
              </details>
            ) : null}
            {isLibraryTab ? (
              <>
                <AssetPanel
                  state={assetPanelState}
                  editor={assetPanelEditor}
                  scene={assetPanelSceneState}
                  actions={assetPanelActions}
                />

                <details className="panel-fold">
                  <summary>Biblioteca visual (arrastrar y soltar)</summary>
                  <section className="drag-builder folded-body">
                <div className="block-head">
                  <h2>Arrastrar moléculas</h2>
                  <span>Sin usar JSON</span>
                </div>
                <div className="drag-columns">
                  <div
                    className="drag-column"
                    onDragOver={allowLayerDrop}
                    onDrop={(event) => dropLayerTo(event, false)}
                  >
                    <p className="drag-title">Disponibles ({hiddenLayerCards.length})</p>
                    <div className="drag-list">
                      {hiddenLayerCards.map((layer) => (
                        <button
                          key={layer.key}
                          type="button"
                          className="drag-chip"
                          draggable={isReady}
                          title={layerTooltip(layer)}
                          onDragStart={(event) => onLayerDragStart(event, layer.key)}
                          onClick={() => runCommand('setLayerVisibility', { key: layer.key, visible: true }, '', { trackHistory: true })}
                        >
                          <span className="swatch" style={{ background: layer.color }} />
                          <span>{layer.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div
                    className="drag-column active"
                    onDragOver={allowLayerDrop}
                    onDrop={(event) => dropLayerTo(event, true)}
                  >
                    <p className="drag-title">En escena ({visibleLayerCards.length})</p>
                    <div className="drag-list">
                      {visibleLayerCards.map((layer) => (
                        <button
                          key={layer.key}
                          type="button"
                          className="drag-chip active"
                          draggable={isReady}
                          title={layerTooltip(layer)}
                          onDragStart={(event) => onLayerDragStart(event, layer.key)}
                          onClick={() => runCommand('setLayerVisibility', { key: layer.key, visible: false }, '', { trackHistory: true })}
                        >
                          <span className="swatch" style={{ background: layer.color }} />
                          <span>{layer.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <p className="hint">Tip: también puedes hacer clic en una molécula para moverla sin arrastrar.</p>
                  </section>
                </details>

                <details className="panel-fold">
                  <summary>Biblioteca clínica</summary>
                  <section className="library-panel folded-body">
                <div className="block-head">
                  <h2>Búsqueda avanzada</h2>
                  <span>{libraryFilteredLayers.length} / {searchableLayers.length}</span>
                </div>

                <input
                  type="text"
                  value={librarySearchText}
                  onChange={(event) => setLibrarySearchText(event.target.value)}
                  placeholder="Buscar por molécula, nombre clínico o tag..."
                />

                <div className="library-category-row">
                  <button
                    type="button"
                    className={libraryCategoryFilter === 'all' ? 'active' : ''}
                    onClick={() => setLibraryCategoryFilter('all')}
                  >
                    Todas ({searchableLayers.length})
                  </button>
                  {libraryCategoryOrder.map((category) => (
                    <button
                      key={category}
                      type="button"
                      className={libraryCategoryFilter === category ? 'active' : ''}
                      onClick={() => setLibraryCategoryFilter(category)}
                    >
                      {(CATEGORY_LABELS[category] || category)}
                      {' '}
                      ({libraryCategoryCounts[category] || 0})
                    </button>
                  ))}
                </div>

                <div className="segmented-control">
                  <button
                    type="button"
                    className={libraryVisibilityFilter === 'all' ? 'active' : ''}
                    onClick={() => setLibraryVisibilityFilter('all')}
                  >
                    Todo
                  </button>
                  <button
                    type="button"
                    className={libraryVisibilityFilter === 'visible' ? 'active' : ''}
                    onClick={() => setLibraryVisibilityFilter('visible')}
                  >
                    En escena
                  </button>
                  <button
                    type="button"
                    className={libraryVisibilityFilter === 'hidden' ? 'active' : ''}
                    onClick={() => setLibraryVisibilityFilter('hidden')}
                  >
                    Disponible
                  </button>
                </div>

                <div className="library-grid">
                  {libraryFilteredLayers.map((layer) => (
                    <article
                      key={`library-${layer.key}`}
                      className={`library-card ${layer.visible ? 'active' : ''}`}
                    >
                      <div className="library-card-head">
                        <span className="swatch" style={{ background: layer.color }} />
                        <div className="library-title">
                          <strong>{layer.label}</strong>
                          <span>{layer.clinicalName || layer.key}</span>
                        </div>
                        <button
                          type="button"
                          className="library-action"
                          disabled={!isReady}
                          onClick={() => runCommand('setLayerVisibility', { key: layer.key, visible: !layer.visible }, '', { trackHistory: true })}
                        >
                          {layer.visible ? 'Ocultar' : 'Mostrar'}
                        </button>
                      </div>
                      {Array.isArray(layer.tags) && layer.tags.length ? (
                        <p className="library-tags">{layer.tags.slice(0, 6).join(' - ')}</p>
                      ) : null}
                    </article>
                  ))}
                  {libraryFilteredLayers.length === 0 ? (
                    <p className="empty-list">No hay moléculas para ese filtro.</p>
                  ) : null}
                </div>
                  </section>
                </details>
              </>
            ) : null}
          </section>
        ) : null}

      </aside>

      <section className="sandbox-viewer">
        {!rightPanelVisible ? (
          <button
            type="button"
            className="viewer-panel-toggle"
            onClick={() => setRightPanelVisible(true)}
          >
            Propiedades
          </button>
        ) : null}
        <SelectionInspector
          ui={inspectorUi}
          selection={inspectorSelection}
          precision={inspectorPrecision}
          actions={inspectorActions}
        />
        {helpDialogMode && helpDialogMode !== 'manual' ? (
          <section className="help-modal-backdrop" role="dialog" aria-modal="true">
            <article className="help-modal">
              <div className="block-head">
                <h2>
                  {helpDialogMode === 'quick' ? 'Ayuda rápida' : null}
                  {helpDialogMode === 'shortcuts' ? 'Atajos de teclado' : null}
                  {helpDialogMode === 'about' ? 'Acerca de Sinapsis 3D Desktop' : null}
                </h2>
                <button type="button" onClick={closeHelpDialog}>Cerrar</button>
              </div>
              {helpDialogMode === 'quick' ? (
                <div className="saved-list">
                  <p className="hint">1. Usa Proyecto para crear, abrir y guardar.</p>
                  <p className="hint">2. Usa Exportación para PNG normal o transparente.</p>
                  <p className="hint">3. Usa Biblioteca para guardar, buscar e insertar moléculas.</p>
                  <p className="hint">4. Usa Propiedades para editar posición, rotación, escala y bloqueo.</p>
                  <p className="hint">5. Recuperación aparece al abrir si hay autosave más reciente.</p>
                  <p className="hint">6. Barra de estado inferior resume proyecto, estado, selección, modo y avisos.</p>
                  <p className="hint">7. Demo: usa Archivo {'>'} Abrir demo didáctica (o Ayuda {'>'} Abrir demo didáctica) para practicar sin tocar tus proyectos.</p>
                  <div className="button-grid two">
                    <button type="button" onClick={() => openHelpDialog('manual')}>
                      Abrir manual de uso
                    </button>
                    <button type="button" onClick={() => downloadUserManual('md')}>
                      Descargar manual
                    </button>
                    <button type="button" onClick={openOnboardingDialog}>
                      Primer uso
                    </button>
                    <button type="button" onClick={openDidacticDemo}>
                      Abrir demo
                    </button>
                  </div>
                </div>
              ) : null}
              {helpDialogMode === 'shortcuts' ? (
                <div className="saved-list">
                  <p className="hint"><strong>Aplicación (Electron)</strong></p>
                  {APPLICATION_SHORTCUTS.map((item) => (
                    <p key={`app-shortcut-${item.combo}`} className="hint">{item.combo}: {item.label}</p>
                  ))}
                  <p className="hint"><strong>Visor 3D</strong></p>
                  {VIEWPORT_SHORTCUTS.map((item) => (
                    <p key={`viewport-shortcut-${item.combo}`} className="hint">{item.combo}: {item.label}</p>
                  ))}
                </div>
              ) : null}
              {helpDialogMode === 'about' ? (
                <div className="saved-list">
                  <p className="hint"><strong>{appInfo.appName}</strong></p>
                  <p className="hint">Versión: {appInfo.appVersion}</p>
                  <p className="hint">Stack: {appInfo.stack}</p>
                  <p className="hint">{appInfo.stage}</p>
                </div>
              ) : null}
            </article>
          </section>
        ) : null}
        <UserManualModal
          open={helpDialogMode === 'manual'}
          manualMarkdown={userManualMarkdown}
          onClose={closeHelpDialog}
          onDownloadMarkdown={() => downloadUserManual('md')}
          onDownloadHtml={() => downloadUserManual('html')}
          isDownloading={manualDownloadBusy}
          downloadStatus={manualDownloadStatus}
        />
        <OnboardingModal
          open={onboardingVisible}
          onStart={({ dontShowAgain }) => closeOnboardingDialog({ dismissPermanently: dontShowAgain })}
          onClose={({ dontShowAgain }) => closeOnboardingDialog({ dismissPermanently: dontShowAgain })}
          onOpenManual={() => {
            closeOnboardingDialog();
            openHelpDialog('manual');
          }}
          onOpenDemo={async () => {
            closeOnboardingDialog();
            await openDidacticDemo();
          }}
        />
        <iframe
          ref={iframeRef}
          title="Sinapsis 3D"
          src={iframeUrl}
          className="legacy-frame"
          allow="fullscreen"
          onLoad={onFrameLoad}
        />
      </section>
      </section>

      <StatusBar
        statusBarVisible={statusBarVisible}
        projectPathText={projectPathText}
        projectNameText={projectNameText}
        projectDirty={projectDirty}
        saveStateText={saveStateText}
        autosaveText={autosaveText}
        selectedObject={selectedObject}
        selectedObjectText={selectedObjectText}
        selectedObjectTypeText={selectedObjectTypeText}
        activeModeText={activeModeText}
        precisionSettings={precisionSettings}
        warningStatusText={warningStatusText}
        primaryWarning={primaryWarning}
      />
    </main>
  );
}

export default App;

